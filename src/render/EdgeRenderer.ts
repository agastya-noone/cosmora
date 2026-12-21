import * as THREE from 'three'
import type { GraphIndex, NodeLayout } from '../core/types'

export interface EdgeVisualState {
  visibleEdgeIds: ReadonlySet<string>
  focusId: string | null
}

const INACTIVE_COLOR = new THREE.Color('#3b3960')
const CROSS_DECK_COLOR = new THREE.Color('#6a6298')
const ACTIVE_FALLBACK = new THREE.Color('#c4b5fa')
const DIM_COLOR = new THREE.Color('#141728')
const HIDDEN_COLOR = new THREE.Color('#080a13')
const TEMP_A = new THREE.Color()
const TEMP_B = new THREE.Color()

/**
 * Renders every graph edge in a single batched THREE.LineSegments draw call.
 * Reads actual Edge records and computed NodeLayout coordinates.
 */
export class EdgeRenderer {
  public readonly lineSegments: THREE.LineSegments
  private readonly geometry: THREE.BufferGeometry
  private readonly material: THREE.LineBasicMaterial
  private readonly colorArray: Float32Array
  private readonly edges: Array<{
    id: string
    source: string
    target: string
    sourceColor: THREE.Color
    targetColor: THREE.Color
    isCrossDeck: boolean
  }> = []

  constructor(index: GraphIndex, layouts: Map<string, NodeLayout>) {
    const positions: number[] = []
    const colors: number[] = []

    for (const edgeId of index.edgeIds) {
      const edge = index.edgesById.get(edgeId)
      if (!edge) continue
      const srcLayout = layouts.get(edge.source)
      const tgtLayout = layouts.get(edge.target)
      if (!srcLayout || !tgtLayout) continue

      const srcEntity = index.entitiesById.get(edge.source)
      const tgtEntity = index.entitiesById.get(edge.target)
      const srcDeck = srcEntity ? index.decksById.get(srcEntity.deckId) : undefined
      const tgtDeck = tgtEntity ? index.decksById.get(tgtEntity.deckId) : undefined

      positions.push(
        srcLayout.position.x,
        srcLayout.position.y,
        srcLayout.position.z,
        tgtLayout.position.x,
        tgtLayout.position.y,
        tgtLayout.position.z,
      )

      const isCrossDeck = srcEntity?.deckId !== tgtEntity?.deckId
      const base = isCrossDeck ? CROSS_DECK_COLOR : INACTIVE_COLOR
      colors.push(base.r, base.g, base.b, base.r, base.g, base.b)

      this.edges.push({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        sourceColor: new THREE.Color(srcDeck?.color ?? ACTIVE_FALLBACK.getHex()),
        targetColor: new THREE.Color(tgtDeck?.color ?? ACTIVE_FALLBACK.getHex()),
        isCrossDeck,
      })
    }

    this.geometry = new THREE.BufferGeometry()
    this.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    this.colorArray = new Float32Array(colors)
    const colorAttr = new THREE.BufferAttribute(this.colorArray, 3)
    colorAttr.setUsage(THREE.DynamicDrawUsage)
    this.geometry.setAttribute('color', colorAttr)

    this.material = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    this.lineSegments = new THREE.LineSegments(this.geometry, this.material)
    this.lineSegments.name = 'cosmora-edges'
    this.lineSegments.raycast = () => {}
  }

  public applyState(state: EdgeVisualState): void {
    const { visibleEdgeIds, focusId } = state
    const hasFocus = Boolean(focusId)

    for (let i = 0; i < this.edges.length; i++) {
      const edge = this.edges[i]
      const baseOffset = i * 6

      if (!visibleEdgeIds.has(edge.id)) {
        TEMP_A.copy(HIDDEN_COLOR)
        TEMP_B.copy(HIDDEN_COLOR)
      } else if (hasFocus && (edge.source === focusId || edge.target === focusId)) {
        TEMP_A.copy(edge.sourceColor).lerp(ACTIVE_FALLBACK, 0.35).multiplyScalar(1.35)
        TEMP_B.copy(edge.targetColor).lerp(ACTIVE_FALLBACK, 0.35).multiplyScalar(1.35)
      } else if (hasFocus) {
        TEMP_A.copy(DIM_COLOR)
        TEMP_B.copy(DIM_COLOR)
      } else if (edge.isCrossDeck) {
        TEMP_A.copy(edge.sourceColor).lerp(CROSS_DECK_COLOR, 0.55).multiplyScalar(0.55)
        TEMP_B.copy(edge.targetColor).lerp(CROSS_DECK_COLOR, 0.55).multiplyScalar(0.55)
      } else {
        TEMP_A.copy(edge.sourceColor).multiplyScalar(0.55)
        TEMP_B.copy(edge.targetColor).multiplyScalar(0.55)
      }

      this.colorArray[baseOffset] = TEMP_A.r
      this.colorArray[baseOffset + 1] = TEMP_A.g
      this.colorArray[baseOffset + 2] = TEMP_A.b
      this.colorArray[baseOffset + 3] = TEMP_B.r
      this.colorArray[baseOffset + 4] = TEMP_B.g
      this.colorArray[baseOffset + 5] = TEMP_B.b
    }

    const attr = this.geometry.getAttribute('color') as THREE.BufferAttribute
    attr.needsUpdate = true
  }

  public dispose(): void {
    this.geometry.dispose()
    this.material.dispose()
  }
}
