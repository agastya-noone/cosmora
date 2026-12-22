import * as THREE from 'three'
import type { GraphIndex, NodeLayout } from '../core/types'

export interface NodeVisualState {
  visibleEntityIds: ReadonlySet<string>
  hoveredId: string | null
  selectedId: string | null
  highlightedIds: ReadonlySet<string>
  hoveredDeckId?: string | null
}

const DIM_COLOR = new THREE.Color('#1d2136')
const SELECTED_TINT = new THREE.Color('#f1eef8')
const HOVER_TINT = new THREE.Color('#e0d5ff')
const TEMP_COLOR = new THREE.Color()
const TEMP_HALO_COLOR = new THREE.Color()
const TEMP_POS = new THREE.Vector3()
const TEMP_SCALE = new THREE.Vector3()
const TEMP_QUAT = new THREE.Quaternion()
const TEMP_MATRIX = new THREE.Matrix4()

/**
 * Renders all cosmic entity nodes using GPU instancing (one InstancedMesh for
 * crisp cores, one InstancedMesh for restrained luminous halos).
 * Supports 1,000+ nodes in two draw calls with zero per-frame allocation.
 */
export class NodeRenderer {
  public readonly coreMesh: THREE.InstancedMesh
  public readonly haloMesh: THREE.InstancedMesh
  public readonly entityIds: string[]
  public readonly indexById = new Map<string, number>()

  private readonly basePositions: THREE.Vector3[] = []
  private readonly baseRadii: number[] = []
  private readonly baseColors: THREE.Color[] = []
  private readonly deckIds: string[] = []
  private readonly currentScales: Float32Array
  private readonly targetScales: Float32Array
  private readonly coreGeometry: THREE.SphereGeometry
  private readonly coreMaterial: THREE.MeshBasicMaterial
  private readonly haloGeometry: THREE.SphereGeometry
  private readonly haloMaterial: THREE.MeshBasicMaterial
  private dirtyScales = false

  constructor(index: GraphIndex, layouts: Map<string, NodeLayout>) {
    this.entityIds = [...index.entityIds]
    const count = this.entityIds.length
    this.currentScales = new Float32Array(count)
    this.targetScales = new Float32Array(count)

    this.coreGeometry = new THREE.SphereGeometry(1, 20, 16)
    this.coreMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false,
    })

    this.haloGeometry = new THREE.SphereGeometry(1, 16, 12)
    this.haloMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })

    this.coreMesh = new THREE.InstancedMesh(this.coreGeometry, this.coreMaterial, Math.max(1, count))
    this.coreMesh.name = 'cosmora-node-cores'
    this.coreMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)

    this.haloMesh = new THREE.InstancedMesh(this.haloGeometry, this.haloMaterial, Math.max(1, count))
    this.haloMesh.name = 'cosmora-node-halos'
    this.haloMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.haloMesh.raycast = () => {}

    for (let i = 0; i < count; i++) {
      const id = this.entityIds[i]
      const entity = index.entitiesById.get(id)
      const deck = entity ? index.decksById.get(entity.deckId) : undefined
      const layout = layouts.get(id)

      this.indexById.set(id, i)
      const pos = layout
        ? new THREE.Vector3(layout.position.x, layout.position.y, layout.position.z)
        : new THREE.Vector3()
      const radius = layout?.radius ?? 0.9
      const color = new THREE.Color(deck?.color ?? '#b7a8f3')

      this.basePositions.push(pos)
      this.baseRadii.push(radius)
      this.baseColors.push(color)
      this.deckIds.push(entity?.deckId ?? '')
      this.currentScales[i] = radius
      this.targetScales[i] = radius

      TEMP_SCALE.setScalar(radius)
      TEMP_MATRIX.compose(pos, TEMP_QUAT, TEMP_SCALE)
      this.coreMesh.setMatrixAt(i, TEMP_MATRIX)
      this.coreMesh.setColorAt(i, color)

      TEMP_SCALE.setScalar(radius * 2.1)
      TEMP_MATRIX.compose(pos, TEMP_QUAT, TEMP_SCALE)
      this.haloMesh.setMatrixAt(i, TEMP_MATRIX)
      this.haloMesh.setColorAt(i, color)
    }

    this.coreMesh.instanceMatrix.needsUpdate = true
    this.haloMesh.instanceMatrix.needsUpdate = true
    if (this.coreMesh.instanceColor) this.coreMesh.instanceColor.needsUpdate = true
    if (this.haloMesh.instanceColor) this.haloMesh.instanceColor.needsUpdate = true
    this.coreMesh.computeBoundingSphere()
  }

  public getEntityIdByInstance(instanceId: number | undefined): string | null {
    if (instanceId === undefined || instanceId < 0 || instanceId >= this.entityIds.length) {
      return null
    }
    return this.entityIds[instanceId] ?? null
  }

  public getWorldPosition(entityId: string, out = new THREE.Vector3()): THREE.Vector3 | null {
    const idx = this.indexById.get(entityId)
    if (idx === undefined) return null
    return out.copy(this.basePositions[idx])
  }

  public applyState(state: NodeVisualState): void {
    const { visibleEntityIds, hoveredId, selectedId, highlightedIds, hoveredDeckId } = state
    const hasFocus = Boolean(hoveredId || selectedId)
    const hasDeckHover = Boolean(hoveredDeckId) && !hasFocus

    for (let i = 0; i < this.entityIds.length; i++) {
      const id = this.entityIds[i]
      const visible = visibleEntityIds.has(id)
      const baseRadius = this.baseRadii[i]
      const baseColor = this.baseColors[i]

      if (!visible) {
        this.targetScales[i] = 0
        TEMP_COLOR.copy(DIM_COLOR)
        TEMP_HALO_COLOR.setRGB(0, 0, 0)
      } else if (id === selectedId) {
        this.targetScales[i] = baseRadius * 1.48
        TEMP_COLOR.copy(baseColor).lerp(SELECTED_TINT, 0.45)
        TEMP_HALO_COLOR.copy(baseColor).lerp(SELECTED_TINT, 0.5).multiplyScalar(1.35)
      } else if (id === hoveredId) {
        this.targetScales[i] = baseRadius * 1.38
        TEMP_COLOR.copy(baseColor).lerp(HOVER_TINT, 0.42)
        TEMP_HALO_COLOR.copy(baseColor).lerp(HOVER_TINT, 0.4).multiplyScalar(1.25)
      } else if (hasFocus && highlightedIds.has(id)) {
        this.targetScales[i] = baseRadius * 1.15
        TEMP_COLOR.copy(baseColor).lerp(SELECTED_TINT, 0.16)
        TEMP_HALO_COLOR.copy(baseColor).multiplyScalar(1.0)
      } else if (hasFocus) {
        this.targetScales[i] = baseRadius * 0.86
        TEMP_COLOR.copy(baseColor).lerp(DIM_COLOR, 0.72)
        TEMP_HALO_COLOR.copy(baseColor).multiplyScalar(0.14)
      } else if (hasDeckHover && this.deckIds[i] === hoveredDeckId) {
        this.targetScales[i] = baseRadius * 1.16
        TEMP_COLOR.copy(baseColor).lerp(SELECTED_TINT, 0.22)
        TEMP_HALO_COLOR.copy(baseColor).multiplyScalar(1.1)
      } else if (hasDeckHover) {
        this.targetScales[i] = baseRadius * 0.9
        TEMP_COLOR.copy(baseColor).lerp(DIM_COLOR, 0.55)
        TEMP_HALO_COLOR.copy(baseColor).multiplyScalar(0.22)
      } else {
        this.targetScales[i] = baseRadius
        TEMP_COLOR.copy(baseColor)
        TEMP_HALO_COLOR.copy(baseColor).multiplyScalar(0.65)
      }

      this.coreMesh.setColorAt(i, TEMP_COLOR)
      this.haloMesh.setColorAt(i, TEMP_HALO_COLOR)
    }

    if (this.coreMesh.instanceColor) this.coreMesh.instanceColor.needsUpdate = true
    if (this.haloMesh.instanceColor) this.haloMesh.instanceColor.needsUpdate = true
    this.dirtyScales = true
  }

  public update(dt: number, elapsedTime: number, selectedId: string | null, reducedMotion = false): void {
    const lerpAlpha = reducedMotion ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * 12)
    let needsMatrixUpdate = false

    for (let i = 0; i < this.entityIds.length; i++) {
      const target = this.targetScales[i]
      const current = this.currentScales[i]
      const diff = target - current
      const isSelected = this.entityIds[i] === selectedId

      if (this.dirtyScales || Math.abs(diff) > 0.002 || (isSelected && !reducedMotion)) {
        const next = Math.abs(diff) <= 0.002 || reducedMotion ? target : current + diff * lerpAlpha
        this.currentScales[i] = next
        needsMatrixUpdate = true

        TEMP_POS.copy(this.basePositions[i])
        TEMP_SCALE.setScalar(next)
        TEMP_MATRIX.compose(TEMP_POS, TEMP_QUAT, TEMP_SCALE)
        this.coreMesh.setMatrixAt(i, TEMP_MATRIX)

        const pulse = isSelected && !reducedMotion ? 1 + Math.sin(elapsedTime * 3.0) * 0.14 : 1
        const haloScale = next <= 0.001 ? 0 : next * 2.15 * pulse
        TEMP_SCALE.setScalar(haloScale)
        TEMP_MATRIX.compose(TEMP_POS, TEMP_QUAT, TEMP_SCALE)
        this.haloMesh.setMatrixAt(i, TEMP_MATRIX)
      }
    }

    if (needsMatrixUpdate) {
      this.coreMesh.instanceMatrix.needsUpdate = true
      this.haloMesh.instanceMatrix.needsUpdate = true
      this.dirtyScales = false
    }
  }

  public dispose(): void {
    this.coreGeometry.dispose()
    this.coreMaterial.dispose()
    this.haloGeometry.dispose()
    this.haloMaterial.dispose()
  }
}
