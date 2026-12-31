import type { Enemy } from '../core/battle/types'

type Ctx = CanvasRenderingContext2D

/** 세탁 소용돌이가 남긴 물웅덩이 */
export function paintPuddle(ctx: Ctx, x: number, y: number, r: number, flat: number, turn: number): void {
  ctx.fillStyle = 'rgba(94,180,242,.55)'
  ctx.strokeStyle = '#3d86c9'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.ellipse(x, y, r, r * flat, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.strokeStyle = '#e8f8ff'
  ctx.lineWidth = 4
  for (const [size, start] of [[0.72, 0], [0.42, 2]] as const) {
    ctx.beginPath()
    ctx.ellipse(x, y, r * size, r * size * flat, 0, start - turn, start - turn + 3.8)
    ctx.stroke()
  }
}

/** 링크 '진흙탕'으로 질척해진 방어선 앞. (0, 0)에서 w x h 크기로 그린다 */
export function paintMud(ctx: Ctx, w: number, h: number): void {
  const wave = 12
  ctx.beginPath()
  ctx.moveTo(0, h)
  ctx.lineTo(0, wave)
  for (let x = 0; x < w; x += 60) ctx.quadraticCurveTo(x + 30, x % 120 ? wave * 2 : 0, x + 60, wave)
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fillStyle = 'rgba(122,82,52,.6)'
  ctx.fill()
  ctx.fillStyle = 'rgba(255,240,214,.35)'
  for (let i = 0; i < 14; i++) {
    ctx.beginPath()
    ctx.ellipse((i * 97 + 30) % w, wave * 2 + 14 + ((i * 53) % Math.max(1, h - 50)), 13 + (i % 3) * 5, 4, 0, 0, Math.PI * 2)
    ctx.fill()
  }
}

/** 비눗방울에 갇힌 적을 감싸는 방울 */
export function paintBubble(ctx: Ctx, e: Enemy, y: number): void {
  const r = e.radius * 1.55
  ctx.beginPath()
  ctx.arc(e.x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(190,232,255,.4)'
  ctx.fill()
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(e.x, y, r * 0.72, Math.PI * 1.05, Math.PI * 1.4)
  ctx.lineWidth = 4
  ctx.stroke()
}

/** 만화처럼 불끈 솟은 화 표시 */
export function paintAnger(ctx: Ctx, x: number, y: number, r: number): void {
  for (const [color, width] of [['#2c1d3a', 6], ['#ff5a5f', 3]] as const) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4
      const at = (turn: number, far: number) => [x + Math.cos(a + turn) * r * far, y + Math.sin(a + turn) * r * far] as const
      ctx.moveTo(...at(-0.55, 1))
      ctx.quadraticCurveTo(...at(0, 0.25), ...at(0.55, 1))
    }
    ctx.stroke()
  }
}

/** 먹구름에서 방어선으로 떨어지는 번개 */
export function paintBolt(ctx: Ctx, x: number, y: number, toX: number, toY: number): void {
  const line = () => {
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let i = 1; i < 5; i++) {
      const t = i / 5
      ctx.lineTo(x + (toX - x) * t + (i % 2 ? 16 : -16), y + (toY - y) * t)
    }
    ctx.lineTo(toX, toY)
  }
  for (const [color, width] of [['#2c1d3a', 15], ['#ffd34d', 9], ['#fffbe0', 3.5]] as const) {
    line()
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
  }
}

/** 방어선에서 위로 밀려가는 물결. y는 물마루의 높이 */
export function paintTide(ctx: Ctx, width: number, y: number, color: string): void {
  const crest = () => {
    ctx.beginPath()
    ctx.moveTo(0, y)
    for (let x = 0; x < width; x += 42) ctx.quadraticCurveTo(x + 21, y - 24, x + 42, y)
  }
  crest()
  ctx.lineTo(width, y + 46)
  ctx.lineTo(0, y + 46)
  ctx.fillStyle = color + 'aa'
  ctx.fill()
  crest()
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 5
  ctx.stroke()
}
