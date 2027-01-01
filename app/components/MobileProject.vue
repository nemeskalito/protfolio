<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { gsap } from 'gsap'
import SiteIcon from './SiteIcon.vue'
import { links } from '../lib/content'
import { mobileScreens as screens } from '../lib/mobile'

const selected = ref(0)
const current = computed(() => screens[selected.value]!)
const stage = useTemplateRef<HTMLDivElement>('stage')
const labels = useTemplateRef<HTMLDivElement>('labels')
const pose = { x: 0, yaw: 0, pitch: 0 }
let motion: MediaQueryList | undefined
let gesture: { x: number, y: number, id: number } | null = null

function paint() {
  const style = stage.value?.style
  style?.setProperty('--travel', pose.x + 'px')
  style?.setProperty('--yaw', pose.yaw + 'deg')
  style?.setProperty('--pitch', pose.pitch + 'deg')
  style?.setProperty('--glint', (pose.yaw * 5 - 16) + '%')
}
function tilt(x = 0, y = 0) {
  if (!motion?.matches) return
  gsap.to(pose, {
    x: x * 25, yaw: x * 15, pitch: y * -6, ease: 'power3.out',
    duration: x || y ? 0.4 : 0.75, overwrite: true, onUpdate: paint,
  })
}
function reset() {
  gsap.killTweensOf(pose)
  pose.x = pose.yaw = pose.pitch = 0
  paint()
}
function choose(index: number, focus = false) {
  selected.value = (index + screens.length) % screens.length
  if (focus) labels.value?.querySelectorAll('button')[selected.value]?.focus()
}
function press(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0) return
  gesture = { x: e.clientX, y: e.clientY, id: e.pointerId }
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function steer(e: PointerEvent) {
  if (!motion?.matches || !stage.value || (e.pointerType === 'touch' && !gesture)) return
  const box = stage.value.getBoundingClientRect()
  const clamp = (x: number) => Math.max(-1, Math.min(1, x))
  tilt(clamp((e.clientX - box.left - box.width / 2) / Math.min(165, box.width / 2)),
    clamp(2 * (e.clientY - box.top) / box.height - 1))
}
function release(e: PointerEvent) {
  if (!gesture || gesture.id !== e.pointerId) return
  const dx = e.clientX - gesture.x
  const dy = e.clientY - gesture.y
  if (Math.abs(dx) > Math.max(34, 1.4 * Math.abs(dy))) choose(selected.value + (dx < 0 ? 1 : -1))
  gesture = null
  tilt()
}
function cancel() {
  gesture = null
  tilt()
}
function navigate(e: KeyboardEvent) {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return
  e.preventDefault()
  const index = e.key === 'Home' ? 0 : e.key === 'End' ? screens.length - 1 : selected.value + (e.key === 'ArrowRight' ? 1 : -1)
  choose(index, !!labels.value?.contains(e.target as Node))
}
onMounted(() => {
  motion = window.matchMedia('(prefers-reduced-motion: no-preference)')
  motion.addEventListener('change', reset)
})
onBeforeUnmount(() => {
  motion?.removeEventListener('change', reset)
  gsap.killTweensOf(pose)
})
</script>

<template>
  <article class="mobileProject" aria-labelledby="miniApps" aria-roledescription="carousel" @keydown="navigate">
    <div class="mobileCopy">
      <p class="label"><SiteIcon name="telegram" />ZarGates on Telegram</p>
      <h3 id="miniApps">Two mini apps</h3>
      <p class="mobileLead">I worked on two sides of the ZarGates experience in Telegram. One lets you create a game with Stacia. The other takes you into the game world.</p>
      <div ref="labels" role="group" aria-label="Choose a screen" class="screenList">
        <button v-for="(slide, i) of screens" :key="slide.name" :aria-pressed="i === selected" @click="choose(i)">
          <span class="index">0{{ i + 1 }}</span>{{ slide.name }}
          <span class="groupName">Bot {{ slide.group }}</span>
        </button>
      </div>
      <div class="pageNote" aria-live="polite" aria-atomic="true">
        <div :key="current.name">
          <h4>{{ current.title }}</h4>
          <p>{{ current.caption }}</p>
          <a class="openTelegram" :href="current.group === 1 ? links.studio : links.bot" target="_blank" rel="noopener noreferrer">
            <SiteIcon name="telegram" />{{ current.group === 1 ? 'Open Game Studio' : 'Open ZarGates' }}
            <SiteIcon name="next" />
          </a>
        </div>
      </div>
    </div>
    <figure class="phoneGallery">
      <div ref="stage" class="phoneStage" @pointermove="steer" @pointerleave="tilt()">
        <div class="handset" @pointerdown="press" @pointerup="release" @pointercancel="cancel">
          <div class="glass">
            <div class="screenTrack" :style="{ transform: 'translate3d(' + (-100 * selected) + '%,0,0)' }">
              <img v-for="(slide,i) of screens" :key="slide.src" :src="slide.src" :alt="slide.alt"
                width="1125" height="2436" :class="{ trimBar: slide.group === 2 }" :aria-hidden="i !== selected" draggable="false" loading="lazy">
            </div>
            <span class="reflection" aria-hidden="true" />
          </div>
        </div>
      </div>
      <figcaption class="phoneControls">
        <button aria-label="Previous screen" class="prevScreen" @click="choose(selected - 1)"><SiteIcon name="next" /></button>
        <span class="phoneCount">0{{ selected + 1 }} / 0{{ screens.length }}</span>
        <button aria-label="Next screen" class="nextScreen" @click="choose(selected + 1)"><SiteIcon name="next" /></button>
      </figcaption>
    </figure>
  </article>
</template>
