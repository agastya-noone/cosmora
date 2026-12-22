import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { DeckBounds, Vec3 } from '../core/types'

interface CameraTransition {
  startPos: THREE.Vector3
  endPos: THREE.Vector3
  startTarget: THREE.Vector3
  endTarget: THREE.Vector3
  elapsed: number
  duration: number
}

export interface GraphFramingBounds {
  center: Vec3
  radius: number
  /** Extra horizontal offset (in world units) reserving space for the left deck panel on desktop. */
  leftSafeShift?: number
}

// Offset slightly leftward in target X and pulled back so all 60 nodes across
// all 8 deck clusters frame comfortably away from the left DeckFilterPanel.
const DEFAULT_CAMERA_POS = new THREE.Vector3(10, 32, 138)
const DEFAULT_TARGET = new THREE.Vector3(-10, 2, 2)

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

/**
 * Manages OrbitControls and smooth fly-to camera transitions without
 * competing animation loops. User pointer/wheel input immediately yields
 * control back to the user.
 */
export class CameraController {
  public readonly controls: OrbitControls
  private readonly camera: THREE.PerspectiveCamera
  private transition: CameraTransition | null = null
  private readonly onControlsStart: () => void

  constructor(camera: THREE.PerspectiveCamera, domElement: HTMLElement) {
    this.camera = camera
    this.controls = new OrbitControls(camera, domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.065
    this.controls.enablePan = true
    this.controls.minDistance = 8
    this.controls.maxDistance = 240
    this.controls.rotateSpeed = 0.65
    this.controls.zoomSpeed = 0.9
    this.controls.target.copy(DEFAULT_TARGET)
    this.camera.position.copy(DEFAULT_CAMERA_POS)
    this.controls.update()

    this.onControlsStart = () => {
      this.transition = null
    }
    this.controls.addEventListener('start', this.onControlsStart)
  }

  public focusPosition(position: Vec3, distance = 22, duration = 0.85): void {
    const target = new THREE.Vector3(position.x, position.y, position.z)
    const dir = new THREE.Vector3().subVectors(this.camera.position, this.controls.target)
    if (dir.lengthSq() < 0.001) dir.set(0.25, 0.25, 1)
    dir.normalize()

    const endPos = target.clone().addScaledVector(dir, Math.max(this.controls.minDistance + 2, distance))
    this.startTransition(endPos, target, duration)
  }

  public focusDeck(bounds: DeckBounds, duration = 0.95): void {
    const target = new THREE.Vector3(bounds.center.x, bounds.center.y, bounds.center.z)
    const vFov = THREE.MathUtils.degToRad(this.camera.fov)
    const fittedDistance = (bounds.radius / Math.sin(vFov * 0.5)) * 1.15
    const distance = THREE.MathUtils.clamp(fittedDistance, 28, 175)

    const dir = new THREE.Vector3().subVectors(this.camera.position, this.controls.target)
    if (dir.lengthSq() < 0.001) dir.set(0.2, 0.25, 1)
    dir.normalize()

    const endPos = target.clone().addScaledVector(dir, distance)
    this.startTransition(endPos, target, duration)
  }

  private defaultCameraPos = DEFAULT_CAMERA_POS.clone()
  private defaultTarget = DEFAULT_TARGET.clone()

  public configureDefaultFraming(bounds: GraphFramingBounds, aspect: number): void {
    const vFov = THREE.MathUtils.degToRad(this.camera.fov)
    const hFov = 2 * Math.atan(Math.tan(vFov * 0.5) * Math.max(0.5, aspect))
    const distV = bounds.radius / Math.sin(vFov * 0.5)
    const distH = bounds.radius / Math.sin(hFov * 0.5)
    const distance = THREE.MathUtils.clamp(Math.max(distV, distH) * 1.12, 95, 220)

    // Shift camera target slightly left on desktop so the entire graph clears the left DeckFilterPanel.
    const leftShift = aspect >= 1.15 ? (bounds.leftSafeShift ?? bounds.radius * 0.24) : 0
    this.defaultTarget.set(bounds.center.x - leftShift, bounds.center.y, bounds.center.z)
    this.defaultCameraPos.set(
      this.defaultTarget.x + distance * 0.08,
      this.defaultTarget.y + distance * 0.22,
      this.defaultTarget.z + distance * 0.96,
    )
    this.transition = null
    this.camera.position.copy(this.defaultCameraPos)
    this.controls.target.copy(this.defaultTarget)
    this.controls.update()
  }

  public resetView(duration = 0.9): void {
    this.startTransition(this.defaultCameraPos.clone(), this.defaultTarget.clone(), duration)
  }

  public zoomBy(factor: number): void {
    this.transition = null
    const offset = new THREE.Vector3().subVectors(this.camera.position, this.controls.target)
    const nextLength = THREE.MathUtils.clamp(
      offset.length() * factor,
      this.controls.minDistance,
      this.controls.maxDistance,
    )
    offset.setLength(nextLength)
    this.camera.position.copy(this.controls.target).add(offset)
    this.controls.update()
  }

  private startTransition(endPos: THREE.Vector3, endTarget: THREE.Vector3, duration: number): void {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion || duration <= 0) {
      this.transition = null
      this.camera.position.copy(endPos)
      this.controls.target.copy(endTarget)
      this.controls.update()
      return
    }

    this.transition = {
      startPos: this.camera.position.clone(),
      endPos,
      startTarget: this.controls.target.clone(),
      endTarget,
      elapsed: 0,
      duration,
    }
  }

  public update(dt: number): void {
    if (this.transition) {
      this.transition.elapsed += dt
      const rawT = Math.min(1, this.transition.elapsed / this.transition.duration)
      const t = easeInOutCubic(rawT)
      this.camera.position.lerpVectors(this.transition.startPos, this.transition.endPos, t)
      this.controls.target.lerpVectors(this.transition.startTarget, this.transition.endTarget, t)
      if (rawT >= 1) {
        this.transition = null
      }
    }
    this.controls.update()
  }

  public dispose(): void {
    this.controls.removeEventListener('start', this.onControlsStart)
    this.controls.dispose()
  }
}
