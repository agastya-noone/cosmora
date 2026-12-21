export function UniverseLoadingState({ message = 'Initializing constellation graph...' }: { message?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-night text-starlight"
    >
      <div className="relative mb-5 grid size-14 place-items-center">
        <span className="absolute inset-0 animate-spin rounded-full border border-rule border-t-orbit" />
        <span className="size-2 rotate-45 bg-orbit" />
      </div>
      <p className="font-mono text-xs tracking-[.2em] text-orbit uppercase">COSMORA</p>
      <p className="mt-2 text-sm text-silver">{message}</p>
    </div>
  )
}
