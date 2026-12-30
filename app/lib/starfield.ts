import {
  AdditiveBlending, BufferAttribute, BufferGeometry, OrthographicCamera, Points, Scene,
  ShaderMaterial, Vector2, WebGLRenderer,
} from 'three'

// One point cloud, drawn over the illustration. The vertex shader handles
// twinkling and depth parallax so there are no per-star DOM nodes.
export function mountSky(canvas: HTMLCanvasElement, hero: HTMLElement) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl) return
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true })
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
  camera.position.z = 2
  const scene = new Scene()
  const geometry = new BufferGeometry()
  const count = 154
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    positions[i * 3] = Math.random() * 2 - 1
    positions[i * 3 + 1] = Math.random()
    positions[i * 3 + 2] = Math.random()
  }
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  const pointer = new Vector2()
  const target = new Vector2()
  const size = new Vector2()
  const uniforms = {
    uClock: { value: 0 },
    uRatio: { value: 1 },
    uOffset: { value: pointer },
    uSize: { value: size },
  }
  const material = new ShaderMaterial({
    uniforms, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `
      uniform float uClock;
      uniform float uRatio;
      uniform vec2 uSize;
      uniform vec2 uOffset;
      varying float glow;
      varying float seed;
      void main() {
        seed = position.z;
        float band = uSize.x <= 760.0 ? 0.52 : 0.69;
        vec2 p = vec2(position.x, 1.0 - position.y * band);
        p += uOffset * (4.0 + seed * 20.0) / uSize;
        float phase = uClock * (0.65 + 1.2 * seed) + position.x * 450.0;
        glow = (0.53 + 0.38 * sin(phase)) * (0.25 + 0.75 * seed);
        gl_Position = vec4(p, 0.0, 1.0);
        gl_PointSize = uRatio * (seed > 0.94 ? 8.0 : 1.2 + seed * 1.4);
      }
    `,
    fragmentShader: `
      varying float glow;
      varying float seed;
      void main() {
        vec2 p = abs(gl_PointCoord - 0.5);
        float shape = seed > 0.94 ? (1.0 - step(0.095, min(p.x, p.y))) * (1.0 - length(p)) : 1.0;
        vec3 tint = mix(vec3(0.53,0.70,1.0), vec3(1.0,0.86,0.66), step(0.86,seed));
        gl_FragColor = vec4(tint, shape * glow);
      }
    `,
  })
  const cloud = new Points(geometry, material)
  cloud.frustumCulled = false
  scene.add(cloud)
  let frame = 0
  let last = 0
  let visible = false
  let lost = false
  function resize() {
    size.set(Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight))
    uniforms.uRatio.value = Math.min(window.devicePixelRatio || 1, 1.5)
    renderer.setPixelRatio(uniforms.uRatio.value)
    renderer.setSize(size.x, size.y, false)
  }
  function tick(now: number) {
    if (now - last >= 1000 / 30) {
      pointer.lerp(target, 1 - Math.exp(-0.005 * (now - last)))
      uniforms.uClock.value = now * 0.001
      renderer.render(scene, camera)
      last = now
    }
    frame = requestAnimationFrame(tick)
  }
  function update() {
    cancelAnimationFrame(frame)
    if (visible && !document.hidden && !lost) frame = requestAnimationFrame(tick)
  }
  function move(e: PointerEvent) {
    if (e.pointerType === 'touch') return
    const box = hero.getBoundingClientRect()
    target.set((e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2)
  }
  const reset = () => target.set(0, 0)
  const onLoss = (e: Event) => { e.preventDefault(); lost = true; update() }
  const onRestore = () => { lost = false; resize(); update() }
  const bounds = new ResizeObserver(resize)
  const visibility = new IntersectionObserver(([entry]) => { visible = !!entry?.isIntersecting; update() })
  resize()
  bounds.observe(hero)
  visibility.observe(hero)
  hero.addEventListener('pointermove', move)
  hero.addEventListener('pointerleave', reset)
  canvas.addEventListener('webglcontextlost', onLoss)
  canvas.addEventListener('webglcontextrestored', onRestore)
  document.addEventListener('visibilitychange', update)
  return () => {
    cancelAnimationFrame(frame)
    visibility.disconnect()
    bounds.disconnect()
    hero.removeEventListener('pointermove', move)
    hero.removeEventListener('pointerleave', reset)
    canvas.removeEventListener('webglcontextlost', onLoss)
    canvas.removeEventListener('webglcontextrestored', onRestore)
    document.removeEventListener('visibilitychange', update)
    renderer.clear()
    geometry.dispose()
    material.dispose()
    renderer.dispose()
  }
}
