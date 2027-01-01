// Claim playback synchronously in the click handler, before any async audio startup.
let current: (() => void) | undefined

export function claimAudio(pause: () => void) {
  if (current !== pause) current?.()
  current = pause
}

export function releaseAudio(pause: () => void) {
  if (current === pause) current = undefined
}
