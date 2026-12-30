import { speedFactor } from '../core/battle/combat'
import type { Battle, BattleEvent, Enemy, Shot, UnitState } from '../core/battle/types'
import type { Element, UnitId } from '../core/types'
import { SKILLS } from '../data/companions'
import { ELEMENT_IDS, ELEMENTS } from '../data/elements'
import { formatNumber } from '../ui/format'
import { ELEMENT_ICONS } from './elementIcons'
import { SPRITE_FOOT, type SpriteBank } from './sprites'

/** 전투 그림의 기준 크기. 실제 화면에는 비율대로 늘려 그린다. */
export const VIEW = { width: 420, height: 460 }

const INK = '#2c1d3a'
const CREAM = '#fffaf0'
const CUSHIONS = ['#f2b84b', '#a99be8', '#5fb7c4', '#ef7f92']
const CUSHION_TOP = 402
const UNIT_FOOT = 416
/** 방어선 체력이 이 아래면 강아지가 걱정한다 */
const WORRY_BELOW = 0.3
const MAX_NUMBERS = 36
const MERGE_NUMBERS_WITHIN = 0.14

/** 전장을 비스듬히 내려다본 모습으로 옮긴다. */
const TILT = 0.6
const toView = (y: number) => 72 + y * TILT

const UNIT_SIZE: Record<UnitId, number> = { dog: 168, cat: 94, owl: 94, chick: 94, mole: 96, sparrow: 96, worm: 96 }
/** 적 반지름의 몇 배로 그릴지 */
const ENEMY_SIZE = { blanket: 3.8, dust: 3.2, ramen: 4.2, bug: 4.7 }

type Fx =
  | { kind: 'number'; at: number; x: number; y: number; enemyId: number; damage: number; crit: boolean; multiplier: number }
  | { kind: 'burst'; at: number; x: number; y: number; color: string; size: number }
  | { kind: 'ring'; at: number; x: number; y: number; color: string; size: number }
  | { kind: 'beam'; at: number; x: number; y: number; toX: number; toY: number; color: string; size: number }
  | { kind: 'tint'; at: number; color: string }
  | { kind: 'message'; at: number; x: number; y: number }

const LIFE: Record<Fx['kind'], number> = { number: 0.7, burst: 0.3, ring: 0.4, beam: 0.22, tint: 0.35, message: 0.45 }

/** 전투 상태를 캔버스에 그린다. 규칙에는 손대지 않고, 일어난 일을 받아 효과만 보탠다. */
export class BattleView {
  private fx: Fx[] = []
  private readonly hitAt = new Map<number, number>()
  private readonly biteAt = new Map<number, number>()
  private readonly shotAt = new Map<UnitId, number>()
  private readonly callout = new Map<UnitId, { text: string; at: number }>()
  private wallHitAt = -9
  private numberSide = 0
  private readonly icons = Object.fromEntries(
    ELEMENT_IDS.map((e) => [e, new Path2D(ELEMENT_ICONS[e])]),
  ) as Record<Element, Path2D>
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(private readonly bank: SpriteBank) {}

  handle(b: Battle, events: BattleEvent[], now: number): void {
    for (const e of events) {
      switch (e.type) {
        case 'hit': {
          if (now - (this.hitAt.get(e.enemyId) ?? -9) > 0.25) this.hitAt.set(e.enemyId, now)
          this.addNumber(e, now)
          break
        }
        case 'kill':
          this.fx.push({ kind: 'burst', at: now, x: e.x, y: toView(e.y), color: CREAM, size: e.role === 'normal' ? 24 : 70 })
          this.hitAt.delete(e.enemyId)
          this.biteAt.delete(e.enemyId)
          break
        case 'shoot':
          this.shotAt.set(e.unit, now)
          break
        case 'wall-hit':
          this.biteAt.set(e.enemyId, now)
          this.wallHitAt = now
          if (b.enemies.find((q) => q.id === e.enemyId)?.kind === 'bug') {
            this.fx.push({ kind: 'message', at: now, x: e.x, y: toView(e.y) })
          }
          break
        case 'skill':
          this.showSkill(b, e, now)
          break
      }
    }
    const numbers = this.fx.filter((f) => f.kind === 'number')
    if (numbers.length > MAX_NUMBERS) {
      const drop = new Set<Fx>(numbers.slice(0, numbers.length - MAX_NUMBERS))
      this.fx = this.fx.filter((f) => !drop.has(f))
    }
  }

  /** 같은 적이 거의 동시에 맞으면 숫자를 하나로 합친다. */
  private addNumber(e: Extract<BattleEvent, { type: 'hit' }>, now: number): void {
    const last = this.fx.findLast((f) => f.kind === 'number' && f.enemyId === e.enemyId)
    if (last?.kind === 'number' && now - last.at < MERGE_NUMBERS_WITHIN) {
      last.damage += e.damage
      last.crit ||= e.crit
      last.multiplier = Math.max(last.multiplier, e.multiplier)
      return
    }
    // 이어지는 숫자가 겹치지 않게 번갈아 좌우로 벌린다
    this.numberSide = (this.numberSide + 1) % 3
    this.fx.push({
      kind: 'number', at: now, x: e.x + (this.numberSide - 1) * 15, y: toView(e.y) - 14 - (this.numberSide % 2) * 9,
      enemyId: e.enemyId, damage: e.damage, crit: e.crit, multiplier: e.multiplier,
    })
  }

  private showSkill(b: Battle, e: Extract<BattleEvent, { type: 'skill' }>, now: number): void {
    const skill = SKILLS[e.skill]!
    const element = b.units.find((u) => u.id === e.unit)?.element
    const color = element ? ELEMENTS[element].color : '#ffd84d'
    this.callout.set(e.unit, { text: skill.name, at: now })
    const { effect } = skill
    if (effect.type !== 'damage') return
    const from = { x: e.x, y: UNIT_FOOT - 60 }
    const first = e.targets[0]!
    if (effect.shape === 'area') {
      this.fx.push({ kind: 'ring', at: now, x: first.x, y: toView(first.y), color, size: e.radius })
    } else if (effect.shape === 'line') {
      const dx = first.x - e.x
      const dy = toView(first.y) - from.y
      const reach = 480 / (Math.hypot(dx, dy) || 1)
      this.fx.push({ kind: 'beam', at: now, ...from, toX: from.x + dx * reach, toY: from.y + dy * reach, color, size: e.radius * 1.3 })
    } else if (effect.shape === 'all') {
      this.fx.push({ kind: 'tint', at: now, color })
    } else {
      for (const t of e.targets) {
        this.fx.push({ kind: 'beam', at: now, ...from, toX: t.x, toY: toView(t.y), color, size: 7 })
      }
    }
    for (const t of e.targets.slice(0, 24)) {
      this.fx.push({ kind: 'burst', at: now, x: t.x, y: toView(t.y), color, size: 20 })
    }
  }

  /** lead는 마지막 칸 뒤로 지난 시간(초). 총알을 그만큼 앞으로 그려 움직임을 부드럽게 한다. */
  draw(ctx: CanvasRenderingContext2D, b: Battle, scale: number, now: number, lead: number): void {
    this.fx = this.fx.filter((f) => now - f.at < LIFE[f.kind])
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.lineJoin = ctx.lineCap = 'round'
    this.sprite(ctx, 'bedroom', 0, 0, VIEW.width, scale)
    this.drawZones(ctx, b)
    const tint = this.fx.findLast((f) => f.kind === 'tint')
    if (tint && !this.calm) {
      ctx.globalAlpha = 0.28 * (1 - (now - tint.at) / LIFE.tint)
      ctx.fillStyle = tint.color
      ctx.fillRect(0, 0, VIEW.width, VIEW.height)
      ctx.globalAlpha = 1
    }
    for (const e of [...b.enemies].sort((p, q) => p.y - q.y)) this.drawEnemy(ctx, e, scale, now)
    if (b.shield > 0) this.drawShield(ctx, b, now)
    for (const u of b.units) if (u.id !== 'dog') this.drawUnit(ctx, b, u, scale, now)
    const napping = b.status === 'lost'
    if (!napping) this.drawDog(ctx, b, scale, now)
    this.drawCushions(ctx, now)
    if (napping) this.drawDog(ctx, b, scale, now)
    for (const s of b.shots) drawShot(ctx, s, lead)
    for (const f of this.fx) this.drawFx(ctx, f, now)
    this.drawCallouts(ctx, b, now)
  }

  private sprite(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, width: number, scale: number, white = false) {
    const image = this.bank.get(name, width * scale, white)
    ctx.drawImage(image, x, y, width, (width * image.height) / image.width)
  }

  /** 발끝을 (x, foot)에 두고 그린다. squash가 1보다 크면 위로 늘어난다. */
  private standing(
    ctx: CanvasRenderingContext2D, name: string, x: number, foot: number, size: number, scale: number,
    { squash = 1, tilt = 0, white = false } = {},
  ) {
    ctx.save()
    ctx.translate(x, foot)
    ctx.rotate(tilt)
    ctx.scale(1 / squash, squash)
    this.sprite(ctx, name, -size / 2, -size * SPRITE_FOOT, size, scale, white)
    ctx.restore()
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, scale: number, now: number): void {
    const boss = e.role !== 'normal'
    const growth = 1 + (e.maxHp / e.baseHp - 1) * 0.5
    const size = e.radius * ENEMY_SIZE[e.kind] * growth
    const still = speedFactor(e) === 0
    const phase = now * (e.kind === 'dust' ? 11 : 6) + e.id * 1.7
    const hop = still || this.calm ? 0 : e.kind === 'dust' ? Math.abs(Math.sin(phase)) * 5 : e.kind === 'bug' ? 6 + Math.sin(phase) * 4 : 0
    const bite = Math.max(0, 1 - (now - (this.biteAt.get(e.id) ?? -9)) / 0.18)
    const hit = !boss && now - (this.hitAt.get(e.id) ?? -9) < 0.07
    const foot = toView(e.y) + e.radius * 0.95 - hop + bite * 10
    this.standing(ctx, `${e.kind}-${e.element}`, e.x, foot, size, scale, {
      squash: still || this.calm ? 1 : 1 + Math.sin(phase) * 0.035, white: hit,
    })

    const top = toView(e.y) - e.radius * (e.kind === 'ramen' ? 2 : 1.35) * growth - hop
    this.drawStatus(ctx, e, top, now)
    const width = boss ? 84 : Math.max(24, e.radius * 1.7)
    if (boss || e.hp < e.maxHp) {
      const h = boss ? 9 : 6
      bar(ctx, e.x - width / 2, top - h, width, h, e.hp / e.maxHp, boss ? '#ff9d3d' : '#e5484d')
    }
    this.drawElement(ctx, e.element, e.x - width / 2 - 2, top - (boss ? 4.5 : 3), boss ? 11 : 7.5)
  }

  private drawElement(ctx: CanvasRenderingContext2D, element: Element, x: number, y: number, r: number): void {
    ctx.fillStyle = ELEMENTS[element].color
    ctx.strokeStyle = INK
    ctx.lineWidth = r * 0.28
    circle(ctx, x, y, r)
    ctx.fill()
    ctx.stroke()
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(r / 30, r / 30)
    ctx.translate(-24, -24)
    ctx.fillStyle = '#ffffff'
    ctx.fill(this.icons[element])
    ctx.restore()
  }

  private drawStatus(ctx: CanvasRenderingContext2D, e: Enemy, top: number, now: number): void {
    const has = (kind: string) => e.statuses.some((s) => s.kind === kind)
    const y = toView(e.y)
    if (has('freeze')) {
      ctx.fillStyle = 'rgba(178,232,255,.62)'
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.roundRect(e.x - e.radius * 1.35, top + 2, e.radius * 2.7, y + e.radius - top, 8)
      ctx.fill()
      ctx.stroke()
    } else if (has('slow')) {
      ctx.strokeStyle = '#8fdcff'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.ellipse(e.x, y + e.radius * 0.9, e.radius * 1.2, e.radius * 0.42, 0, 0, Math.PI * 2)
      ctx.stroke()
    }
    if (has('stun')) {
      for (let i = 0; i < 3; i++) {
        const a = now * 5 + (i * Math.PI * 2) / 3
        star(ctx, e.x + Math.cos(a) * e.radius, top + 8 + Math.sin(a) * 4, 5, '#ffd84d')
      }
    }
    for (const s of e.statuses) {
      if (s.kind !== 'burn') continue
      const flicker = Math.sin(now * 14 + e.id) * 1.5
      ctx.fillStyle = s.element ? ELEMENTS[s.element].color : '#f0603a'
      ctx.strokeStyle = INK
      ctx.lineWidth = 1.8
      const x = e.x + e.radius * 0.8
      ctx.beginPath()
      ctx.moveTo(x, y - 9 - flicker)
      ctx.quadraticCurveTo(x + 9, y + 2, x, y + 6)
      ctx.quadraticCurveTo(x - 9, y + 2, x, y - 9 - flicker)
      ctx.fill()
      ctx.stroke()
    }
  }

  private drawDog(ctx: CanvasRenderingContext2D, b: Battle, scale: number, now: number): void {
    for (const u of b.units) if (u.id === 'dog') this.drawUnit(ctx, b, u, scale, now)
  }

  private drawUnit(ctx: CanvasRenderingContext2D, b: Battle, u: UnitState, scale: number, now: number): void {
    const kick = Math.max(0, 1 - (now - (this.shotAt.get(u.id) ?? -9)) / 0.16)
    const breathe = this.calm ? 1 : 1 + Math.sin(now * 3.2 + u.x) * 0.018
    const isDog = u.id === 'dog'
    const name = !isDog ? u.id
      : b.status === 'won' ? 'dog-win'
      : b.status === 'lost' ? 'dog-nap'
      : b.wallHp < b.wallMaxHp * WORRY_BELOW ? 'dog-worry' : 'dog-idle'
    const foot = name === 'dog-nap' ? CUSHION_TOP + 12 : UNIT_FOOT - (isDog ? 0 : 4) + kick * 3
    this.standing(ctx, name, u.x, foot, UNIT_SIZE[u.id], scale, { squash: breathe - kick * 0.05, tilt: isDog ? -kick * 0.03 : 0 })
    if (isDog && kick > 0.35 && b.status !== 'won' && b.status !== 'lost') star(ctx, u.x + 66, foot - 82, 13, '#ffe45c')
    if (u.element && b.status === 'running') this.drawElement(ctx, u.element, u.x - (isDog ? 52 : 28), CUSHION_TOP - 8, 9)
  }

  private drawCushions(ctx: CanvasRenderingContext2D, now: number): void {
    const shake = this.calm ? 0 : Math.max(0, 1 - (now - this.wallHitAt) / 0.2) * Math.sin(now * 90) * 2.5
    CUSHIONS.forEach((color, i) => {
      const x = 3 + i * 104 + shake
      ctx.beginPath()
      ctx.roundRect(x, CUSHION_TOP, 102, 54, 19)
      ctx.fillStyle = color
      ctx.fill()
      ctx.save()
      ctx.clip()
      ctx.fillStyle = 'rgba(58,31,82,.2)'
      ctx.beginPath()
      ctx.roundRect(x - 5, CUSHION_TOP - 7, 102, 54, 19)
      ctx.rect(x + 110, CUSHION_TOP - 10, -130, 80)
      ctx.fill('evenodd')
      ctx.restore()
      ctx.strokeStyle = INK
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.roundRect(x, CUSHION_TOP, 102, 54, 19)
      ctx.stroke()
      ctx.strokeStyle = 'rgba(58,31,82,.38)'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(x + 16, CUSHION_TOP + 13)
      ctx.lineTo(x + 24, CUSHION_TOP + 18)
      ctx.moveTo(x + 86, CUSHION_TOP + 13)
      ctx.lineTo(x + 78, CUSHION_TOP + 18)
      ctx.stroke()
    })
  }

  private drawShield(ctx: CanvasRenderingContext2D, b: Battle, now: number): void {
    ctx.globalAlpha = 0.45 + 0.35 * Math.min(1, b.shield / (b.wallMaxHp * 0.12)) + Math.sin(now * 4) * 0.05
    ctx.strokeStyle = '#d9a873'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.ellipse(VIEW.width / 2, 372, 222, 74, 0, Math.PI, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = '#fff3d6'
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.globalAlpha = 1
  }

  private drawZones(ctx: CanvasRenderingContext2D, b: Battle): void {
    for (const z of b.zones) {
      const y = toView(z.y)
      const left = Math.min(1, (z.until - b.time) / 0.5)
      ctx.globalAlpha = left
      ctx.fillStyle = 'rgba(93,181,92,.42)'
      ctx.strokeStyle = '#3f8f4a'
      ctx.lineWidth = 3
      ctx.setLineDash([9, 7])
      ctx.beginPath()
      ctx.ellipse(z.x, y, z.radius, z.radius * TILT, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.setLineDash([])
      ctx.font = '19px Jua, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#fffaf0'
      ;['가', '나', '다', '라'].forEach((c, i) => {
        const a = (i * Math.PI) / 2 + b.time * 0.8
        ctx.fillText(c, z.x + Math.cos(a) * z.radius * 0.55, y + 6 + Math.sin(a) * z.radius * 0.55 * TILT)
      })
      ctx.globalAlpha = 1
    }
  }

  private drawFx(ctx: CanvasRenderingContext2D, f: Fx, now: number): void {
    const t = (now - f.at) / LIFE[f.kind]
    ctx.globalAlpha = Math.max(0, Math.min(1, (1 - t) * 2))
    switch (f.kind) {
      case 'number':
        drawNumber(ctx, f, f.y - (this.calm ? 0 : t * 26), 1 + Math.max(0, 0.15 - t) * 2)
        break
      case 'burst':
        ctx.strokeStyle = f.color
        ctx.lineWidth = 4 * (1 - t) + 1
        ctx.beginPath()
        for (let i = 0; i < 7; i++) {
          const a = (i * Math.PI * 2) / 7
          const near = f.size * (0.35 + t * 0.6)
          const far = f.size * (0.6 + t * 0.75)
          ctx.moveTo(f.x + Math.cos(a) * near, f.y + Math.sin(a) * near)
          ctx.lineTo(f.x + Math.cos(a) * far, f.y + Math.sin(a) * far)
        }
        ctx.stroke()
        break
      case 'ring': {
        const r = f.size * (0.45 + 0.55 * Math.min(1, t * 2.4))
        ctx.beginPath()
        ctx.ellipse(f.x, f.y, r, r * TILT, 0, 0, Math.PI * 2)
        ctx.fillStyle = f.color + '66'
        ctx.fill()
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 7 * (1 - t) + 2
        ctx.stroke()
        ctx.strokeStyle = f.color
        ctx.lineWidth = 4 * (1 - t) + 1
        ctx.stroke()
        break
      }
      case 'beam':
        ctx.beginPath()
        ctx.moveTo(f.x, f.y)
        ctx.lineTo(f.toX, f.toY)
        ctx.strokeStyle = f.color
        ctx.lineWidth = f.size * (1 - t * 0.6)
        ctx.stroke()
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = f.size * 0.45 * (1 - t)
        ctx.stroke()
        break
      case 'message': {
        const y = f.y + (CUSHION_TOP - f.y) * t
        ctx.globalAlpha = 1
        ctx.fillStyle = '#e5484d'
        ctx.strokeStyle = INK
        ctx.lineWidth = 2.5
        circle(ctx, f.x, y, 8)
        ctx.fill()
        ctx.stroke()
        label(ctx, '!', f.x, y + 5, 14, '#ffffff', 0)
        break
      }
    }
    ctx.globalAlpha = 1
  }

  private drawCallouts(ctx: CanvasRenderingContext2D, b: Battle, now: number): void {
    for (const u of b.units) {
      const c = this.callout.get(u.id)
      if (!c || now - c.at > 0.9) continue
      ctx.globalAlpha = Math.min(1, (0.9 - (now - c.at)) * 4)
      const x = Math.min(VIEW.width - 44, Math.max(44, u.x))
      // 나란히 선 두 동료의 이름이 겹치지 않게 안쪽을 더 높이 단다
      const inner = Math.abs(u.x - VIEW.width / 2) < 130
      label(ctx, c.text, x, UNIT_FOOT - (u.id === 'dog' ? 146 : inner ? 106 : 88), 15, '#fff3c4')
      ctx.globalAlpha = 1
    }
  }
}

function drawShot(ctx: CanvasRenderingContext2D, s: Shot, lead: number): void {
  const y = s.y + s.vy * lead
  // 총구에서 나와 제 길로 합쳐지는 것처럼 보이게, 막 쏜 총알은 총 쪽으로 옮겨 그린다
  const near = Math.max(0, 1 - (392 - y) / 110)
  const gun = s.owner === 'dog' ? { x: 58, y: 18 } : { x: 0, y: 34 }
  ctx.save()
  ctx.translate(s.x + s.vx * lead + gun.x * near, toView(y) + gun.y * near)
  ctx.rotate(Math.atan2(s.vy * TILT, s.vx))
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.4
  ctx.fillStyle = s.element ? ELEMENTS[s.element].color : CREAM
  if (s.crit) ctx.scale(1.35, 1.35)
  ctx.beginPath()
  if (s.owner === 'dog') {
    // 뼈다귀
    ctx.moveTo(-6, -2.5)
    ctx.arc(-9, -4, 3.6, 0.4, Math.PI * 1.2, true)
    ctx.arc(-9, 4, 3.6, Math.PI * 0.8, -0.4, true)
    ctx.lineTo(6, 2.5)
    ctx.arc(9, 4, 3.6, Math.PI + 0.4, Math.PI * 2.2, true)
    ctx.arc(9, -4, 3.6, Math.PI * 1.8, Math.PI - 0.4, true)
    ctx.closePath()
  } else if (s.owner === 'worm') {
    ctx.moveTo(10, 0)
    ctx.lineTo(-8, -6)
    ctx.lineTo(-4, 0)
    ctx.lineTo(-8, 6)
    ctx.closePath()
  } else if (s.owner === 'mole') {
    ctx.arc(0, 0, 6, 0, Math.PI * 2)
  } else {
    ctx.moveTo(11, 0)
    ctx.quadraticCurveTo(0, -7, -10, 0)
    ctx.quadraticCurveTo(0, 7, 11, 0)
  }
  ctx.stroke()
  ctx.fill()
  ctx.restore()
}

function drawNumber(ctx: CanvasRenderingContext2D, f: Extract<Fx, { kind: 'number' }>, y: number, pop: number): void {
  const [color, size] = f.crit ? ['#ff8a5c', 21] as const
    : f.multiplier > 1 ? ['#ffd84d', 18] as const
    : f.multiplier < 1 ? ['#c9c0d8', 13] as const
    : ['#ffffff', 15] as const
  label(ctx, formatNumber(Math.max(1, f.damage)) + (f.crit ? '!' : ''), f.x, y, size * pop, color)
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2
    const d = i % 2 ? r * 0.45 : r
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  ctx.closePath()
  ctx.strokeStyle = INK
  ctx.lineWidth = Math.max(1.5, r * 0.28)
  ctx.stroke()
  ctx.fillStyle = color
  ctx.fill()
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ratio: number, color: string): void {
  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, h / 2)
  ctx.fill()
  const inner = Math.max(0, Math.min(1, ratio)) * (w - 3)
  if (inner <= 0) return
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(x + 1.5, y + 1.5, inner, h - 3, (h - 3) / 2)
  ctx.fill()
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, outline = 4): void {
  ctx.font = `${size}px Jua, sans-serif`
  ctx.textAlign = 'center'
  if (outline) {
    ctx.strokeStyle = INK
    ctx.lineWidth = outline
    ctx.strokeText(text, x, y)
  }
  ctx.fillStyle = color
  ctx.fillText(text, x, y)
}
