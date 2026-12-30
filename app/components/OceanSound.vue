<script setup lang="ts">
import { ref, onBeforeUnmount, onMounted } from 'vue'
const playing = ref(false)
const unavailable = ref(false)
let audio: AudioContext | undefined
let output: GainNode | undefined
let fade: ReturnType<typeof setTimeout>
let sequence = 0

function createSurf(ctx: AudioContext) {
  const buffer = ctx.createBuffer(2, 9 * ctx.sampleRate, ctx.sampleRate)
  for (let i = 0; i < 2; i++) {
    const data = buffer.getChannelData(i)
    for (let n = 0; n < data.length; n++) data[n] = Math.random() * 2 - 1
  }
  const noise = ctx.createBufferSource()
  noise.buffer = buffer
  noise.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 740
  filter.Q.value = 0.15
  const gain = ctx.createGain()
  gain.gain.value = 0.084
  const wave = ctx.createOscillator()
  wave.frequency.value = 0.13
  const swell = ctx.createGain()
  const surf = ctx.createGain()
  swell.gain.value = 0.043
  surf.gain.value = 355
  wave.connect(swell).connect(gain.gain)
  wave.connect(surf).connect(filter.frequency)
  const volume = ctx.createGain()
  volume.gain.value = 0
  noise.connect(filter).connect(gain).connect(volume).connect(ctx.destination)
  wave.start()
  noise.start()
  return volume
}
function pause() {
  sequence++
  playing.value = false
  clearTimeout(fade)
  if (!audio || !output) return
  output.gain.setTargetAtTime(0, audio.currentTime, 0.06)
  fade = setTimeout(() => { void audio?.suspend() }, 420)
}
async function toggle() {
  if (playing.value) return pause()
  const attempt = ++sequence
  clearTimeout(fade)
  try {
    audio ??= new AudioContext()
    output ??= createSurf(audio)
    await audio.resume()
    if (attempt !== sequence) return
    output.gain.setTargetAtTime(1, audio.currentTime, 0.16)
    playing.value = true
  } catch {
    unavailable.value = true
    if (audio) void audio.close()
    audio = undefined
  }
}
function onVisibility() { if (document.hidden) pause() }
onMounted(() => document.addEventListener('visibilitychange', onVisibility))
onBeforeUnmount(() => {
  sequence++
  clearTimeout(fade)
  document.removeEventListener('visibilitychange', onVisibility)
  if (audio) void audio.close()
})
</script>

<template>
  <button class="sound" :disabled="unavailable" :aria-pressed="playing"
    :aria-label="unavailable ? 'Audio unavailable' : 'Ocean sounds'"
    :title="unavailable ? 'Audio unavailable' : playing ? 'Mute ocean sounds' : 'Play ocean sounds'" @click="toggle">
    <span class="bars" aria-hidden="true"><i v-for="n in 5" :key="n" /></span>
  </button>
</template>
