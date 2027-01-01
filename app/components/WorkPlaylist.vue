<script setup lang="ts">
import { onBeforeUnmount, ref, useTemplateRef } from 'vue'
import { claimAudio, releaseAudio } from '../lib/playback'
import SiteIcon from './SiteIcon.vue'

const track = useTemplateRef<HTMLAudioElement>('track')
const file = useTemplateRef<HTMLAnchorElement>('file')
const duration = ref(3742.746)
const elapsed = ref(0)
const playing = ref(false)
const waiting = ref(false)
const failed = ref(false)
let request = 0

function clock(value: number) {
  const total = Math.floor(value)
  const pad = (n: number) => String(n).padStart(2, '0')
  return Math.floor(total / 3600) + ':' + pad(Math.floor(total / 60) % 60) + ':' + pad(total % 60)
}
function attach() {
  const audio = track.value
  if (audio && !audio.src && file.value) {
    audio.preload = 'metadata'
    audio.src = file.value.href
  }
  return audio
}
function loaded() {
  const audio = track.value
  if (audio && Number.isFinite(audio.duration) && audio.duration > 0) duration.value = audio.duration
}
function sync() {
  const audio = track.value
  if (!audio) return
  elapsed.value = audio.ended ? 0 : audio.currentTime
  playing.value = !audio.paused && !audio.ended
  if (!playing.value) {
    waiting.value = false
    releaseAudio(pause)
  }
}
function pause() {
  request++
  track.value?.pause()
  playing.value = waiting.value = false
  releaseAudio(pause)
}
function onError() {
  pause()
  failed.value = true
}
async function toggle() {
  if (playing.value || waiting.value) return pause()
  const audio = attach()
  if (!audio) return
  claimAudio(pause)
  const id = ++request
  waiting.value = true
  if (failed.value) audio.load()
  failed.value = false
  try {
    await audio.play()
    if (id === request) sync()
  } catch {
    if (id === request) onError()
  } finally {
    if (id === request) waiting.value = false
  }
}
function seek(event: Event) {
  const audio = attach()
  if (!audio) return
  elapsed.value = (event.target as HTMLInputElement).valueAsNumber
  audio.currentTime = elapsed.value
}
onBeforeUnmount(pause)
</script>

<template>
  <section id="music" class="wrap playlist" aria-labelledby="playlistTitle">
    <div class="liner">
      <div class="record">
        <img src="/media/shore.webp" alt="" width="1672" height="941" loading="lazy">
        <div>
          <p class="label"><span class="bars" aria-hidden="true" :class="{ live: playing }"><i v-for="bar in 5" :key="bar" /></span>Work playlist</p>
          <h2 id="playlistTitle">Midnight Focus</h2>
          <p class="subtitle">Building What Others Can’t Imagine</p>
        </div>
      </div>
      <audio ref="track" preload="none" @loadedmetadata="loaded" @durationchange="loaded"
        @timeupdate="sync" @play="sync" @pause="sync" @ended="sync" @error="onError" />
      <div class="player">
        <button type="button" class="trackToggle" :aria-label="(playing || waiting ? 'Pause' : 'Play') + ' Midnight Focus'" @click="toggle">
          <SiteIcon :name="playing || waiting ? 'pause' : 'play'" />
        </button>
        <div class="timeline">
          <input type="range" min="0" :max="duration" step="1" :value="elapsed"
            :style="{ '--played': elapsed / duration * 100 + '%' }" aria-label="Playback position"
            :aria-valuetext="clock(elapsed) + ' of ' + clock(duration)" @input="seek">
          <div class="times"><span>{{ clock(elapsed) }}</span><span>{{ clock(duration) }}</span></div>
        </div>
      </div>
      <a ref="file" class="button outline downloadTrack" href="/media/midnight-focus.mp3" download="Midnight Focus.mp3">
        <SiteIcon name="download" />Download MP3
      </a>
      <p v-if="failed" class="problem" role="status">Playback failed. Try again or download the MP3.</p>
    </div>
  </section>
</template>

<style scoped>
.playlist{max-width:1420px;padding-block:2rem clamp(76px,8vw,140px)}
.liner{
 display:grid;grid-template-columns:auto minmax(210px,1fr) auto;align-items:center;
 gap:clamp(24px,4.2vw,80px);padding:clamp(24px,3vw,52px);
 border-radius:28px;border:1px solid #d5cdff38;
 background:radial-gradient(ellipse at 2% 110%,#58389163,transparent 58%),linear-gradient(112deg,#181533,#11182d)
}
.record,.player,.times{display:flex;align-items:center}
.record{gap:clamp(18px,2vw,36px)}
.record img{width:clamp(96px,9vw,154px);aspect-ratio:1;object-fit:cover;object-position:86% 54%;border-radius:16px}
.label{margin-bottom:.55rem;font-size:.88rem;gap:.55rem}
.bars{gap:2px;height:1.05rem}
.bars i{width:2px}
.live i{animation:audio .53s ease-in-out infinite alternate}
h2{font-size:clamp(1.65rem,2.1vw,2.55rem);line-height:1.2;letter-spacing:-.04em}
.subtitle{margin-top:.3rem;color:var(--muted);font-size:clamp(.89rem,1vw,1.05rem)}
.player{gap:1.25rem}
.trackToggle{
 width:52px;aspect-ratio:1;flex:none;border-radius:50%;display:grid;place-items:center;
 background:var(--orange);color:var(--night);transition:box-shadow .3s,background .25s,transform .25s
}
.trackToggle:hover{background:#ffbc83;box-shadow:0 0 26px #ff9e6030}
.trackToggle .icon{width:23px;height:23px}
.timeline{flex:1;min-width:0}
input{
 display:block;appearance:none;margin:0;width:100%;height:34px;cursor:pointer;
 background:linear-gradient(to right,var(--orange) var(--played),#ffffff36 var(--played)) center / 100% 4px no-repeat
}
input::-webkit-slider-thumb{appearance:none;width:14px;height:14px;border-radius:50%;background:#ffb37f}
input::-moz-range-thumb{width:14px;height:14px;border-radius:50%;border:0;background:#ffb37f}
input:focus-visible{outline:2px solid var(--ocean);outline-offset:1px}
.times{justify-content:space-between;font-size:.8rem;color:var(--muted);font-variant-numeric:tabular-nums}
.downloadTrack{min-height:46px;font-size:.95rem;padding:.8em 1.3em;justify-content:center}
.problem{grid-column:1 / -1;color:#ffd2af}
@media(max-width:1090px){
 .liner{grid-template-columns:1fr auto;gap:1.35rem}
 .player{grid-row:2;grid-column:1 / -1}
}
@media(max-width:680px){
 .playlist{padding-block:0 4.5rem}
 .liner{grid-template-columns:100%;padding:clamp(1rem,5vw,2rem);border-radius:22px;gap:1.25rem}
 .record{gap:.9rem}
 .record img{width:23%;border-radius:12px}
 .label{margin-bottom:.38rem;font-size:.79rem}
 h2{font-size:clamp(1.21rem,5.6vw,1.64rem)}
 .subtitle{font-size:.82rem;line-height:1.45}
 .player{gap:1rem}
 .trackToggle{width:46px}
}
</style>
