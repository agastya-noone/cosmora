import * as THREE from 'three'
import type { DeckBounds, GraphIndex, NodeLayout } from '../core/types'
import { CameraController } from './CameraController'
import { EdgeRenderer } from './EdgeRenderer'
import { NodeInteraction } from './NodeInteraction'
import { NodeRenderer } from './NodeRenderer'
import { UniverseScene } from './UniverseScene'

export interface UniverseRendererOptions {
  container: HTMLElement
  index: GraphIndex
  layouts: Map<string, NodeLayout>
  onHover: (entityId: string | null, clientX: number, clientY: number) => void
  onHoverDeck?: (deckId: string | null, clientX: number, clientY: number) => void
  onSelect: (entityId: string | null) => void
  onContextLost?: (lost: boolean) => void
  onFps?: (fps: number) => void
  onReady?: () => void
}

export interface RenderHighlightState {
  activeDeckIds: ReadonlySet<string>
  visibleEntityIds: ReadonlySet<string>
  visibleEdgeIds: ReadonlySet<string>
  hoveredId: string | null
  hoveredDeckId?: string | null
  hoveredEdgeId?: string | null
  selectedId: string | null
  highlightedIds: ReadonlySet<string>
  pathHighlightedIds?: ReadonlySet<string>
}

/**
 * Owns the single WebGLRenderer lifecycle, animation loop, ResizeObserver,
 * context loss handling, and full GPU resource disposal.
 */
export class UniverseRenderer {
  private readonly container: HTMLElement
  private readonly renderer: THREE.WebGLRenderer
  private readonly universeScene: UniverseScene
  private readonly nodeRenderer: NodeRenderer
  private readonly edgeRenderer: EdgeRenderer
  private readonly cameraController: CameraController
  private readonly interaction: NodeInteraction
  private readonly resizeObserver: ResizeObserver
  private readonly onContextLostCallback?: (lost: boolean) => void
  private readonly onFps?: (fps: number) => void

  private rafId = 0
  private lastTimestamp = 0
  private elapsedTime = 0
  private fpsFrames = 0
  private fpsElapsed = 0
  private selectedId: string | null = null
  private disposed = false
  private reducedMotionQuery: MediaQueryList | null = null
  private reducedMotion = false

  constructor(options: UniverseRendererOptions) {
    this.container = options.container
    this.onContextLostCallback = options.onContextLost
    this.onFps = options.onFps

    const width = Math.max(1, options.container.clientWidth)
    const height = Math.max(1, options.container.clientHeight)
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    })
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(width, height, false)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.domElement.style.width = '100%'
    this.renderer.domElement.style.height = '100%'
    this.renderer.domElement.style.display = 'block'
    this.renderer.domElement.style.cursor = 'grab'
    this.renderer.domElement.setAttribute('aria-label', 'Interactive 3D COSMORA constellation graph')

    // Ensure no duplicate canvases remain inside the mount container.
    while (this.container.firstChild) {
      this.container.removeChild(this.container.firstChild)
    }
    this.container.appendChild(this.renderer.domElement)

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost)
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored)

    const decks = Array.from(options.index.decksById.values())
    this.universeScene = new UniverseScene(width, height, decks)
    this.edgeRenderer = new EdgeRenderer(options.index, options.layouts)
    this.nodeRenderer = new NodeRenderer(options.index, options.layouts)

    this.universeScene.scene.add(this.edgeRenderer.lineSegments)
    this.universeScene.scene.add(this.nodeRenderer.haloMesh)
    this.universeScene.scene.add(this.nodeRenderer.coreMesh)

    this.cameraController = new CameraController(this.universeScene.camera, this.renderer.domElement)
    // Compute initial camera framing directly from real graph node bounds (including halo radii).
    let minX = Infinity, minY = Infinity, minZ = Infinity
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity
    for (const layout of options.layouts.values()) {
      const pad = layout.radius * 2.2
      minX = Math.min(minX, layout.position.x - pad)
      minY = Math.min(minY, layout.position.y - pad)
      minZ = Math.min(minZ, layout.position.z - pad)
      maxX = Math.max(maxX, layout.position.x + pad)
      maxY = Math.max(maxY, layout.position.y + pad)
      maxZ = Math.max(maxZ, layout.position.z + pad)
    }
    if (Number.isFinite(minX)) {
      const cx = (minX + maxX) * 0.5
      const cy = (minY + maxY) * 0.5
      const cz = (minZ + maxZ) * 0.5
      let maxR = 12
      for (const layout of options.layouts.values()) {
        const d = Math.hypot(layout.position.x - cx, layout.position.y - cy, layout.position.z - cz) + layout.radius * 2.2
        if (d > maxR) maxR = d
      }
      this.cameraController.configureDefaultFraming({ center: { x: cx, y: cy, z: cz }, radius: maxR }, width / height)
    }
    this.interaction = new NodeInteraction(
      this.renderer.domElement,
      this.universeScene.camera,
      this.nodeRenderer,
      {
        onHover: options.onHover,
        onHoverDeck: options.onHoverDeck,
        onSelect: options.onSelect,
      },
      this.universeScene.deckHitGroup,
    )

    this.resizeObserver = new ResizeObserver(() => this.handleResize())
    this.resizeObserver.observe(this.container)

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
      this.reducedMotion = this.reducedMotionQuery.matches
      this.reducedMotionQuery.addEventListener('change', this.handleReducedMotionChange)
    }

    this.lastTimestamp = performance.now()
    this.rafId = requestAnimationFrame(this.tick)
    options.onReady?.()
  }

  private readonly handleReducedMotionChange = (event: MediaQueryListEvent): void => {
    this.reducedMotion = event.matches
  }

  private readonly handleContextLost = (event: Event): void => {
    event.preventDefault()
    if (this.rafId) {
      cancelAnimationFrame(this.rafId)
      this.rafId = 0
    }
    this.onContextLostCallback?.(true)
  }

  private readonly handleContextRestored = (): void => {
    this.onContextLostCallback?.(false)
    if (!this.disposed && !this.rafId) {
      this.lastTimestamp = performance.now()
      this.rafId = requestAnimationFrame(this.tick)
    }
  }

  private handleResize(): void {
    if (this.disposed) return
    const width = Math.max(1, this.container.clientWidth)
    const height = Math.max(1, this.container.clientHeight)
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(width, height, false)
    this.universeScene.setPixelRatio(dpr)
    this.universeScene.resize(width, height)
  }

  public applyState(state: RenderHighlightState): void {
    this.selectedId = state.selectedId
    this.universeScene.setDeckVisibility(state.activeDeckIds, state.hoveredDeckId ?? null)
    this.interaction.setVisibleEntityIds(state.visibleEntityIds)
    this.interaction.setActiveDeckIds(state.activeDeckIds)
    this.nodeRenderer.applyState({
      visibleEntityIds: state.visibleEntityIds,
      hoveredId: state.hoveredId,
      selectedId: state.selectedId,
      highlightedIds: state.highlightedIds,
      hoveredDeckId: state.hoveredDeckId ?? null,
    })
    this.edgeRenderer.applyState({
      visibleEdgeIds: state.visibleEdgeIds,
      focusId: state.hoveredId ?? state.selectedId,
      pathHighlightedIds: state.pathHighlightedIds,
      hoveredEdgeId: state.hoveredEdgeId ?? null,
    })
  }

  public focusEntity(entityId: string): void {
    const pos = this.nodeRenderer.getWorldPosition(entityId)
    if (!pos) return
    this.cameraController.focusPosition({ x: pos.x, y: pos.y, z: pos.z }, 24)
  }

  public focusDeck(bounds: DeckBounds): void {
    this.cameraController.focusDeck(bounds)
  }

  public resetView(): void {
    this.cameraController.resetView()
  }

  public zoomIn(): void {
    this.cameraController.zoomBy(0.76)
  }

  public zoomOut(): void {
    this.cameraController.zoomBy(1.3)
  }

  private readonly tick = (timestamp: number): void => {
    if (this.disposed) return
    this.rafId = requestAnimationFrame(this.tick)

    const dt = Math.min(0.1, Math.max(0.001, (timestamp - this.lastTimestamp) * 0.001))
    this.lastTimestamp = timestamp
    this.elapsedTime += dt

    if (this.onFps) {
      this.fpsFrames++
      this.fpsElapsed += dt
      if (this.fpsElapsed >= 0.5) {
        this.onFps(Math.round(this.fpsFrames / this.fpsElapsed))
        this.fpsFrames = 0
        this.fpsElapsed = 0
      }
    }

    this.interaction.update()
    this.cameraController.update(dt)
    this.universeScene.update(this.elapsedTime, this.reducedMotion)
    this.nodeRenderer.update(dt, this.elapsedTime, this.selectedId, this.reducedMotion)
    this.renderer.render(this.universeScene.scene, this.universeScene.camera)
  }

  public dispose(): void {
    if (this.disposed) return
    this.disposed = true
    if (this.rafId) {
      cancelAnimationFrame(this.rafId)
      this.rafId = 0
    }
    this.resizeObserver.disconnect()
    this.reducedMotionQuery?.removeEventListener('change', this.handleReducedMotionChange)
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost)
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored)
    this.interaction.dispose()
    this.cameraController.dispose()
    this.nodeRenderer.dispose()
    this.edgeRenderer.dispose()
    this.universeScene.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
