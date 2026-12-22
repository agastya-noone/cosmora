import { useState } from 'react'
import type { RelationshipStatus } from '../../../core'
import { d2eArtwork, type D2EArtworkRecord } from '../../../data/d2eDataset'
import type { Card, Deck } from '../../../data/types'
import {
  d2eCardById,
  d2eSourceById,
  getNonRejectedConnectionsForEntity,
} from '../journeyData'

const artworkByCanonicalId = new Map<string, D2EArtworkRecord>(
  d2eArtwork.map((item) => [item.entityId, item]),
)

const ARTWORK_BADGE: Record<D2EArtworkRecord['artworkStatus'], string> = {
  approved: 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200',
  needs_review: 'border-amber-400/50 bg-amber-950/40 text-amber-200',
  rejected: 'border-rose-500/50 bg-rose-950/50 text-rose-200',
  procedural: 'border-orbit/50 bg-[#1a162d] text-orbit',
}

const ARTWORK_LABEL: Record<D2EArtworkRecord['artworkStatus'], string> = {
  approved: 'Approved',
  needs_review: 'Needs Review',
  rejected: 'Rejected',
  procedural: 'Procedural Emblem',
}

interface SelectedEntityPanelProps {
  entity: Card
  deck: Deck
  connectionCount: number
  onClose: () => void
  onSelectEntity?: (entityId: string) => void
  onPullThread?: (startEntityId: string) => void
  onHoverEdge?: (edgeId: string | null) => void
  onFollowConnection?: () => void
}

const STATUS_STYLE: Record<RelationshipStatus, string> = {
  verified: 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200',
  proposed: 'border-amber-400/50 bg-amber-950/40 text-amber-200',
  illustrative: 'border-orbit/50 bg-[#1a162d] text-orbit',
  rejected: 'border-rose-500/50 bg-rose-950/50 text-rose-200',
}

export function SelectedEntityPanel({
  entity,
  deck,
  connectionCount,
  onClose,
  onSelectEntity,
  onPullThread,
  onHoverEdge,
  onFollowConnection,
}: SelectedEntityPanelProps) {
  const [expandedEdgeId, setExpandedEdgeId] = useState<string | null>(null)
  const snapshotCard = d2eCardById.get(entity.id) as
    | (Card & { entityType?: string })
    | undefined
  const activeCard = snapshotCard ?? entity
  const connections = getNonRejectedConnectionsForEntity(entity.id)
  const scientificFacts = (activeCard.facts ?? []).filter(
    (f) => f.factKind !== 'editorial_description',
  )
  const entityCaveats = Array.from(
    new Set(
      connections
        .map((c) => c.edge.scientificCaveat)
        .filter((cav): cav is string => Boolean(cav)),
    ),
  )
  const hasDisputedFact = scientificFacts.some((f) => f.verificationStatus === 'disputed')
  const externalEntries = Object.entries(activeCard.externalIds ?? {}).filter(([, v]) => Boolean(v))
  const artwork = activeCard.canonicalId ? artworkByCanonicalId.get(activeCard.canonicalId) ?? null : null

  return (
    <aside
      aria-label={`Selected entity: ${activeCard.title}`}
      className="pointer-events-auto flex max-h-[calc(100dvh-136px)] w-[min(360px,calc(100vw-32px))] flex-col border border-[#544c75] bg-night/94 backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-3 border-b border-rule px-5 py-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-mono text-[10px] tracking-[.16em] uppercase" style={{ color: deck.color }}>
            <span aria-hidden="true" className="size-1.5 rotate-45" style={{ backgroundColor: deck.color }} />
            Deck {deck.number} · {activeCard.code}
          </p>
          <h2 className="mt-1.5 font-display text-3xl leading-none font-medium text-starlight">
            {activeCard.title}
          </h2>
          {snapshotCard?.entityType && (
            <p className="mt-1.5 font-mono text-[10px] tracking-[.12em] text-silver uppercase">
              {snapshotCard.entityType.replace(/_/g, ' ')}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Clear selection"
          className="grid size-8 shrink-0 place-items-center border border-rule text-silver transition-colors hover:border-orbit hover:text-starlight"
        >
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25">
            <path d="m4 4 8 8m0-8-8 8" />
          </svg>
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        <p className="text-sm leading-relaxed text-[#d4d5e2]">{activeCard.description}</p>

        {externalEntries.length > 0 && (
          <div className="border-t border-rule pt-3">
            <p className="mb-2 font-mono text-[10px] tracking-[.14em] text-orbit uppercase">
              Catalogue Identifiers
            </p>
            <dl className="space-y-1 text-xs">
              {externalEntries.map(([ns, val]) => (
                <div key={ns} className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <dt className="text-silver">{ns.replace(/_/g, ' ')}</dt>
                  <dd className="text-starlight">{val}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {scientificFacts.length > 0 && (
          <div className="border-t border-rule pt-3">
            <p className="mb-2 font-mono text-[10px] tracking-[.14em] text-orbit uppercase">
              Structured Facts & Units
            </p>
            <dl className="space-y-1.5 text-xs">
              {scientificFacts.slice(0, 8).map((fact) => (
                <div key={`${fact.field}-${fact.sourceId}`} className="flex items-start justify-between gap-2">
                  <dt className="text-silver">{fact.field.replace(/_/g, ' ')}</dt>
                  <dd className="text-right font-mono text-[11px] text-starlight">
                    {fact.value === null || fact.value === undefined ? (
                      <span className="text-silver/70 italic">unavailable</span>
                    ) : (
                      <>
                        {String(fact.value)}{fact.unit ? ` ${fact.unit}` : ''}
                      </>
                    )}
                    {fact.verificationStatus === 'disputed' && (
                      <span className="ml-1.5 border border-amber-400/40 bg-amber-950/40 px-1 py-0.2 text-[9px] text-amber-200 uppercase">
                        disputed
                      </span>
                    )}
                    {fact.alternatives && fact.alternatives.length > 0 && (
                      <span className="mt-0.5 block text-[9px] text-silver/80">
                        {fact.alternatives.length} alt. published value{fact.alternatives.length === 1 ? '' : 's'}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {(entityCaveats.length > 0 || hasDisputedFact) && (
          <div className="border border-amber-400/35 bg-amber-950/25 p-3">
            <p className="font-mono text-[10px] tracking-[.14em] text-amber-200 uppercase">
              Scientific Caveats
            </p>
            <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-amber-100/90">
              {hasDisputedFact && (
                <li>One or more structured measurements have disputed published alternatives preserved in provenance.</li>
              )}
              {entityCaveats.map((cav) => (
                <li key={cav}>{cav}</li>
              ))}
            </ul>
          </div>
        )}

        {artwork && (
          <div className="border-t border-rule pt-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] tracking-[.14em] text-orbit uppercase">
                Artwork & Attribution
              </p>
              <span className={`border px-1.5 py-0.5 font-mono text-[9px] tracking-[.1em] uppercase ${ARTWORK_BADGE[artwork.artworkStatus]}`}>
                {ARTWORK_LABEL[artwork.artworkStatus]}
              </span>
            </div>
            <div className="border border-rule/80 bg-panel/45 p-3 text-xs leading-relaxed text-silver">
              {artwork.artworkStatus === 'rejected' ? (
                <p className="text-rose-200/90">
                  Candidate artwork was rejected during scientific relevance review and is not displayed as accepted imagery.
                </p>
              ) : (
                <>
                  <p className="font-medium text-starlight">{artwork.sourceTitle}</p>
                  {artwork.artworkStatus === 'procedural' && (
                    <p className="mt-1 text-[11px] text-silver/85">
                      Procedural emblem — not scientific photography.
                    </p>
                  )}
                  {artwork.creator && (
                    <p className="mt-1 text-[11px]">Credit: {artwork.creator}</p>
                  )}
                  <p className="mt-0.5 font-mono text-[10px] text-silver/80">
                    License: {artwork.licenseId}
                  </p>
                  {artwork.originalSourceUrl && (
                    <a
                      href={artwork.originalSourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 inline-block font-mono text-[10px] tracking-[.08em] text-orbit uppercase hover:text-starlight"
                    >
                      Source Page ↗
                    </a>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        <div className="border-t border-rule pt-3">
          <div className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-[.14em] uppercase">
            <span className="text-orbit">Relationships</span>
            <span className="text-silver tabular-nums">
              {String(connections.length || connectionCount).padStart(2, '0')}
            </span>
          </div>

          {connections.length > 0 ? (
            <ul
              className="divide-y divide-rule/70 border border-rule/70 bg-panel/40"
              onMouseLeave={() => onHoverEdge?.(null)}
            >
              {connections.map(({ edge, status, otherId, direction }) => {
                const otherCard = d2eCardById.get(otherId)
                const isExpanded = expandedEdgeId === edge.id
                return (
                  <li
                    key={edge.id}
                    className="p-2.5 transition-colors hover:bg-panel/80"
                    onMouseEnter={() => onHoverEdge?.(edge.id)}
                    onFocus={() => onHoverEdge?.(edge.id)}
                    onBlur={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                        onHoverEdge?.(null)
                      }
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedEdgeId(isExpanded ? null : edge.id)
                        if (!isExpanded) onFollowConnection?.()
                      }}
                      aria-expanded={isExpanded}
                      className="flex w-full items-start justify-between gap-2 text-left"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-medium text-starlight">
                          {direction === 'outgoing' ? '→ ' : '← '}
                          {otherCard?.title ?? otherId}
                        </span>
                        <span className="mt-0.5 block font-mono text-[10px] tracking-[.08em] text-silver uppercase">
                          {edge.relationship.replace(/_/g, ' ')}
                        </span>
                      </span>
                      <span className={`shrink-0 border px-1.5 py-0.5 font-mono text-[9px] tracking-[.1em] uppercase ${STATUS_STYLE[status]}`}>
                        {status}
                      </span>
                    </button>

                    {isExpanded && (
                      <div className="mt-2 border-t border-rule/60 pt-2 text-[11px] leading-relaxed text-silver">
                        <p>{edge.description}</p>
                        {edge.scientificCaveat && (
                          <p className="mt-1.5 text-amber-200/90">Caveat: {edge.scientificCaveat}</p>
                        )}
                        {edge.sourceIds.length > 0 && (
                          <p className="mt-1.5 font-mono text-[10px] text-silver/80">
                            Sources: {edge.sourceIds.map((sid) => d2eSourceById.get(sid)?.title ?? sid).join(' · ')}
                          </p>
                        )}
                        {onSelectEntity && (
                          <button
                            type="button"
                            onClick={() => {
                              onFollowConnection?.()
                              onHoverEdge?.(null)
                              onSelectEntity(otherId)
                            }}
                            className="mt-2 font-mono text-[10px] tracking-[.1em] text-orbit uppercase hover:text-starlight"
                          >
                            Focus {otherCard?.title ?? otherId} →
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-xs text-silver">No catalogued relationships available.</p>
          )}
        </div>

        {activeCard.sourceIds.length > 0 && (
          <div className="border-t border-rule pt-3 font-mono text-[10px] leading-relaxed text-silver/80">
            <span className="text-orbit uppercase">Sources: </span>
            {activeCard.sourceIds.map((sid) => d2eSourceById.get(sid)?.title ?? sid).join(' · ')}
          </div>
        )}

        {onPullThread && (
          <button
            type="button"
            onClick={() => onPullThread(entity.id)}
            className="w-full bg-[#c4b5fa] px-4 py-2.5 font-mono text-xs tracking-[.12em] text-[#18122b] uppercase transition-colors hover:bg-[#e0d5ff]"
          >
            Pull a Thread From Here →
          </button>
        )}
      </div>
    </aside>
  )
}
