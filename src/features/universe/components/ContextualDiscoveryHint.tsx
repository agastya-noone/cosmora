import type { DiscoveryFlags } from '../UniverseController'

interface ContextualDiscoveryHintProps {
  visible: boolean
  flags: DiscoveryFlags
  hasSelectedEntity: boolean
  onDismiss: () => void
}

interface HintContent {
  label: string
  detail: string
}

function selectActiveHint(flags: DiscoveryFlags, hasSelectedEntity: boolean): HintContent | null {
  if (!flags.exploredDeck && !hasSelectedEntity) {
    return {
      label: 'Explore a deck',
      detail: 'Hover a constellation ring or focus a deck in the list to highlight its region.',
    }
  }
  if (!flags.selectedEntity && !hasSelectedEntity) {
    return {
      label: 'Select an entity',
      detail: 'Click any node or use Search to inspect its facts, sources, and caveats.',
    }
  }
  if (hasSelectedEntity && !flags.followedConnection) {
    return {
      label: 'Follow a connection',
      detail: 'Hover or expand a relationship to trace its evidence status and linked entity.',
    }
  }
  return null
}

/**
 * Compact, sequential discovery hint shown one step at a time without blocking
 * the graph, drawers, or keyboard exploration. Automatically disappears once
 * each discovery action is taken or dismissed.
 */
export function ContextualDiscoveryHint({
  visible,
  flags,
  hasSelectedEntity,
  onDismiss,
}: ContextualDiscoveryHintProps) {
  if (!visible) return null
  const hint = selectActiveHint(flags, hasSelectedEntity)
  if (!hint) return null

  // Reserve horizontal space for the open SelectedEntityPanel (360px + 16px gap)
  // and desktop DeckFilterPanel (272px + 16px gap) so the hint always stays
  // centered inside the remaining free viewport space without overlapping.
  const spaceClass = hasSelectedEntity ? 'sm:pr-[376px] lg:pl-[288px]' : ''

  return (
    <div className={`pointer-events-none hidden w-full sm:flex ${spaceClass}`}>
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto mx-auto flex w-fit max-w-[460px] items-center gap-3 border border-rule bg-night/85 px-3.5 py-2 backdrop-blur-md"
      >
        <span aria-hidden="true" className="size-1.5 shrink-0 rotate-45 bg-orbit" />
        <p className="min-w-0 text-[11px] leading-snug text-silver">
          <span className="font-mono text-[10px] tracking-[.12em] text-orbit uppercase">
            {hint.label}:{' '}
          </span>
          {hint.detail}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss discovery hint"
          className="grid size-6 shrink-0 place-items-center text-silver/80 transition-colors hover:text-starlight focus-visible:text-orbit"
        >
          <svg aria-hidden="true" width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M4 4l8 8m0-8-8 8" />
          </svg>
        </button>
      </div>
    </div>
  )
}
