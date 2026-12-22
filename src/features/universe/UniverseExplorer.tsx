import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getConnectionsForEntity } from '../../core'
import { d2eDataset } from '../../data'
import { ContextualDiscoveryHint } from './components/ContextualDiscoveryHint'
import { DeckFilterPanel } from './components/DeckFilterPanel'
import { FirstEntryCue, INTRO_CUE_STORAGE_KEY } from './components/FirstEntryCue'
import { GuidedJourneyDrawer } from './components/GuidedJourneyDrawer'
import { PullAThreadDrawer } from './components/PullAThreadDrawer'
import { SelectedEntityPanel } from './components/SelectedEntityPanel'
import { UniverseControls } from './components/UniverseControls'
import { UniverseLoadingState } from './components/UniverseLoadingState'
import { UniverseNavigation } from './components/UniverseNavigation'
import { UniverseSearch } from './components/UniverseSearch'
import { getJourneyById, parseJourneyHash } from './journeyData'
import { UniverseController, type UniverseSnapshot } from './UniverseController'

interface UniverseExplorerProps {
  onExit: () => void
}

export default function UniverseExplorer({ onExit }: UniverseExplorerProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const [fps, setFps] = useState<number | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [journeysOpen, setJourneysOpen] = useState(() => Boolean(parseJourneyHash(window.location.hash).journeyId))
  const [threadOpen, setThreadOpen] = useState(false)
  const [threadStartId, setThreadStartId] = useState<string | null>(null)
  const [activeJourneyId, setActiveJourneyId] = useState<string | null>(
    () => parseJourneyHash(window.location.hash).journeyId,
  )
  const [introCueVisible, setIntroCueVisible] = useState<boolean>(() => {
    if (parseJourneyHash(window.location.hash).journeyId) return false
    try {
      return window.localStorage.getItem(INTRO_CUE_STORAGE_KEY) !== '1'
    } catch {
      return true
    }
  })
  const [hintsDismissed, setHintsDismissed] = useState(false)

  const dismissIntroCue = useCallback(() => {
    setIntroCueVisible(false)
    try {
      window.localStorage.setItem(INTRO_CUE_STORAGE_KEY, '1')
    } catch {
      // Ignore storage failures in restricted browsing contexts.
    }
  }, [])

  const controller = useMemo(
    () => new UniverseController(d2eDataset, import.meta.env.DEV ? setFps : undefined),
    [],
  )

  const [snapshot, setSnapshot] = useState<UniverseSnapshot>(() => controller.getSnapshot())

  const countsByDeck = useMemo(() => {
    const map = new Map<string, number>()
    for (const deck of d2eDataset.decks) {
      map.set(deck.id, controller.index.entityIdsByDeck.get(deck.id)?.length ?? 0)
    }
    return map
  }, [controller])

  useEffect(() => {
    const unsubscribe = controller.subscribe(setSnapshot)
    const container = mountRef.current
    if (container) {
      controller.mount(container)
    }
    return () => {
      unsubscribe()
      controller.unmount()
    }
  }, [controller])

  const closeJourneys = useCallback(() => {
    setJourneysOpen(false)
    setActiveJourneyId(null)
    controller.releaseOwnedSelection('journey', true)
    if (window.location.hash.startsWith('#universe/journey/')) {
      window.location.hash = '#universe'
    }
  }, [controller])

  const closeThread = useCallback(() => {
    setThreadOpen(false)
    controller.releaseOwnedSelection('thread', true)
  }, [controller])

  const openThread = useCallback((startEntityId: string | null = null) => {
    if (journeysOpen) {
      closeJourneys()
    }
    setThreadStartId(startEntityId)
    setThreadOpen(true)
    setMobileFiltersOpen(false)
  }, [closeJourneys, journeysOpen])

  const handlePathChange = useCallback(
    (entityIds: string[]) => controller.setPathHighlight(entityIds),
    [controller],
  )

  // Sync direct journey links and browser back/forward navigation.
  useEffect(() => {
    const syncHash = () => {
      const parsed = parseJourneyHash(window.location.hash)
      if (parsed.inUniverse && parsed.journeyId) {
        setThreadOpen(false)
        controller.releaseOwnedSelection('thread', false)
        setActiveJourneyId(parsed.journeyId)
        setJourneysOpen(true)
      } else if (parsed.inUniverse) {
        setActiveJourneyId(null)
        setJourneysOpen(false)
        controller.releaseOwnedSelection('journey', true)
      }
    }
    window.addEventListener('hashchange', syncHash)
    return () => window.removeEventListener('hashchange', syncHash)
  }, [controller])

  // Global keyboard shortcuts: Ctrl/Cmd+K for search, Escape to close overlays/selection.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen((prev) => !prev)
        return
      }
      if (event.key === 'Escape' && !searchOpen) {
        if (mobileFiltersOpen) {
          setMobileFiltersOpen(false)
        } else if (threadOpen) {
          closeThread()
        } else if (journeysOpen) {
          closeJourneys()
        } else if (controller.getSnapshot().selectedId) {
          controller.clearSelection()
        } else if (introCueVisible) {
          dismissIntroCue()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [closeJourneys, closeThread, controller, dismissIntroCue, introCueVisible, journeysOpen, mobileFiltersOpen, searchOpen, threadOpen])

  const openJourneyById = (journeyId: string) => {
    if (threadOpen) closeThread()
    setActiveJourneyId(journeyId)
    setJourneysOpen(true)
    setMobileFiltersOpen(false)
    const nextHash = `#universe/journey/${journeyId}`
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash
    }
  }
  const backToJourneyList = () => {
    setActiveJourneyId(null)
    controller.releaseOwnedSelection('journey', true)
    if (window.location.hash !== '#universe') {
      window.location.hash = '#universe'
    }
  }
  const activeJourney = getJourneyById(activeJourneyId)

  const selectedEntity = snapshot.selectedId
    ? controller.index.entitiesById.get(snapshot.selectedId) ?? null
    : null
  const selectedDeck = selectedEntity
    ? controller.index.decksById.get(selectedEntity.deckId) ?? null
    : null
  const selectedConnectionCount = selectedEntity
    ? getConnectionsForEntity(controller.index, selectedEntity.id).length
    : 0

  useEffect(() => {
    if (introCueVisible && (snapshot.selectedId || searchOpen || journeysOpen || threadOpen)) {
      dismissIntroCue()
    }
  }, [dismissIntroCue, introCueVisible, journeysOpen, searchOpen, snapshot.selectedId, threadOpen])

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-night text-starlight">
      <div ref={mountRef} className="absolute inset-0 z-0" />

      <UniverseNavigation
        visibleEntityCount={snapshot.visibleEntityCount}
        visibleEdgeCount={snapshot.visibleEdgeCount}
        onBack={onExit}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleJourneys={() => {
          if (journeysOpen) closeJourneys()
          else {
            if (threadOpen) closeThread()
            setJourneysOpen(true)
          }
        }}
        journeysOpen={journeysOpen}
        onToggleThread={() => {
          if (threadOpen) closeThread()
          else openThread(snapshot.selectedId)
        }}
        threadOpen={threadOpen}
        onToggleMobileFilters={() => setMobileFiltersOpen((prev) => !prev)}
        mobileFiltersOpen={mobileFiltersOpen}
      />

      <main className="pointer-events-none relative z-10 flex min-h-0 flex-1 flex-col justify-between p-4 sm:p-5">
        <div className="flex min-h-0 flex-1 items-start justify-between gap-4">
          <DeckFilterPanel
            decks={d2eDataset.decks}
            activeDeckIds={snapshot.activeDeckIds}
            hoveredDeckId={snapshot.hoveredDeckId}
            countsByDeck={countsByDeck}
            onToggleDeck={(id) => controller.toggleDeck(id)}
            onFocusDeck={(id) => {
              controller.focusDeck(id)
              setMobileFiltersOpen(false)
            }}
            onHoverDeck={(id) => controller.setHoveredDeck(id, 0, 0, false)}
            onShowAll={() => controller.showAllDecks()}
            onClearAll={() => controller.clearAllDecks()}
            mobileOpen={mobileFiltersOpen}
            onCloseMobile={() => setMobileFiltersOpen(false)}
          />

          {threadOpen ? (
            <div className="ml-auto">
              <PullAThreadDrawer
                open={threadOpen}
                initialStartId={threadStartId}
                onClose={closeThread}
                onPathChange={handlePathChange}
                onFocusEntity={(id) => controller.selectEntity(id, true, 'thread')}
                isInLiveGraph={(id) => controller.index.entitiesById.has(id)}
              />
            </div>
          ) : journeysOpen ? (
            <div className="ml-auto">
              <GuidedJourneyDrawer
                open={journeysOpen}
                activeJourney={activeJourney}
                onSelectJourney={openJourneyById}
                onBackToList={backToJourneyList}
                onClose={closeJourneys}
                onFocusEntity={(id) => controller.selectEntity(id, true, 'journey')}
                isInLiveGraph={(id) => controller.index.entitiesById.has(id)}
              />
            </div>
          ) : selectedEntity && selectedDeck && (
            <div className="ml-auto hidden sm:block">
              <SelectedEntityPanel
                entity={selectedEntity}
                deck={selectedDeck}
                connectionCount={selectedConnectionCount}
                onClose={() => controller.clearSelection()}
                onSelectEntity={(id) => controller.selectEntity(id, true, 'user')}
                onPullThread={(id) => openThread(id)}
                onHoverEdge={(id) => controller.setHoveredEdge(id)}
                onFollowConnection={() => controller.markConnectionFollowed()}
              />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3">
          {snapshot.ready && !journeysOpen && !threadOpen && !selectedEntity && (
            <FirstEntryCue visible={introCueVisible} onDismiss={dismissIntroCue} />
          )}
          <ContextualDiscoveryHint
            visible={snapshot.ready && !introCueVisible && !hintsDismissed && !searchOpen && !journeysOpen && !threadOpen}
            flags={snapshot.discoveryFlags}
            hasSelectedEntity={Boolean(selectedEntity)}
            onDismiss={() => setHintsDismissed(true)}
          />
          {selectedEntity && selectedDeck && (
            <div className="sm:hidden">
              <SelectedEntityPanel
                entity={selectedEntity}
                deck={selectedDeck}
                connectionCount={selectedConnectionCount}
                onClose={() => controller.clearSelection()}
                onSelectEntity={(id) => controller.selectEntity(id, true, 'user')}
                onPullThread={(id) => openThread(id)}
                onHoverEdge={(id) => controller.setHoveredEdge(id)}
                onFollowConnection={() => controller.markConnectionFollowed()}
              />
            </div>
          )}
          {!journeysOpen && !threadOpen && (
            <UniverseControls
              onZoomIn={() => controller.zoomIn()}
              onZoomOut={() => controller.zoomOut()}
              onReset={() => controller.resetView()}
              fps={fps}
            />
          )}
        </div>
      </main>

      {snapshot.hoverTooltip && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-30 border border-rule bg-night/94 px-3 py-1.5 backdrop-blur-md"
          style={{
            left: Math.min(snapshot.hoverTooltip.x + 14, window.innerWidth - 240),
            top: Math.max(76, snapshot.hoverTooltip.y - 16),
          }}
        >
          <p className="font-mono text-[10px] tracking-[.12em] uppercase" style={{ color: snapshot.hoverTooltip.deckColor }}>
            {snapshot.hoverTooltip.deckTitle}
          </p>
          <p className="text-sm font-medium text-starlight">{snapshot.hoverTooltip.title}</p>
        </div>
      )}

      {!snapshot.hoverTooltip && snapshot.deckHoverTooltip && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-30 border border-rule bg-night/92 px-3 py-1.5 backdrop-blur-md"
          style={{
            left: Math.min(snapshot.deckHoverTooltip.x + 14, window.innerWidth - 250),
            top: Math.max(76, snapshot.deckHoverTooltip.y - 16),
          }}
        >
          <p className="font-mono text-[10px] tracking-[.12em] uppercase tabular-nums" style={{ color: snapshot.deckHoverTooltip.color }}>
            Deck {snapshot.deckHoverTooltip.deckNumber} · {String(snapshot.deckHoverTooltip.entityCount).padStart(2, '0')} entities
          </p>
          <p className="text-xs font-medium text-starlight">{snapshot.deckHoverTooltip.title}</p>
        </div>
      )}

      {!snapshot.ready && !snapshot.error && <UniverseLoadingState />}

      {(snapshot.error || snapshot.contextLost) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-night/92 p-6">
          <div className="max-w-md border border-rule bg-panel p-6 text-center">
            <p className="font-mono text-xs tracking-[.18em] text-orbit uppercase">
              {snapshot.contextLost ? 'WebGL Context Lost' : 'Renderer Unavailable'}
            </p>
            <h2 className="mt-2 font-display text-3xl text-starlight">
              Unable to display the 3D graph
            </h2>
            <p className="mt-3 text-sm text-silver">
              {snapshot.error ?? 'Your browser paused the WebGL graphics context. Return to the atlas or reload to retry.'}
            </p>
            <button
              type="button"
              onClick={onExit}
              className="mt-5 inline-flex min-h-11 items-center gap-2 bg-[#c4b5fa] px-5 font-mono text-xs tracking-[.12em] text-[#18122b] uppercase hover:bg-[#e0d5ff]"
            >
              Return to Atlas
            </button>
          </div>
        </div>
      )}

      <UniverseSearch
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSearch={(q) => controller.search(q)}
        onSelect={(id) => controller.selectEntity(id, true)}
      />
    </div>
  )
}
