import * as THREE from 'three'
import { computeEdgeCurvePoints } from '../core/edgeCurves'
import { classifyRelationshipStatus, type RelationshipStatus } from '../core/semantics'
import type { GraphIndex, NodeLayout } from '../core/types'

export interface EdgeVisualState {
  visibleEdgeIds: ReadonlySet<string>
  focusId: string | null
  pathHighlightedIds?: ReadonlySet<string>
  hoveredEdgeId?: string | null
}

const CURVE_SEGMENTS = 10

const VERIFIED_COLOR = new THREE.Color('#86efac')
const PROPOSED_COLOR = new THREE.Color('#d4b483')
const ILLUSTRATIVE_COLOR = new THREE.Color('#a799e8')
const ACTIVE_FALLBACK = new THREE.Color('#e0d5ff')
const DIM_COLOR = new THREE.Color('#141728')
const HIDDEN_COLOR = new THREE.Color('#080a13')
const TEMP_A = new THREE.Color()
const TEMP_B = new THREE.Color()

/**
 * Renders every non-rejected graph edge as a smooth, deterministically curved
 * astronomical thread inside a single batched THREE.LineSegments draw call.
 *
 * Visually distinguishes `verified`, `proposed`, and `illustrative` edges and
 * composes cleanly with Pull a Thread path highlighting without altering status.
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
    status: RelationshipStatus
    isCrossDeck: boolean
    vertexOffset: number
    vertexCount: number
  }> = []

  constructor(index: GraphIndex, layouts: Map<string, NodeLayout>) {
    const positions: number[] = []
    const colors: number[] = []
    let cursorVertex = 0

    for (const edgeId of index.edgeIds) {
      const edge = index.edgesById.get(edgeId)
      if (!edge) continue
      const status = classifyRelationshipStatus(edge)
      // Rejected edges never enter normal 3D graph rendering.
      if (status === 'rejected') continue

      const srcLayout = layouts.get(edge.source)
      const tgtLayout = layouts.get(edge.target)
      if (!srcLayout || !tgtLayout) continue

      const srcEntity = index.entitiesById.get(edge.source)
      const tgtEntity = index.entitiesById.get(edge.target)
      const srcDeck = srcEntity ? index.decksById.get(srcEntity.deckId) : undefined
      const tgtDeck = tgtEntity ? index.decksById.get(tgtEntity.deckId) : undefined

      const curvePts = computeEdgeCurvePoints(
        edge.id,
        srcLayout.position,
        tgtLayout.position,
        CURVE_SEGMENTS,
      )

      const isCrossDeck = srcEntity?.deckId !== tgtEntity?.deckId
      const baseColor =
        status === 'verified'
          ? VERIFIED_COLOR
          : status === 'illustrative'
            ? ILLUSTRATIVE_COLOR
            : PROPOSED_COLOR

      const startOffset = cursorVertex
      for (let s = 0; s < curvePts.length - 1; s++) {
        const p0 = curvePts[s]
        const p1 = curvePts[s + 1]
        positions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z)
        colors.push(
          baseColor.r * 0.45,
          baseColor.g * 0.45,
          baseColor.b * 0.45,
          baseColor.r * 0.45,
          baseColor.g * 0.45,
          baseColor.b * 0.45,
        )
        cursorVertex += 2
      }

      this.edges.push({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        sourceColor: new THREE.Color(srcDeck?.color ?? ACTIVE_FALLBACK.getHex()),
        targetColor: new THREE.Color(tgtDeck?.color ?? ACTIVE_FALLBACK.getHex()),
        status,
        isCrossDeck,
        vertexOffset: startOffset,
        vertexCount: cursorVertex - startOffset,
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
    const { visibleEdgeIds, focusId, pathHighlightedIds, hoveredEdgeId } = state
    const hasPath = Boolean(pathHighlightedIds && pathHighlightedIds.size >= 2)
    const hasHoveredEdge = Boolean(hoveredEdgeId)
    const hasFocus = Boolean(focusId) || hasPath || hasHoveredEdge

    for (let i = 0; i < this.edges.length; i++) {
      const edge = this.edges[i]
      const isHoveredEdge = Boolean(hoveredEdgeId && edge.id === hoveredEdgeId)
      const onPath = Boolean(
        hasPath &&
          pathHighlightedIds?.has(edge.source) &&
          pathHighlightedIds?.has(edge.target),
      )
      const isFocused = Boolean(focusId && (edge.source === focusId || edge.target === focusId))

      const statusTint =
        edge.status === 'verified'
          ? VERIFIED_COLOR
          : edge.status === 'illustrative'
            ? ILLUSTRATIVE_COLOR
            : PROPOSED_COLOR

      if (!visibleEdgeIds.has(edge.id)) {
        TEMP_A.copy(HIDDEN_COLOR)
        TEMP_B.copy(HIDDEN_COLOR)
      } else if (isHoveredEdge) {
        TEMP_A.copy(statusTint).multiplyScalar(1.45)
        TEMP_B.copy(statusTint).multiplyScalar(1.45)
      } else if (onPath || (!hasHoveredEdge && isFocused)) {
        TEMP_A.copy(edge.sourceColor).lerp(statusTint, 0.45).multiplyScalar(1.3)
        TEMP_B.copy(edge.targetColor).lerp(statusTint, 0.45).multiplyScalar(1.3)
      } else if (hasHoveredEdge && isFocused) {
        TEMP_A.copy(edge.sourceColor).lerp(statusTint, 0.45).multiplyScalar(0.55)
        TEMP_B.copy(edge.targetColor).lerp(statusTint, 0.45).multiplyScalar(0.55)
      } else if (hasFocus) {
        TEMP_A.copy(DIM_COLOR)
        TEMP_B.copy(DIM_COLOR)
      } else if (edge.status === 'verified') {
        TEMP_A.copy(VERIFIED_COLOR).multiplyScalar(0.68)
        TEMP_B.copy(VERIFIED_COLOR).multiplyScalar(0.68)
      } else if (edge.status === 'illustrative') {
        TEMP_A.copy(edge.sourceColor).lerp(ILLUSTRATIVE_COLOR, 0.55).multiplyScalar(0.45)
        TEMP_B.copy(edge.targetColor).lerp(ILLUSTRATIVE_COLOR, 0.55).multiplyScalar(0.45)
      } else {
        TEMP_A.copy(PROPOSED_COLOR).multiplyScalar(edge.isCrossDeck ? 0.34 : 0.28)
        TEMP_B.copy(PROPOSED_COLOR).multiplyScalar(edge.isCrossDeck ? 0.34 : 0.28)
      }

      for (let v = 0; v < edge.vertexCount; v++) {
        const idx = (edge.vertexOffset + v) * 3
        const c = v % 2 === 0 ? TEMP_A : TEMP_B
        this.colorArray[idx] = c.r
        this.colorArray[idx + 1] = c.g
        this.colorArray[idx + 2] = c.b
      }
    }

    const attr = this.geometry.getAttribute('color') as THREE.BufferAttribute
    attr.needsUpdate = true
  }

  public dispose(): void {
    this.geometry.dispose()
    this.material.dispose()
  }
}
