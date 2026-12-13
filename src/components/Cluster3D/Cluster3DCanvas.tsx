import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { subscribeDomainEvents } from '@/simulation/event-bus/eventBus'
import {
  RELATION_EDGE_STYLES,
  type Cluster3DNode,
  type Cluster3DSceneGraph,
  type ComponentShapeKind,
} from './sceneGraphBuilder'
import type { CameraTarget, TeachingAnimationSpec } from '@/teaching/types'

export interface Cluster3DCanvasProps {
  graph: Cluster3DSceneGraph
  opacity: number
  highlightComponents: string[]
  selectedNodeId: string | null
  cameraTarget: CameraTarget | null
  autoTour: boolean
  activeAnimation: TeachingAnimationSpec | null
  darkMode: boolean
  showLabels?: boolean
  onSelectNode?: (node: Cluster3DNode) => void
  onWebGLUnavailable?: () => void
  heightClassName?: string
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')
    return Boolean(gl)
  } catch {
    return false
  }
}

function createProceduralGeometry(kind: ComponentShapeKind): THREE.BufferGeometry {
  switch (kind) {
    case 'api-server':
      return new THREE.OctahedronGeometry(1.05, 0)
    case 'etcd':
      return new THREE.CylinderGeometry(0.85, 0.85, 1.5, 6)
    case 'scheduler':
      return new THREE.ConeGeometry(0.9, 1.5, 5)
    case 'controller-manager':
      return new THREE.TorusKnotGeometry(0.62, 0.2, 48, 8)
    case 'worker-node':
      return new THREE.BoxGeometry(5.6, 0.55, 4.4)
    case 'kubelet':
      return new THREE.BoxGeometry(0.75, 0.75, 0.75)
    case 'kube-proxy':
      return new THREE.OctahedronGeometry(0.55, 0)
    case 'container-runtime':
      return new THREE.CylinderGeometry(0.55, 0.65, 0.55, 8)
    case 'namespace':
      return new THREE.BoxGeometry(2.4, 0.9, 1.2)
    case 'pod':
      return new THREE.CapsuleGeometry(0.42, 0.52, 6, 12)
    case 'container':
      return new THREE.BoxGeometry(0.24, 0.24, 0.24)
    case 'deployment':
      return new THREE.BoxGeometry(1.35, 1.15, 1.15)
    case 'replicaset':
      return new THREE.BoxGeometry(1.1, 0.85, 1.0)
    case 'statefulset':
      return new THREE.CylinderGeometry(0.65, 0.65, 1.35, 4)
    case 'daemonset':
      return new THREE.TorusGeometry(0.68, 0.22, 10, 24)
    case 'service':
      return new THREE.OctahedronGeometry(0.85, 0)
    case 'endpoints':
      return new THREE.DodecahedronGeometry(0.55, 0)
    case 'ingress':
      return new THREE.TorusGeometry(0.8, 0.24, 10, 20, Math.PI)
    case 'configmap':
      return new THREE.BoxGeometry(1.2, 0.55, 0.9)
    case 'secret':
      return new THREE.CylinderGeometry(0.6, 0.6, 1.1, 3)
    case 'pvc':
      return new THREE.CylinderGeometry(0.65, 0.65, 0.9, 12)
    case 'pv':
      return new THREE.CylinderGeometry(0.85, 0.85, 1.1, 16)
    case 'job':
      return new THREE.IcosahedronGeometry(0.7, 0)
    case 'cronjob':
      return new THREE.TorusGeometry(0.65, 0.2, 8, 20)
    case 'hpa':
      return new THREE.ConeGeometry(0.75, 1.3, 4)
  }
}

function makeSpriteLabel(
  text: string,
  sublabel: string,
  darkMode: boolean,
  highlighted: boolean
): THREE.Sprite {
  const canvas = document.createElement('canvas')
  canvas.width = 300
  canvas.height = 80
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = highlighted
      ? darkMode
        ? 'rgba(14, 116, 144, 0.94)'
        : 'rgba(240, 249, 255, 0.96)'
      : darkMode
        ? 'rgba(15, 23, 42, 0.82)'
        : 'rgba(255, 255, 255, 0.88)'
    ctx.strokeStyle = highlighted
      ? '#0ea5e9'
      : darkMode
        ? 'rgba(148, 163, 184, 0.4)'
        : 'rgba(100, 116, 139, 0.35)'
    ctx.lineWidth = highlighted ? 4 : 2
    ctx.beginPath()
    ctx.roundRect(4, 4, 292, 72, 14)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = highlighted
      ? darkMode
        ? '#ffffff'
        : '#0369a1'
      : darkMode
        ? '#f1f5f9'
        : '#0f172a'
    ctx.font = 'bold 24px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(text.slice(0, 22), 150, 35)

    ctx.fillStyle = highlighted
      ? darkMode
        ? '#e0f2fe'
        : '#0284c7'
      : darkMode
        ? '#94a3b8'
        : '#475569'
    ctx.font = '16px sans-serif'
    ctx.fillText(sublabel.slice(0, 26), 150, 61)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity: highlighted ? 1 : 0.85,
    depthTest: !highlighted,
    depthWrite: false,
  })
  const sprite = new THREE.Sprite(material)
  sprite.scale.set(2.1, 0.56, 1)
  sprite.renderOrder = highlighted ? 20 : 2
  return sprite
}

function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh ||
      obj instanceof THREE.Line ||
      obj instanceof THREE.InstancedMesh
    ) {
      obj.geometry?.dispose()
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
      mats.forEach((mat) => {
        if (!mat) return
        if ('map' in mat && mat.map instanceof THREE.Texture) mat.map.dispose()
        mat.dispose()
      })
    } else if (obj instanceof THREE.Sprite) {
      obj.material.map?.dispose()
      obj.material.dispose()
    }
  })
}

export default function Cluster3DCanvas({
  graph,
  opacity,
  highlightComponents,
  selectedNodeId,
  cameraTarget,
  autoTour,
  activeAnimation,
  darkMode,
  showLabels = true,
  onSelectNode,
  onWebGLUnavailable,
  heightClassName = 'h-[480px]',
}: Cluster3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [webglReady, setWebglReady] = useState<boolean>(() => detectWebGLSupport())
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null)
  const [liveEventBanner, setLiveEventBanner] = useState<string | null>(null)
  const [spotlightActive, setSpotlightActive] = useState(false)

  // Mutable refs for animation loop without recreating WebGL context
  const sceneRef = useRef<THREE.Scene | null>(null)
  const dynamicGroupRef = useRef<THREE.Group | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const clickableMeshesRef = useRef<Array<{ mesh: THREE.Object3D; node: Cluster3DNode }>>(
    []
  )
  const pulseMeshesRef = useRef<
    Array<{
      mesh: THREE.Mesh
      baseScale: number
      baseY: number
      speed: number
      highlighted: boolean
    }>
  >([])
  const shockwaveRingsRef = useRef<
    Array<{ mesh: THREE.Mesh; phase: number; speed: number }>
  >([])
  const labelSpritesRef = useRef<Array<{ sprite: THREE.Sprite; highlighted: boolean }>>(
    []
  )
  const particleMetaRef = useRef<{
    mesh: THREE.InstancedMesh | null
    tracks: Array<{
      from: THREE.Vector3
      to: THREE.Vector3
      phase: number
      speed: number
      highlighted: boolean
    }>
  }>({ mesh: null, tracks: [] })
  const desiredCameraPosRef = useRef<THREE.Vector3 | null>(null)
  const desiredLookAtRef = useRef<THREE.Vector3 | null>(null)
  const autoTourRef = useRef(autoTour)
  const onSelectRef = useRef(onSelectNode)
  const eventBurstUntilRef = useRef<number>(0)
  const spotlightTimerRef = useRef<number | null>(null)

  const effectiveTargetIds = useMemo(() => {
    const merged = new Set<string>()
    for (const id of highlightComponents) {
      if (id) merged.add(id.toLowerCase())
    }
    if (activeAnimation?.sourceComponent) {
      merged.add(activeAnimation.sourceComponent.toLowerCase())
    }
    if (activeAnimation?.targetComponent) {
      merged.add(activeAnimation.targetComponent.toLowerCase())
    }
    if (activeAnimation?.targetComponents) {
      for (const id of activeAnimation.targetComponents) {
        if (id) merged.add(id.toLowerCase())
      }
    }
    return merged
  }, [highlightComponents, activeAnimation])

  const matchedTargetNodes = useMemo(
    () =>
      graph.nodes.filter(
        (node) =>
          node.id === selectedNodeId ||
          effectiveTargetIds.has(node.componentId.toLowerCase()) ||
          effectiveTargetIds.has(node.id.toLowerCase()) ||
          effectiveTargetIds.has(node.label.toLowerCase())
      ),
    [graph.nodes, selectedNodeId, effectiveTargetIds]
  )

  const focusCameraOnTargets = useCallback((nodes: Cluster3DNode[]) => {
    if (nodes.length === 0) return
    const box = new THREE.Box3()
    for (const node of nodes) {
      box.expandByPoint(new THREE.Vector3(...node.position))
    }
    const center = new THREE.Vector3()
    box.getCenter(center)
    const size = new THREE.Vector3()
    box.getSize(size)
    const spread = Math.max(size.x, size.y, size.z, 3.2)
    const dist = Math.min(Math.max(spread * 1.65 + 7.5, 11.5), 28)

    desiredLookAtRef.current = center
    desiredCameraPosRef.current = new THREE.Vector3(
      center.x + dist * 0.22,
      center.y + dist * 0.36,
      center.z + dist * 0.92
    )
  }, [])

  const triggerSpotlightBurst = useCallback(
    (durationMs = 4500) => {
      eventBurstUntilRef.current = performance.now() + durationMs
      setSpotlightActive(true)
      focusCameraOnTargets(matchedTargetNodes)
      if (spotlightTimerRef.current !== null) {
        window.clearTimeout(spotlightTimerRef.current)
      }
      spotlightTimerRef.current = window.setTimeout(() => {
        setSpotlightActive(false)
        spotlightTimerRef.current = null
      }, durationMs)
    },
    [focusCameraOnTargets, matchedTargetNodes]
  )

  useEffect(() => {
    return () => {
      if (spotlightTimerRef.current !== null) {
        window.clearTimeout(spotlightTimerRef.current)
      }
    }
  }, [])

  // Auto-trigger spotlight + camera framing whenever a new teaching animation fires
  useEffect(() => {
    if (!activeAnimation) return
    eventBurstUntilRef.current = performance.now() + 4200
    focusCameraOnTargets(matchedTargetNodes)
    queueMicrotask(() => setSpotlightActive(true))
    if (spotlightTimerRef.current !== null) {
      window.clearTimeout(spotlightTimerRef.current)
    }
    spotlightTimerRef.current = window.setTimeout(() => {
      setSpotlightActive(false)
      spotlightTimerRef.current = null
    }, 4200)
  }, [activeAnimation, focusCameraOnTargets, matchedTargetNodes])

  useEffect(() => {
    autoTourRef.current = autoTour
  }, [autoTour])

  useEffect(() => {
    onSelectRef.current = onSelectNode
  }, [onSelectNode])

  useEffect(() => {
    if (!cameraTarget) return
    desiredCameraPosRef.current = new THREE.Vector3(...cameraTarget.position)
    desiredLookAtRef.current = new THREE.Vector3(...cameraTarget.lookAt)
  }, [cameraTarget])

  // Subscribe to real Kubernetes domain events to trigger burst animations (create/delete/schedule/scale/self-heal/rollout)
  useEffect(() => {
    return subscribeDomainEvents((event) => {
      eventBurstUntilRef.current = performance.now() + 3600
      setSpotlightActive(true)
      setLiveEventBanner(`实时驱动：${event.type}`)
      if (spotlightTimerRef.current !== null) {
        window.clearTimeout(spotlightTimerRef.current)
      }
      spotlightTimerRef.current = window.setTimeout(() => {
        setSpotlightActive(false)
        spotlightTimerRef.current = null
      }, 3600)
      window.setTimeout(() => {
        setLiveEventBanner((prev) => (prev === `实时驱动：${event.type}` ? null : prev))
      }, 3600)
    })
  }, [])

  // Notify parent if WebGL is unsupported
  useEffect(() => {
    if (!webglReady) {
      onWebGLUnavailable?.()
    }
  }, [webglReady, onWebGLUnavailable])

  // 1. Initialize Three.js WebGL context once
  useEffect(() => {
    if (!webglReady) return
    const container = containerRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      })
    } catch {
      queueMicrotask(() => setWebglReady(false))
      return
    }

    const width = Math.max(container.clientWidth, 320)
    const height = Math.max(container.clientHeight, 260)
    // Performance safeguard: clamp device pixel ratio <= 2
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(darkMode ? '#090f1f' : '#eef4fb')
    sceneRef.current = scene

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 220)
    camera.position.set(0, 12.5, 25.5)
    cameraRef.current = camera

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.07
    controls.maxDistance = 65
    controls.minDistance = 5
    controls.target.set(0, 4.2, 0.5)
    controls.update()
    controlsRef.current = controls

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, darkMode ? 0.72 : 0.92)
    scene.add(ambient)

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.0)
    dirLight.position.set(14, 24, 18)
    scene.add(dirLight)

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.35)
    fillLight.position.set(-14, 10, -12)
    scene.add(fillLight)

    // Reference ground grid
    const grid = new THREE.GridHelper(
      34,
      24,
      darkMode ? 0x1e3a5f : 0x94a3b8,
      darkMode ? 0x0f172a : 0xcbd5e1
    )
    grid.position.y = -4.2
    scene.add(grid)

    const dynamicGroup = new THREE.Group()
    scene.add(dynamicGroup)
    dynamicGroupRef.current = dynamicGroup

    // Raycaster for hover + click selection
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()

    const pickHit = (clientX: number, clientY: number): Cluster3DNode | null => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const objects = clickableMeshesRef.current.map((entry) => entry.mesh)
      const hits = raycaster.intersectObjects(objects, false)
      if (hits.length === 0) return null
      const found = clickableMeshesRef.current.find(
        (entry) => entry.mesh === hits[0].object
      )
      return found?.node ?? null
    }

    const handleClick = (event: MouseEvent) => {
      const hit = pickHit(event.clientX, event.clientY)
      if (hit) {
        onSelectRef.current?.(hit)
      }
    }

    const handlePointerMove = (event: PointerEvent) => {
      const hit = pickHit(event.clientX, event.clientY)
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab'
      setHoveredLabel(hit ? `${hit.label} (${hit.sublabel})` : null)
    }

    renderer.domElement.addEventListener('click', handleClick)
    renderer.domElement.addEventListener('pointermove', handlePointerMove)

    const syncRendererSize = () => {
      const w = Math.max(container.clientWidth, 240)
      const h = Math.max(container.clientHeight, 200)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    }

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(syncRendererSize)
        : undefined
    resizeObserver?.observe(container)
    window.addEventListener('resize', syncRendererSize)
    document.addEventListener('fullscreenchange', syncRendererSize)

    const dummy = new THREE.Object3D()
    let rafId = 0
    const startTime = performance.now()

    const animate = () => {
      rafId = window.requestAnimationFrame(animate)
      const now = performance.now()
      const elapsed = (now - startTime) / 1000
      const burstActive = now < eventBurstUntilRef.current

      // Smooth camera transition toward target
      if (desiredCameraPosRef.current && desiredLookAtRef.current) {
        camera.position.lerp(desiredCameraPosRef.current, 0.08)
        controls.target.lerp(desiredLookAtRef.current, 0.08)
        if (camera.position.distanceTo(desiredCameraPosRef.current) < 0.2) {
          desiredCameraPosRef.current = null
          desiredLookAtRef.current = null
        }
      } else if (autoTourRef.current) {
        const radius = 24
        camera.position.x = Math.sin(elapsed * 0.22) * radius
        camera.position.z = Math.cos(elapsed * 0.22) * radius
        camera.position.y = 10.5 + Math.sin(elapsed * 0.35) * 2.4
      }

      // Pulse & gently levitate highlighted / faulty components
      for (const item of pulseMeshesRef.current) {
        const amp = burstActive && item.highlighted ? 0.18 : burstActive ? 0.14 : 0.08
        const factor = 1 + Math.sin(elapsed * item.speed) * amp
        item.mesh.scale.setScalar(item.baseScale * factor)
        if (burstActive && item.highlighted) {
          item.mesh.position.y = item.baseY + Math.sin(elapsed * 5.0) * 0.24
        } else {
          item.mesh.position.y = item.baseY
        }
        if (item.mesh.userData.spin) {
          item.mesh.rotation.y += burstActive && item.highlighted ? 0.032 : 0.012
        }
      }

      // Animate expanding sonar shockwave rings around highlighted targets
      for (const wave of shockwaveRingsRef.current) {
        const progress = (elapsed * wave.speed + wave.phase) % 1
        const scale = 1.0 + progress * 2.4
        wave.mesh.scale.setScalar(scale)
        const mat = wave.mesh.material
        if (mat instanceof THREE.MeshBasicMaterial) {
          mat.opacity = (1 - progress) * (burstActive ? 0.92 : 0.55)
        }
      }

      // Animate InstancedMesh flowing particles along active edges
      const pMeta = particleMetaRef.current
      if (pMeta.mesh && pMeta.tracks.length > 0) {
        pMeta.tracks.forEach((track, i) => {
          const speedBoost = burstActive ? (track.highlighted ? 2.4 : 1.1) : 1.0
          const t = (elapsed * track.speed * speedBoost + track.phase) % 1
          dummy.position.lerpVectors(track.from, track.to, t)
          dummy.scale.setScalar(
            burstActive
              ? track.highlighted
                ? 1.85
                : 0.85
              : track.highlighted
                ? 1.3
                : 1.0
          )
          dummy.updateMatrix()
          pMeta.mesh!.setMatrixAt(i, dummy.matrix)
        })
        pMeta.mesh.instanceMatrix.needsUpdate = true
      }

      // Keep sprite labels crisp & consistent in screen size; fade out non-highlighted foreground clutter near the lens
      for (const entry of labelSpritesRef.current) {
        const dist = camera.position.distanceTo(entry.sprite.position)
        const baseWidth = Math.min(Math.max(dist * 0.105, 0.85), 2.35)
        const widthScale = entry.highlighted ? baseWidth * 1.18 : baseWidth
        entry.sprite.scale.set(widthScale, widthScale * 0.27, 1)
        if (entry.highlighted) {
          entry.sprite.material.opacity = 1
        } else if (dist < 6.5) {
          entry.sprite.material.opacity = Math.max(0.08, ((dist - 2.2) / 4.3) * 0.82)
        } else {
          entry.sprite.material.opacity = 0.84
        }
      }

      controls.update()
      renderer.render(scene, camera)
    }

    animate()

    return () => {
      window.cancelAnimationFrame(rafId)
      resizeObserver?.disconnect()
      window.removeEventListener('resize', syncRendererSize)
      document.removeEventListener('fullscreenchange', syncRendererSize)
      renderer.domElement.removeEventListener('click', handleClick)
      renderer.domElement.removeEventListener('pointermove', handlePointerMove)
      controls.dispose()
      disposeObjectTree(scene)
      renderer.dispose()
      sceneRef.current = null
      dynamicGroupRef.current = null
      cameraRef.current = null
      controlsRef.current = null
      clickableMeshesRef.current = []
      pulseMeshesRef.current = []
      shockwaveRingsRef.current = []
      labelSpritesRef.current = []
      particleMetaRef.current = { mesh: null, tracks: [] }
    }
  }, [webglReady, darkMode])

  // 2. Rebuild dynamic meshes whenever graph / opacity / highlights / selection change
  useEffect(() => {
    const group = dynamicGroupRef.current
    if (!group) return

    disposeObjectTree(group)
    group.clear()
    clickableMeshesRef.current = []
    pulseMeshesRef.current = []
    shockwaveRingsRef.current = []
    labelSpritesRef.current = []
    particleMetaRef.current = { mesh: null, tracks: [] }

    const highlightedNodeIds = new Set<string>(matchedTargetNodes.map((n) => n.id))
    const dimNonTargets = spotlightActive && highlightedNodeIds.size > 0

    // Render all 3D Nodes
    for (const node of graph.nodes) {
      const isHighlighted = highlightedNodeIds.has(node.id)

      const geometry = createProceduralGeometry(node.componentId)
      const isWireframeLayer = node.componentId === 'namespace'
      const effectiveOpacity = isHighlighted
        ? 1.0
        : dimNonTargets
          ? isWireframeLayer
            ? 0.1
            : Math.min(0.22, opacity)
          : isWireframeLayer
            ? Math.min(0.45, opacity)
            : opacity

      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(node.color),
        transparent: true,
        opacity: effectiveOpacity,
        roughness: isHighlighted ? 0.2 : 0.35,
        metalness: isHighlighted ? 0.35 : 0.25,
        wireframe: isWireframeLayer,
        emissive: new THREE.Color(
          node.health === 'fault'
            ? '#ef4444'
            : isHighlighted
              ? spotlightActive
                ? '#0ea5e9'
                : '#38bdf8'
              : '#000000'
        ),
        emissiveIntensity:
          node.health === 'fault'
            ? 0.85
            : isHighlighted
              ? spotlightActive
                ? 1.05
                : 0.65
              : 0,
      })

      const mesh = new THREE.Mesh(geometry, material)
      mesh.position.set(...node.position)
      if (
        node.componentId === 'controller-manager' ||
        node.componentId === 'api-server' ||
        (isHighlighted && spotlightActive)
      ) {
        mesh.userData.spin = true
      }
      group.add(mesh)
      clickableMeshesRef.current.push({ mesh, node })

      if (isHighlighted || node.health === 'fault' || node.health === 'pending') {
        pulseMeshesRef.current.push({
          mesh,
          baseScale: isHighlighted ? (spotlightActive ? 1.24 : 1.15) : 1.0,
          baseY: node.position[1],
          speed: node.health === 'fault' ? 6.0 : spotlightActive ? 5.0 : 3.2,
          highlighted: isHighlighted,
        })
      }

      // Add glowing halo ring + expanding sonar shockwave + vertical beacon around Highlighted / Faulty nodes
      if (node.componentId === 'api-server' || node.health === 'fault' || isHighlighted) {
        const accentHex =
          node.health === 'fault'
            ? 0xef4444
            : isHighlighted && spotlightActive
              ? 0xf59e0b
              : 0x38bdf8
        const ringGeo = new THREE.RingGeometry(1.15, 1.38, 32)
        const ringMat = new THREE.MeshBasicMaterial({
          color: accentHex,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: isHighlighted ? 0.92 : 0.72,
        })
        const ring = new THREE.Mesh(ringGeo, ringMat)
        ring.position.set(node.position[0], node.position[1], node.position[2])
        ring.rotation.x = Math.PI / 2
        group.add(ring)

        if (isHighlighted) {
          // Double expanding sonar shockwave rings
          for (let w = 0; w < 2; w += 1) {
            const waveGeo = new THREE.RingGeometry(1.05, 1.26, 32)
            const waveMat = new THREE.MeshBasicMaterial({
              color: spotlightActive ? 0x38bdf8 : 0x0ea5e9,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.75,
              depthWrite: false,
            })
            const waveMesh = new THREE.Mesh(waveGeo, waveMat)
            waveMesh.position.set(node.position[0], node.position[1], node.position[2])
            waveMesh.rotation.x = Math.PI / 2
            group.add(waveMesh)
            shockwaveRingsRef.current.push({
              mesh: waveMesh,
              phase: w * 0.5,
              speed: spotlightActive ? 0.95 : 0.55,
            })
          }

          // Vertical glowing spotlight beacon pillar during active animation burst
          if (spotlightActive) {
            const beamGeo = new THREE.CylinderGeometry(0.14, 0.52, 4.8, 16, 1, true)
            const beamMat = new THREE.MeshBasicMaterial({
              color: node.health === 'fault' ? 0xef4444 : 0x38bdf8,
              transparent: true,
              opacity: 0.24,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
            const beam = new THREE.Mesh(beamGeo, beamMat)
            beam.position.set(node.position[0], node.position[1] + 1.8, node.position[2])
            group.add(beam)
          }
        }
      }

      // Floating readable canvas sprite label (always show for highlighted/selected, otherwise controlled by showLabels)
      if (showLabels || isHighlighted) {
        const labelText =
          isHighlighted && spotlightActive ? `★ ${node.label}` : node.label
        const labelSprite = makeSpriteLabel(
          labelText,
          node.sublabel,
          darkMode,
          isHighlighted
        )
        labelSprite.position.set(
          node.position[0],
          node.position[1] + (node.componentId === 'worker-node' ? -0.95 : 1.35),
          node.position[2]
        )
        group.add(labelSprite)
        labelSpritesRef.current.push({
          sprite: labelSprite,
          highlighted: isHighlighted,
        })
      }
    }

    // InstancedMesh optimization for all repeated Container mini-cubes
    if (graph.containers.length > 0) {
      const containerGeo = new THREE.BoxGeometry(0.26, 0.26, 0.26)
      const containerMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: dimNonTargets ? 0.28 : 1,
        roughness: 0.25,
        metalness: 0.2,
      })
      const instancedContainers = new THREE.InstancedMesh(
        containerGeo,
        containerMat,
        graph.containers.length
      )
      const dummy = new THREE.Object3D()
      const color = new THREE.Color()
      graph.containers.forEach((c, idx) => {
        dummy.position.set(...c.position)
        dummy.updateMatrix()
        instancedContainers.setMatrixAt(idx, dummy.matrix)
        color.set(c.color)
        instancedContainers.setColorAt(idx, color)
      })
      instancedContainers.instanceMatrix.needsUpdate = true
      if (instancedContainers.instanceColor) {
        instancedContainers.instanceColor.needsUpdate = true
      }
      group.add(instancedContainers)
    }

    // Render 4 distinct connection line types + capped InstancedMesh particle pool
    const particleTracks: Array<{
      from: THREE.Vector3
      to: THREE.Vector3
      phase: number
      speed: number
      highlighted: boolean
    }> = []

    const MAX_PARTICLES = 120

    for (const edge of graph.edges) {
      const style = RELATION_EDGE_STYLES[edge.relation]
      const isEdgeHighlighted =
        highlightedNodeIds.has(edge.fromId) || highlightedNodeIds.has(edge.toId)
      const start = new THREE.Vector3(...edge.from)
      const end = new THREE.Vector3(...edge.to)
      const lineGeo = new THREE.BufferGeometry().setFromPoints([start, end])
      const edgeColor = isEdgeHighlighted && spotlightActive ? '#0ea5e9' : style.color
      const edgeOpacity = dimNonTargets
        ? isEdgeHighlighted
          ? 1.0
          : 0.14
        : style.dashed
          ? 0.78
          : edge.relation === 'traffic'
            ? 0.9
            : 0.72

      if (style.dashed) {
        const dashedMat = new THREE.LineDashedMaterial({
          color: new THREE.Color(edgeColor),
          dashSize: 0.4,
          gapSize: 0.24,
          transparent: true,
          opacity: edgeOpacity,
        })
        const line = new THREE.Line(lineGeo, dashedMat)
        line.computeLineDistances()
        group.add(line)
      } else {
        const lineMat = new THREE.LineBasicMaterial({
          color: new THREE.Color(edgeColor),
          transparent: true,
          opacity: edgeOpacity,
        })
        const line = new THREE.Line(lineGeo, lineMat)
        group.add(line)
      }

      // Direction cone near target endpoint
      const dir = new THREE.Vector3().subVectors(end, start)
      const len = dir.length()
      if (len > 0.5) {
        dir.normalize()
        const arrowPos = new THREE.Vector3().copy(start).addScaledVector(dir, len * 0.72)
        const coneGeo = new THREE.ConeGeometry(
          isEdgeHighlighted && spotlightActive ? 0.19 : 0.13,
          isEdgeHighlighted && spotlightActive ? 0.48 : 0.36,
          6
        )
        const coneMat = new THREE.MeshBasicMaterial({
          color: edgeColor,
          transparent: true,
          opacity: dimNonTargets && !isEdgeHighlighted ? 0.18 : 1,
        })
        const cone = new THREE.Mesh(coneGeo, coneMat)
        cone.position.copy(arrowPos)
        cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
        group.add(cone)
      }

      if (
        (edge.animated || (spotlightActive && isEdgeHighlighted)) &&
        particleTracks.length < MAX_PARTICLES
      ) {
        particleTracks.push({
          from: start,
          to: end,
          phase: (particleTracks.length * 0.27) % 1,
          speed:
            isEdgeHighlighted && spotlightActive
              ? 0.65
              : edge.relation === 'traffic'
                ? 0.52
                : 0.36,
          highlighted: isEdgeHighlighted,
        })
      }
    }

    if (particleTracks.length > 0) {
      const pGeo = new THREE.SphereGeometry(0.18, 8, 8)
      const pMat = new THREE.MeshBasicMaterial({
        color: spotlightActive ? 0xf59e0b : 0xfbbf24,
      })
      const pInst = new THREE.InstancedMesh(pGeo, pMat, particleTracks.length)
      group.add(pInst)
      particleMetaRef.current = { mesh: pInst, tracks: particleTracks }
    }
  }, [
    graph,
    opacity,
    matchedTargetNodes,
    darkMode,
    activeAnimation,
    showLabels,
    spotlightActive,
  ])

  if (!webglReady) {
    return null
  }

  const animationButtonLabel = liveEventBanner ?? activeAnimation?.labelZh ?? null
  const spotlightSummaryNames = matchedTargetNodes
    .slice(0, 5)
    .map((n) => n.label)
    .join(' · ')

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 ${heightClassName}`}
    >
      <div ref={containerRef} className="h-full w-full" data-testid="cluster-3d-canvas" />

      {hoveredLabel && (
        <div className="pointer-events-none absolute top-3 left-3 rounded-md bg-slate-900/85 px-2.5 py-1 text-xs font-medium text-white shadow">
          {hoveredLabel} · 点击查看详情
        </div>
      )}

      {spotlightActive && spotlightSummaryNames && (
        <div className="pointer-events-none absolute top-3 right-3 rounded-md bg-amber-500/95 px-2.5 py-1 text-xs font-semibold text-slate-950 shadow-md">
          🎯 3D 聚焦高亮：{spotlightSummaryNames}
          {matchedTargetNodes.length > 5 ? ` 等 ${matchedTargetNodes.length} 个组件` : ''}
        </div>
      )}

      {animationButtonLabel && (
        <button
          type="button"
          onClick={() => triggerSpotlightBurst(4500)}
          title="点击立即聚焦并重播当前 3D 高亮与流动粒子动画"
          className={`absolute right-3 bottom-3 flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-white shadow-lg transition active:scale-95 ${
            spotlightActive
              ? 'bg-amber-500 text-slate-950 ring-2 ring-amber-200 hover:bg-amber-400'
              : 'bg-sky-600/95 ring-1 ring-white/40 hover:bg-sky-500'
          }`}
        >
          <span>{spotlightActive ? '✨' : '▶'}</span>
          <span>
            {spotlightActive
              ? `正在高亮演示：${animationButtonLabel}（点击重播）`
              : `演示 3D 动画：${animationButtonLabel}`}
          </span>
        </button>
      )}
    </div>
  )
}
