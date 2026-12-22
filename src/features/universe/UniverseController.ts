import {
  buildGraphIndex,
  computeDeckBounds,
  filterGraphByDecks,
  fuzzySearchEntities,
  generateClusteredLayout,
  getNeighbors,
  validateGraphEdges,
} from '../../core'
import type { FilteredGraph, GraphIndex, NodeLayout, SearchMatch } from '../../core'
import type { UniverseDataset } from '../../data'
import { UniverseRenderer } from '../../render'

export interface HoverTooltip {
  entityId: string
  title: string
  deckTitle: string
  deckColor: string
  x: number
  y: number
}

export interface DeckHoverTooltip {
  deckId: string
  deckNumber: string
  title: string
  entityCount: number
  color: string
  x: number
  y: number
}

export interface DiscoveryFlags {
  exploredDeck: boolean
  selectedEntity: boolean
  followedConnection: boolean
}

export type SelectionOwner = 'none' | 'user' | 'journey' | 'thread'

export interface UniverseSnapshot {
  activeDeckIds: Set<string>
  selectedId: string | null
  selectionOwner: SelectionOwner
  hoveredId: string | null
  hoveredDeckId: string | null
  hoveredEdgeId: string | null
  hoverTooltip: HoverTooltip | null
  deckHoverTooltip: DeckHoverTooltip | null
  discoveryFlags: DiscoveryFlags
  pathHighlightedIds: string[]
  visibleEntityCount: number
  visibleEdgeCount: number
  totalEntityCount: number
  totalEdgeCount: number
  ready: boolean
  contextLost: boolean
  error: string | null
}

type Listener = (snapshot: UniverseSnapshot) => void

/**
 * Coordinates graph state, pure core-engine queries, and Three.js renderer
 * commands so React never runs graph algorithms or re-renders on every frame.
 */
export class UniverseController {
  public readonly dataset: UniverseDataset
  public readonly index: GraphIndex
  public readonly layouts: Map<string, NodeLayout>

  private renderer: UniverseRenderer | null = null
  private activeDeckIds: Set<string>
  private filtered: FilteredGraph
  private selectedId: string | null = null
  private selectionOwner: SelectionOwner = 'none'
  private pathHighlightedIds = new Set<string>()
  private hoveredId: string | null = null
  private hoveredDeckId: string | null = null
  private hoveredEdgeId: string | null = null
  private hoverTooltip: HoverTooltip | null = null
  private deckHoverTooltip: DeckHoverTooltip | null = null
  private discoveryFlags: DiscoveryFlags = {
    exploredDeck: false,
    selectedEntity: false,
    followedConnection: false,
  }
  private ready = false
  private contextLost = false
  private error: string | null = null
  private readonly listeners = new Set<Listener>()
  private readonly onFpsCallback?: (fps: number) => void

  constructor(dataset: UniverseDataset, onFps?: (fps: number) => void) {
    this.dataset = dataset
    this.onFpsCallback = onFps

    const validation = validateGraphEdges(dataset.cards, dataset.edges, dataset.decks)
    if (!validation.valid && import.meta.env.DEV) {
      console.warn('COSMORA graph validation issues:', validation)
    }

    this.index = buildGraphIndex(dataset.cards, dataset.edges, dataset.decks)
    this.layouts = generateClusteredLayout(this.index)
    this.activeDeckIds = new Set(dataset.decks.map((d) => d.id))
    this.filtered = filterGraphByDecks(this.index, this.activeDeckIds)
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  public getSnapshot(): UniverseSnapshot {
    return {
      activeDeckIds: new Set(this.activeDeckIds),
      selectedId: this.selectedId,
      selectionOwner: this.selectionOwner,
      hoveredId: this.hoveredId,
      hoveredDeckId: this.hoveredDeckId,
      hoveredEdgeId: this.hoveredEdgeId,
      hoverTooltip: this.hoverTooltip,
      deckHoverTooltip: this.deckHoverTooltip,
      discoveryFlags: { ...this.discoveryFlags },
      pathHighlightedIds: Array.from(this.pathHighlightedIds),
      visibleEntityCount: this.filtered.visibleEntityIds.size,
      visibleEdgeCount: this.filtered.visibleEdgeIds.size,
      totalEntityCount: this.index.entityIds.length,
      totalEdgeCount: this.index.edgeIds.length,
      ready: this.ready,
      contextLost: this.contextLost,
      error: this.error,
    }
  }

  private emit(): void {
    const snap = this.getSnapshot()
    for (const listener of this.listeners) {
      listener(snap)
    }
  }

  private syncRenderer(): void {
    if (!this.renderer) return
    const focusId = this.hoveredId ?? this.selectedId
    const highlightedIds = new Set<string>()
    for (const pid of this.pathHighlightedIds) {
      if (this.filtered.visibleEntityIds.has(pid)) {
        highlightedIds.add(pid)
      }
    }
    if (focusId) {
      highlightedIds.add(focusId)
      for (const neighbor of getNeighbors(this.index, focusId)) {
        if (this.filtered.visibleEntityIds.has(neighbor)) {
          highlightedIds.add(neighbor)
        }
      }
    }

    this.renderer.applyState({
      activeDeckIds: this.activeDeckIds,
      visibleEntityIds: this.filtered.visibleEntityIds,
      visibleEdgeIds: this.filtered.visibleEdgeIds,
      hoveredId: this.hoveredId,
      hoveredDeckId: this.hoveredDeckId,
      hoveredEdgeId: this.hoveredEdgeId,
      selectedId: this.selectedId,
      highlightedIds,
      pathHighlightedIds: this.pathHighlightedIds,
    })
  }

  public mount(container: HTMLElement): void {
    this.unmount()
    try {
      this.renderer = new UniverseRenderer({
        container,
        index: this.index,
        layouts: this.layouts,
        onHover: (entityId, x, y) => this.handleHover(entityId, x, y),
        onHoverDeck: (deckId, x, y) => this.setHoveredDeck(deckId, x, y, true),
        onSelect: (entityId) => this.selectEntity(entityId, true),
        onContextLost: (lost) => {
          this.contextLost = lost
          this.emit()
        },
        onFps: this.onFpsCallback,
        onReady: () => {
          this.ready = true
          this.error = null
          this.syncRenderer()
          this.emit()
        },
      })
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Unable to initialize WebGL renderer.'
      this.ready = false
      this.emit()
    }
  }

  public unmount(): void {
    if (this.renderer) {
      this.renderer.dispose()
      this.renderer = null
    }
    this.ready = false
  }

  private handleHover(entityId: string | null, x: number, y: number): void {
    const prevId = this.hoveredId
    this.hoveredId = entityId

    if (!entityId) {
      this.hoverTooltip = null
      if (prevId !== null) {
        this.syncRenderer()
        this.emit()
      }
      return
    }

    // Hovering a node supersedes deck hover emphasis without touching selection/camera.
    this.hoveredDeckId = null
    this.deckHoverTooltip = null

    const entity = this.index.entitiesById.get(entityId)
    const deck = entity ? this.index.decksById.get(entity.deckId) : undefined
    this.hoverTooltip =
      entity && deck
        ? {
            entityId,
            title: entity.title,
            deckTitle: deck.title,
            deckColor: deck.color,
            x,
            y,
          }
        : null

    if (prevId !== entityId) {
      this.syncRenderer()
    }
    this.emit()
  }

  /**
   * Highlights a deck ring and its member entities on hover/focus.
   * Strictly NEVER changes selectedId, selectionOwner, or camera position.
   */
  public setHoveredDeck(
    deckId: string | null,
    x = 0,
    y = 0,
    showTooltip = false,
  ): void {
    const validDeckId = deckId && this.activeDeckIds.has(deckId) ? deckId : null
    const prevId = this.hoveredDeckId
    this.hoveredDeckId = validDeckId

    if (!validDeckId) {
      const hadTooltip = this.deckHoverTooltip !== null
      this.deckHoverTooltip = null
      if (prevId !== null || hadTooltip) {
        this.syncRenderer()
        this.emit()
      }
      return
    }

    if (showTooltip) {
      const deck = this.index.decksById.get(validDeckId)
      this.deckHoverTooltip = deck
        ? {
            deckId: validDeckId,
            deckNumber: deck.number,
            title: deck.title,
            entityCount: this.index.entityIdsByDeck.get(validDeckId)?.length ?? 0,
            color: deck.color,
            x,
            y,
          }
        : null
    } else {
      this.deckHoverTooltip = null
    }

    if (prevId !== validDeckId) {
      this.syncRenderer()
    }
    this.emit()
  }

  /**
   * Highlights a specific non-rejected relationship thread on hover/focus
   * without changing its underlying scientific verification status.
   */
  public setHoveredEdge(edgeId: string | null): void {
    const validEdgeId = edgeId && this.index.edgesById.has(edgeId) ? edgeId : null
    if (this.hoveredEdgeId === validEdgeId) return
    this.hoveredEdgeId = validEdgeId
    this.syncRenderer()
    this.emit()
  }

  public markConnectionFollowed(): void {
    if (this.discoveryFlags.followedConnection) return
    this.discoveryFlags.followedConnection = true
    this.emit()
  }

  public selectEntity(
    entityId: string | null,
    focusCamera = true,
    owner: SelectionOwner = 'user',
  ): void {
    if (entityId) {
      const entity = this.index.entitiesById.get(entityId)
      if (!entity) {
        // Snapshot-only entity: never focus a non-existent node.
        // Clear any selection owned by this same flow and reset camera to neutral view.
        if (this.selectionOwner === owner) {
          this.selectedId = null
          this.selectionOwner = 'none'
          this.syncRenderer()
          if (focusCamera) {
            this.renderer?.resetView()
          }
          this.emit()
        }
        return
      }
      // Automatically reveal the entity's deck if it was filtered out (e.g. from search).
      if (!this.activeDeckIds.has(entity.deckId)) {
        this.activeDeckIds.add(entity.deckId)
        this.filtered = filterGraphByDecks(this.index, this.activeDeckIds)
      }
      this.selectedId = entityId
      this.selectionOwner = owner
      if (owner === 'user') {
        this.discoveryFlags.selectedEntity = true
      }
    } else {
      this.selectedId = null
      this.selectionOwner = 'none'
    }
    this.hoveredEdgeId = null

    this.syncRenderer()
    if (entityId && focusCamera) {
      this.renderer?.focusEntity(entityId)
    }
    this.emit()
  }

  /**
   * Releases selection and camera focus ONLY if currently owned by `owner`.
   * Fixes OB-002 (stale journey/thread selection) without wiping user exploration.
   */
  public releaseOwnedSelection(owner: SelectionOwner, resetCamera = true): void {
    let changed = false
    if (this.selectionOwner === owner) {
      this.selectedId = null
      this.selectionOwner = 'none'
      changed = true
    }
    if (owner === 'thread' && this.pathHighlightedIds.size > 0) {
      this.pathHighlightedIds.clear()
      changed = true
    }
    if (!changed) return
    this.syncRenderer()
    if (resetCamera) {
      this.renderer?.resetView()
    }
    this.emit()
  }

  /**
   * Highlights rendered nodes along a Pull a Thread path without creating fake nodes.
   */
  public setPathHighlight(entityIds: string[]): void {
    this.pathHighlightedIds = new Set(entityIds.filter((id) => this.index.entitiesById.has(id)))
    this.syncRenderer()
    this.emit()
  }

  public clearPathHighlight(): void {
    if (this.pathHighlightedIds.size === 0) return
    this.pathHighlightedIds.clear()
    this.syncRenderer()
    this.emit()
  }

  public clearSelection(): void {
    this.selectedId = null
    this.selectionOwner = 'none'
    this.hoveredEdgeId = null
    this.syncRenderer()
    this.emit()
  }

  public toggleDeck(deckId: string): void {
    this.discoveryFlags.exploredDeck = true
    if (this.activeDeckIds.has(deckId)) {
      this.activeDeckIds.delete(deckId)
      if (this.hoveredDeckId === deckId) {
        this.hoveredDeckId = null
        this.deckHoverTooltip = null
      }
    } else {
      this.activeDeckIds.add(deckId)
    }
    this.filtered = filterGraphByDecks(this.index, this.activeDeckIds)
    if (this.selectedId && !this.filtered.visibleEntityIds.has(this.selectedId)) {
      this.selectedId = null
      this.hoveredEdgeId = null
    }
    this.syncRenderer()
    this.emit()
  }

  public focusDeck(deckId: string): void {
    this.discoveryFlags.exploredDeck = true
    if (!this.activeDeckIds.has(deckId)) {
      this.activeDeckIds.add(deckId)
      this.filtered = filterGraphByDecks(this.index, this.activeDeckIds)
    }
    const deck = this.index.decksById.get(deckId)
    if (!deck) return
    const bounds = computeDeckBounds(deckId, this.layouts, deck.cluster.center)
    this.syncRenderer()
    this.renderer?.focusDeck(bounds)
    this.emit()
  }

  public showAllDecks(): void {
    this.activeDeckIds = new Set(this.dataset.decks.map((d) => d.id))
    this.filtered = filterGraphByDecks(this.index, this.activeDeckIds)
    this.syncRenderer()
    this.emit()
  }

  public clearAllDecks(): void {
    this.activeDeckIds = new Set()
    this.filtered = filterGraphByDecks(this.index, this.activeDeckIds)
    this.selectedId = null
    this.hoveredId = null
    this.hoveredDeckId = null
    this.hoveredEdgeId = null
    this.hoverTooltip = null
    this.deckHoverTooltip = null
    this.syncRenderer()
    this.emit()
  }

  public resetView(): void {
    this.selectedId = null
    this.hoveredId = null
    this.hoveredDeckId = null
    this.hoveredEdgeId = null
    this.hoverTooltip = null
    this.deckHoverTooltip = null
    this.syncRenderer()
    this.renderer?.resetView()
    this.emit()
  }

  public zoomIn(): void {
    this.renderer?.zoomIn()
  }

  public zoomOut(): void {
    this.renderer?.zoomOut()
  }

  public search(query: string): SearchMatch[] {
    return fuzzySearchEntities(this.index, query, 20)
  }
}
