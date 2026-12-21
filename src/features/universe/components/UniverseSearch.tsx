import { useEffect, useRef, useState } from 'react'
import type { SearchMatch } from '../../../core/types'

interface UniverseSearchProps {
  open: boolean
  onClose: () => void
  onSearch: (query: string) => SearchMatch[]
  onSelect: (entityId: string) => void
}

export function UniverseSearch({ open, onClose, onSearch, onSelect }: UniverseSearchProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)

  const results = onSearch(query)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      setQuery('')
      setActiveIndex(0)
      if (!dialog.open) dialog.showModal()
      requestAnimationFrame(() => inputRef.current?.focus())
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  if (!open) return null

  const choose = (entityId: string) => {
    onSelect(entityId)
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Search universe entities"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const box = e.currentTarget.getBoundingClientRect()
          if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) {
            onClose()
          }
        }
      }}
      className="fixed inset-x-0 top-[10vh] mx-auto max-h-[75dvh] w-[calc(100%-32px)] max-w-[620px] overflow-hidden border border-[#544c75] bg-panel text-starlight shadow-[0_24px_100px_#000] backdrop:bg-[#050610]/80"
    >
      <div className="flex items-center gap-3 border-b border-rule bg-night px-4 py-3 text-orbit">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25">
          <path d="M11 11l3 3M12 7a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActiveIndex((prev) => Math.min(results.length - 1, prev + 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActiveIndex((prev) => Math.max(0, prev - 1))
            } else if (e.key === 'Enter' && results[activeIndex]) {
              e.preventDefault()
              choose(results[activeIndex].id)
            }
          }}
          placeholder="Search entities, decks, or catalog codes..."
          className="min-w-0 flex-1 bg-transparent text-sm text-starlight placeholder:text-silver focus-visible:outline-none"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close search"
          className="grid size-8 place-items-center border border-rule text-silver hover:border-orbit hover:text-starlight"
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25">
            <path d="m4 4 8 8m0-8-8 8" />
          </svg>
        </button>
      </div>

      <div className="max-h-[55dvh] overflow-y-auto">
        {results.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-silver">
            No matching cosmic entities found.
          </p>
        ) : (
          <ul role="listbox" className="divide-y divide-rule/70">
            {results.map((match, idx) => (
              <li key={match.id} role="option" aria-selected={idx === activeIndex}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => choose(match.id)}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${
                    idx === activeIndex ? 'bg-night text-orbit' : 'hover:bg-night/60'
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="size-2 shrink-0 rotate-45"
                        style={{ backgroundColor: match.deckColor }}
                      />
                      <span className="truncate text-sm font-medium text-starlight">
                        {match.title}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate font-mono text-[10px] tracking-[.12em] text-silver uppercase">
                      Deck {match.deckNumber} · {match.deckTitle}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px] tracking-[.1em] text-silver tabular-nums">
                    {match.code}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-rule bg-night/90 px-4 py-2 font-mono text-[10px] tracking-[.1em] text-silver uppercase">
        <span>↑↓ Navigate · Enter Focus</span>
        <span>Esc Close</span>
      </div>
    </dialog>
  )
}
