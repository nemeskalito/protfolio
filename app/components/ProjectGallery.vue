<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import SiteIcon from './SiteIcon.vue'
import { shots } from '../lib/content'

const dialog = useTemplateRef<HTMLDialogElement>('viewer')
const tabs = useTemplateRef<HTMLElement>('tabs')
const active = ref(0)
const selected = computed(() => shots[active.value]!)
const count = computed(() => (active.value + 1) + ' / ' + shots.length)
let origin: { x: number, y: number, id: number } | null = null
let ignoreClick = false

function select(index: number, focus = false) {
  active.value = (index + shots.length) % shots.length
  if (focus) tabs.value?.querySelectorAll('button')[active.value]?.focus()
}
function start(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return
  ignoreClick = false
  origin = { x: event.clientX, y: event.clientY, id: event.pointerId }
  const target = event.currentTarget as HTMLElement
  target.setPointerCapture(event.pointerId)
}
function end(event: PointerEvent) {
  if (!origin || event.pointerId !== origin.id) return
  const dx = event.clientX - origin.x
  const dy = event.clientY - origin.y
  origin = null
  ignoreClick = Math.max(Math.abs(dx), Math.abs(dy)) > 10
  if (Math.abs(dx) >= Math.max(32, Math.abs(dy) * 1.3)) select(active.value + (dx < 0 ? 1 : -1))
}
function cancel() {
  origin = null
  ignoreClick = true
}
function show(e: MouseEvent) {
  if (!ignoreClick || !e.detail) dialog.value?.showModal()
}
function turn(e: MouseEvent) {
  if (ignoreClick && e.detail) return
  const bounds = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const back = e.detail && e.clientX < bounds.left + bounds.width / 2
  select(active.value + (back ? -1 : 1))
}
function key(e: KeyboardEvent) {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
  e.preventDefault()
  select(active.value + (e.key === 'ArrowRight' ? 1 : -1), !!tabs.value?.contains(e.target as Node))
}
</script>

<template>
  <figure class="gallery" aria-label="ZarGates website" @keydown="key">
    <button class="screen" aria-label="Open screenshot gallery" aria-haspopup="dialog"
      @click="show" @pointerdown="start" @pointerup="end" @pointercancel="cancel">
      <img v-for="(shot, i) in shots" :key="shot.title" :hidden="active !== i" width="1280" height="662"
        :src="shot.src" :alt="shot.alt" loading="lazy" draggable="false">
      <span class="openView"><SiteIcon name="expand" /></span>
    </button>
    <figcaption class="controls">
      <div ref="tabs" class="choices" aria-label="Choose a page" role="group">
        <button v-for="(shot, i) in shots" :key="shot.title" :aria-pressed="active === i" @click="select(i)">{{ shot.title }}</button>
      </div>
      <div class="inlinePaging">
        <button class="previous" aria-label="Previous screenshot" @click="select(active - 1)"><SiteIcon name="next" /></button>
        <span class="count" aria-live="polite">{{ count }}</span>
        <button class="forward" aria-label="Next screenshot" @click="select(active + 1)"><SiteIcon name="next" /></button>
      </div>
    </figcaption>
  </figure>
  <dialog ref="viewer" aria-label="ZarGates screenshots" @click.self="dialog?.close()" @keydown="key">
    <div class="lightbar">
      <strong aria-live="polite">{{ selected.title }}</strong>
      <button class="close" aria-label="Close preview" autofocus @click="dialog?.close()"><SiteIcon name="close" /></button>
    </div>
    <button class="large" aria-label="Browse screenshots. Tap left for previous, right for next." @click="turn"
      @pointerdown="start" @pointerup="end" @pointercancel="cancel">
      <img :key="selected.src" :src="selected.src" :alt="selected.alt" width="1280" height="662" draggable="false">
    </button>
    <div class="paging">
      <button class="previous" aria-label="Previous screenshot" @click="select(active - 1)"><SiteIcon name="next" /></button>
      <span class="count" aria-live="polite">{{ count }}</span>
      <button class="forward" aria-label="Next screenshot" @click="select(active + 1)"><SiteIcon name="next" /></button>
    </div>
  </dialog>
</template>
