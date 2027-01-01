// The pixel grid is shared with the 1672 by 941 panorama. Both layers use
// exactly the same cover crop, including the small-screen sky mask.
type Pen = CanvasRenderingContext2D
const { sin, cos, floor, round, max, min, PI } = Math
function block(p: Pen, colour: string, x: number, y: number, w = 2, h = 2) {
  p.fillStyle = colour
  p.fillRect(round(x), round(y), round(w), round(h))
}
function run(p: Pen, c: string, ax: number, ay: number, bx: number, by: number, r = 2) {
  const count = max(1, Math.ceil(max(Math.abs(bx - ax), Math.abs(by - ay)) / r))
  p.fillStyle = c
  for (let k = 0; k <= count; k++) {
    p.fillRect(round(ax + (bx - ax) * k / count), round(ay + (by - ay) * k / count), r, r)
  }
}
function seeded(start = 11) {
  let seed = start
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// Build the cloud banks once. Each billow has a dark underside and a sunlit rim.
function cloudBank(seed: number, warm: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 300
  canvas.height = 78
  const p = canvas.getContext('2d')!
  const rand = seeded(seed)
  const billows = Array.from({ length: 19 }, (_, j) => {
    const x = 14 + j * 14
    const scale = sin(j / 18 * PI)
    return { x, r: 10 + scale * (22 + rand() * 18), h: 2 + scale * (7 + rand() * 25) }
  })
  for (let x = 0; x < 298; x += 3) {
    let h = 0
    for (const q of billows) {
      h = max(h, q.h * Math.sqrt(max(0, 1 - ((x - q.x) / q.r) ** 2)))
    }
    const edge = 56 - x * 0.045 + 2.5 * sin(x / 34) + 1.5 * rand()
    const y = edge - h + (rand() - .5) * 4
    if (h < 2) continue
    block(p, warm ? '#ffb17a' : '#f47fba', x, y, 3, h)
    block(p, warm ? '#fc5d81' : '#a346a2', x, y + 2 + 3 * rand(), 3, max(1, h - 2))
    block(p, warm ? '#9a397f' : '#582883', x, edge - h * .55 + rand() * 3, 3, h * .55)
    if (rand() < .18) block(p, warm ? '#f07883' : '#9d4db3', x, edge + 4 + rand() * 6, 8 + rand() * 22, 2)
  }
  return canvas
}

function plants() {
  const random = seeded(277)
  const blades = []
  for (const [left, right, y0, y1, count] of [
    [500, 1100, 942, 798, 230], [1280, 1660, 831, 744, 156],
    [1458, 1665, 691, 601, 94], [910, 1085, 955, 900, 82],
    [1240, 1330, 951, 921, 45], [1390, 1500, 910, 859, 45],
  ] as const) {
    for (let i = 0; i < count; i++) {
      const t = random()
      blades.push({
        x: left + (right - left) * t, y: y0 + t * (y1 - y0) + random() * 20,
        height: 7 + random() ** 2 * 39, lean: (random() - .45) * 19, phase: random() * 2,
        shade: random(), golden: random() < .065,
      })
    }
  }
  return blades
}

function twigs() {
  const random = seeded(43)
  const sprigs = []
  for (const [x0, y0, length, depth] of [
    [1614, 68, 160, 1], [1605, 86, 221, 1], [1601, 190, 276, 1],
    [1551, 251, 146, 1], [1548, 358, 181, 1], [1550, 317, 92, .8],
    [1511, 479, 51, .5], [1510, 500, 62, .5], [1510, 527, 63, .55],
    [37, 556, -58, .62], [33, 615, -73, .65], [104, 681, -33, .45],
  ] as const) {
    const tips = Array.from({ length: 42 }, () => ({
      u: random(), w: (3 + random() * 15) * depth, h: (random() - .46) * 43 * depth,
    }))
    sprigs.push({ x0, y0, length, depth, tips })
  }
  return sprigs
}

// The common gust travels across the slope. Stiffer branches lag the grass.
export const wind = (x: number, t: number) =>
  .66 * sin(t * 1.9 - x / 92) + .36 * sin(t * 3.2 - x / 38) + .2 * cos(t * 4.7 - x / 22)

function programmer(p: Pen, t: number) {
  const breath = (1 + sin(t * 1.9)) * 1.5
  const typing = t % 6.6 < 4.8
  const stroke = typing ? max(0, sin(t * 14)) * 3 : 0
  // The keyboard, hand, wrist and forearm move about different pivots.
  block(p, '#0f0b22', 1291, 639, 34, 3)
  const reach = 1316 + round(2 * sin(t * 3)) + (typing ? 0 : 6)
  run(p, '#191027', 1350, 651, reach + 9, 640 - stroke, 8)
  run(p, '#ec834d', 1336, 644, reach, 638 - stroke, 5)
  run(p, '#ffcb83', 1333, 642, reach + 1, 637 - stroke, 3)
  for (let f = 0; f < 3; f++) {
    const k = typing ? max(0, sin(t * 14 + f * 2)) * 3 : 0
    run(p, f ? '#e79b66' : '#fff3bb', reach + f * 3, 638 - stroke, reach - 5 + f * 4, 641 - k, 2)
  }
  run(p, '#140922', 1357, 654, 1333, 640 - stroke, 12)
  run(p, '#351052', 1357, 653, 1334, 640 - stroke, 9)
  run(p, '#a33755', 1334, 639 - stroke, 1330, 647 - stroke, 3)
  run(p, '#ffb453', 1334, 639 - stroke, 1331, 644 - stroke, 2)
  const y = 551 - breath
  run(p, '#170c26', 1366, y + 6, 1393, y - 1, 9)
  run(p, '#250e44', 1393, y, 1420, y - 1, 8)
  run(p, '#63306e', 1365, y + 6, 1392, y - 1, 3)
  run(p, '#ffaf50', 1359, y + 9, 1374, y + 3, 2)
  // Wind catches individual locks above the hood.
  for (let j = 0; j < 8; j++) {
    const x = 1354 + 5.7 * j
    const yy = 496 + (j - 4) ** 2 * .64
    const dx = wind(x + j * 5, t) * 5
    run(p, '#14091b', x, yy, x - 5 + dx, yy - 8, 3)
    run(p, j < 3 ? '#ffbf52' : '#190c22', x - 5 + dx, yy - 8, x - 10 + dx, yy - 6 - dx / 3)
  }
  // Animated pixel code follows the perspective of the laptop panel.
  for (let row = 0; row < 6; row++) {
    const x = 1286 + row * 1.24
    const lineY = 603 + row * 4.8
    block(p, '#1a1b47', x, lineY - 1, 43, 5)
    block(p, '#92baff', x + 1, lineY, 2, 1.6)
    const length = row === 5 ? min(29, floor((t % 6.6) * 6.6)) : 8 + (row * 17 + floor(t / 6.6) * 5) % 25
    const indent = x + 5 + (row % 3) * 2
    block(p, row % 2 ? '#f988e3' : '#65e6ff', indent, lineY, length, 1.5)
    if (row === 5 && t % .9 < .58) block(p, '#ffffff', indent + length + 1, lineY - 1, 2, 3)
  }
}

export function mountLandscape(canvas: HTMLCanvasElement) {
  const p = canvas.getContext('2d')
  if (!p) return
  const rand = seeded(91)
  const trees = twigs()
  const grass = plants()
  const clouds = [
    { x: 704, y: 198, speed: 9, size: .83, alpha: .36 },
    { x: 905, y: 79, speed: 5, size: .55, alpha: .36 },
    { x: 1297, y: 318, speed: 12, size: .61, alpha: .44 },
    { x: 970, y: 404, speed: 8, size: .86, alpha: .59 },
    { x: 1198, y: 420, speed: 7, size: .64, alpha: .52 },
    { x: 562, y: 359, speed: 10, size: .81, alpha: .37 },
  ].map((spec, i) => ({...spec, sprite:cloudBank(283 + i * 27, spec.y > 380)}))
  const waves = Array.from({length: 160}, () => {
    const y = 602 + rand() * 123
    const x = 965 + rand() * (y < 680 ? 294 : 142)
    return { x, y, l: rand() * 19, phase: rand() * 6.28, warm: x > 1123 }
  })
  const lights = Array.from({length: 28}, () => ({
    x: rand() * 1010 + 645, y: 825 + rand() * 110, seed: rand() * 40,
  }))
  const draw = (t: number) => {
    p.clearRect(0, 0, canvas.width, canvas.height)
    p.imageSmoothingEnabled = false
    for (const q of clouds) {
      const x = 1580 - ((1580 - q.x + t * q.speed) % 1470)
      p.globalAlpha = q.alpha * min(1, (1580 - x) / 230, (x - 110) / 225)
      // The moving hair starts at y=486. Keep the entire cloud sprite in the sky.
      const height = round(78 * q.size)
      const y = min(476 - height, round(q.y + 3 * sin(t / 3 + q.x)))
      p.drawImage(q.sprite, round(x), y, round(300 * q.size), height)
    }
    p.globalAlpha = 1
    // A small flock crosses the sun. Near and far wings have different spans.
    for (let j = 0; j < 5; j++) {
      const x = 1470 - ((t * 29 + 323) % 1450) + j * 24
      const y = 429 + sin(x / 126 + j * .3) * 22 + Math.abs(j - 2) * 9
      const flap = sin(t * 5 + j * .8) * 4
      p.globalAlpha = .8 * max(0, min(1, (x - 640) / 180, (1440 - x) / 100))
      run(p, '#241439', x, y, x + 7, y - 2 - flap)
      run(p, '#241439', x, y, x - 6, y - 2 - flap)
    }
    for (const q of waves) {
      const wave = cos(t * 2.7 + q.phase + q.x * .02)
      p.globalAlpha = .6 * (wave * .5 + .5)
      block(p, q.warm ? '#fffcb0' : '#74deff', q.x + sin(t + q.phase) * 9, q.y, 1 + q.l * (.66 + wave * .34))
    }
    p.globalAlpha = 1
    for (const tree of trees) {
      const {x0,y0,length,depth} = tree
      const sway = depth * (5 * wind(y0, t * .74) + 2.4 * sin(t + x0))
      const x1 = x0 - length + sway
      const y1 = y0 + Math.abs(length) * .32 + sway
      run(p, '#080d1b', x0, y0, x1, y1, 4)
      for (const tip of tree.tips) {
        const x = x0 + (x1 - x0) * tip.u
        const y = y0 + (y1 - y0) * tip.u
        const xx = x - Math.sign(length) * tip.w + sway * tip.u
        const yy = y + tip.h
        run(p, '#080c1a', x, y, xx, yy, 4)
        block(p, '#0f1b2c', xx - 2, yy + 2, 6, 3)
        if (tip.u > .87 && length > 0) block(p, '#a84039', xx - 3, yy - 1, 3, 2)
      }
    }
    programmer(p, t)
    for (const g of grass) {
      const bend = g.lean + .35 * g.height * wind(g.x + g.phase * 9, t)
      const mid = g.x + .26 * bend
      const ym = g.y - .56 * g.height
      const ty = g.y - g.height + Math.abs(bend) * .18
      const tip = g.x + bend
      run(p, g.shade < .35 ? '#132626' : '#344821', g.x, g.y, mid, ym, 3)
      run(p, g.shade < .35 ? '#365128' : g.shade < .9 ? '#7a8525' : '#cda622', mid, ym, tip, ty)
      if (g.golden) {
        run(p, '#facc24', tip, ty, tip + bend * .28, ty - 6, 3)
        block(p, '#ffef72', tip + bend * .28, ty - 6, 3, 2)
      }
    }
    for (const f of lights) {
      const x = f.x + 17 * sin(f.seed + t * .8)
      const y = f.y - (f.x - 600) * .23 + 15 * cos(t + f.seed)
      p.globalAlpha = max(0, sin(t * 1.42 + f.seed)) * .88
      block(p, '#ffd13338', x - 3, y - 3, 9, 9)
      block(p, '#fff6a0', x, y, 3, 3)
    }
    p.globalAlpha = 1
  }
  let frame = 0, last = 0, seconds = 0
  let visible = true
  const render = (now: number) => {
    if (now - last >= 1000 / 24) {
      seconds += min((now - last) * .001, .08)
      last = now
      draw(seconds)
    }
    frame = requestAnimationFrame(render)
  }
  const update = () => {
    cancelAnimationFrame(frame)
    if (visible && !document.hidden) frame = requestAnimationFrame(render)
  }
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    update()
  }) : undefined
  observer?.observe(canvas)
  document.addEventListener('visibilitychange', update)
  update()
  return () => {
    observer?.disconnect()
    document.removeEventListener('visibilitychange', update)
    cancelAnimationFrame(frame)
    p.clearRect(0, 0, canvas.width, canvas.height)
  }
}
