interface UniverseControlsProps {
  onZoomIn: () => void
  onZoomOut: () => void
  onReset: () => void
  fps: number | null
}

export function UniverseControls({ onZoomIn, onZoomOut, onReset, fps }: UniverseControlsProps) {
  return (
    <div className="pointer-events-none flex w-full items-end justify-between gap-4">
      <div className="hidden items-center gap-4 border border-rule bg-night/80 px-3.5 py-2 font-mono text-[10px] tracking-[.14em] text-silver uppercase backdrop-blur-md md:flex">
        <span>Drag to orbit</span>
        <span aria-hidden="true" className="text-rule">|</span>
        <span>Right-drag to pan</span>
        <span aria-hidden="true" className="text-rule">|</span>
        <span>Scroll to zoom</span>
        {import.meta.env.DEV && fps !== null && (
          <>
            <span aria-hidden="true" className="text-rule">|</span>
            <span className="text-orbit tabular-nums">{fps} FPS</span>
          </>
        )}
      </div>

      <div className="pointer-events-auto flex items-center border border-rule bg-night/88 backdrop-blur-md">
        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Zoom out"
          className="grid size-10 place-items-center text-silver transition-colors hover:bg-panel hover:text-starlight"
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M3 8h10" />
          </svg>
        </button>
        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Zoom in"
          className="grid size-10 place-items-center border-l border-rule text-silver transition-colors hover:bg-panel hover:text-starlight"
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M8 3v10M3 8h10" />
          </svg>
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-10 items-center gap-2 border-l border-rule px-3.5 font-mono text-[11px] tracking-[.12em] text-orbit uppercase transition-colors hover:bg-panel hover:text-starlight"
        >
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
            <path d="M3 8a5 5 0 1 0 1.4-3.5L2 7m0-4v4h4" />
          </svg>
          <span>Reset</span>
        </button>
      </div>
    </div>
  )
}
