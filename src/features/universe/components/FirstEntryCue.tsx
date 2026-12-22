export const INTRO_CUE_STORAGE_KEY = 'cosmora.universe.introDismissed.v1'

interface FirstEntryCueProps {
  visible: boolean
  onDismiss: () => void
}

/**
 * Restrained, non-blocking orientation cue shown once on a visitor's first
 * entry into the Universe Explorer. Explains the scientific structure of the
 * graph without obscuring the 3D scene or interrupting exploration.
 */
export function FirstEntryCue({ visible, onDismiss }: FirstEntryCueProps) {
  if (!visible) return null

  return (
    <aside
      aria-label="Universe orientation"
      className="pointer-events-auto mx-auto w-full max-w-[440px] border border-rule bg-night/88 px-4 py-3 text-left backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-mono text-[10px] tracking-[.16em] text-orbit uppercase">
            <span aria-hidden="true" className="inline-block h-px w-4 bg-orbit/70" />
            Orientation
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-starlight/92">
            Explore real cosmic entities grouped into eight scientific decks. Connections carry
            distinct evidence statuses—verified, proposed, or illustrative. Select any node to
            inspect its data, sources, and caveats.
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss orientation cue"
          className="grid size-7 shrink-0 place-items-center border border-transparent text-silver transition-colors hover:border-rule hover:text-starlight focus-visible:border-orbit focus-visible:text-orbit"
        >
          <svg
            aria-hidden="true"
            width="12"
            height="12"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <path d="M4 4l8 8m0-8-8 8" />
          </svg>
        </button>
      </div>
    </aside>
  )
}
