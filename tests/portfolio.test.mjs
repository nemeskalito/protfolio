import { byteRange } from '../scripts/byte-range.mjs'
import assert from 'node:assert/strict'
import { test, after } from 'node:test'
import { mkdir, readFile, stat, writeFile, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createRenderer, nextTick, markRaw } from 'vue'
import { gsap } from 'gsap'
import { build } from 'vite'
import vue from '@vitejs/plugin-vue'
import { Script } from 'node:vm'

const folder = resolve('.nuxt/unit')
await mkdir(folder, { recursive: true })
const built = await build({
  configFile: false, logLevel: 'error', plugins: [vue()],
  build: {
    write: false, minify: false,
    lib: { entry: resolve('tests/entry.ts'), formats: ['es'] },
    rolldownOptions: { external: ['vue','gsap','three'], output: { codeSplitting: false } },
  },
})
const moduleFile = resolve(folder, 'components.mjs')
await writeFile(moduleFile, [built].flat()[0].output.find(f => f.type === 'chunk').code)
const { Hero, Playlist, Piano, claimAudio, Gallery, Mobile, mobileScreens, mountLandscape } = await import(pathToFileURL(moduleFile).href)
after(() => rm(moduleFile,{force:true}))

// Vue's renderer lets us exercise the compiled component events without a browser.
const element = tag => markRaw({
  tag, props: {}, children: [], parent: null,
  style: { setProperty(k,v) { this[k] = v } },
  showModal() { this.open = true }, close() { this.open = false; this.props.onClose?.() },
  focus() { this.focused = true },
  querySelector() { return null },
  querySelectorAll(name) { return this.children.filter(child => child.tag === name) },
  setPointerCapture() {}, removeAttribute(name) { delete this.props[name] },
})
function detach(el) {
  if (!el.parent) return
  const children = el.parent.children
  children.splice(children.indexOf(el), 1)
  el.parent = null
}
const renderer = createRenderer({
  createElement: element,
  createText(text) { return { ...element('text'), text } },
  createComment() { return element('comment') },
  insert(el, parent, anchor) {
    detach(el)
    const at = anchor ? parent.children.indexOf(anchor) : parent.children.length
    parent.children.splice(at, 0, el)
    el.parent = parent
  },
  remove: detach,
  patchProp(el, key, prev, value) { el.props[key] = value },
  setText(el, text) { el.text = text },
  setElementText(el, text) { el.text = text },
  parentNode(el) { return el.parent },
  nextSibling(el) { return el.parent?.children[el.parent.children.indexOf(el) + 1] },
  insertStaticContent(html, parent) {
    const node = element('static')
    node.parent = parent
    node.text = html
    parent.children.push(node)
    return [node,node]
  },
})
const all = (root) => [root, ...root.children.flatMap(all)]
const find = (root, cls) => all(root).find(n => n.props.class?.split(' ').includes(cls))

test('scroll hint and floating return arrow follow scrolling and restored positions', async () => {
  const root = element('main')
  const app = renderer.createApp(Hero)
  const listeners = new Map()
  globalThis.window = {
    scrollY: 165, innerHeight: 780, innerWidth: 370,
    addEventListener(type, fn) { listeners.set(type, fn) },
    removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type) },
    matchMedia: () => ({ matches: true, addEventListener(){}, removeEventListener(){} }),
  }
  globalThis.document = { documentElement:{scrollHeight:3580}, querySelectorAll:()=>[], addEventListener(){}, removeEventListener(){} }
  try {
    app.mount(root)
    await nextTick()
    const menu = find(root,'menu')
    const header = find(root, 'siteHeader')
    const nav = all(root).find(n => n.tag === 'nav')
    const music = nav.querySelectorAll('a').find(item=>item.props.href==='#music')
    assert.ok(music)
    menu.props.onClick()
    await nextTick()
    assert.equal(menu.props['aria-expanded'],true)
    assert.equal(nav.props.class,'open')
    header.props.onKeydown({key:'Escape'})
    await nextTick()
    assert.equal(menu.props['aria-expanded'],false)
    assert.ok(menu.focused)
    menu.props.onClick()
    await nextTick()
    music.props.onClick()
    await nextTick()
    assert.equal(menu.props['aria-expanded'],false)
    const hint = find(root, 'scroll')
    const arrow = find(root, 'backTop')
    assert.equal(arrow.props.href, '#home')
    assert.equal(arrow.props['aria-label'], 'Back to top')
    assert.equal(arrow.props.inert, true)
    assert.equal(hint.props.href, '#work')
    assert.equal(hint.props.inert, true)
    for (const y of [0, 1, 23, 24, 180, 219, 220, 2800, 400, 8, 0, -2]) {
      window.scrollY = y
      listeners.get('scroll')()
      await nextTick()
      assert.equal(!!hint.props.inert, y >= 24)
      assert.equal(header.props.class.includes('pinned'), y >= 24)
      assert.equal(music.props['aria-current'], y === 2800 ? 'location' : undefined)
      assert.equal(!!arrow.props.inert, y < 220)
    }
    window.scrollY = 884
    listeners.get('pageshow')()
    await nextTick()
    assert.equal(hint.props.inert, true)
    assert.equal(!!arrow.props.inert, false)
  } finally {
    app.unmount()
    delete globalThis.window
    delete globalThis.document
  }
  assert.equal(listeners.size, 0)
})

test('piano starts on demand and stops when the work mix takes over', async () => {
  const root = element('main')
  const app = renderer.createApp(Piano)
  const notes = []
  let closed = false
  globalThis.document = {addEventListener(){},removeEventListener(){}}
  const node = () => ({ connect(to){return to}, disconnect(){} })
  globalThis.AudioContext = class {
    currentTime = 0
    destination = node()
    state = 'suspended'
    createPeriodicWave() { return {} }
    createGain() {
      return {...node(),gain:{ setTargetAtTime(){}, setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){} }}
    }
    createDelay() { return {...node(),delayTime:{}} }
    createOscillator() {
      return {...node(), frequency:{}, setPeriodicWave(){},start(t){notes.push(t)},stop(){}}
    }
    async resume() { this.state = 'running' }
    async close() { closed = true }
  }
  try {
    app.mount(root)
    const control = find(root, 'sound')
    assert.deepEqual(notes, [])
    assert.equal(control.props['aria-pressed'],false)
    await control.props.onClick()
    await nextTick()
    assert.equal(control.props['aria-pressed'],true)
    assert.equal(notes.length, 5)
    assert.ok(notes.every((t,i) => i===0 || t>notes[i-1]))
    claimAudio(()=>{})
    await nextTick()
    assert.equal(control.props['aria-pressed'],false)
  } finally {app.unmount();delete globalThis.AudioContext;delete globalThis.document}
  assert.ok(closed)
})

test('MP3 range requests support seeking near the start, middle and end', () => {
  assert.deepEqual(byteRange('bytes=10-29',100), {status:206, start:10, end:29,contentRange:'bytes 10-29/100'})
  assert.deepEqual(byteRange('bytes=0-',100),{status:206,start:0,end:99,contentRange:'bytes 0-99/100'})
  assert.deepEqual(byteRange('bytes=-10',100),byteRange('bytes=90-150',100))
  assert.equal(byteRange('bytes=100-',100).status,416)
  assert.equal(byteRange(undefined,100).status,200)
})

test('the work playlist loads on demand, seeks, downloads and yields to piano', async () => {
  const root = element('main')
  const app = renderer.createApp(Playlist)
  app.mount(root)
  const audio = all(root).find(n => n.tag === 'audio')
  const button = find(root, 'trackToggle')
  const input = all(root).find(n => n.tag === 'input')
  const file = find(root, 'downloadTrack')
  assert.equal(audio.props.preload, 'none')
  assert.equal(audio.props.src, undefined)
  assert.equal(file.props.href, '/media/midnight-focus.mp3')
  assert.equal(file.props.download, 'Midnight Focus.mp3')
  file.href = file.props.href
  audio.currentTime = 0
  audio.paused = true
  audio.pause = () => { audio.paused = true; audio.props.onPause() }
  audio.play = async () => { audio.paused = false; audio.props.onPlay() }
  try {
    let piano = true
    claimAudio(() => { piano = false })
    await button.props.onClick()
    await nextTick()
    assert.equal(piano, false)
    assert.equal(audio.src, file.href)
    assert.equal(button.props['aria-label'], 'Pause Midnight Focus')
    input.props.onInput({ target: { valueAsNumber: 654 } })
    assert.equal(audio.currentTime, 654)
    await nextTick()
    assert.equal(input.props['aria-valuetext'], '0:10:54 of 1:02:22')
    claimAudio(() => {})
    await nextTick()
    assert.equal(audio.paused, true)
    assert.equal(button.props['aria-label'], 'Play Midnight Focus')
    await button.props.onClick()
    await button.props.onClick()
    assert.equal(audio.paused, true)
    audio.play = async () => { throw Error('unavailable') }
    await button.props.onClick()
    await nextTick()
    assert.ok(find(root,'problem'))
    assert.equal(file.props.href, '/media/midnight-focus.mp3')
  } finally { app.unmount() }
})

test('gallery selects slides, opens without zoom, wraps, swipes and closes', async () => {
  const root = element('main')
  const app = renderer.createApp(Gallery)
  app.mount(root)
  const screen = find(root, 'screen')
  const choices = find(root, 'choices').querySelectorAll('button')
  assert.equal(choices.length, 3)
  choices[1].props.onClick()
  await nextTick()
  assert.equal(find(root,'count').text, '2 / 3')
  screen.props.onClick({detail:1})
  const dialog = all(root).find(n => n.tag === 'dialog')
  assert.ok(dialog.open)
  assert.ok(!find(root,'zoom'))
  const large = find(root, 'large')
  large.getBoundingClientRect = () => ({ left:0, width:400 })
  large.props.onClick({currentTarget:large,clientX:32,detail:1})
  await nextTick()
  assert.equal(find(root,'count').text, '1 / 3')
  large.props.onClick({currentTarget:large,clientX:390,detail:1})
  await nextTick()
  assert.equal(find(root,'count').text, '2 / 3')
  find(root,'choices').contains = el => choices.includes(el)
  dialog.props.onKeydown({target:large,key:'ArrowLeft',preventDefault(){}})
  await nextTick()
  assert.equal(find(root,'count').text, '1 / 3')
  large.props.onPointerdown({ isPrimary:true, button:0, currentTarget:large, clientX:220,clientY:9,pointerId:2 })
  large.props.onPointerup({pointerId:2,clientX:50,clientY:10})
  large.props.onClick({currentTarget:large,clientX:50,detail:1})
  await nextTick()
  assert.equal(find(root,'count').text, '2 / 3')
  const next = find(root,'paging').querySelectorAll('button')[1]
  next.props.onClick()
  await nextTick()
  assert.ok(!find(root,'zoomed'))
  assert.equal(find(root,'count').text, '3 / 3')
  next.props.onClick()
  await nextTick()
  assert.equal(find(root,'count').text, '1 / 3')
  find(root,'close').props.onClick()
  assert.equal(dialog.open, false)
  screen.props.onPointerdown({ isPrimary:true, button:0, pointerType:'touch', currentTarget:screen, clientX:220, clientY:91, pointerId:1 })
  screen.props.onPointerup({ pointerId:1,clientX:55, clientY:93 })
  screen.props.onClick({detail:1})
  await nextTick()
  assert.equal(dialog.open, false)
  assert.equal(find(root,'count').text, '2 / 3')
  app.unmount()
})


test('phone screens follow the two-bot order and update together without motion', async () => {
  const root = element('main')
  const app = renderer.createApp(Mobile)
  globalThis.window = {matchMedia: () => ({ matches:false, addEventListener(){}, removeEventListener(){} })}
  try {
    app.mount(root)
    const buttons = find(root,'screenList').querySelectorAll('button')
    assert.deepEqual(mobileScreens.map(s=>s.group),[1,2,2,2])
    assert.deepEqual(mobileScreens.map(s=>s.name),['Stacia','Island','Hypercity','Trophy Road'])
    const phone = find(root,'handset')
    const track = find(root,'screenTrack')
    const check = (idx) => {
      assert.equal(find(root,'openTelegram').props.href,idx===0?'https://t.me/pvpvibe_bot':'https://t.me/ZarGatesBot')
      assert.deepEqual(track.querySelectorAll('img').map(img => !!img.props.class?.includes('trimBar')), [false,true,true,true])
      assert.equal(buttons.filter(b=>b.props['aria-pressed']).length,1)
      assert.equal(buttons[idx].props['aria-pressed'],true)
      const visible = track.querySelectorAll('img').filter(i=>!i.props['aria-hidden'])
      assert.deepEqual(visible.map(i=>i.props.src),[mobileScreens[idx].src])
      assert.equal(track.props.style.transform,'translate3d('+(-100*idx)+'%,0,0)')
      assert.equal(all(find(root,'pageNote')).find(e=>e.tag==='h4').text,mobileScreens[idx].title)
    }
    check(0)
    find(root,'prevScreen').props.onClick()
    await nextTick();check(3)
    find(root,'nextScreen').props.onClick()
    await nextTick();check(0)
    buttons[2].props.onClick()
    await nextTick();check(2)
    async function swipe(dx, dy) {
      phone.props.onPointerdown({ isPrimary:true, button:0, currentTarget:phone, clientX:99, clientY:91, pointerId:1 })
      phone.props.onPointerup({pointerId:1,clientX:99+dx, clientY:91+dy})
      await nextTick()
    }
    await swipe(-50,1);check(3)
    await swipe(60,0);check(2)
    await swipe(45,180);check(2)
    find(root,'screenList').contains = e => buttons.includes(e)
    find(root,'mobileProject').props.onKeydown({target:buttons[2],key:'ArrowLeft',preventDefault(){}})
    await nextTick();check(1)
    assert.equal(buttons[1].focused,true)
    find(root,'phoneStage').props.onPointermove({pointerType:'mouse'})
    assert.equal(find(root,'phoneStage').style['--yaw'], undefined)
  } finally {app.unmount();delete globalThis.window}
})

test('GSAP steers the phone left and right and settles at center', () => {
  const root = element('main')
  const app = renderer.createApp(Mobile)
  globalThis.window = {matchMedia: () => ({ matches:true, addEventListener(){}, removeEventListener(){} })}
  try {
    gsap.ticker.wake()
    app.mount(root)
    const stage = find(root, 'phoneStage')
    stage.getBoundingClientRect = () => ({left:0,top:0,width:400,height:600})
    for (const sign of [-1,1]) {
      stage.props.onPointermove({pointerType:'mouse',clientX:200+sign*125,clientY:100})
      gsap.globalTimeline.time(gsap.globalTimeline.duration())
      assert.equal(Math.sign(parseFloat(stage.style['--travel'])), sign)
      assert.equal(Math.sign(parseFloat(stage.style['--yaw'])), sign)
      assert.ok(parseFloat(stage.style['--pitch']) > 0)
    }
    stage.props.onPointerleave()
    gsap.globalTimeline.time(gsap.globalTimeline.duration())
    assert.equal(parseFloat(stage.style['--travel']), 0)
  } finally { app.unmount(); gsap.ticker.sleep(); delete globalThis.window }
})

test('wind, water, sky, hand and foliage move and the landscape stops offscreen', () => {
  const calls = []
  const ctx = {
    fillRect(...v){calls.push([this.fillStyle,...v])},clearRect(){calls.length=0},
    drawImage(_, ...v){calls.push(['sky', ...v])}
  }
  const canvas = { width:1672, height:941, getContext(){return ctx} }
  const raf = new Map()
  let counter=0, observe
  const fire=t=>{const batch=[...raf.values()];raf.clear();batch.forEach(fn=>fn(t))}
  globalThis.document = {createElement:()=>({...canvas}), addEventListener(){},removeEventListener(){},hidden:false}
  globalThis.window = {IntersectionObserver:true}
  globalThis.IntersectionObserver=class {constructor(fn){observe=fn}observe(){}disconnect(){}}
  globalThis.requestAnimationFrame = fn => {raf.set(++counter,fn); return counter}
  globalThis.cancelAnimationFrame = n => raf.delete(n)
  try {
    const stop = mountLandscape(canvas)
    fire(60)
    const sample = colour => calls.filter(c=>c[0]===colour).map(c=>c.slice(1).join(',')).join('|')
    const colours=['sky','#080c1a','#ec834d','#74deff','#132626','#ffbf52']
    const before = colours.map(sample)
    for (let i=2;i<=23;i++) fire(60*i)
    colours.forEach((c,i)=>{assert.ok(before[i].length>0,c);assert.ok(sample(c)!==before[i],c)})
    assert.ok(calls.every(([,x,y,w,h])=>[x,y,w,h].every(Number.isFinite)))
    assert.ok(calls.filter(c=>c[0]==='sky').every(([,x,y,w,h])=>y+h<=476))
    observe([{isIntersecting:false}]);assert.equal(raf.size,0)
    observe([{isIntersecting:true}]);assert.equal(raf.size,1)
    stop();assert.equal(raf.size,0)
  } finally {
    for(const k of ['window','document','IntersectionObserver','requestAnimationFrame','cancelAnimationFrame']) delete globalThis[k]
  }
})

test('Nuxt generated a complete English page with only local assets', async () => {
  const html = await readFile('.output/public/index.html', 'utf8')
  assert.match(html, /<html\s+lang="en"/)
  for(const name of ['Music','Work playlist','Midnight Focus','Download MP3','/media/midnight-focus.mp3','https://github.com/nemeskalito','https://t.me/pvpvibe_bot','Igor','Borisenko','ZarGates','Stacia','@nemescalito','https://x.com/nemescalito','AI video','Trophy Road','Download CV','About me','Skills']) assert.ok(html.includes(name))
  assert.doesNotMatch(html, /Zoom in|Zoom out|class="zoom"|<audio[^>]+src=|<link[^>]+midnight-focus/)
  assert.equal((html.match(/Lida, Belarus/g)||[]).length,1)
  assert.doesNotMatch(html.match(/<footer[\s\S]*?<\/footer>/)[0],/Back to top|href="#home"/)
  assert.match(html, /class="backTop"[^>]*\sinert/)
  assert.match(html, /<a class="scroll" href="#work">[\s\S]*?Scroll down\s*<\/a>/)
  assert.ok(html.includes('>Igor Borisenko</h1>'))
  assert.doesNotMatch(html, /Available for work|class="available"/i)
  assert.match(html, /class="identity">\s*<a [^>]*class="headshot"[^>]*>.*?<\/a>\s*<h1 id="name">Igor Borisenko<\/h1>/s)
  assert.doesNotMatch(html,/mark\.svg|id="mark"|>Bots<|class="brand"/)
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])
  assert.equal(new Set(ids).size, ids.length)
  for (const [,url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if(url.startsWith('#')) assert.ok(ids.includes(url.slice(1)), url)
    if(url.startsWith('/')) assert.ok((await stat('.output/public'+url.split('?')[0])).size > 0)
  }
  assert.doesNotMatch(html,/<script[^>]+src="https?:/)
  assert.equal((html.match(/<h1 /g)||[]).length, 1)
})

test('standalone build has one classic script and no external asset requests', async () => {
  const html = await readFile('offline/Igor-Borisenko-Portfolio.html','utf8')
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  assert.equal(scripts.length,1)
  new Script(scripts[0][1])
  const styles = html.match(/<style>([\s\S]*?)<\/style>/)[1]
  assert.doesNotMatch(styles, /\.scroll\s*\{[^}]*display:\s*none/)
  assert.match(styles, /\.scroll\{[^}]*100svh/)
  assert.doesNotMatch(html, /Available for work|\.available\{/i)
  for (const asset of [...mobileScreens.map(s=>s.src),'/media/igor.jpg','/media/Igor-Borisenko-CV.pdf','/media/home.jpg','/media/catalog.jpg','/media/store.jpg','/media/midnight-focus.mp3']) {
    const data=await readFile('public'+asset)
    assert.ok(html.includes(data.toString('base64')),asset)
    assert.ok(data.equals(await readFile('.output/public'+asset)),asset)
  }
  assert.doesNotMatch(html, /\/media\/|\/_nuxt\/|import\.meta|<script\s+src=/)
  for (const token of ['data:audio/mpeg','data:font/ttf', 'data:image/webp','data:image/jpeg','data:application/pdf','WebGLRenderer','uOffset','ScrollTrigger']) assert.ok(html.includes(token), token)
})
