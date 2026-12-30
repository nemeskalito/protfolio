<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, useTemplateRef } from 'vue'
import SiteIcon from './SiteIcon.vue'
import OceanSound from './OceanSound.vue'
import { links } from '../lib/content'

const hero = useTemplateRef<HTMLElement>('hero')
const sky = useTemplateRef<HTMLCanvasElement>('sky')
const landscape = useTemplateRef<HTMLCanvasElement>('landscape')
const paused = ref(false)
const menu = useTemplateRef<HTMLButtonElement>('menu')
const header = useTemplateRef<HTMLElement>('header')
const expanded = ref(false)
const scrolled = ref(false)
const showBackToTop = ref(false)
function updateScrollControls() {
  scrolled.value = window.scrollY >= 24
  showBackToTop.value = window.scrollY >= 220
}
const navigation = ['Home', 'Work', 'About', 'Skills']
const onOutside = (event: Event) => {
  if (!header.value?.contains(event.target as Node)) expanded.value = false
}
function dismiss() {
  if (!expanded.value) return
  expanded.value = false
  menu.value?.focus()
}
let stopLandscape: (() => void) | undefined
let stopSky: (() => void) | undefined
let observe: IntersectionObserver | undefined
let media: MediaQueryList
let generation = 0
function readPreference() {
  paused.value = media.matches
  setupSky()
}
function toggleMotion() {
  paused.value = !paused.value
  setupSky()
}
function setupSky() {
  const request = ++generation
  stopSky?.()
  stopSky = undefined
  stopLandscape?.()
  stopLandscape = undefined
  if (paused.value) return
  import('../lib/landscape').then(({ mountLandscape }) => {
    if (request === generation && landscape.value) stopLandscape = mountLandscape(landscape.value)
  })
  if (!sky.value || !window.WebGL2RenderingContext) return
  import('../lib/starfield').then(({ mountSky }) => {
    if (request === generation && sky.value && hero.value) stopSky = mountSky(sky.value, hero.value)
  }).catch(() => { /* The pixel-art sky remains visible without a GPU. */ })
}
onMounted(() => {
  updateScrollControls()
  window.addEventListener('scroll', updateScrollControls, { passive: true })
  window.addEventListener('pageshow', updateScrollControls)
  document.addEventListener('pointerdown', onOutside)
  document.addEventListener('focusin', onOutside)
  media = window.matchMedia('(prefers-reduced-motion: reduce)')
  paused.value = media.matches
  media.addEventListener('change', readPreference)
  if (hero.value && 'IntersectionObserver' in window) {
    observe = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      observe?.disconnect()
      setupSky()
    })
    observe.observe(hero.value)
  } else setupSky()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateScrollControls)
  window.removeEventListener('pageshow', updateScrollControls)
  ++generation
  observe?.disconnect()
  stopSky?.()
  stopLandscape?.()
  media?.removeEventListener('change', readPreference)
  document.removeEventListener('pointerdown', onOutside)
  document.removeEventListener('focusin', onOutside)
})
</script>

<template>
  <section id="home" ref="hero" class="hero" aria-labelledby="name">
    <div class="panorama" aria-hidden="true">
      <img src="/media/shore.webp" alt="" width="1672" height="941" fetchpriority="high">
      <canvas ref="sky" />
      <canvas ref="landscape" class="landscape" width="1672" height="941" />
    </div>
    <header ref="header" class="top wrap" @keydown.esc="dismiss">
      <span class="location"><SiteIcon name="pin" />Lida, Belarus</span>
      <div class="right">
        <a href="#contact" class="button outline talk" @click="expanded = false"><SiteIcon name="mail" />Let’s talk</a>
        <button ref="menu" class="menu" :aria-label="expanded ? 'Close menu' : 'Open menu'" aria-controls="nav"
          :aria-expanded="expanded" @click="expanded = !expanded">
          <span /><span />
        </button>
      </div>
      <nav id="nav" :class="{ open: expanded }" aria-label="Main navigation">
        <a v-for="name in navigation" :key="name" :href="'#' + name.toLowerCase()"
          :aria-current="name === 'Home' ? 'location' : undefined" @click="expanded = false">{{ name }}</a>
      </nav>
    </header>
    <div class="intro wrap">
      <div class="identity">
        <a href="#about" class="headshot" aria-label="About Igor"><img src="/media/igor.jpg" width="955" height="1280" alt="Igor Borisenko" fetchpriority="high"></a>
        <h1 id="name">Igor Borisenko</h1>
      </div>
      <p class="role"><strong>Frontend Developer</strong><span>Vue, Nuxt &amp; TypeScript</span></p>
      <div class="actions">
        <a class="button primary" href="#work">View my work</a>
        <a class="button outline" href="/media/Igor-Borisenko-CV.pdf" download="Igor-Borisenko-CV.pdf"><SiteIcon name="download" />Download CV</a>
      </div>
    </div>
    <div class="heroFoot wrap">
      <div class="social">
        <a :href="links.telegram" aria-label="Telegram" target="_blank" rel="noopener noreferrer"><SiteIcon name="telegram" /></a>
        <a :href="links.linkedin" aria-label="LinkedIn" target="_blank" rel="noopener noreferrer"><SiteIcon name="linkedin" /></a>
        <a :href="links.x" aria-label="X @nemescalito" title="X @nemescalito" target="_blank" rel="noopener noreferrer"><SiteIcon name="social-x" /></a>
      </div>
      <div class="sceneControls">
        <button class="sound motion" :aria-label="paused ? 'Play landscape' : 'Pause landscape'" :title="paused ? 'Play landscape' : 'Pause landscape'" @click="toggleMotion">
          <SiteIcon :name="paused ? 'play' : 'pause'" />
        </button>
        <OceanSound />
      </div>
    </div>
    <a class="scroll" href="#work" :inert="scrolled || undefined">
      <SiteIcon name="mouse" /><SiteIcon name="next" />Scroll down
    </a>
  </section>
  <a class="backTop" href="#home" aria-label="Back to top" title="Back to top" :inert="!showBackToTop || undefined">
    <SiteIcon name="next" />
  </a>
</template>
