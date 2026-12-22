import * as THREE from 'three'
import type { NodeRenderer } from './NodeRenderer'

export interface NodeInteractionCallbacks {
  onHover: (entityId: string | null, clientX: number, clientY: number) => void
  onHoverDeck?: (deckId: string | null, clientX: number, clientY: number) => void
  onSelect: (entityId: string | null) => void
}

const CLICK_MOVE_THRESHOLD_PX = 6

/**
 * Handles pointer-based Raycaster picking against the instanced node mesh and
 * subtle spatial deck hit regions. Distinguishes orbit drags from clicks cleanly.
 */
export class NodeInteraction {
  private readonly raycaster = new THREE.Raycaster()
  private readonly pointer = new THREE.Vector2()
  private readonly domElement: HTMLElement
  private readonly camera: THREE.PerspectiveCamera
  private readonly nodeRenderer: NodeRenderer
  private readonly deckHitGroup: THREE.Group | null
  private readonly callbacks: NodeInteractionCallbacks
  private visibleEntityIds: ReadonlySet<string> = new Set()
  private activeDeckIds: ReadonlySet<string> = new Set()
  private hoveredId: string | null = null
  private hoveredDeckId: string | null = null
  private downX = 0
  private downY = 0
  private pointerInside = false
  private lastClientX = 0
  private lastClientY = 0
  private needsRaycast = false

  constructor(
    domElement: HTMLElement,
    camera: THREE.PerspectiveCamera,
    nodeRenderer: NodeRenderer,
    callbacks: NodeInteractionCallbacks,
    deckHitGroup: THREE.Group | null = null,
  ) {
    this.domElement = domElement
    this.camera = camera
    this.nodeRenderer = nodeRenderer
    this.deckHitGroup = deckHitGroup
    this.callbacks = callbacks

    this.domElement.addEventListener('pointermove', this.handlePointerMove)
    this.domElement.addEventListener('pointerdown', this.handlePointerDown)
    this.domElement.addEventListener('pointerup', this.handlePointerUp)
    this.domElement.addEventListener('pointerleave', this.handlePointerLeave)
  }

  public setVisibleEntityIds(ids: ReadonlySet<string>): void {
    this.visibleEntityIds = ids
    if (this.hoveredId && !ids.has(this.hoveredId)) {
      this.hoveredId = null
      this.domElement.style.cursor = 'grab'
      this.callbacks.onHover(null, this.lastClientX, this.lastClientY)
    }
  }

  public setActiveDeckIds(ids: ReadonlySet<string>): void {
    this.activeDeckIds = ids
    if (this.hoveredDeckId && !ids.has(this.hoveredDeckId)) {
      this.hoveredDeckId = null
      this.callbacks.onHoverDeck?.(null, this.lastClientX, this.lastClientY)
    }
  }

  private setPointerNdc(clientX: number, clientY: number): boolean {
    const rect = this.domElement.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return false
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1
    this.raycaster.setFromCamera(this.pointer, this.camera)
    return true
  }

  private pickNode(clientX: number, clientY: number): string | null {
    if (!this.setPointerNdc(clientX, clientY)) return null
    const hits = this.raycaster.intersectObject(this.nodeRenderer.coreMesh, false)
    for (const hit of hits) {
      const entityId = this.nodeRenderer.getEntityIdByInstance(hit.instanceId)
      if (entityId && this.visibleEntityIds.has(entityId)) {
        return entityId
      }
    }
    return null
  }

  private pickDeck(): string | null {
    if (!this.deckHitGroup) return null
    const hits = this.raycaster.intersectObjects(this.deckHitGroup.children, false)
    for (const hit of hits) {
      const deckId = hit.object.userData?.deckId
      if (typeof deckId === 'string' && this.activeDeckIds.has(deckId)) {
        return deckId
      }
    }
    return null
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    this.pointerInside = true
    this.lastClientX = event.clientX
    this.lastClientY = event.clientY
    this.needsRaycast = true
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    this.downX = event.clientX
    this.downY = event.clientY
  }

  private readonly handlePointerUp = (event: PointerEvent): void => {
    const dx = event.clientX - this.downX
    const dy = event.clientY - this.downY
    if (Math.hypot(dx, dy) > CLICK_MOVE_THRESHOLD_PX) return

    const picked = this.pickNode(event.clientX, event.clientY)
    this.callbacks.onSelect(picked)
  }

  private readonly handlePointerLeave = (): void => {
    this.pointerInside = false
    this.needsRaycast = false
    if (this.hoveredId !== null) {
      this.hoveredId = null
      this.domElement.style.cursor = 'grab'
      this.callbacks.onHover(null, 0, 0)
    }
    if (this.hoveredDeckId !== null) {
      this.hoveredDeckId = null
      this.callbacks.onHoverDeck?.(null, 0, 0)
    }
  }

  /** Called once per animation frame so picking never thrashes on rapid mousemove. */
  public update(): void {
    if (!this.needsRaycast || !this.pointerInside) return
    this.needsRaycast = false

    const pickedNode = this.pickNode(this.lastClientX, this.lastClientY)
    // Nodes always take priority over underlying deck hit regions.
    const pickedDeck = pickedNode ? null : this.pickDeck()

    if (pickedNode !== this.hoveredId) {
      this.hoveredId = pickedNode
      this.domElement.style.cursor = pickedNode ? 'pointer' : 'grab'
    }
    if (pickedDeck !== this.hoveredDeckId) {
      this.hoveredDeckId = pickedDeck
    }

    this.callbacks.onHover(pickedNode, this.lastClientX, this.lastClientY)
    this.callbacks.onHoverDeck?.(pickedDeck, this.lastClientX, this.lastClientY)
  }

  public dispose(): void {
    this.domElement.removeEventListener('pointermove', this.handlePointerMove)
    this.domElement.removeEventListener('pointerdown', this.handlePointerDown)
    this.domElement.removeEventListener('pointerup', this.handlePointerUp)
    this.domElement.removeEventListener('pointerleave', this.handlePointerLeave)
  }
}
