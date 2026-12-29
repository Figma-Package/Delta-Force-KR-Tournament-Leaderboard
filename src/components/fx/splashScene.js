import {
  ACESFilmicToneMapping,
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  RepeatWrapping,
  Scene,
  Shape,
  ShapeGeometry,
  SpotLight,
  Vector2,
  WebGLRenderer,
} from 'three'
import { disposeStage } from './disposeStage'

const HALF = 1.05 // 가운데 삼각 구멍 한 변의 절반
const INRADIUS = HALF / Math.sqrt(3)
const WIDTH = 0.68
const DEPTH = 0.46
const FOV = 32

const FIRST_LANDING = 0.5
const STAGGER = 0.2
const FLIGHT = 0.48
const CLAMP = 1.12
const ASSEMBLED = 1.42
const PUSH = 0.8

const polygon = (points) => new Shape(points.map(([x, y]) => new Vector2(x, y)))

/** 결 방향으로 긁힌 금속. 거칠기와 요철에 함께 씁니다. */
function brushedTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#999'
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 5200; i++) {
    const shade = 90 + Math.random() * 150
    ctx.fillStyle = `rgb(${shade} ${shade} ${shade} / 0.22)`
    ctx.fillRect(Math.random() * 640 - 128, Math.random() * 512, 40 + Math.random() * 300, 1)
  }
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(0.4, 0.55)
  texture.anisotropy = 8
  return texture
}

/** 금속은 비칠 것이 있어야 금속으로 보입니다. 조명판 몇 장을 세운 작은 스튜디오입니다. */
function studioEnvironment(renderer) {
  const studio = new Scene()
  studio.background = new Color(0x050807)
  const panel = (color, power, size, position) => {
    const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) })
    const mesh = new Mesh(new BoxGeometry(...size), material)
    mesh.position.set(...position)
    mesh.lookAt(0, 0, 0)
    studio.add(mesh)
  }
  panel(0xdfeeea, 9, [7, 1.6, 0.1], [-3, 7, 5])
  panel(0xcfe0e6, 6, [1, 8, 0.1], [8, 1, 3])
  panel(0x9fb5ae, 2, [5, 3, 0.1], [-7, -2, 6])
  panel(0xff8a3c, 2.5, [4, 0.7, 0.1], [3, -7, 4])

  const pmrem = new PMREMGenerator(renderer)
  const target = pmrem.fromScene(studio, 0.03)
  pmrem.dispose()
  studio.traverse((object) => {
    object.geometry?.dispose()
    object.material?.dispose()
  })
  return target
}

/**
 * 같은 판 세 장이 120도씩 돌아 서로의 끝을 물며 삼각 구멍을 만듭니다.
 * 판은 구멍의 아랫변에 놓인 자세로 만들고, 안쪽 모서리가 y = 0입니다.
 */
function createPlateParts() {
  const slope = 1 / Math.sqrt(3)
  const reach = HALF + (WIDTH * 2) / Math.sqrt(3) + 0.14
  const tip = [-reach - WIDTH * slope, -WIDTH]
  const cut = 0.36
  const seam = 0.025

  const body = polygon([
    [-reach, 0],
    [tip[0] + cut * 0.5, tip[1] + cut * 0.866],
    [tip[0] + cut, tip[1]],
    [-0.55, -WIDTH],
    [-0.43, -WIDTH + 0.12],
    [0.52, -WIDTH + 0.12],
    [0.64, -WIDTH],
    [HALF + WIDTH * slope - seam, -WIDTH],
    [HALF - seam, 0],
  ])
  const armor = polygon([
    [-reach + 0.24, -0.14],
    [-reach + 0.06, -0.45],
    [-reach + 0.13, -WIDTH + 0.1],
    [-0.68, -WIDTH + 0.1],
    [-0.5, -WIDTH + 0.27],
    [0.1, -WIDTH + 0.27],
    [0.28, -0.14],
  ])
  const bevel = (size, depth) => ({
    depth,
    bevelSize: size,
    bevelThickness: size,
    bevelOffset: -size,
    bevelSegments: 3,
  })
  return {
    body: new ExtrudeGeometry(body, bevel(0.05, DEPTH)),
    armor: new ExtrudeGeometry(armor, bevel(0.028, 0.07)),
    bolt: new CylinderGeometry(0.062, 0.07, 0.06, 6).rotateX(Math.PI / 2),
    liner: new BoxGeometry(HALF * 2, 0.035, 0.09),
  }
}

/** 화면 뒤 벽. 가운데 구멍만 비어 있어 그 모양으로 페이지가 드러납니다. */
function createWall() {
  const corners = [90, 210, 330].map((deg) => {
    const angle = MathUtils.degToRad(deg)
    return new Vector2(Math.cos(angle), Math.sin(angle)).multiplyScalar(INRADIUS * 2)
  })
  const wall = polygon([
    [-60, -60],
    [60, -60],
    [60, 60],
    [-60, 60],
  ])
  wall.holes.push(new Path(corners))
  return { wall: new ShapeGeometry(wall), door: new ShapeGeometry(new Shape(corners)) }
}

/**
 * 스플래시 장면. 판이 다 맞물리고 release()가 불리면 구멍을 지나 onDone을 부릅니다.
 * WebGL을 쓸 수 없으면 예외를 던집니다.
 */
export function createSplashScene(host, { onLeave, onDone }) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  host.append(renderer.domElement)

  const scene = new Scene()
  const camera = new PerspectiveCamera(FOV, 1, 0.05, 80)
  const environment = studioEnvironment(renderer)
  scene.environment = environment.texture

  const emblem = new Group()
  scene.add(emblem)

  const grain = brushedTexture()
  const steel = new MeshStandardMaterial({
    color: 0x6d7672,
    metalness: 1,
    roughness: 0.62,
    roughnessMap: grain,
    bumpMap: grain,
    bumpScale: 0.6,
  })
  const darkSteel = steel.clone()
  darkSteel.color.set(0x2c3331)
  darkSteel.roughness = 0.75
  const linerOff = new Color(0x06130d)
  const linerOn = new Color(0x0ff796)
  const linerMaterial = new MeshBasicMaterial({ color: linerOff, toneMapped: false })

  const parts = createPlateParts()
  const plates = [0, 1, 2].map((index) => {
    const pivot = new Group()
    pivot.rotation.z = (index * Math.PI * 2) / 3
    const plate = new Group()
    const add = (geometry, material, x, y, z) => {
      const mesh = new Mesh(geometry, material)
      mesh.position.set(x, y, z)
      mesh.castShadow = mesh.receiveShadow = material !== linerMaterial
      plate.add(mesh)
    }
    add(parts.body, steel, 0, 0, 0.05)
    add(parts.armor, darkSteel, 0, 0, DEPTH + 0.1)
    add(parts.bolt, steel, 0.62, -0.28, DEPTH + 0.11)
    add(parts.bolt, steel, 0.98, -0.28, DEPTH + 0.11)
    add(parts.liner, linerMaterial, 0, 0.012, DEPTH * 0.62)
    pivot.add(plate)
    emblem.add(pivot)
    return plate
  })

  const { wall, door } = createWall()
  const wallMaterial = new MeshStandardMaterial({ color: 0x18211f, roughness: 0.95 })
  wallMaterial.envMapIntensity = 0.15
  const doorMaterial = wallMaterial.clone()
  doorMaterial.transparent = true
  for (const mesh of [new Mesh(wall, wallMaterial), new Mesh(door, doorMaterial)]) {
    mesh.receiveShadow = true
    emblem.add(mesh)
  }

  const key = new SpotLight(0xeaf4f0, 0, 0, 0.42, 0.9, 1.6)
  key.position.set(-4.5, 6.5, 8)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.radius = 4
  key.shadow.normalBias = 0.02
  key.shadow.camera.near = 2
  key.shadow.camera.far = 22
  const rim = new DirectionalLight(0xd6e8ff, 0)
  const spill = new PointLight(0x0ff796, 0, 4, 1.8)
  spill.position.z = DEPTH * 0.7
  scene.add(key, key.target, rim)
  emblem.add(spill)

  let distance = 0
  const resize = () => {
    const { clientWidth, clientHeight } = host
    if (!clientWidth || !clientHeight) return
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()
    const tan = Math.tan(MathUtils.degToRad(FOV / 2))
    distance = Math.max(3.1 / tan, 2.95 / (tan * camera.aspect))
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(host)

  let frame = 0
  let last = 0
  let time = 0
  let released = false
  let pushedAt = null
  let disposed = false

  const landing = (index) => FIRST_LANDING + index * STAGGER
  const knock = (since, power) =>
    since > 0 ? power * Math.exp(-13 * since) * Math.sin(58 * since) : 0

  const pose = () => {
    const clamp = MathUtils.clamp((time - CLAMP + 0.1) / 0.1, 0, 1) ** 3
    plates.forEach((plate, index) => {
      const since = time - landing(index)
      const flight = MathUtils.clamp(1 + since / FLIGHT, 0, 1)
      // 끝에서 가장 빠른 가속이라 판이 떠다니지 않고 내려꽂힙니다.
      const away = 1 - flight ** 3
      const rebound = since > 0 ? 0.1 * Math.exp(-15 * since) * Math.abs(Math.sin(24 * since)) : 0
      plate.visible = flight > 0
      plate.position.set(
        -2.6 * away,
        -INRADIUS - 0.13 * (1 - clamp) - 2.4 * away,
        5.2 * away + rebound
      )
      plate.rotation.set(-1.1 * away, 0.7 * away, 0.35 * away)
    })

    const push = pushedAt === null ? 0 : Math.min((time - pushedAt) / PUSH, 1)
    const travel = push * push * (3 - 2 * push)
    const face = 1 - MathUtils.smoothstep(push, 0, 0.6)
    const drift = Math.min(time / ASSEMBLED, 1)
    emblem.rotation.set(
      -0.3 * face,
      (MathUtils.lerp(0.62, 0.4, drift) + 0.02 * Math.sin(time * 1.3)) * face,
      0
    )

    // 거리를 지수로 줄여야 다가가는 속도가 눈에 고르게 보입니다.
    const gap = distance * (0.6 / distance) ** travel
    const shake =
      knock(time - landing(0), 0.05) +
      knock(time - landing(1), 0.05) +
      knock(time - landing(2), 0.05) +
      knock(time - CLAMP, 0.09)
    camera.position.set(shake * 0.4, 0.5 * face + shake, gap)
    camera.lookAt(shake * 0.4, 0.5 * face + shake * 0.6, 0)

    const dawn = MathUtils.smoothstep(time, 0, 0.35)
    const lit = MathUtils.smoothstep(time, CLAMP, CLAMP + 0.14)
    key.intensity = 420 * dawn
    rim.intensity = 5 * dawn
    rim.position.set(
      6 * Math.cos(time * 1.7 - 0.6),
      3.5,
      6 * Math.sin(time * 1.7 - 0.6) * 0.5 + 1.5
    )
    spill.intensity = 5 * lit
    linerMaterial.color.lerpColors(linerOff, linerOn, lit)
    doorMaterial.opacity = 1 - MathUtils.smoothstep(push, 0.05, 0.45)
    return push
  }

  const tick = (now) => {
    // 첫 프레임이나 탭 전환 뒤에 동작이 한꺼번에 건너뛰지 않게 합니다.
    time += last ? Math.min((now - last) / 1000, 0.1) : 0
    last = now
    if (released && pushedAt === null && time >= ASSEMBLED) {
      pushedAt = time
      onLeave()
    }
    const push = pose()
    renderer.render(scene, camera)
    if (push < 1) frame = requestAnimationFrame(tick)
    else onDone()
  }

  const start = () => {
    if (!disposed) frame = requestAnimationFrame(tick)
  }
  pose()
  // 셰이더를 먼저 엮어 두어 첫 판이 날아오는 순간에 멈칫하지 않게 합니다.
  renderer.compileAsync(scene, camera).then(start, start)

  return {
    release() {
      released = true
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      environment.dispose()
      disposeStage(renderer, scene)
    },
  }
}
