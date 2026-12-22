import type { Deck } from '../../../data/types'

interface DeckFilterPanelProps {
  decks: Deck[]
  activeDeckIds: ReadonlySet<string>
  hoveredDeckId?: string | null
  countsByDeck: Map<string, number>
  onToggleDeck: (deckId: string) => void
  onFocusDeck: (deckId: string) => void
  onHoverDeck?: (deckId: string | null) => void
  onShowAll: () => void
  onClearAll: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
}

export function DeckFilterPanel({
  decks,
  activeDeckIds,
  hoveredDeckId = null,
  countsByDeck,
  onToggleDeck,
  onFocusDeck,
  onHoverDeck,
  onShowAll,
  onClearAll,
  mobileOpen,
  onCloseMobile,
}: DeckFilterPanelProps) {
  return (
    <aside
      id="deck-filter-panel"
      aria-label="Explore the Decks"
      className={`pointer-events-auto z-20 flex max-h-[calc(100dvh-160px)] w-[min(300px,calc(100vw-32px))] flex-col border border-rule bg-night/90 backdrop-blur-md lg:w-[272px] ${
        mobileOpen ? 'fixed top-[76px] left-4 flex' : 'hidden lg:flex'
      }`}
    >
      <div className="flex items-center justify-between border-b border-rule px-4 py-3">
        <div>
          <p className="font-mono text-[10px] tracking-[.18em] text-orbit uppercase">08 Collections</p>
          <h2 className="mt-0.5 font-display text-xl leading-none font-medium tracking-[.01em] text-starlight">
            EXPLORE THE DECKS
          </h2>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close deck filters"
          className="grid size-8 place-items-center border border-rule text-silver hover:border-orbit hover:text-starlight lg:hidden"
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25">
            <path d="m4 4 8 8m0-8-8 8" />
          </svg>
        </button>
      </div>

      <div className="flex items-center gap-2 border-b border-rule px-4 py-2">
        <button
          type="button"
          onClick={onShowAll}
          className="flex-1 border border-rule bg-panel/60 py-1.5 font-mono text-[10px] tracking-[.12em] text-silver uppercase transition-colors hover:border-orbit hover:text-starlight"
        >
          Show All
        </button>
        <button
          type="button"
          onClick={onClearAll}
          className="flex-1 border border-rule bg-panel/60 py-1.5 font-mono text-[10px] tracking-[.12em] text-silver uppercase transition-colors hover:border-orbit hover:text-starlight"
        >
          Clear All
        </button>
      </div>

      <ul
        className="divide-y divide-rule/70 overflow-y-auto"
        onMouseLeave={() => onHoverDeck?.(null)}
      >
        {decks.map((deck) => {
          const active = activeDeckIds.has(deck.id)
          const isHovered = hoveredDeckId === deck.id
          const count = countsByDeck.get(deck.id) ?? 0
          return (
            <li
              key={deck.id}
              onMouseEnter={() => onHoverDeck?.(deck.id)}
              onFocus={() => onHoverDeck?.(deck.id)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  onHoverDeck?.(null)
                }
              }}
              className={`flex items-stretch transition-colors ${isHovered ? 'bg-panel/90' : ''}`}
            >
              <button
                type="button"
                onClick={() => onToggleDeck(deck.id)}
                aria-pressed={active}
                className={`group flex min-w-0 flex-1 items-center gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-panel/80 ${
                  active ? 'text-starlight' : 'text-silver/55'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`size-2.5 shrink-0 rotate-45 border transition-opacity ${
                    active ? 'opacity-100' : 'opacity-25'
                  }`}
                  style={{
                    backgroundColor: active ? deck.color : 'transparent',
                    borderColor: deck.color,
                  }}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] tracking-[.14em] text-silver uppercase tabular-nums">
                    <span style={{ color: active ? deck.color : undefined }}>{deck.number}</span>
                    <span>·</span>
                    <span>{String(count).padStart(2, '0')}</span>
                  </span>
                  <span
                    title={deck.title}
                    className="mt-0.5 block text-xs leading-snug font-medium break-words"
                  >
                    {deck.title}
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => onFocusDeck(deck.id)}
                title={`Frame ${deck.title}`}
                aria-label={`Focus camera on ${deck.title}`}
                className="grid w-9 shrink-0 place-items-center border-l border-rule/60 text-silver/70 transition-colors hover:bg-panel hover:text-orbit"
              >
                <svg aria-hidden="true" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25">
                  <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" />
                </svg>
              </button>
            </li>
          )
        })}
      </ul>

      <p className="border-t border-rule px-4 py-2 font-mono text-[10px] leading-relaxed tracking-[.06em] text-silver/80">
        Scientific atlas · evidence statuses labelled
      </p>
    </aside>
  )
}
