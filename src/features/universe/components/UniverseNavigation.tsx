interface UniverseNavigationProps {
  visibleEntityCount: number
  visibleEdgeCount: number
  onBack: () => void
  onOpenSearch: () => void
  onToggleJourneys: () => void
  journeysOpen: boolean
  onToggleThread: () => void
  threadOpen: boolean
  onToggleMobileFilters: () => void
  mobileFiltersOpen: boolean
}

export function UniverseNavigation({
  visibleEntityCount,
  visibleEdgeCount,
  onBack,
  onOpenSearch,
  onToggleJourneys,
  journeysOpen,
  onToggleThread,
  threadOpen,
  onToggleMobileFilters,
  mobileFiltersOpen,
}: UniverseNavigationProps) {
  return (
    <header className="pointer-events-auto relative z-20 flex min-h-[68px] items-center justify-between gap-2 border-b border-rule bg-night/88 px-3 backdrop-blur-md sm:gap-3 sm:px-6">
      <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Return to COSMORA atlas"
          className="inline-flex min-h-10 shrink-0 items-center gap-2 border border-rule bg-panel/60 px-2.5 font-mono text-xs tracking-[.12em] text-silver uppercase transition-colors hover:border-orbit hover:text-starlight sm:px-3"
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 8H3m4-4L3 8l4 4" />
          </svg>
          <span className="hidden sm:inline">Atlas</span>
        </button>

        <div className="flex min-w-0 items-center gap-2.5">
          <svg aria-hidden="true" width="24" height="24" viewBox="0 0 32 32" fill="none" className="shrink-0 text-orbit">
            <circle cx="16" cy="16" r="10.6" stroke="currentColor" strokeWidth=".65" />
            <ellipse cx="16" cy="16" rx="15" ry="5.1" transform="rotate(-40 16 16)" stroke="currentColor" strokeWidth=".75" />
            <path d="M16 7c.5 6 3 8.5 9 9-6 .5-8.5 3-9 9-.5-6-3-8.5-9-9 6-.5 8.5-3 9-9Z" fill="currentColor" />
            <circle cx="27" cy="6" r="1.4" fill="currentColor" />
          </svg>
          <div className="hidden min-w-0 sm:block">
            <span className="block font-display text-xl leading-none font-semibold tracking-[.16em] text-starlight sm:text-[22px]">
              COSMORA
            </span>
            <span className="hidden font-mono text-[10px] tracking-[.18em] text-orbit uppercase sm:block">
              Universe Explorer · V1
            </span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 lg:gap-4">
        <div
          aria-label="Visible graph counts"
          className="hidden items-center gap-4 border-r border-rule pr-4 font-mono text-[11px] tracking-[.12em] text-silver uppercase tabular-nums md:flex"
        >
          <span>
            <span className="text-starlight">{String(visibleEntityCount).padStart(2, '0')}</span> entities
          </span>
          <span>
            <span className="text-starlight">{String(visibleEdgeCount).padStart(2, '0')}</span> links
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleThread}
          aria-expanded={threadOpen}
          className="inline-flex min-h-10 shrink-0 items-center gap-2 border border-rule bg-panel/75 px-2 font-mono text-[11px] tracking-[.08em] text-silver uppercase transition-colors hover:border-orbit hover:text-starlight aria-expanded:border-orbit aria-expanded:bg-panel aria-expanded:text-orbit sm:px-3 sm:text-xs sm:tracking-[.1em]"
        >
          <span>Thread</span>
        </button>

        <button
          type="button"
          onClick={onToggleJourneys}
          aria-expanded={journeysOpen}
          className="inline-flex min-h-10 shrink-0 items-center gap-2 border border-rule bg-panel/75 px-2 font-mono text-[11px] tracking-[.08em] text-orbit uppercase transition-colors hover:border-orbit hover:text-starlight aria-expanded:border-orbit aria-expanded:bg-panel sm:px-3 sm:text-xs sm:tracking-[.1em]"
        >
          <span>Journeys</span>
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search universe entities"
          className="inline-flex min-h-10 shrink-0 items-center gap-2 border border-rule bg-panel/75 px-2.5 font-mono text-xs tracking-[.1em] text-silver uppercase transition-colors hover:border-orbit hover:text-starlight sm:px-3"
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 11l3 3M12 7a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z" />
          </svg>
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden border border-rule bg-night px-1.5 py-0.5 text-[10px] text-silver lg:inline">
            Ctrl+K
          </kbd>
        </button>

        <button
          type="button"
          onClick={onToggleMobileFilters}
          aria-expanded={mobileFiltersOpen}
          aria-controls="deck-filter-panel"
          className="inline-flex min-h-10 shrink-0 items-center gap-2 border border-rule bg-panel/75 px-2 font-mono text-[11px] tracking-[.08em] text-silver uppercase transition-colors hover:border-orbit hover:text-starlight aria-expanded:border-orbit aria-expanded:text-orbit sm:px-3 sm:text-xs sm:tracking-[.1em] lg:hidden"
        >
          <span>Decks</span>
        </button>
      </div>
    </header>
  )
}
