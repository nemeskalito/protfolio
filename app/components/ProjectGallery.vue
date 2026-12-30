<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import SiteIcon from './SiteIcon.vue'
import { shots } from '../lib/content'

const dialog = useTemplateRef<HTMLDialogElement>('viewer')
const imageArea = useTemplateRef<HTMLDivElement>('imageArea')
const tabs = useTemplateRef<HTMLElement>('tabs')
const active = ref(0)
const zoomed = ref(false)
const selected = computed(() => shots[active.value]!)
const count = computed(() => (active.value + 1) + ' / ' + shots.length)
let origin: [number, number] | null = null
let swiped = false
function setZoom(next: boolean) {
  zoomed.value = next
  if (imageArea.value) {
    imageArea.value.scrollLeft = 0
    imageArea.value.scrollTop = 0
  }
}
function select(index: number, focus = false) {
  setZoom(false)
  active.value = (index + shots.length) % shots.length
  if (focus) tabs.value?.querySelectorAll('button')[active.value]?.focus()
}
function start(event: PointerEvent) {
  swiped = false
  origin = null
  if (!event.isPrimary || zoomed.value) return
  origin = [event.clientX, event.clientY]
  if (event.pointerType === 'touch') (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}
function end(event: PointerEvent) {
  if (!origin) return
  const dx = event.clientX - origin[0]
  const dy = event.clientY - origin[1]
  origin = null
  if (Math.abs(dx) > Math.max(44, Math.abs(dy) * 1.5)) {
    swiped = true
    select(active.value + (dx < 0 ? 1 : -1))
  }
}
function enlarge(e: MouseEvent) {
  if (!swiped || !e.detail) dialog.value?.showModal()
  swiped = false
}
</script>

<template>
  <figure class="gallery">
    <button class="screen" aria-label="Enlarge screenshot" aria-haspopup="dialog"
      @click="enlarge" @pointerdown="start" @pointerup="end" @pointercancel="origin = null">
      <img v-for="(shot, i) in shots" :key="shot.title" :hidden="active !== i" width="1280" height="662"
        :src="shot.src" :alt="shot.alt" loading="lazy" draggable="false">
      <span><SiteIcon name="expand" /></span>
    </button>
    <figcaption class="controls">
      <div ref="tabs" class="choices" aria-label="ZarGates screenshots" role="group"
        @keydown.left.prevent="select(active - 1, true)" @keydown.right.prevent="select(active + 1, true)">
        <button v-for="(shot, i) in shots" :key="shot.title" :aria-pressed="active === i" @click="select(i)">{{ shot.title }}</button>
      </div>
      <span class="count" aria-live="polite">{{ count }}</span>
    </figcaption>
  </figure>
  <dialog ref="viewer" aria-label="ZarGates gallery" @close="setZoom(false)" @click.self="dialog?.close()"
    @keydown.left.prevent="select(active - 1)" @keydown.right.prevent="select(active + 1)">
    <div class="lightbar">
      <strong aria-live="polite">{{ selected.title }} · {{ count }}</strong>
      <button class="zoom" @click="setZoom(!zoomed)">{{ zoomed ? 'Fit image' : 'Zoom in' }}</button>
      <button class="close" aria-label="Close preview" autofocus @click="dialog?.close()"><SiteIcon name="close" /></button>
    </div>
    <div ref="imageArea" class="large" :class="{ zoomed }" @pointerdown="start" @pointerup="end" @pointercancel="origin = null">
      <img :src="selected.src" :alt="selected.alt" width="1280" height="662" loading="lazy" draggable="false">
    </div>
    <div class="paging"><button @click="select(active - 1)">Previous</button><button @click="select(active + 1)">Next</button></div>
  </dialog>
</template>
