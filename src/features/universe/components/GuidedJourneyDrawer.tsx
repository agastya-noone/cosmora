import { useEffect, useState } from 'react'
import type { GuidedJourneyDefinition, RelationshipStatus } from '../../../core'
import {
  d2eCardById,
  d2eJourneys,
  d2eSourceById,
  findTransitionEdge,
  getJourneyEntityCount,
  getStepSequence,
  journeyCatalogMeta,
} from '../journeyData'

interface GuidedJourneyDrawerProps {
  open: boolean
  activeJourney: GuidedJourneyDefinition | null
  onSelectJourney: (journeyId: string) => void
  onBackToList: () => void
  onClose: () => void
  onFocusEntity: (entityId: string) => void
  isInLiveGraph: (entityId: string) => boolean
}

const STATUS_BADGE: Record<RelationshipStatus, string> = {
  verified: 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200',
  proposed: 'border-amber-400/50 bg-amber-950/40 text-amber-200',
  illustrative: 'border-orbit/50 bg-[#1a162d] text-orbit',
  rejected: 'border-rose-500/50 bg-rose-950/50 text-rose-200',
}

const STRUCTURE_LABEL: Record<GuidedJourneyDefinition['structure'], string> = {
  branching: 'Branching',
  historical_milestone_sequence: 'Linear Milestones',
  two_branch: 'Two Branches',
}

const APPROVAL_LABEL: Record<string, string> = {
  revised: 'Revised',
  approved_with_editorial_refinement: 'Approved · Editorial Refinement',
  approved: 'Approved',
  proposed: 'Proposed',
}

export function GuidedJourneyDrawer({
  open,
  activeJourney,
  onSelectJourney,
  onBackToList,
  onClose,
  onFocusEntity,
  isInLiveGraph,
}: GuidedJourneyDrawerProps) {
  const [branchId, setBranchId] = useState<string | null>(null)
  const [stepIndex, setStepIndex] = useState(0)

  useEffect(() => {
    setStepIndex(0)
    // Never silently select an arbitrary branch when multiple branches exist.
    setBranchId(null)
  }, [activeJourney?.id])

  if (!open) return null

  const needsBranchChoice =
    Boolean(activeJourney?.branches && activeJourney.branches.length > 0 && !branchId)

  const sequence = activeJourney ? getStepSequence(activeJourney, branchId) : []
  const safeIndex = Math.min(stepIndex, Math.max(0, sequence.length - 1))
  const currentId = sequence[safeIndex]
  const prevId = safeIndex > 0 ? sequence[safeIndex - 1] : null
  const currentCard = currentId ? d2eCardById.get(currentId) ?? null : null
  const transition = prevId && currentId ? findTransitionEdge(prevId, currentId) : null

  const goToStep = (idx: number) => {
    const nextIdx = Math.max(0, Math.min(sequence.length - 1, idx))
    setStepIndex(nextIdx)
    const targetId = sequence[nextIdx]
    // Always notify controller: rendered nodes focus; snapshot-only steps clear stale journey focus & reset camera.
    if (targetId) {
      onFocusEntity(targetId)
    }
  }

  return (
    <aside
      aria-label="Guided Journeys"
      className="pointer-events-auto z-30 flex max-h-[calc(100dvh-132px)] w-[min(420px,calc(100vw-32px))] flex-col border border-[#544c75] bg-night/94 text-starlight shadow-[0_24px_80px_#000b] backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-3 border-b border-rule px-5 py-4">
        <div className="min-w-0">
          <p className="font-mono text-[10px] tracking-[.18em] text-orbit uppercase">
            {activeJourney ? 'Guided Journey Player' : 'COSMORA · D2-E Curated'}
          </p>
          <h2 className="mt-1 font-display text-2xl leading-tight font-medium text-starlight">
            {activeJourney ? activeJourney.title : 'Guided Journeys'}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close guided journeys"
          className="grid size-8 shrink-0 place-items-center border border-rule text-silver transition-colors hover:border-orbit hover:text-starlight"
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25">
            <path d="m4 4 8 8m0-8-8 8" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        {!activeJourney ? (
          <ul className="space-y-3">
            {d2eJourneys.map((journey) => {
              const meta = journeyCatalogMeta[journey.id]
              const count = getJourneyEntityCount(journey)
              return (
                <li key={journey.id}>
                  <button
                    type="button"
                    onClick={() => onSelectJourney(journey.id)}
                    className="group w-full border border-rule bg-panel/70 p-4 text-left transition-colors hover:border-orbit hover:bg-panel"
                  >
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[.12em] uppercase">
                      <span className="border border-rule bg-night px-1.5 py-0.5 text-orbit">
                        {STRUCTURE_LABEL[journey.structure]}
                      </span>
                      <span className="text-silver">{count} entities</span>
                      {meta && <span className="text-silver">· ~{meta.estimatedMinutes} min</span>}
                    </div>
                    <h3 className="mt-2 font-display text-xl leading-snug font-medium text-starlight group-hover:text-orbit">
                      {journey.title}
                    </h3>
                    {meta && (
                      <p className="mt-1.5 text-xs leading-relaxed text-silver">{meta.description}</p>
                    )}
                    <p className="mt-2.5 font-mono text-[10px] tracking-[.1em] text-silver/80 uppercase">
                      Status: {APPROVAL_LABEL[journey.status] ?? journey.status}
                    </p>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : needsBranchChoice ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={onBackToList}
              className="font-mono text-[11px] tracking-[.12em] text-orbit uppercase hover:text-starlight"
            >
              ← All Journeys
            </button>

            {activeJourney.comparisonBaseline && (
              <div className="border border-rule bg-panel/60 p-3.5">
                <p className="font-mono text-[10px] tracking-[.14em] text-orbit uppercase">
                  Comparison Baseline
                </p>
                <p className="mt-1 text-sm font-medium text-starlight">
                  {activeJourney.comparisonBaseline.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-silver">
                  {activeJourney.comparisonBaseline.note}
                </p>
              </div>
            )}

            {activeJourney.note && (
              <p className="text-xs leading-relaxed text-silver">{activeJourney.note}</p>
            )}

            <p className="font-mono text-[10px] tracking-[.16em] text-silver uppercase">
              Choose a Scientific Pathway
            </p>
            <div className="space-y-2.5">
              {activeJourney.branches?.map((branch) => (
                <button
                  key={branch.id}
                  type="button"
                  onClick={() => {
                    setBranchId(branch.id)
                    setStepIndex(0)
                    const seq = getStepSequence(activeJourney, branch.id)
                    if (seq[0]) {
                      onFocusEntity(seq[0])
                    }
                  }}
                  className="w-full border border-rule bg-panel/75 p-4 text-left transition-colors hover:border-orbit hover:bg-panel"
                >
                  <p className="font-display text-lg leading-snug text-starlight">{branch.label}</p>
                  <p className="mt-1 font-mono text-[10px] tracking-[.12em] text-orbit uppercase">
                    {branch.entities.length} steps
                  </p>
                  {branch.note && (
                    <p className="mt-1.5 text-xs leading-relaxed text-silver">{branch.note}</p>
                  )}
                  {branch.proposedTransition && (
                    <p className="mt-1.5 text-[11px] text-amber-200/90">
                      Note: {branch.proposedTransition}
                    </p>
                  )}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => (activeJourney.branches?.length ? setBranchId(null) : onBackToList())}
                className="font-mono text-[11px] tracking-[.12em] text-orbit uppercase hover:text-starlight"
              >
                ← {activeJourney.branches?.length ? 'Switch Branch' : 'All Journeys'}
              </button>
              <span className="font-mono text-[11px] tracking-[.12em] text-silver tabular-nums">
                {String(safeIndex + 1).padStart(2, '0')} / {String(sequence.length).padStart(2, '0')}
              </span>
            </div>

            <div className="h-1 w-full bg-rule">
              <div
                className="h-full bg-orbit transition-[width] duration-300 motion-reduce:transition-none"
                style={{ width: `${sequence.length ? ((safeIndex + 1) / sequence.length) * 100 : 0}%` }}
              />
            </div>

            {activeJourney.editorialRules && activeJourney.editorialRules.length > 0 && (
              <div className="border border-orbit/35 bg-[#151225] p-3 text-xs leading-relaxed text-silver">
                <p className="font-mono text-[10px] tracking-[.14em] text-orbit uppercase">
                  Editorial Guidance
                </p>
                <p className="mt-1">{activeJourney.editorialRules[0]}</p>
                <p className="mt-1">{activeJourney.editorialRules[activeJourney.editorialRules.length - 1]}</p>
              </div>
            )}

            {currentCard ? (
              <div className="border border-rule bg-panel/70 p-4">
                <p className="font-mono text-[10px] tracking-[.16em] text-orbit uppercase">
                  {currentCard.code} · {currentCard.category}
                </p>
                <h3 className="mt-1 font-display text-3xl leading-none font-medium text-starlight">
                  {currentCard.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#d4d5e2]">
                  {currentCard.description}
                </p>
                {!isInLiveGraph(currentCard.id) && (
                  <p className="mt-3 border-t border-rule pt-2 font-mono text-[10px] tracking-[.08em] text-silver/80">
                    Loaded from D2-E snapshot (3D node pending production merge).
                  </p>
                )}
              </div>
            ) : (
              <p className="border border-rule bg-panel/60 p-4 text-sm text-silver">
                Entity record not found for step <code>{currentId}</code>.
              </p>
            )}

            {transition && (
              <div className="border border-rule bg-night/80 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] tracking-[.14em] text-silver uppercase">
                    Transition · {transition.edge.relationship}
                  </span>
                  <span
                    className={`border px-1.5 py-0.5 font-mono text-[10px] tracking-[.12em] uppercase ${STATUS_BADGE[transition.status]}`}
                  >
                    {transition.status}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-silver">
                  {transition.edge.description}
                </p>
                {transition.edge.scientificCaveat && (
                  <p className="mt-2 text-[11px] leading-relaxed text-amber-200/90">
                    Caveat: {transition.edge.scientificCaveat}
                  </p>
                )}
                {transition.edge.sourceIds.length > 0 && (
                  <p className="mt-2 font-mono text-[10px] text-silver/80">
                    Sources:{' '}
                    {transition.edge.sourceIds
                      .map((sid) => d2eSourceById.get(sid)?.title ?? sid)
                      .join(' · ')}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={safeIndex === 0}
                onClick={() => goToStep(safeIndex - 1)}
                className="flex-1 border border-rule bg-panel/70 px-3 py-2.5 font-mono text-xs tracking-[.1em] text-starlight uppercase transition-colors hover:border-orbit disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => (safeIndex >= sequence.length - 1 ? onClose() : goToStep(safeIndex + 1))}
                className="flex-1 bg-[#c4b5fa] px-3 py-2.5 font-mono text-xs tracking-[.1em] text-[#18122b] uppercase transition-colors hover:bg-[#e0d5ff]"
              >
                {safeIndex >= sequence.length - 1 ? 'Return to Graph' : 'Next Step'}
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
