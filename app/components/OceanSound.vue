<script setup lang="ts">
import { ref, onBeforeUnmount, onMounted } from 'vue'

import { claimAudio, releaseAudio } from '../lib/playback'

const playing = ref(false)
const unavailable = ref(false)
let audio: AudioContext | undefined
let output: GainNode | undefined
let schedule: ReturnType<typeof setInterval> | undefined
let fade: ReturnType<typeof setTimeout> | undefined
let sequence = 0

// Eight slow bars of electric piano. The audio clock times each note, while
// the timer only fills the next bar. Pausing suspends the same clock.
const bars = [
  [53, 60, 64, 69, 72], [48, 55, 64, 67, 74],
  [50, 57, 65, 69, 72], [43, 55, 62, 69, 67],
  [53, 60, 64, 69, 76], [52, 60, 67, 72, 74],
  [50, 57, 65, 69, 67], [48, 55, 64, 67, 72],
] as const

function createPiano(ctx: AudioContext) {
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  const tone = ctx.createPeriodicWave(new Float32Array(5), new Float32Array([0, 1, .17, .044, .014]))
  const echo = ctx.createDelay()
  echo.delayTime.value = .39
  const wet = ctx.createGain()
  wet.gain.value = .14
  echo.connect(wet).connect(master)
  const beat = 60 / 66
  let cursor = ctx.currentTime + .08
  let index = 0
  function fill() {
    if (ctx.state !== 'running') return
    if (cursor < ctx.currentTime) cursor = ctx.currentTime + .05
    while (cursor < ctx.currentTime + 1.5) {
      const chord = bars[index % bars.length]!
      const offsets = index % 2 ? [0, .56, 1.12, 2.6, 3.08] : [0, .48, 1.5, 2.05, 3.5]
      chord.forEach((key, i) => {
        const oscill = ctx.createOscillator()
        oscill.setPeriodicWave(tone)
        oscill.frequency.value = 440 * 2 ** ((key - 69) / 12)
        const amp = ctx.createGain()
        const time = cursor + offsets[i]! * beat
        const peak = i === 0 ? .051 : i === 4 ? .029 : .038
        amp.gain.setValueAtTime(0, time)
        amp.gain.linearRampToValueAtTime(peak, time + .075)
        amp.gain.exponentialRampToValueAtTime(peak * .5, time + .53)
        amp.gain.exponentialRampToValueAtTime(.00001, time + 4.1)
        oscill.connect(amp)
        amp.connect(master)
        amp.connect(echo)
        oscill.onended = () => { oscill.disconnect(); amp.disconnect() }
        oscill.start(time)
        oscill.stop(time + 4.12)
      })
      index++
      cursor += beat * 4
    }
  }
  fillBar = fill
  return master
}
let fillBar: (() => void) | undefined
function pause() {
  releaseAudio(pause)
  sequence++
  playing.value = false
  clearInterval(schedule)
  clearTimeout(fade)
  if (!audio || !output) return
  output.gain.setTargetAtTime(0, audio.currentTime, .075)
  fade = setTimeout(() => { void audio?.suspend() }, 500)
}
async function toggle() {
  if (playing.value) return pause()
  claimAudio(pause)
  const attempt = ++sequence
  clearTimeout(fade)
  try {
    audio ??= new AudioContext()
    output ??= createPiano(audio)
    await audio.resume()
    if (attempt !== sequence) return
    output.gain.setTargetAtTime(.85, audio.currentTime, .2)
    fillBar?.()
    schedule = setInterval(() => fillBar?.(), 450)
    playing.value = true
  } catch {
    if (attempt !== sequence) return
    releaseAudio(pause)
    unavailable.value = true
    if (audio) void audio.close()
    audio = undefined
    output = undefined
    fillBar = undefined
  }
}
function onVisibility() { if (document.hidden) pause() }
onMounted(() => document.addEventListener('visibilitychange', onVisibility))
onBeforeUnmount(() => {
  releaseAudio(pause)
  sequence++
  clearInterval(schedule)
  clearTimeout(fade)
  document.removeEventListener('visibilitychange', onVisibility)
  if (audio) void audio.close()
})
</script>

<template>
  <button class="sound" :disabled="unavailable" :aria-pressed="playing"
    :aria-label="unavailable ? 'Audio unavailable' : 'Soft piano'"
    :title="unavailable ? 'Audio unavailable' : playing ? 'Pause piano' : 'Play soft piano'" @click="toggle">
    <span class="bars" aria-hidden="true"><i v-for="n in 5" :key="n" /></span>
  </button>
</template>
