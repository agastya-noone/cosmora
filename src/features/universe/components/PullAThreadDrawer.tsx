import { useEffect, useMemo, useState } from 'react'
import { findShortestPath, type RelationshipStatus, type TraversalMode } from '../../../core'
import {
  d2eCardById,
  d2eCards,
  d2eIndex,
  d2eSourceById,
  formatNoPathMessage,
} from '../journeyData'

interface PullAThreadDrawerProps {
  open: boolean
  initialStartId: string | null
  onClose: () => void
  onPathChange: (entityIds: string[]) => void
  onFocusEntity: (entityId: string) => void
  isInLiveGraph: (entityId: string) => boolean
}

const MODE_OPTIONS: Array<{ value: TraversalMode; label: string; hint: string }> = [
  { value: 'verified_only', label: 'Verified Only', hint: 'Only owner-verified scientific relationships.' },
  { value: 'exploratory', label: 'Exploratory (Verified + Proposed)', hint: 'Includes pending proposed edges awaiting review.' },
  { value: 'educational', label: 'Educational (Verified + Illustrative)', hint: 'Includes conceptual editorial context edges.' },
  { value: 'full_review', label: 'Full Review (Excludes Rejected)', hint: 'Includes verified, proposed, and illustrative edges.' },
]

const STATUS_STYLE: Record<RelationshipStatus, string> = {
  verified: 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200',
  proposed: 'border-amber-400/50 bg-amber-950/40 text-amber-200',
  illustrative: 'border-orbit/50 bg-[#1a162d] text-orbit',
  rejected: 'border-rose-500/50 bg-rose-950/50 text-rose-200',
}

export function PullAThreadDrawer({
  open,
  initialStartId,
  onClose,
  onPathChange,
  onFocusEntity,
  isInLiveGraph,
}: PullAThreadDrawerProps) {
  const sortedCards = useMemo(
    () => [...d2eCards].sort((a, b) => a.title.localeCompare(b.title)),
    [],
  )
  const [startId, setStartId] = useState(initialStartId ?? 'ent-m87-star')
  const [endId, setEndId] = useState('ent-eht')
  const [mode, setMode] = useState<TraversalMode>('full_review')
  const [stepIndex, setStepIndex] = useState(0)

  useEffect(() => {
    if (initialStartId && d2eCardById.has(initialStartId)) {
      setStartId(initialStartId)
    }
  }, [initialStartId])

  const pathResult = useMemo(
    () => findShortestPath(d2eIndex, startId, endId, { mode }),
    [startId, endId, mode],
  )

  useEffect(() => {
    setStepIndex(0)
    if (!open) return
    onPathChange(pathResult.found ? pathResult.nodeIds : [])
  }, [open, pathResult, onPathChange])

  if (!open) return null

  const hasNonVerified = pathResult.steps.some((s) => s.status !== 'verified')
  const safeIndex = Math.min(stepIndex, Math.max(0, pathResult.nodeIds.length - 1))
  const activeNodeId = pathResult.nodeIds[safeIndex]
  const activeStep = safeIndex > 0 ? pathResult.steps[safeIndex - 1] : null

  const jumpTo = (idx: number) => {
    const nextIdx = Math.max(0, Math.min(pathResult.nodeIds.length - 1, idx))
    setStepIndex(nextIdx)
    const targetId = pathResult.nodeIds[nextIdx]
    if (targetId) onFocusEntity(targetId)
  }

  return (
    <aside
      aria-label="Pull a Thread"
      className="pointer-events-auto z-30 flex max-h-[calc(100dvh-132px)] w-[min(420px,calc(100vw-32px))] flex-col border border-[#544c75] bg-night/94 text-starlight shadow-[0_24px_80px_#000b] backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-3 border-b border-rule px-5 py-4">
        <div>
          <p className="font-mono text-[10px] tracking-[.18em] text-orbit uppercase">
            Graph Traversal · D2-E Snapshot
          </p>
          <h2 className="mt-1 font-display text-2xl leading-tight font-medium text-starlight">
            Pull a Thread
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Pull a Thread"
          className="grid size-8 shrink-0 place-items-center border border-rule text-silver transition-colors hover:border-orbit hover:text-starlight"
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25">
            <path d="m4 4 8 8m0-8-8 8" />
          </svg>
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block font-mono text-[10px] tracking-[.14em] text-silver uppercase">
              Starting Entity
            </span>
            <select
              value={startId}
              onChange={(e) => setStartId(e.target.value)}
              className="w-full border border-rule bg-panel px-3 py-2 text-sm text-starlight focus:border-orbit"
            >
              {sortedCards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block font-mono text-[10px] tracking-[.14em] text-silver uppercase">
              Destination Entity
            </span>
            <select
              value={endId}
              onChange={(e) => setEndId(e.target.value)}
              className="w-full border border-rule bg-panel px-3 py-2 text-sm text-starlight focus:border-orbit"
            >
              {sortedCards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block font-mono text-[10px] tracking-[.14em] text-silver uppercase">
              Traversal Mode
            </span>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as TraversalMode)}
              className="w-full border border-rule bg-panel px-3 py-2 text-sm text-starlight focus:border-orbit"
            >
              {MODE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-[11px] text-silver/85">
              {MODE_OPTIONS.find((m) => m.value === mode)?.hint}
            </span>
          </label>
        </div>

        <div className="border-t border-rule pt-4">
          {!pathResult.found ? (
            <div className="border border-rule bg-panel/60 p-4">
              <p className="font-mono text-[10px] tracking-[.14em] text-amber-200 uppercase">
                No Valid Path
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-silver">
                {formatNoPathMessage(startId, endId, mode)}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] tracking-[.14em] text-orbit uppercase tabular-nums">
                  {pathResult.nodeIds.length} entities · {pathResult.steps.length} {pathResult.steps.length === 1 ? 'hop' : 'hops'}
                </span>
                <span
                  className={`border px-1.5 py-0.5 font-mono text-[9px] tracking-[.1em] uppercase ${
                    hasNonVerified ? STATUS_STYLE.proposed : STATUS_STYLE.verified
                  }`}
                >
                  {hasNonVerified ? 'Includes non-verified hops' : 'Verified-only path'}
                </span>
              </div>

              <ol className="space-y-2">
                {pathResult.nodeIds.map((nid, idx) => {
                  const card = d2eCardById.get(nid)
                  const step = idx > 0 ? pathResult.steps[idx - 1] : null
                  const rendered = isInLiveGraph(nid)
                  const isActive = idx === safeIndex
                  return (
                    <li key={`${nid}-${idx}`}>
                      <button
                        type="button"
                        onClick={() => jumpTo(idx)}
                        className={`w-full border p-3 text-left transition-colors ${
                          isActive
                            ? 'border-orbit bg-panel'
                            : 'border-rule/80 bg-night/70 hover:border-orbit/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-starlight">
                            {idx + 1}. {card?.title ?? nid}
                          </span>
                          <span className="font-mono text-[9px] tracking-[.1em] text-silver uppercase">
                            {rendered ? 'In 3D' : 'Snapshot only'}
                          </span>
                        </div>
                        {step && (
                          <div className="mt-1.5 space-y-1 border-t border-rule/60 pt-1.5 text-[11px] text-silver">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[10px] uppercase">
                                {step.relationship.replace(/_/g, ' ')}
                              </span>
                              <span className={`border px-1.5 py-0.5 font-mono text-[9px] uppercase ${STATUS_STYLE[step.status]}`}>
                                {step.status}
                              </span>
                            </div>
                            <p className="leading-relaxed">{step.explanation}</p>
                            {step.scientificCaveat && (
                              <p className="text-amber-200/90">Caveat: {step.scientificCaveat}</p>
                            )}
                            {step.sourceIds.length > 0 && (
                              <p className="font-mono text-[9px] text-silver/80">
                                Sources: {step.sourceIds.map((sid) => d2eSourceById.get(sid)?.title ?? sid).join(' · ')}
                              </p>
                            )}
                          </div>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ol>

              {activeNodeId && activeStep === null && !isInLiveGraph(activeNodeId) && (
                <p className="font-mono text-[10px] text-silver/80">
                  Selected entity is in the D2-E scientific snapshot (no 3D node yet); camera returned to neutral overview.
                </p>
              )}

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  disabled={safeIndex === 0}
                  onClick={() => jumpTo(safeIndex - 1)}
                  className="flex-1 border border-rule bg-panel/70 px-3 py-2 font-mono text-xs tracking-[.1em] text-starlight uppercase hover:border-orbit disabled:opacity-40"
                >
                  Previous Hop
                </button>
                <button
                  type="button"
                  disabled={safeIndex >= pathResult.nodeIds.length - 1}
                  onClick={() => jumpTo(safeIndex + 1)}
                  className="flex-1 bg-[#c4b5fa] px-3 py-2 font-mono text-xs tracking-[.1em] text-[#18122b] uppercase hover:bg-[#e0d5ff] disabled:opacity-40"
                >
                  Next Hop
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
