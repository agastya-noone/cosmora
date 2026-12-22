import * as THREE from 'three'
import { createSeededRandom } from '../core/seededRandom'
import type { Deck } from '../data/types'

export const COSMORA_BG_HEX = 0x060811

interface StarLayerOptions {
  count: number
  seed: number
  minRadius: number
  maxRadius: number
  minSize: number
  maxSize: number
  baseBrightness: number
  brightnessRange: number
  pointScale: number
  maxPointSize: number
  warmChance: number
  orbitChance: number
}

/**
 * Manages the primary THREE.Scene, THREE.PerspectiveCamera, multi-layer cosmic
 * starfield, subtle procedural atmospheric dome, and spatial anchor rings
 * representing the 8 thematic decks.
 */
export class UniverseScene {
  public readonly scene: THREE.Scene
  public readonly camera: THREE.PerspectiveCamera
  private readonly atmosphereDome: THREE.Mesh
  private readonly farStarfield: THREE.Points
  private readonly midStarfield: THREE.Points
  private readonly anchorGroup: THREE.Group
  public readonly deckHitGroup: THREE.Group
  private readonly anchorMeshes = new Map<string, THREE.LineLoop>()
  private readonly deckHitMeshes = new Map<string, THREE.Mesh>()
  private readonly starMaterials: THREE.ShaderMaterial[] = []
  private readonly disposables: Array<{ dispose: () => void }> = []

  constructor(width: number, height: number, decks: Deck[]) {
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(COSMORA_BG_HEX)
    // Restrained exponential fog enhances foreground-vs-background depth without washing out clusters.
    this.scene.fog = new THREE.FogExp2(COSMORA_BG_HEX, 0.0019)

    this.camera = new THREE.PerspectiveCamera(48, width / Math.max(1, height), 0.5, 900)
    this.camera.position.set(16, 26, 118)

    this.atmosphereDome = this.createAtmosphereDome()
    this.scene.add(this.atmosphereDome)

    // Two concentric shells create genuine 3D geometric parallax during orbit/zoom.
    this.farStarfield = this.createStarLayer({
      count: 1500,
      seed: 42019,
      minRadius: 250,
      maxRadius: 460,
      minSize: 0.75,
      maxSize: 1.75,
      baseBrightness: 0.16,
      brightnessRange: 0.36,
      pointScale: 165,
      maxPointSize: 2.6,
      warmChance: 0.06,
      orbitChance: 0.16,
    })
    this.midStarfield = this.createStarLayer({
      count: 900,
      seed: 78103,
      minRadius: 128,
      maxRadius: 245,
      minSize: 1.0,
      maxSize: 2.55,
      baseBrightness: 0.24,
      brightnessRange: 0.52,
      pointScale: 190,
      maxPointSize: 4.0,
      warmChance: 0.09,
      orbitChance: 0.22,
    })
    this.scene.add(this.farStarfield)
    this.scene.add(this.midStarfield)

    const { group, hitGroup } = this.createDeckAnchors(decks)
    this.anchorGroup = group
    this.deckHitGroup = hitGroup
    this.scene.add(this.anchorGroup)
    this.scene.add(this.deckHitGroup)
  }

  /**
   * Lightweight inverted sky-dome shader providing midnight-navy depth with a
   * restrained indigo/violet galactic band and minimal warm dust tint.
   * Zero textures, zero post-processing, zero per-frame allocations.
   */
  private createAtmosphereDome(): THREE.Mesh {
    const geometry = new THREE.SphereGeometry(520, 32, 24)
    const material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;

        float hashWave(vec3 p) {
          float n = sin(p.x * 2.1 + p.y * 1.3) * cos(p.z * 1.9 - p.x * 0.8);
          float m = sin(p.y * 3.7 - p.z * 2.4) * cos(p.x * 2.8 + p.z * 1.7);
          return 0.5 + 0.25 * n + 0.25 * m;
        }

        void main() {
          vec3 d = normalize(vDir);

          // Tilted galactic plane normal.
          vec3 planeNormal = normalize(vec3(0.28, 0.91, -0.30));
          float bandDist = abs(dot(d, planeNormal));
          float galacticBand = exp(-bandDist * bandDist * 8.5);

          // Broad, low-contrast atmospheric variation along the band.
          float cloudA = hashWave(d * 2.4);
          float cloudB = hashWave(d * 4.9 + vec3(1.7, -0.9, 2.3));
          float nebula = galacticBand * smoothstep(0.28, 0.92, cloudA * 0.65 + cloudB * 0.35);

          vec3 zenith = vec3(0.020, 0.027, 0.056);   // deep midnight navy
          vec3 horizon = vec3(0.036, 0.044, 0.088);  // subtle indigo horizon
          vec3 violetTint = vec3(0.115, 0.095, 0.215);
          vec3 blueTint = vec3(0.060, 0.105, 0.185);
          vec3 warmDust = vec3(0.155, 0.120, 0.075);

          float elev = abs(d.y);
          vec3 col = mix(horizon, zenith, smoothstep(0.0, 0.78, elev));

          // Soft violet/indigo nebula clouds restrained below graph brightness.
          col += violetTint * nebula * 0.30;
          col += blueTint * galacticBand * smoothstep(0.2, 0.85, cloudB) * 0.24;

          // Subtle warm core hint near one directional sector of the galactic plane.
          float coreMask = max(0.0, dot(d, normalize(vec3(-0.45, 0.08, -0.89))));
          col += warmDust * pow(coreMask, 6.0) * galacticBand * 0.16;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })

    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = 'cosmora-atmosphere-dome'
    mesh.renderOrder = -10
    mesh.raycast = () => {}
    this.disposables.push(geometry, material)
    return mesh
  }

  private createStarLayer(opts: StarLayerOptions): THREE.Points {
    const rng = createSeededRandom(opts.seed)
    const positions = new Float32Array(opts.count * 3)
    const colors = new Float32Array(opts.count * 3)
    const sizes = new Float32Array(opts.count)

    const cCool = new THREE.Color('#dbe3ff')
    const cOrbit = new THREE.Color('#b7a8f3')
    const cWarm = new THREE.Color('#e8d2b5')
    const tmp = new THREE.Color()

    for (let i = 0; i < opts.count; i++) {
      const r = opts.minRadius + rng() * (opts.maxRadius - opts.minRadius)
      const theta = rng() * Math.PI * 2
      const phi = Math.acos(2 * rng() - 1)
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.cos(phi)
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)

      const roll = rng()
      if (roll < 1 - opts.warmChance - opts.orbitChance) tmp.copy(cCool)
      else if (roll < 1 - opts.warmChance) tmp.copy(cOrbit)
      else tmp.copy(cWarm)

      const brightness = opts.baseBrightness + rng() * opts.brightnessRange
      colors[i * 3] = tmp.r * brightness
      colors[i * 3 + 1] = tmp.g * brightness
      colors[i * 3 + 2] = tmp.b * brightness

      const tSize = Math.pow(rng(), 2.2)
      sizes[i] = opts.minSize + tSize * (opts.maxSize - opts.minSize)
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uPointScale: { value: opts.pointScale },
        uMaxPointSize: { value: opts.maxPointSize },
        uTwinkleStrength: { value: 0.2 },
      },
      vertexShader: /* glsl */ `
        attribute float aSize;
        varying vec3 vColor;
        varying float vTwinkle;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uPointScale;
        uniform float uMaxPointSize;
        uniform float uTwinkleStrength;

        void main() {
          vColor = color;
          float wave = sin(uTime * 0.55 + position.x * 0.045 + position.y * 0.065);
          vTwinkle = 1.0 - uTwinkleStrength * 0.5 + (uTwinkleStrength * 0.5) * wave;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (uPointScale / max(1.0, -mvPosition.z));
          gl_PointSize = clamp(gl_PointSize, 0.75, uMaxPointSize);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vTwinkle;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float alpha = smoothstep(0.5, 0.04, dist) * vTwinkle * 0.88;
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    this.starMaterials.push(material)
    this.disposables.push(geometry, material)
    return new THREE.Points(geometry, material)
  }

  private createDeckAnchors(decks: Deck[]): { group: THREE.Group; hitGroup: THREE.Group } {
    const group = new THREE.Group()
    const hitGroup = new THREE.Group()
    hitGroup.name = 'cosmora-deck-hit-regions'
    const segments = 56
    const sharedDiscGeometry = new THREE.CircleGeometry(1, 24)
    const sharedHitMaterial = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    this.disposables.push(sharedDiscGeometry, sharedHitMaterial)

    for (const deck of decks) {
      const points: THREE.Vector3[] = []
      const rx = deck.cluster.spread.x * 0.94
      const rz = deck.cluster.spread.z * 0.94
      for (let i = 0; i < segments; i++) {
        const angle = (i / segments) * Math.PI * 2
        points.push(new THREE.Vector3(Math.cos(angle) * rx, 0, Math.sin(angle) * rz))
      }

      const geometry = new THREE.BufferGeometry().setFromPoints(points)
      const material = new THREE.LineBasicMaterial({
        color: new THREE.Color(deck.color),
        transparent: true,
        opacity: 0.16,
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

      // Invisible raycast plane aligned with the deck ring for spatial deck discovery.
      const hitDisc = new THREE.Mesh(sharedDiscGeometry, sharedHitMaterial)
      hitDisc.position.copy(ring.position)
      hitDisc.rotation.set(-Math.PI * 0.5 + Math.PI * 0.08, deck.cluster.tilt ?? 0, 0)
      hitDisc.scale.set(rx, rz, 1)
      hitDisc.userData.deckId = deck.id
      this.deckHitMeshes.set(deck.id, hitDisc)
      hitGroup.add(hitDisc)
    }

    return { group, hitGroup }
  }

  public setDeckVisibility(
    activeDeckIds: ReadonlySet<string>,
    hoveredDeckId: string | null = null,
  ): void {
    const hasHoveredDeck = Boolean(hoveredDeckId)
    for (const [deckId, ring] of this.anchorMeshes) {
      const material = ring.material as THREE.LineBasicMaterial
      const active = activeDeckIds.has(deckId)
      const hitDisc = this.deckHitMeshes.get(deckId)
      if (hitDisc) hitDisc.visible = active

      if (!active) {
        material.opacity = 0.025
      } else if (deckId === hoveredDeckId) {
        material.opacity = 0.62
      } else if (hasHoveredDeck) {
        material.opacity = 0.09
      } else {
        material.opacity = 0.16
      }
    }
  }

  public update(elapsedTime: number, reducedMotion = false): void {
    const twinkle = reducedMotion ? 0 : 0.2
    for (let i = 0; i < this.starMaterials.length; i++) {
      const mat = this.starMaterials[i]
      if (mat.uniforms?.uTwinkleStrength) {
        mat.uniforms.uTwinkleStrength.value = twinkle
      }
      if (mat.uniforms?.uTime && !reducedMotion) {
        mat.uniforms.uTime.value = elapsedTime
      }
    }
    if (!reducedMotion) {
      // Subtle differential rotation reinforces foreground-to-background depth.
      this.farStarfield.rotation.y = elapsedTime * 0.0014
      this.midStarfield.rotation.y = elapsedTime * 0.0036
    }
  }

  public setPixelRatio(dpr: number): void {
    for (let i = 0; i < this.starMaterials.length; i++) {
      const mat = this.starMaterials[i]
      if (mat.uniforms?.uPixelRatio) {
        mat.uniforms.uPixelRatio.value = dpr
      }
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
