import * as THREE from 'three'
import { createSeededRandom } from '../core/seededRandom'
import type { Deck } from '../data/types'

export const COSMORA_BG_HEX = 0x080a13

/**
 * Manages the primary THREE.Scene, THREE.PerspectiveCamera, cosmic starfield,
 * and subtle spatial anchor rings representing the 8 thematic decks.
 */
export class UniverseScene {
  public readonly scene: THREE.Scene
  public readonly camera: THREE.PerspectiveCamera
  private readonly starfield: THREE.Points
  private readonly anchorGroup: THREE.Group
  private readonly anchorMeshes = new Map<string, THREE.LineLoop>()
  private readonly disposables: Array<{ dispose: () => void }> = []

  constructor(width: number, height: number, decks: Deck[]) {
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(COSMORA_BG_HEX)
    this.scene.fog = new THREE.FogExp2(COSMORA_BG_HEX, 0.0028)

    this.camera = new THREE.PerspectiveCamera(48, width / Math.max(1, height), 0.5, 650)
    this.camera.position.set(16, 26, 118)

    this.starfield = this.createStarfield()
    this.scene.add(this.starfield)

    this.anchorGroup = this.createDeckAnchors(decks)
    this.scene.add(this.anchorGroup)
  }

  private createStarfield(): THREE.Points {
    const count = 1800
    const rng = createSeededRandom(42019)
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const sizes = new Float32Array(count)

    const cCool = new THREE.Color('#d9dfff')
    const cOrbit = new THREE.Color('#b7a8f3')
    const cWarm = new THREE.Color('#e8d5c0')
    const tmp = new THREE.Color()

    for (let i = 0; i < count; i++) {
      const r = 135 + rng() * 210
      const theta = rng() * Math.PI * 2
      const phi = Math.acos(2 * rng() - 1)
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.cos(phi)
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)

      const roll = rng()
      if (roll < 0.72) tmp.copy(cCool)
      else if (roll < 0.92) tmp.copy(cOrbit)
      else tmp.copy(cWarm)

      const brightness = 0.25 + rng() * 0.55
      colors[i * 3] = tmp.r * brightness
      colors[i * 3 + 1] = tmp.g * brightness
      colors[i * 3 + 2] = tmp.b * brightness

      sizes[i] = roll > 0.96 ? 2.6 : roll > 0.8 ? 1.6 : 1.0
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: /* glsl */ `
        attribute float aSize;
        varying vec3 vColor;
        varying float vTwinkle;
        uniform float uTime;
        uniform float uPixelRatio;

        void main() {
          vColor = color;
          vTwinkle = 0.78 + 0.22 * sin(uTime * 0.6 + position.x * 0.05 + position.y * 0.07);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (180.0 / max(1.0, -mvPosition.z));
          gl_PointSize = clamp(gl_PointSize, 0.75, 4.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vTwinkle;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float alpha = smoothstep(0.5, 0.05, dist) * vTwinkle * 0.85;
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    this.disposables.push(geometry, material)
    return new THREE.Points(geometry, material)
  }

  private createDeckAnchors(decks: Deck[]): THREE.Group {
    const group = new THREE.Group()
    const segments = 48

    for (const deck of decks) {
      const points: THREE.Vector3[] = []
      const rx = deck.cluster.spread.x * 0.92
      const rz = deck.cluster.spread.z * 0.92
      for (let i = 0; i < segments; i++) {
        const angle = (i / segments) * Math.PI * 2
        points.push(new THREE.Vector3(Math.cos(angle) * rx, 0, Math.sin(angle) * rz))
      }

      const geometry = new THREE.BufferGeometry().setFromPoints(points)
      const material = new THREE.LineBasicMaterial({
        color: new THREE.Color(deck.color),
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      })

      const ring = new THREE.LineLoop(geometry, material)
      ring.position.set(deck.cluster.center.x, deck.cluster.center.y, deck.cluster.center.z)
      ring.rotation.x = Math.PI * 0.08
      ring.rotation.y = deck.cluster.tilt ?? 0
      ring.userData.deckId = deck.id
      this.anchorMeshes.set(deck.id, ring)
      this.disposables.push(geometry, material)
      group.add(ring)
    }

    return group
  }

  public setDeckVisibility(activeDeckIds: ReadonlySet<string>): void {
    for (const [deckId, ring] of this.anchorMeshes) {
      const material = ring.material as THREE.LineBasicMaterial
      material.opacity = activeDeckIds.has(deckId) ? 0.14 : 0.025
    }
  }

  public update(elapsedTime: number): void {
    const mat = this.starfield.material as THREE.ShaderMaterial
    if (mat.uniforms?.uTime) {
      mat.uniforms.uTime.value = elapsedTime
    }
    this.starfield.rotation.y = elapsedTime * 0.004
  }

  public setPixelRatio(dpr: number): void {
    const mat = this.starfield.material as THREE.ShaderMaterial
    if (mat.uniforms?.uPixelRatio) {
      mat.uniforms.uPixelRatio.value = dpr
    }
  }

  public resize(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height)
    this.camera.updateProjectionMatrix()
  }

  public dispose(): void {
    for (const item of this.disposables) {
      item.dispose()
    }
  }
}
