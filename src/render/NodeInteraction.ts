import * as THREE from 'three'
import type { NodeRenderer } from './NodeRenderer'

export interface NodeInteractionCallbacks {
  onHover: (entityId: string | null, clientX: number, clientY: number) => void
  onSelect: (entityId: string | null) => void
}

const CLICK_MOVE_THRESHOLD_PX = 6

/**
 * Handles pointer-based Raycaster picking against the instanced node mesh.
 * Distinguishes orbit drags from clicks cleanly.
 */
export class NodeInteraction {
  private readonly raycaster = new THREE.Raycaster()
  private readonly pointer = new THREE.Vector2()
  private readonly domElement: HTMLElement
  private readonly camera: THREE.PerspectiveCamera
  private readonly nodeRenderer: NodeRenderer
  private readonly callbacks: NodeInteractionCallbacks
  private visibleEntityIds: ReadonlySet<string> = new Set()
  private hoveredId: string | null = null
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
  ) {
    this.domElement = domElement
    this.camera = camera
    this.nodeRenderer = nodeRenderer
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

  private pick(clientX: number, clientY: number): string | null {
    const rect = this.domElement.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null

    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1

    this.raycaster.setFromCamera(this.pointer, this.camera)
    const hits = this.raycaster.intersectObject(this.nodeRenderer.coreMesh, false)
    for (const hit of hits) {
      const entityId = this.nodeRenderer.getEntityIdByInstance(hit.instanceId)
      if (entityId && this.visibleEntityIds.has(entityId)) {
        return entityId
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

    const picked = this.pick(event.clientX, event.clientY)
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
  }

  /** Called once per animation frame so picking never thrashes on rapid mousemove. */
  public update(): void {
    if (!this.needsRaycast || !this.pointerInside) return
    this.needsRaycast = false

    const picked = this.pick(this.lastClientX, this.lastClientY)
    if (picked !== this.hoveredId) {
      this.hoveredId = picked
      this.domElement.style.cursor = picked ? 'pointer' : 'grab'
    }
    this.callbacks.onHover(picked, this.lastClientX, this.lastClientY)
  }

  public dispose(): void {
    this.domElement.removeEventListener('pointermove', this.handlePointerMove)
    this.domElement.removeEventListener('pointerdown', this.handlePointerDown)
    this.domElement.removeEventListener('pointerup', this.handlePointerUp)
    this.domElement.removeEventListener('pointerleave', this.handlePointerLeave)
  }
}
