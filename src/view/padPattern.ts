import type { ItemKind } from '../data/items'

/** 쿠션 하나에 그리는 방석 무늬. 메뉴 글자가 읽히도록 밝은 색으로만, 글자가 없는 양옆에 진하게 그린다. */
export function paintPadPattern(ctx: CanvasRenderingContext2D, pad: ItemKind, x: number, y: number, h: number): void {
  ctx.strokeStyle = ctx.fillStyle = '#fffaf0'
  ctx.lineCap = 'round'
  if (pad === 'cool-mat') {
    ctx.lineWidth = 2.4
    ctx.globalAlpha = 0.75
    for (const [dx, dy, r] of [[14, 0.34, 7], [90, 0.72, 8], [87, 0.26, 4.5], [17, 0.8, 5]] as const) snowflake(ctx, x + dx, y + h * dy, r)
  } else if (pad === 'pressure-mat') {
    for (let row = 0; row < 5; row++) {
      for (let i = 0; i < 8; i++) {
        const cx = 9 + i * 12 + (row % 2) * 6
        ctx.globalAlpha = cx < 24 || cx > 80 ? 0.6 : 0.22
        ctx.beginPath()
        ctx.ellipse(x + cx, y + 9 + row * 11, 3.8, 3.2, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  } else {
    // 누빈 마름모와 단추
    ctx.lineWidth = 2
    ctx.globalAlpha = 0.34
    ctx.beginPath()
    for (let i = -2; i < 6; i++) {
      ctx.moveTo(x + i * 26 - 3, y)
      ctx.lineTo(x + i * 26 + h - 3, y + h)
      ctx.moveTo(x + i * 26 + h + 3, y)
      ctx.lineTo(x + i * 26 + 3, y + h)
    }
    ctx.stroke()
    ctx.globalAlpha = 0.85
    for (const side of [13, 89]) {
      ctx.beginPath()
      ctx.ellipse(x + side, y + h / 2 + 2, 4, 3.4, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
}

function snowflake(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath()
  for (let i = 0; i < 3; i++) {
    const [c, s] = [Math.cos((i * Math.PI) / 3) * r, Math.sin((i * Math.PI) / 3) * r]
    ctx.moveTo(x - c, y - s)
    ctx.lineTo(x + c, y + s)
  }
  ctx.stroke()
}
