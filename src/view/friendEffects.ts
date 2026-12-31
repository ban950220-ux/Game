/** 새 동료 다섯의 스킬 그림. 모두 기준 크기(폭 420)로 그린다. */
type Ctx = CanvasRenderingContext2D

const INK = '#2c1d3a'
const CREAM = '#fffaf0'

/** 날아가는 작은 물건들. 가운데가 (0, 0)이다 */
export type Prop = 'acorn' | 'note' | 'potato' | 'drop'

const PROPS: Record<Prop, (ctx: Ctx) => void> = {
  acorn: (ctx) => {
    outlined(ctx, '#d9a04c', () => { ctx.moveTo(-7, -1); ctx.quadraticCurveTo(-7, 8, 0, 11); ctx.quadraticCurveTo(7, 8, 7, -1) })
    outlined(ctx, '#6f4a34', () => { ctx.moveTo(-9, 0); ctx.quadraticCurveTo(-8, -9, 0, -9); ctx.quadraticCurveTo(8, -9, 9, 0) })
  },
  note: (ctx) => {
    ctx.strokeStyle = INK
    ctx.lineWidth = 6
    const stem = () => { ctx.beginPath(); ctx.moveTo(3, 6); ctx.lineTo(3, -9); ctx.quadraticCurveTo(9, -7, 9, -1); ctx.stroke() }
    stem()
    outlined(ctx, '#ffe45c', () => ctx.ellipse(-1, 7, 5.5, 4.2, -0.3, 0, Math.PI * 2))
    ctx.strokeStyle = '#ffe45c'
    ctx.lineWidth = 2.6
    stem()
  },
  potato: (ctx) => {
    outlined(ctx, '#b0533a', () => ctx.ellipse(0, 0, 14, 9, -0.5, 0, Math.PI * 2))
    ctx.fillStyle = '#ffcf5c'
    ctx.beginPath()
    ctx.ellipse(5, -4, 6, 4.5, -0.5, 0, Math.PI * 2)
    ctx.fill()
  },
  drop: (ctx) => outlined(ctx, '#7cc8f2', () => { ctx.moveTo(0, -9); ctx.quadraticCurveTo(8, 2, 0, 7); ctx.quadraticCurveTo(-8, 2, 0, -9) }),
}

export const PROP_SIZE = 36
/** PROP_SIZE 크기의 네모 가운데에 그린다 */
export function paintProp(ctx: Ctx, prop: Prop): void {
  ctx.translate(PROP_SIZE / 2, PROP_SIZE / 2)
  PROPS[prop](ctx)
}

function outlined(ctx: Ctx, color: string, path: () => void): void {
  ctx.beginPath()
  path()
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.6
  ctx.stroke()
}

/** 적에게 붙은 불씨. 터질 때가 가까우면 커진다 */
export function paintEmber(ctx: Ctx, hot: boolean): void {
  const k = hot ? 1.25 : 1
  ctx.translate(13, 15)
  ctx.scale(k, k)
  outlined(ctx, hot ? '#ff5a3c' : '#f58a3c', () => { ctx.moveTo(0, -11); ctx.quadraticCurveTo(9, 0, 6, 5); ctx.quadraticCurveTo(0, 10, -6, 5); ctx.quadraticCurveTo(-9, 0, 0, -11) })
  ctx.fillStyle = '#ffe98a'
  ctx.beginPath()
  ctx.ellipse(0, 3, 2.8, 3.8, 0, 0, Math.PI * 2)
  ctx.fill()
}

/** 부채꼴로 날아가는 가시. t는 0에서 1까지 */
export function paintNeedles(ctx: Ctx, x: number, y: number, angle: number, spread: number, reach: number, t: number): void {
  const count = Math.max(7, Math.round(spread * 14))
  const far = reach * (0.15 + 0.85 * t)
  for (let i = 0; i < count; i++) {
    const a = angle - spread + (spread * 2 * i) / (count - 1)
    const [c, s] = [Math.cos(a), Math.sin(a)]
    ctx.beginPath()
    ctx.moveTo(x + c * far, y + s * far)
    ctx.lineTo(x + c * (far - 22) - s * 4.5, y + s * (far - 22) + c * 4.5)
    ctx.lineTo(x + c * (far - 22) + s * 4.5, y + s * (far - 22) - c * 4.5)
    ctx.closePath()
    ctx.fillStyle = '#f3d9b4'
    ctx.fill()
    ctx.strokeStyle = INK
    ctx.lineWidth = 2.4
    ctx.stroke()
  }
}

/** 점에서 점으로 번지는 전기, 또는 톡톡 튀는 물수제비 */
export function paintChain(ctx: Ctx, points: { x: number; y: number }[], color: string, hops: boolean): void {
  const line = () => {
    ctx.beginPath()
    ctx.moveTo(points[0]!.x, points[0]!.y)
    points.slice(1).forEach((to, i) => {
      const from = points[i]!
      const [mx, my] = [(from.x + to.x) / 2, (from.y + to.y) / 2]
      if (hops) return ctx.quadraticCurveTo(mx, my - 40, to.x, to.y)
      ctx.lineTo(mx - 9, my - 5)
      ctx.lineTo(mx + 9, my + 5)
      ctx.lineTo(to.x, to.y)
    })
  }
  for (const [c, width] of [[INK, 9], [color, 5.5], ['#ffffff', 2]] as const) {
    line()
    ctx.strokeStyle = c
    ctx.lineWidth = width
    ctx.stroke()
  }
}

/** 쿵 떨어지는 참나무. 밑동의 아래가 (x, y)이고 처음에는 위에서 떨어진다 */
export function paintOak(ctx: Ctx, x: number, y: number, t: number): void {
  const drop = t < 0.3 ? (1 - t / 0.3) * 150 : 0
  const squash = t < 0.3 ? 1.12 : 1 - 0.22 * Math.max(0, 1 - (t - 0.3) / 0.25)
  ctx.save()
  ctx.translate(x, y - drop)
  ctx.scale(1 / squash, squash)
  outlined(ctx, '#8a5f3c', () => { ctx.moveTo(-15, 4); ctx.lineTo(-10, -46); ctx.lineTo(10, -46); ctx.lineTo(15, 4) })
  for (const [cx, cy, r] of [[-26, -58, 25], [26, -58, 25], [0, -78, 32]] as const) outlined(ctx, '#5db55c', () => ctx.arc(cx, cy, r, 0, Math.PI * 2))
  ctx.fillStyle = '#5db55c'
  ctx.beginPath()
  ctx.arc(0, -62, 27, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** 부채질 바람. (x, y)에서 위로 퍼진다 */
export function paintGust(ctx: Ctx, x: number, y: number, t: number): void {
  for (const [i, dx] of [-70, 0, 70].entries()) {
    const top = y - 60 - t * 210 - (i % 2) * 24
    const path = () => {
      ctx.beginPath()
      ctx.moveTo(x + dx * 0.5, top + 80)
      ctx.quadraticCurveTo(x + dx + 26, top + 40, x + dx, top + 10)
      ctx.quadraticCurveTo(x + dx - 14, top - 10, x + dx - 24, top + 12)
    }
    for (const [color, width] of [['#f58a3c', 9], [CREAM, 4.5]] as const) {
      path()
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.stroke()
    }
  }
}

/** 캠프파이어. 가운데가 (x, y)인 넓은 자리와 장작불 */
export function paintCampfire(ctx: Ctx, x: number, y: number, r: number, flat: number, sway: number): void {
  ctx.beginPath()
  ctx.ellipse(x, y, r, r * flat, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(245,138,60,.38)'
  ctx.fill()
  ctx.strokeStyle = '#c93a2b'
  ctx.lineWidth = 3
  ctx.setLineDash([9, 7])
  ctx.stroke()
  ctx.setLineDash([])
  ctx.save()
  ctx.translate(x, y + 10)
  for (const turn of [-0.35, 0.35]) {
    ctx.save()
    ctx.rotate(turn)
    outlined(ctx, '#8a5f3c', () => ctx.roundRect(-26, -4, 52, 9, 4))
    ctx.restore()
  }
  for (const [color, k] of [['#f0603a', 1], ['#ffd34d', 0.55]] as const) {
    const w = 20 * k
    const h = 50 * k
    const tip = sway * 6
    const flame = () => { ctx.moveTo(tip, -h); ctx.quadraticCurveTo(w * 1.5, -h * 0.3, w * 0.6, 0); ctx.quadraticCurveTo(0, 6, -w * 0.6, 0); ctx.quadraticCurveTo(-w * 1.5, -h * 0.3, tip, -h) }
    if (k === 1) outlined(ctx, color, flame)
    else {
      ctx.beginPath()
      flame()
      ctx.fillStyle = color
      ctx.fill()
    }
  }
  ctx.restore()
}

/** 웅크리기 동안 방어선을 따라 돋은 가시. 아래 가운데가 (x, y)인 넓은 반원 */
export function paintThorns(ctx: Ctx, x: number, y: number, rx: number, ry: number): void {
  ctx.beginPath()
  const n = 26
  for (let i = 0; i <= n * 2; i++) {
    const a = Math.PI + (Math.PI * i) / (n * 2)
    const k = i % 2 ? 17 : 0
    ctx.lineTo(x + Math.cos(a) * (rx + k), y + Math.sin(a) * (ry + k))
  }
  for (const [color, width] of [[INK, 9], ['#c98a55', 5]] as const) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
  }
}

/** 방어선이 채워질 때 떠오르는 더하기 표시 */
export function paintPlus(ctx: Ctx, x: number, y: number, r: number): void {
  for (const [color, width] of [[INK, r * 1.5], ['#8ef0a4', r * 0.75]] as const) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x - r, y)
    ctx.lineTo(x + r, y)
    ctx.moveTo(x, y - r)
    ctx.lineTo(x, y + r)
    ctx.stroke()
  }
}

/** 거품 목욕을 하는 동안 방어선에서 올라오는 비눗방울 */
export function paintSuds(ctx: Ctx, width: number, y: number, time: number): void {
  ctx.strokeStyle = '#ffffff'
  ctx.fillStyle = 'rgba(190,232,255,.55)'
  ctx.lineWidth = 2.4
  for (let i = 0; i < 12; i++) {
    const rise = (time * 0.45 + i * 0.37) % 1
    ctx.globalAlpha = 1 - rise
    ctx.beginPath()
    ctx.arc(((i * 97) % width) + Math.sin(time * 2 + i) * 5, y - rise * 62, 6 + (i % 4) * 2.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}
