import { boostOf, passiveTotal, speedFactor } from '../core/battle/combat'
import { bossPace, dashOf, hasteSources, isAsleep } from '../core/battle/foes'
import type { Battle, BattleEvent, Enemy, Shot, UnitState } from '../core/battle/types'
import { placeAt } from '../core/stage'
import type { Element, UnitId } from '../core/types'
import { SKILLS, type Effect } from '../data/companions'
import { BOSS_ACT, FIELD, LINK } from '../data/balance'
import { ELEMENTS } from '../data/elements'
import { BOSSES, ENEMIES } from '../data/enemies'
import { SPECIALS } from '../data/specials'
import { formatNumber } from '../ui/format'
import { paintAnger, paintBolt, paintBubble, paintMud, paintPuddle, paintTide } from './effects'
import { ELEMENT_ICONS } from './elementIcons'
import {
  paintCampfire, paintChain, paintEmber, paintGust, paintNeedles, paintOak, paintPlus, paintProp, paintSuds, paintThorns, PROP_SIZE, type Prop,
} from './friendEffects'
import { bossLine, foeSprite, lookOf, roomSprite } from './foeLook'
import { dogLayers, PLUS, SPRITE_FOOT, type DogLook, type SpriteBank } from './sprites'

/** 전투 그림의 기준 크기. 실제 화면에는 비율대로 늘려 그린다. */
export const VIEW = { width: 420, height: 460 }

/** 크게 볼 때 쓰는 긴 방 그림(420x900)의 높이 */
const TALL_ROOM_HEIGHT = 900

const INK = '#2c1d3a'
const CREAM = '#fffaf0'
/** [고른 메뉴의 색, 나머지 메뉴의 색] */
const CUSHIONS = [['#f2b84b', '#d4a357'], ['#a99be8', '#9b8dd1'], ['#5fb7c4', '#62a3b5'], ['#ef7f92', '#d2778e']] as const
/** 방어선 체력이 이 아래면 강아지가 걱정한다 */
const WORRY_BELOW = 0.3
/** 위쪽 막대가 이 높이까지 가린다. 보스의 머리가 가려지는 동안은 체력과 이름을 발밑에 둔다 */
const HUD_BOTTOM = 124
const MAX_NUMBERS = 36
const MAX_HASTE_RINGS = 5
const MERGE_NUMBERS_WITHIN = 0.14

/** 화면 높이에 맞춘 배치. 크게 볼 때는 같은 전장을 위아래로 길게 편다. */
interface Layout {
  height: number
  /** 쿠션 윗면과 캐릭터 발의 높이 */
  cushionTop: number
  foot: number
  /** 전장의 세로 길이를 화면 길이로 바꾸는 비율 */
  tilt: number
  /** 원을 그릴 때의 눌린 정도 */
  flat: number
  enemyScale: number
  toY(y: number): number
}

function layoutFor(height: number): Layout {
  const wide = height > 560
  // 위쪽 막대에 적이 가리지 않게 전장을 이 아래에서 시작한다. 크게 볼 때는 배운 능력 한 줄이 더 있다
  const top = wide ? 152 : 98
  const cushionTop = height - 58
  const wall = cushionTop - 119
  const tilt = (wall - top) / FIELD.wallY
  return {
    height, cushionTop, foot: cushionTop + 14, tilt, flat: Math.min(0.85, tilt), enemyScale: wide ? 1.2 : 1,
    toY: (y) => wall - (FIELD.wallY - y) * tilt,
  }
}

const UNIT_SIZE: Record<UnitId, number> = {
  dog: 168, cat: 94, owl: 94, chick: 94, mole: 96, sparrow: 96, worm: 96, raccoon: 96, gorilla: 100, turtle: 98, vacuum: 98,
  fox: 100, parrot: 98, hedgehog: 98, squirrel: 100, duck: 98,
}
type Fx =
  | { kind: 'number'; at: number; x: number; y: number; enemyId: number; damage: number; crit: boolean; multiplier: number; guarded: boolean; blocked: boolean }
  | { kind: 'burst'; at: number; x: number; y: number; color: string; size: number }
  | { kind: 'ring'; at: number; x: number; y: number; color: string; size: number }
  | { kind: 'beam'; at: number; x: number; y: number; toX: number; toY: number; color: string; size: number }
  | { kind: 'tint'; at: number; color: string }
  /** 방어선에서 to까지 밀려가는 물결 */
  | { kind: 'tide'; at: number; color: string; to: number }
  | { kind: 'message'; at: number; x: number; y: number }
  | { kind: 'bolt'; at: number; x: number; y: number; toX: number }
  /** 부채꼴로 날아가는 가시 */
  | { kind: 'needles'; at: number; x: number; y: number; angle: number; spread: number; reach: number }
  /** 굴러갔다가 돌아오는 고슴도치 */
  | { kind: 'roll'; at: number; x: number; y: number; toX: number; toY: number }
  | { kind: 'chain'; at: number; points: { x: number; y: number }[]; color: string; hops: boolean }
  /** 포물선으로 날아가는 도토리, 음표, 고구마 */
  | { kind: 'toss'; at: number; prop: Prop; x: number; y: number; toX: number; toY: number; arc: number }
  | { kind: 'oak'; at: number; x: number; y: number }
  | { kind: 'gust'; at: number; x: number; y: number }
  /** 방어선이 채워졌다는 표시 */
  | { kind: 'plus'; at: number; big: boolean }

const LIFE: Record<Fx['kind'], number> = {
  number: 0.7, burst: 0.3, ring: 0.4, beam: 0.22, tint: 0.35, tide: 0.45, message: 0.45, bolt: 0.35,
  needles: 0.35, roll: 0.8, chain: 0.32, toss: 0.3, oak: 0.7, gust: 0.45, plus: 0.8,
}
/** 밀리거나 끌려간 적이 새 자리까지 미끄러지는 시간 */
const GLIDE = 0.2

/** 한 장면을 그리는 데 필요한 것 */
export interface Scene {
  /** 기준 크기 1이 화면 몇 점인지 */
  scale: number
  /** 기준 크기로 잰 화면 높이. VIEW.height이거나, 크게 볼 때는 더 길다 */
  height: number
  now: number
  /** 마지막 칸 뒤로 지난 시간(초). 총알을 그만큼 앞으로 그려 움직임을 부드럽게 한다 */
  lead: number
  /** 고른 메뉴의 순서. 크게 볼 때는 없다 */
  menu: number | null
  look: DogLook
}

/** 전투 상태를 캔버스에 그린다. 규칙에는 손대지 않고, 일어난 일을 받아 효과만 보탠다. */
export class BattleView {
  private at = layoutFor(VIEW.height)
  private banner = { text: '', at: -9 }
  private fx: Fx[] = []
  private readonly hitAt = new Map<number, number>()
  private readonly biteAt = new Map<number, number>()
  private readonly shotAt = new Map<UnitId, number>()
  private readonly callout = new Map<UnitId, { text: string; at: number }>()
  /** 움직이는 보스가 하는 말 */
  private readonly said = new Map<number, { text: string; at: number }>()
  /** 지난 장면에서 적이 있던 자리와, 갑자기 옮겨진 적이 미끄러지기 시작한 자리 */
  private readonly lastAt = new Map<number, { x: number; y: number }>()
  private readonly glides = new Map<number, { dx: number; dy: number; at: number }>()
  private wallHitAt = -9
  private numberSide = 0
  /** 한 번 그려 둔 배지, 막대, 쿠션과 그때의 화면 배율 */
  private readonly stamps = new Map<string, HTMLCanvasElement>()
  private stampScale = 0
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
          this.fx.push({ kind: 'burst', at: now, x: e.x, y: this.at.toY(e.y), color: CREAM, size: e.role === 'normal' ? 24 : 70 })
          this.hitAt.delete(e.enemyId)
          this.biteAt.delete(e.enemyId)
          this.lastAt.delete(e.enemyId)
          this.glides.delete(e.enemyId)
          break
        case 'shoot':
          this.shotAt.set(e.unit, now)
          break
        case 'blast':
          this.fx.push({ kind: 'ring', at: now, x: e.x, y: this.at.toY(e.y), color: '#d9f25c', size: e.radius })
          break
        case 'wall-hit': {
          this.biteAt.set(e.enemyId, now)
          this.wallHitAt = now
          const by = b.enemies.find((q) => q.id === e.enemyId)
          if (by?.boss === 'rainy-day') this.fx.push({ kind: 'bolt', at: now, x: by.x, y: this.at.toY(by.y) + by.radius * 0.6, toX: e.x })
          else if (by?.kind === 'bug') {
            this.fx.push({ kind: 'message', at: now, x: e.x, y: this.at.toY(e.y) })
          }
          break
        }
        case 'foe-act':
          if (e.radius > 0) this.fx.push({ kind: 'ring', at: now, x: e.x, y: this.at.toY(e.y), color: '#7ddc8a', size: e.radius })
          else this.fx.push({ kind: 'burst', at: now, x: e.x, y: this.at.toY(e.y), color: '#e5484d', size: 34 })
          break
        case 'pop': {
          const color = e.what === 'ember' ? '#f0603a' : '#c98a55'
          this.fx.push({ kind: 'ring', at: now, x: e.x, y: this.at.toY(e.y), color, size: e.radius })
          break
        }
        case 'skill':
          this.showSkill(b, e, now)
          break
        case 'spawn':
          if (e.role !== 'normal') this.banner = { text: e.boss ? `${BOSSES[e.boss].name} 등장!` : '중간 보스 등장!', at: now }
          break
        case 'revive':
          this.fx.push({ kind: 'ring', at: now, x: e.x, y: this.at.toY(e.y), color: '#ffd84d', size: 90 })
          this.banner = { text: bossLine('five-more-minutes', 0), at: now }
          break
        case 'boss-act':
          this.said.set(e.enemyId, { text: bossLine(e.boss, b.enemies.find((q) => q.id === e.enemyId)?.acts ?? 0), at: now })
          if (e.boss === 'one-more-episode') this.fx.push({ kind: 'ring', at: now, x: e.x, y: this.at.toY(e.y), color: '#4aa3f0', size: 90 })
          break
        case 'special':
          if (e.unit === 'chick') this.fx.push({ kind: 'ring', at: now, x: e.x, y: this.at.toY(e.y), color: '#f0603a', size: e.radius })
          else if (e.unit === 'vacuum') this.sweep(b.units.find((u) => u.id === 'vacuum')!.x, e, ELEMENTS.electric.color, e.radius, now)
          if (e.unit !== 'chick') this.callout.set(e.unit, { text: SPECIALS[e.unit].name, at: now })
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
      last.guarded &&= e.guarded
      last.blocked &&= e.blocked
      return
    }
    // 이어지는 숫자가 겹치지 않게 번갈아 좌우로 벌린다
    this.numberSide = (this.numberSide + 1) % 3
    this.fx.push({
      kind: 'number', at: now, x: e.x + (this.numberSide - 1) * 15, y: this.at.toY(e.y) - 14 - (this.numberSide % 2) * 9,
      enemyId: e.enemyId, damage: e.damage, crit: e.crit, multiplier: e.multiplier, guarded: e.guarded, blocked: e.blocked,
    })
  }

  private showSkill(b: Battle, e: Extract<BattleEvent, { type: 'skill' }>, now: number): void {
    const skill = SKILLS[e.skill]!
    const element = b.units.find((u) => u.id === e.unit)?.element
    const color = element ? ELEMENTS[element].color : '#ffd84d'
    const from = { x: e.x, y: this.at.foot - 60 }
    this.callout.set(e.unit, { text: skill.name, at: now })
    const parrot = b.units.find((u) => u.id === 'parrot')
    // 앵무새가 누구의 스킬을 따라 했는지 음표로 이어 준다
    if (e.echo && parrot && e.unit !== 'parrot') this.toss('note', { ...from, x: parrot.x }, from, 30, now)
    const { effect } = skill
    const spots = e.targets.slice(0, 24).map((t) => ({ x: t.x, y: this.at.toY(t.y) }))
    if (effect.type === 'fan') this.fx.push({ kind: 'gust', at: now, ...from })
    else if (effect.type === 'mend') this.fx.push({ kind: 'plus', at: now, big: true })
    else if (effect.type === 'traps') for (const to of spots) this.toss('acorn', from, to, 60, now)
    else if (effect.type === 'acorns') spots.forEach((to, i) => this.toss('acorn', { x: to.x - 30, y: to.y - 170 }, to, 0, now + i * 0.04))
    if (effect.type === 'damage') this.showHit(effect, e, from, spots, color, now)
    for (const to of spots) this.fx.push({ kind: 'burst', at: now, ...to, color, size: 20 })
  }

  private toss(prop: Prop, from: { x: number; y: number }, to: { x: number; y: number }, arc: number, at: number): void {
    this.fx.push({ kind: 'toss', at, prop, ...from, toX: to.x, toY: to.y, arc })
  }

  private showHit(
    effect: Extract<Effect, { type: 'damage' }>, e: Extract<BattleEvent, { type: 'skill' }>,
    from: { x: number; y: number }, spots: { x: number; y: number }[], color: string, now: number,
  ): void {
    const first = spots[0]!
    if (effect.heal || effect.healPerHit) this.fx.push({ kind: 'plus', at: now, big: !!effect.heal })
    if (effect.soak) this.fx.push({ kind: 'needles', at: now, ...from, angle: -Math.PI / 2, spread: 1.35, reach: this.at.height * 0.8 })
    switch (effect.shape) {
      case 'area':
        this.fx.push({ kind: 'ring', at: now, ...first, color, size: e.radius })
        if (effect.perAcorn) this.fx.push({ kind: 'oak', at: now, ...first })
        if (effect.stash) spots.forEach((to, i) => this.toss('acorn', { x: to.x - 30, y: to.y - 170 }, to, 0, now + i * 0.04))
        break
      case 'line':
        // 굴러갔다 돌아오는 동안의 두 번째 타격은 같은 그림에 이어진다
        if (!effect.every) this.sweep(e.x, e.targets[0]!, color, e.radius, now)
        else if (!this.fx.some((f) => f.kind === 'roll')) {
          const reach = 330 / (Math.hypot(first.x - from.x, first.y - from.y) || 1)
          this.fx.push({ kind: 'roll', at: now, ...from, toX: from.x + (first.x - from.x) * reach, toY: from.y + (first.y - from.y) * reach })
        }
        break
      case 'all':
        this.fx.push(effect.push ? { kind: 'tide', at: now, color, to: 40 } : { kind: 'tint', at: now, color })
        break
      case 'front':
        this.fx.push({ kind: 'tide', at: now, color, to: FIELD.wallY - effect.depth! })
        break
      case 'spread': {
        const angle = Math.atan2(first.y - from.y, first.x - from.x)
        this.fx.push({ kind: 'needles', at: now, ...from, angle, spread: effect.angle!, reach: effect.radius! * this.at.tilt })
        break
      }
      default:
        if (e.skill === 'link-potato') for (const to of spots) this.toss('potato', { x: to.x, y: to.y + 40 }, to, 50, now)
        else if (effect.stash) this.toss('acorn', from, first, 40, now)
        else if (e.skill === 'parrot-1' || effect.healPerHit) {
          this.fx.push({ kind: 'chain', at: now, points: [from, ...spots], color, hops: !!effect.healPerHit })
        } else for (const to of spots) this.fx.push({ kind: 'beam', at: now, ...from, toX: to.x, toY: to.y, color, size: 7 })
    }
  }

  /** x에 선 동료에게서 to를 지나 끝까지 뻗는 줄 */
  private sweep(x: number, to: { x: number; y: number }, color: string, radius: number, now: number): void {
    const y = this.at.foot - 60
    const dx = to.x - x
    const dy = this.at.toY(to.y) - y
    const reach = 480 / (Math.hypot(dx, dy) || 1)
    this.fx.push({ kind: 'beam', at: now, x, y, toX: x + dx * reach, toY: y + dy * reach, color, size: radius * 1.3 })
  }

  draw(ctx: CanvasRenderingContext2D, b: Battle, scene: Scene): void {
    const { scale, now, lead } = scene
    if (scene.height !== this.at.height) this.at = layoutFor(scene.height)
    this.fx = this.fx.filter((f) => now - f.at < LIFE[f.kind])
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.lineJoin = ctx.lineCap = 'round'
    const { id: place } = placeAt(b.plan.stage)
    if (scene.height === VIEW.height) this.bank.draw(ctx, roomSprite(place, false), 0, 0, VIEW.width, scale)
    else this.tallRoom(ctx, roomSprite(place, true), scene)
    if (passiveTotal(b, 'mud') > 0) this.drawMud(ctx, scale)
    this.drawZones(ctx, b)
    for (const t of b.traps) this.prop(ctx, 'acorn', t.x, this.at.toY(t.y), scale)
    this.drawHaste(ctx, b, scale, now)
    const tint = this.fx.findLast((f) => f.kind === 'tint')
    if (tint && !this.calm) {
      ctx.globalAlpha = 0.28 * (1 - (now - tint.at) / LIFE.tint)
      ctx.fillStyle = tint.color
      ctx.fillRect(0, 0, VIEW.width, scene.height)
      ctx.globalAlpha = 1
    }
    for (const e of [...b.enemies].sort((p, q) => p.y - q.y)) this.drawEnemy(ctx, this.glide(e, now), scale, now, b.time)
    if (b.shield > 0) this.drawDome(ctx, now, '#d9a873', '#fff3d6', 0.45 + 0.35 * Math.min(1, b.shield / (b.wallMaxHp * 0.12)))
    if (b.time < b.safeUntil) this.drawDome(ctx, now, '#5f9c3c', '#e4ffc4', Math.min(1, (b.safeUntil - b.time) * 2), 13)
    if (b.time < b.thorns.until) {
      ctx.globalAlpha = Math.min(1, (b.thorns.until - b.time) * 3)
      paintThorns(ctx, VIEW.width / 2, this.at.cushionTop - 30, 214, 70)
      ctx.globalAlpha = 1
    }
    for (const u of b.units) if (u.id !== 'dog') this.drawUnit(ctx, b, u, scene)
    const napping = b.status === 'lost'
    if (!napping) this.drawDog(ctx, b, scene)
    this.drawCushions(ctx, scene)
    if (napping) this.drawDog(ctx, b, scene)
    if (b.baths.length > 0) paintSuds(ctx, VIEW.width, this.at.cushionTop, this.calm ? 0.4 : now)
    if (b.status === 'running' || b.status === 'choosing') for (const s of b.shots) drawShot(ctx, s, lead, this.at)
    for (const f of this.fx) this.drawFx(ctx, f, now, scale)
    this.drawCallouts(ctx, b, now)
    const shown = now - this.banner.at
    if (shown < 1.6) {
      ctx.globalAlpha = Math.min(1, (1.6 - shown) * 3)
      label(ctx, this.banner.text, VIEW.width / 2, this.at.toY(150), 30 + Math.max(0, 0.2 - shown) * 40, '#fff3c4', 7)
      ctx.globalAlpha = 1
    }
  }

  /** 다른 판이 시작되면 지난 판의 효과를 지운다. */
  reset(): void {
    this.fx = []
    this.hitAt.clear()
    this.biteAt.clear()
    this.callout.clear()
    this.said.clear()
    this.lastAt.clear()
    this.glides.clear()
    this.banner.at = -9
  }

  /** 긴 방 그림을 화면 높이에 맞춰 늘린다. */
  private tallRoom(ctx: CanvasRenderingContext2D, name: string, { height, scale }: Scene): void {
    ctx.save()
    ctx.scale(1, height / TALL_ROOM_HEIGHT)
    this.bank.draw(ctx, name, 0, 0, VIEW.width, scale)
    ctx.restore()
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
    this.bank.draw(ctx, name, -size / 2, -size * SPRITE_FOOT, size, scale, white)
    ctx.restore()
  }

  /** 스킬에 밀리거나 끌려간 적은 새 자리까지 미끄러지는 것으로 보인다. 적은 스스로 뒤로 가지 않는다 */
  private glide(e: Enemy, now: number): Enemy {
    const last = this.lastAt.get(e.id)
    if (last && !this.calm && (last.y - e.y > 12 || Math.abs(last.x - e.x) > 12)) {
      this.glides.set(e.id, { dx: last.x - e.x, dy: last.y - e.y, at: now })
    }
    if (last) Object.assign(last, { x: e.x, y: e.y })
    else this.lastAt.set(e.id, { x: e.x, y: e.y })
    const move = this.glides.get(e.id)
    if (!move) return e
    const rest = 1 - (now - move.at) / GLIDE
    if (rest <= 0) {
      this.glides.delete(e.id)
      return e
    }
    return { ...e, x: e.x + move.dx * rest * rest, y: e.y + move.dy * rest * rest }
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, scale: number, now: number, time: number): void {
    const boss = e.role !== 'normal'
    const { size: rate, tall, gait, pace = 6 } = lookOf(e)
    // 4%씩 커진다. 그래야 미리 그려 둔 그림을 여러 적이 함께 쓴다
    const growth = Math.round((1 + (e.maxHp / e.baseHp - 1) * 0.5) * 25) / 25
    const size = e.radius * rate * growth * this.at.enemyScale
    const still = speedFactor(e) === 0
    const phase = now * pace + e.id * 1.7
    const hop = still || this.calm ? 0 : gait === 'scurry' ? Math.abs(Math.sin(phase)) * 5 : gait === 'float' ? 6 + Math.sin(phase) * 4 : 0
    const bite = Math.max(0, 1 - (now - (this.biteAt.get(e.id) ?? -9)) / 0.18)
    const hit = !boss && now - (this.hitAt.get(e.id) ?? -9) < 0.07
    const foot = this.at.toY(e.y) + e.radius * 0.95 - hop + bite * 10
    const name = foeSprite(e)
    const revving = bossPace(e) === 0 && !still
    if (revving) this.drawLane(ctx, e, now)
    if (e.boss === 'rainy-day' && e.toX !== null) this.drawAim(ctx, e.toX, scale, now)
    const x = e.x + (revving && !this.calm ? Math.sin(now * 70) * 2 : 0)
    const squash = still || this.calm ? 1 : 1 + Math.sin(phase) * 0.035
    if (boss) this.standing(ctx, name, x, foot, size, scale, { squash })
    else this.bank.drawMany(ctx, name, e.x, foot, size, scale, squash, hit)

    const y = this.at.toY(e.y)
    const head = y - e.radius * tall * growth * this.at.enemyScale - hop
    const top = boss && head < HUD_BOTTOM ? y + e.radius + 38 : head
    this.drawStatus(ctx, e, head, scale, now, time)
    const width = boss ? 84 : Math.max(24, e.radius * 1.7)
    if (boss || e.hp < e.maxHp) {
      const h = boss ? 9 : 6
      this.drawBar(ctx, e.x - width / 2, top - h, width, h, e.hp / e.maxHp, boss ? '#ff9d3d' : '#e5484d', scale)
    }
    if (e.boss) {
      const said = this.said.get(e.id)
      if (said && now - said.at < 1.2) label(ctx, said.text, e.x, top - 14, 22, '#fff3c4', 5)
      else label(ctx, BOSSES[e.boss].name, e.x, top - 14, 15, '#ffe0a8')
    }
    this.drawElement(ctx, e.element, e.x - width / 2 - 2, top - (boss ? 4.5 : 3), boss ? 11 : 7.5, scale)
    if (e.angry) this.stamp(ctx, 'anger', e.x + e.radius * 0.7, head - 4, 22, 22, scale, (c) => paintAnger(c, 11, 11, 8))
  }

  /** 리모컨 유령이 적을 빠르게 하는 자리. 많으면 겹쳐서 알아보기 어려우므로 방어선에 가까운 몇만 그린다 */
  private drawHaste(ctx: CanvasRenderingContext2D, b: Battle, scale: number, now: number): void {
    for (const e of hasteSources(b).sort((p, q) => q.y - p.y).slice(0, MAX_HASTE_RINGS)) {
      const r = ENEMIES[e.kind].haste!.radius
      const half = r * this.at.flat
      ctx.globalAlpha = this.calm ? 0.8 : 0.65 + Math.sin(now * 5 + e.id) * 0.25
      this.stamp(ctx, 'haste', e.x - r - 2, this.at.toY(e.y) - half - 2, r * 2 + 4, half * 2 + 4, scale, (c) => {
        c.translate(r + 2, half + 2)
        c.strokeStyle = '#ffe45c'
        c.fillStyle = 'rgba(255,228,92,.16)'
        c.lineWidth = 3
        c.setLineDash([11, 9])
        c.beginPath()
        c.ellipse(0, 0, r, half, 0, 0, Math.PI * 2)
        c.fill()
        c.stroke()
      })
    }
    ctx.globalAlpha = 1
  }

  /** 비 온대의 번개가 떨어질 자리를 미리 보여 준다. */
  private drawAim(ctx: CanvasRenderingContext2D, x: number, scale: number, now: number): void {
    ctx.globalAlpha = this.calm ? 0.9 : 0.65 + Math.sin(now * 16) * 0.3
    this.stamp(ctx, 'aim', x - 40, this.at.toY(FIELD.wallY) - 8, 80, 46, scale, (c) => {
      c.translate(40, 23)
      c.fillStyle = 'rgba(255,228,92,.35)'
      c.strokeStyle = '#e5484d'
      c.lineWidth = 4
      c.setLineDash([10, 7])
      c.beginPath()
      c.ellipse(0, 0, 36, 19, 0, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      c.setLineDash([])
      label(c, '!', 0, 9, 26, '#ffe45c', 5)
    })
    ctx.globalAlpha = 1
  }

  /** 달려들 길을 미리 보여 준다. */
  private drawLane(ctx: CanvasRenderingContext2D, e: Enemy, now: number): void {
    const { pace, dash } = dashOf(e)!
    const from = this.at.toY(e.y)
    const to = this.at.toY(Math.min(FIELD.wallY, e.y + e.speed * pace * dash)) + e.radius
    const w = e.radius * 1.5
    ctx.fillStyle = 'rgba(229,72,77,.3)'
    ctx.beginPath()
    ctx.roundRect(e.x - w / 2, from, w, to - from, 14)
    ctx.fill()
    ctx.strokeStyle = '#fffaf0'
    ctx.lineWidth = 5
    ctx.beginPath()
    for (let y = from + e.radius + (this.calm ? 12 : (now * 60) % 24); y < to - 10; y += 24) {
      ctx.moveTo(e.x - 15, y)
      ctx.lineTo(e.x, y + 10)
      ctx.lineTo(e.x + 15, y)
    }
    ctx.stroke()
  }

  private drawElement(ctx: CanvasRenderingContext2D, element: Element, x: number, y: number, r: number, scale: number): void {
    const half = r * 1.2
    this.stamp(ctx, `${element}-${r}`, x - half, y - half, half * 2, half * 2, scale, (c) => {
      c.translate(half, half)
      c.fillStyle = ELEMENTS[element].color
      c.strokeStyle = INK
      c.lineWidth = r * 0.28
      circle(c, 0, 0, r)
      c.fill()
      c.stroke()
      c.scale(r / 30, r / 30)
      c.translate(-24, -24)
      c.fillStyle = '#ffffff'
      c.fill(new Path2D(ELEMENT_ICONS[element]))
    })
  }

  /** 체력 막대 */
  private drawBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ratio: number, color: string, scale: number): void {
    this.stamp(ctx, `bar-${w}-${h}`, x, y, w, h, scale, (c) => {
      c.fillStyle = INK
      c.beginPath()
      c.roundRect(0, 0, w, h, h / 2)
      c.fill()
    })
    ctx.fillStyle = color
    ctx.fillRect(x + 2, y + 1.5, Math.max(0, Math.min(1, ratio)) * (w - 4), h - 3)
  }

  /**
   * 모양이 변하지 않는 그림을 한 번만 그려 두고, 화면 점에 딱 맞게 붙인다. 왼쪽 위가 (x, y), 크기가 w x h다.
   * 도형을 매번 새로 그리는 것보다 훨씬 빠르다. ctx에는 scale만 걸려 있어야 한다.
   */
  private stamp(
    ctx: CanvasRenderingContext2D, key: string, x: number, y: number, w: number, h: number, scale: number,
    paint: (c: CanvasRenderingContext2D) => void,
  ): void {
    if (scale !== this.stampScale) {
      this.stamps.clear()
      this.stampScale = scale
    }
    let image = this.stamps.get(key)
    if (!image) {
      image = Object.assign(document.createElement('canvas'), { width: Math.ceil(w * scale), height: Math.ceil(h * scale) })
      const c = image.getContext('2d')!
      c.scale(scale, scale)
      c.lineJoin = c.lineCap = 'round'
      paint(c)
      this.stamps.set(key, image)
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(image, Math.round(x * scale), Math.round(y * scale))
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
  }

  private drawStatus(ctx: CanvasRenderingContext2D, e: Enemy, top: number, scale: number, now: number, time: number): void {
    const has = (kind: string) => e.statuses.some((s) => s.kind === kind)
    const y = this.at.toY(e.y)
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
    if (has('bubble')) paintBubble(ctx, e, y)
    if (has('sleep')) {
      for (let i = 0; i < 2; i++) {
        const rise = this.calm ? i * 0.5 : (now * 0.7 + i * 0.5 + e.id * 0.3) % 1
        ctx.globalAlpha = 1 - rise
        label(ctx, 'z', e.x + e.radius * 0.6 + rise * 12, top + 8 - rise * 20, 13 + rise * 9, '#ffffff')
        ctx.globalAlpha = 1
      }
    }
    if (has('root')) {
      ctx.strokeStyle = '#3f8f4a'
      ctx.lineWidth = 4
      for (const side of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(e.x + side * e.radius * 1.2, y + e.radius)
        ctx.quadraticCurveTo(e.x + side * e.radius * 1.3, y - e.radius * 0.2, e.x - side * e.radius * 0.5, y + e.radius * 0.35)
        ctx.stroke()
      }
    }
    if (has('mark')) {
      ctx.strokeStyle = '#ffe45c'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(e.x - e.radius, y + e.radius * 1.05)
      ctx.lineTo(e.x + e.radius, y + e.radius * 0.98)
      ctx.stroke()
    }
    if (has('stun')) {
      for (let i = 0; i < 3; i++) {
        const a = now * 5 + (i * Math.PI * 2) / 3
        star(ctx, e.x + Math.cos(a) * e.radius, top + 8 + Math.sin(a) * 4, 5, '#ffd84d')
      }
    }
    const ember = e.statuses.find((s) => s.kind === 'ember')
    if (ember) {
      const hot = ember.until - time < 0.5
      this.stamp(ctx, `ember-${hot}`, e.x - e.radius * 0.8 - 13, y - 17, 30, 32, scale, (c) => paintEmber(c, hot))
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

  private drawDog(ctx: CanvasRenderingContext2D, b: Battle, scene: Scene): void {
    for (const u of b.units) if (u.id === 'dog') this.drawUnit(ctx, b, u, scene)
  }

  private drawUnit(ctx: CanvasRenderingContext2D, b: Battle, u: UnitState, { scale, now, look }: Scene): void {
    // 굴러가는 동안에는 자리에 없다
    if (u.id === 'hedgehog' && this.fx.some((f) => f.kind === 'roll')) return
    const kick = Math.max(0, 1 - (now - (this.shotAt.get(u.id) ?? -9)) / 0.16)
    const breathe = this.calm ? 1 : 1 + Math.sin(now * 3.2 + u.x) * 0.018
    const isDog = u.id === 'dog'
    const mood = b.status === 'won' ? 'win' : b.status === 'lost' ? 'nap' : b.wallHp < b.wallMaxHp * WORRY_BELOW ? 'worry' : 'idle'
    const name = isDog ? dogLayers(mood, look).join(PLUS) : u.id
    const foot = isDog && mood === 'nap' ? this.at.cushionTop + 12 : this.at.foot - (isDog ? 0 : 4) + kick * 3
    this.standing(ctx, name, u.x, foot, UNIT_SIZE[u.id], scale, { squash: breathe - kick * 0.05, tilt: isDog ? -kick * 0.03 : 0 })
    if (isDog && kick > 0.35 && b.status !== 'won' && b.status !== 'lost') star(ctx, u.x + 66, foot - 82, 13, '#ffe45c')
    if (u.nap && b.status === 'running') this.drawNap(ctx, b, u, now)
    if (b.boosts.length > 0 && b.status === 'running') this.drawBoost(ctx, b, u, scale, now)
    if (u.id === 'squirrel' && b.acorns > 0) {
      this.prop(ctx, 'acorn', u.x - 33, foot - 72, scale)
      label(ctx, String(b.acorns), u.x - 20, foot - 60, 16, '#ffe9b8')
    }
    if (u.element && b.status === 'running') this.drawElement(ctx, u.element, u.x - (isDog ? 52 : 28), this.at.cushionTop - 8, 9, scale)
  }

  /** 볼륨 올리기는 음표, 온천은 김이 오른다 */
  private drawBoost(ctx: CanvasRenderingContext2D, b: Battle, u: UnitState, scale: number, now: number): void {
    const rise = this.calm ? 0.4 : (now * 0.8 + u.x * 0.013) % 1
    const y = this.at.foot - (u.id === 'dog' ? 110 : 66) - rise * 26
    ctx.globalAlpha = 1 - rise * 0.8
    if (boostOf(b, 'crit') > 0) this.prop(ctx, 'note', u.x + 24, y, scale)
    if (boostOf(b, 'speed') > 0) {
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 4
      for (const dx of [-26, -14]) {
        ctx.beginPath()
        ctx.moveTo(u.x + dx, y + 12)
        ctx.quadraticCurveTo(u.x + dx + 8, y + 4, u.x + dx, y - 4)
        ctx.quadraticCurveTo(u.x + dx - 8, y - 12, u.x + dx, y - 20)
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
  }

  /** 작은 물건을 (x, y)에 그린다 */
  private prop(ctx: CanvasRenderingContext2D, prop: Prop, x: number, y: number, scale: number): void {
    this.stamp(ctx, prop, x - PROP_SIZE / 2, y - PROP_SIZE / 2, PROP_SIZE, PROP_SIZE, scale, (c) => paintProp(c, prop))
  }

  /** 하품이 보스에게서 동료에게 날아가고, 닿으면 잠든다. */
  private drawNap(ctx: CanvasRenderingContext2D, b: Battle, u: UnitState, now: number): void {
    const head = this.at.foot - 78
    if (isAsleep(b, u)) {
      ctx.fillStyle = 'rgba(44,29,58,.34)'
      ctx.beginPath()
      ctx.ellipse(u.x, this.at.foot - 34, 40, 44, 0, 0, Math.PI * 2)
      ctx.fill()
      for (let i = 0; i < 3; i++) {
        const rise = this.calm ? i * 0.33 : (now * 0.6 + i / 3) % 1
        ctx.globalAlpha = 1 - rise
        label(ctx, 'Z', u.x + 14 + rise * 16, head + 8 - rise * 30, 15 + rise * 12, '#cfd8ff')
      }
      ctx.globalAlpha = 1
      return
    }
    const by = b.enemies.find((e) => e.id === u.nap!.by)
    if (!by) return
    // 남은 시간이 0에 가까울수록 동료에게 다가간다
    const near = 1 - Math.min(1, (u.nap!.from - b.time) / BOSS_ACT.tome.warn)
    const from = this.at.toY(by.y) + by.radius * 0.3
    ctx.fillStyle = 'rgba(169,155,232,.75)'
    ctx.strokeStyle = INK
    ctx.lineWidth = 3
    for (const [lag, r] of [[0.16, 7], [0.08, 11], [0, 17]] as const) {
      const t = Math.max(0, near - lag)
      circle(ctx, by.x + (u.x - by.x) * t, from + (head - from) * t, r)
      ctx.fill()
      ctx.stroke()
    }
    label(ctx, 'Z', by.x + (u.x - by.x) * near, from + (head - from) * near + 7, 19, '#ffffff', 3)
    ctx.strokeStyle = '#a99be8'
    ctx.lineWidth = 4
    ctx.setLineDash([8, 7])
    ctx.beginPath()
    ctx.ellipse(u.x, this.at.foot - 6, 38, 13, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
  }

  private drawCushions(ctx: CanvasRenderingContext2D, { now, menu, scale }: Scene): void {
    const shake = this.calm ? 0 : Math.max(0, 1 - (now - this.wallHitAt) / 0.2) * Math.sin(now * 90) * 2.5
    // 고른 쿠션은 8만큼 올라오고 테두리가 더 있다
    const lift = 12
    this.stamp(ctx, `cushions-${menu}`, shake, this.at.cushionTop - lift, VIEW.width, lift + 58, scale, (c) => {
      CUSHIONS.forEach(([bright, plain], i) => {
        const on = menu === i
        paintCushion(c, 3 + i * 104, on ? lift - 8 : lift, on ? 62 : 54, on || menu === null ? bright : plain)
      })
    })
  }

  /** 방어선을 덮는 막. 보호막이거나, 잠시 깎이지 않는 동안이다 */
  private drawDome(ctx: CanvasRenderingContext2D, now: number, edge: string, shine: string, alpha: number, width = 7): void {
    ctx.globalAlpha = Math.min(1, alpha + Math.sin(now * 4) * 0.05)
    ctx.strokeStyle = edge
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.ellipse(VIEW.width / 2, this.at.cushionTop - 30, 222, 74, 0, Math.PI, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = shine
    ctx.lineWidth = width * 0.36
    ctx.stroke()
    ctx.globalAlpha = 1
  }

  private drawMud(ctx: CanvasRenderingContext2D, scale: number): void {
    const top = this.at.toY(FIELD.wallY - LINK.mud.depth)
    const h = this.at.cushionTop - top
    this.stamp(ctx, `mud:${h}`, 0, top, VIEW.width, h, scale, (c) => paintMud(c, VIEW.width, h))
  }

  private drawZones(ctx: CanvasRenderingContext2D, b: Battle): void {
    for (const z of b.zones) {
      const y = this.at.toY(z.y)
      const left = Math.min(1, (z.until - b.time) / 0.5)
      ctx.globalAlpha = left
      if (z.slow > 0) {
        paintPuddle(ctx, z.x, y, z.radius, this.at.flat, this.calm ? 0 : b.time * 3)
        ctx.globalAlpha = 1
        continue
      }
      if (z.unit === 'fox') {
        paintCampfire(ctx, z.x, y, z.radius, this.at.flat, this.calm ? 0 : Math.sin(b.time * 9))
        ctx.globalAlpha = 1
        continue
      }
      ctx.fillStyle = 'rgba(93,181,92,.42)'
      ctx.strokeStyle = '#3f8f4a'
      ctx.lineWidth = 3
      ctx.setLineDash([9, 7])
      ctx.beginPath()
      ctx.ellipse(z.x, y, z.radius, z.radius * this.at.flat, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.setLineDash([])
      ctx.font = '19px Jua, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#fffaf0'
      ;['가', '나', '다', '라'].forEach((c, i) => {
        const a = (i * Math.PI) / 2 + b.time * 0.8
        ctx.fillText(c, z.x + Math.cos(a) * z.radius * 0.55, y + 6 + Math.sin(a) * z.radius * 0.55 * this.at.flat)
      })
      ctx.globalAlpha = 1
    }
  }

  private drawFx(ctx: CanvasRenderingContext2D, f: Fx, now: number, scale: number): void {
    const t = (now - f.at) / LIFE[f.kind]
    // 잇달아 쏟아지는 것은 제 차례에 나타난다
    if (t < 0) return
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
        ctx.ellipse(f.x, f.y, r, r * this.at.flat, 0, 0, Math.PI * 2)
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
      case 'tide':
        paintTide(ctx, VIEW.width, this.at.toY(FIELD.wallY) - t * (this.at.toY(FIELD.wallY) - this.at.toY(f.to)), f.color)
        break
      case 'bolt':
        paintBolt(ctx, f.x, f.y, f.toX, this.at.toY(FIELD.wallY) + 14)
        break
      case 'needles':
        paintNeedles(ctx, f.x, f.y, f.angle, f.spread, f.reach, Math.min(1, t * 1.6))
        break
      case 'roll': {
        const far = 1 - Math.abs(1 - t * 2)
        ctx.globalAlpha = 1
        ctx.save()
        ctx.translate(f.x + (f.toX - f.x) * far, f.y + (f.toY - f.y) * far)
        ctx.rotate(this.calm ? 0 : t * 26)
        this.bank.draw(ctx, 'hedgehog', -38, -36, 76, scale)
        ctx.restore()
        break
      }
      case 'chain':
        paintChain(ctx, f.points, f.color, f.hops)
        break
      case 'toss':
        this.prop(ctx, f.prop, f.x + (f.toX - f.x) * t, f.y + (f.toY - f.y) * t - Math.sin(t * Math.PI) * f.arc, scale)
        break
      case 'oak':
        paintOak(ctx, f.x, f.y + 10, t)
        break
      case 'gust':
        paintGust(ctx, f.x, f.y, t)
        break
      case 'plus':
        for (const [i, x] of (f.big ? [60, 135, 285, 360] : [150, 270]).entries()) {
          paintPlus(ctx, x, this.at.cushionTop - 20 - (i % 2) * 14 - (this.calm ? 0 : t * 34), f.big ? 9 : 6)
        }
        break
      case 'message': {
        const y = f.y + (this.at.cushionTop - f.y) * t
        ctx.globalAlpha = 1
        this.stamp(ctx, 'message', f.x - 10, y - 10, 20, 20, scale, (c) => {
          c.fillStyle = '#e5484d'
          c.strokeStyle = INK
          c.lineWidth = 2.5
          circle(c, 10, 10, 8)
          c.fill()
          c.stroke()
          label(c, '!', 10, 15, 14, '#ffffff', 0)
        })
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
      label(ctx, c.text, x, this.at.foot - (u.id === 'dog' ? 146 : inner ? 106 : 88), 15, '#fff3c4')
      ctx.globalAlpha = 1
    }
  }
}

function paintCushion(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, color: string): void {
  ctx.beginPath()
  ctx.roundRect(x, y, 102, h, 19)
  ctx.fillStyle = color
  ctx.fill()
  ctx.save()
  ctx.clip()
  ctx.fillStyle = 'rgba(58,31,82,.2)'
  ctx.beginPath()
  ctx.roundRect(x - 5, y - 7, 102, h, 19)
  ctx.rect(x + 110, y - 10, -130, 90)
  ctx.fill('evenodd')
  ctx.restore()
  ctx.strokeStyle = INK
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.roundRect(x, y, 102, h, 19)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(58,31,82,.38)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(x + 14, y + 11)
  ctx.lineTo(x + 22, y + 16)
  ctx.moveTo(x + 88, y + 11)
  ctx.lineTo(x + 80, y + 16)
  ctx.stroke()
}

function drawShot(ctx: CanvasRenderingContext2D, s: Shot, lead: number, at: Layout): void {
  const y = s.y + s.vy * lead
  // 총구에서 나와 제 길로 합쳐지는 것처럼 보이게, 막 쏜 총알은 총 쪽으로 옮겨 그린다
  const near = Math.max(0, 1 - (392 - y) / 110)
  const gun = s.owner === 'dog' ? { x: 58, y: 18 } : { x: 0, y: 34 }
  ctx.save()
  ctx.translate(s.x + s.vx * lead + gun.x * near, at.toY(y) + gun.y * near)
  ctx.rotate(Math.atan2(s.vy * at.tilt, s.vx))
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.4
  ctx.fillStyle = s.element ? ELEMENTS[s.element].color : CREAM
  if (s.big) {
    ctx.fillStyle = '#ffd34d'
    ctx.scale(3.4, 3.4)
    ctx.lineWidth = 1.2
  } else if (s.crit) ctx.scale(1.35, 1.35)
  ctx.beginPath()
  if (s.blast > 0) {
    // 테니스공
    ctx.arc(0, 0, 9, 0, Math.PI * 2)
    ctx.fillStyle = '#d9f25c'
    ctx.stroke()
    ctx.fill()
    ctx.strokeStyle = CREAM
    ctx.beginPath()
    ctx.arc(-11, 0, 8, -0.8, 0.8)
    ctx.stroke()
    ctx.restore()
    return
  }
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
  // 튕겨 낸 것은 숫자 대신 소리로 보여 준다
  if (f.blocked) return label(ctx, '팅!', f.x, y, 16 * pop, '#c9e8ff')
  const [color, size] = f.crit ? ['#ff8a5c', 21] as const
    : f.multiplier > 1 && !f.guarded ? ['#ffd84d', 18] as const
    : f.multiplier < 1 || f.guarded ? ['#c9c0d8', 13] as const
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
