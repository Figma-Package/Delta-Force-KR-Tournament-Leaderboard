import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three'
import { disposeStage } from './disposeStage'

const NEAR = 4
const FAR = 15

const vertexShader = /* glsl */ `
  attribute vec4 seed;
  uniform float time;
  uniform float aspect;
  uniform float pixels;
  varying vec3 tint;
  varying float glow;
  varying float angle;

  void main() {
    float depth = mix(${NEAR.toFixed(1)}, ${FAR.toFixed(1)}, position.z);
    float halfHeight = depth * 0.5;
    float life = fract(position.y + time * mix(0.018, 0.045, seed.x));

    vec3 p = vec3(0.0, (life * 2.2 - 1.1) * halfHeight, -depth);
    p.x = (position.x * 2.0 - 1.0) * halfHeight * aspect * 1.1;
    p.x += sin(time * mix(0.2, 0.6, seed.y) + seed.z * 6.283) * 0.35 + life * 0.8;

    // 초점은 가운데 거리에 있고, 가까운 불티는 크고 흐립니다.
    float blur = smoothstep(7.0, ${NEAR.toFixed(1)}, depth);
    float flicker = 0.75 + 0.25 * sin(time * mix(2.0, 5.0, seed.y) + seed.w * 40.0);
    glow = smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.55, life) * flicker;
    glow *= mix(0.85, 0.22, blur);
    angle = seed.z * 6.283 + time * (seed.w - 0.5);
    tint = seed.w > 0.88 ? vec3(0.06, 0.97, 0.59) : mix(vec3(1.0, 0.36, 0.1), vec3(1.0, 0.7, 0.3), seed.y);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = pixels * mix(0.045, 0.11, seed.x * seed.x) * (1.0 + blur) / depth;
  }
`

const fragmentShader = /* glsl */ `
  varying vec3 tint;
  varying float glow;
  varying float angle;

  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    uv = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * uv;
    uv.y *= 2.2; // 아트의 불티처럼 짧고 길쭉하게
    float shape = smoothstep(1.0, 0.1, length(uv));
    gl_FragColor = vec4(tint, shape * glow);
  }
`

/** 첫 화면 위를 떠다니는 불티. 움직임은 모두 셰이더가 계산합니다. */
export function createEmberScene(host) {
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: false,
    powerPreference: 'low-power',
  })
  const ratio = Math.min(window.devicePixelRatio, 1.75)
  renderer.setPixelRatio(ratio)
  host.append(renderer.domElement)

  const scene = new Scene()
  const camera = new PerspectiveCamera(53.13, 1, 0.1, 40) // 거리 1마다 반높이 0.5
  const count = window.matchMedia('(max-width: 760px)').matches ? 36 : 110
  const random = (size) => Float32Array.from({ length: count * size }, Math.random)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(random(3), 3))
  geometry.setAttribute('seed', new BufferAttribute(random(4), 4))
  const uniforms = { time: { value: 40 }, aspect: { value: 1 }, pixels: { value: 1 } }
  const embers = new Points(
    geometry,
    new ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      blending: AdditiveBlending,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
  )
  embers.frustumCulled = false // 실제 위치는 셰이더만 압니다.
  scene.add(embers)

  const resize = () => {
    const { clientWidth, clientHeight } = host
    if (!clientWidth || !clientHeight) return
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = uniforms.aspect.value = clientWidth / clientHeight
    camera.updateProjectionMatrix()
    uniforms.pixels.value = clientHeight * ratio
  }
  resize()

  const pointer = { x: 0, y: 0 }
  const onPointerMove = (event) => {
    if (event.pointerType !== 'mouse') return
    pointer.x = event.clientX / window.innerWidth - 0.5
    pointer.y = event.clientY / window.innerHeight - 0.5
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true })

  let frame = 0
  let last = 0
  const tick = (now) => {
    const delta = Math.min((now - last) / 1000, 0.05)
    last = now
    uniforms.time.value += delta
    const follow = 1 - Math.exp(-2.5 * delta)
    camera.position.x += (pointer.x * 0.5 - camera.position.x) * follow
    camera.position.y += (-pointer.y * 0.3 - camera.position.y) * follow
    renderer.render(scene, camera)
    frame = requestAnimationFrame(tick)
  }

  let onScreen = false
  const sync = () => {
    cancelAnimationFrame(frame)
    if (onScreen && !document.hidden) frame = requestAnimationFrame(tick)
  }
  const visibility = new IntersectionObserver((entries) => {
    onScreen = entries.at(-1).isIntersecting
    sync()
  })
  visibility.observe(host)
  const size = new ResizeObserver(resize)
  size.observe(host)
  document.addEventListener('visibilitychange', sync)

  return {
    dispose() {
      cancelAnimationFrame(frame)
      visibility.disconnect()
      size.disconnect()
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('pointermove', onPointerMove)
      disposeStage(renderer, scene)
    },
  }
}
