import type { Card, Deck } from '../../../data/types'

interface SelectedEntityPanelProps {
  entity: Card
  deck: Deck
  connectionCount: number
  onClose: () => void
}

export function SelectedEntityPanel({
  entity,
  deck,
  connectionCount,
  onClose,
}: SelectedEntityPanelProps) {
  return (
    <aside
      aria-label={`Selected entity: ${entity.title}`}
      className="pointer-events-auto w-[min(320px,calc(100vw-32px))] border border-[#544c75] bg-night/92 p-5 backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-3 border-b border-rule pb-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-mono text-[10px] tracking-[.16em] uppercase" style={{ color: deck.color }}>
            <span aria-hidden="true" className="size-1.5 rotate-45" style={{ backgroundColor: deck.color }} />
            Deck {deck.number} · {entity.code}
          </p>
          <h2 className="mt-1.5 font-display text-3xl leading-none font-medium text-starlight">
            {entity.title}
          </h2>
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

      <p className="mt-3 font-mono text-[10px] tracking-[.14em] text-silver uppercase">
        {deck.title}
      </p>

      <p className="mt-3 text-sm leading-relaxed text-[#d4d5e2]">{entity.description}</p>

      <div className="mt-4 flex items-center justify-between border-t border-rule pt-3 font-mono text-[11px] tracking-[.1em] text-silver uppercase">
        <span>Connections</span>
        <span className="text-orbit tabular-nums">
          {String(connectionCount).padStart(2, '0')}
        </span>
      </div>
    </aside>
  )
}
