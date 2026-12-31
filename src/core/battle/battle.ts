import { COMBAT, FIELD, ITEM, LINK, MAIN_BOSS, MID_BOSS, SKILL_TIMING, WAVE } from '../../data/balance'
import { ENEMIES } from '../../data/enemies'
import { createRng } from '../rng'
import { checkLevelUp } from './cards'
import { applyStatus, attackOf, boostOf, critOf, damageEnemy, distance, inField, isDisabled, onScreen, passiveTotal, speedFactor, targetsByWall, updateStatuses } from './combat'
import {
  actBosses, angerFactor, bossPace, enrageMate, hasteFactor, hasteSources, isAsleep, mendFoes, slide, splitOnDeath, stopLine, strikeWall, updateNaps,
} from './foes'
import { restOnPad } from './pads'
import { updateSkills, updateZones } from './skills'
import { burstOnKill, cheerSpeed, emptyDustbin, healWall, holdWall, shellUp, slipFactor, wardFactor, winterStore } from './specials'
import { popAll, updateBaths, updateTraps } from './tricks'
import type { Battle, BattleEvent, BattleInput, Enemy, Shot, UnitState } from './types'
import { updateWaves } from './waves'

/** 전투는 항상 이 간격으로만 진행한다. */
export const STEPS_PER_SEC = 30
const DT = 1 / STEPS_PER_SEC

export function createBattle(input: BattleInput): Battle {
  let slot = 0
  return {
    status: 'running',
    plan: input.plan,
    rng: createRng(input.seed),
    nextId: 1,
    time: 0,
    wave: 0,
    nextWaveAt: 0,
    queue: [],
    wallHp: input.wallHp,
    wallMaxHp: input.wallHp,
    shield: 0,
    gun: input.gun ?? 'single',
    pad: input.pad ?? null,
    volleys: 0,
    usedLife: false,
    safeUntil: 0,
    units: input.units.map((u) => ({
      ...u,
      x: u.id === 'dog' ? FIELD.dogX : FIELD.companionX[slot++ % FIELD.companionX.length]!,
      y: FIELD.unitY,
      cooldown: 0,
      nap: null,
    })),
    enemies: [],
    shots: [],
    zones: [],
    strikes: [],
    level: 1,
    xp: 0,
    skills: [],
    offers: [],
    rerolls: input.rerolls,
    rerollsLeft: input.rerolls,
    kills: 0,
    buffs: { attack: 1, speed: 1 },
    boosts: [],
    baths: [],
    acorns: 0,
    traps: [],
    thorns: { until: 0, power: 0 },
    taken: 0,
    echoes: [],
    lastCast: null,
  }
}

/** 싸우는 중에 강해진 능력치를 이번 판에도 반영한다. 방어선은 남은 비율을 지킨다. 팀과 스킬은 바뀌지 않는다. */
export function applyStats(b: Battle, input: BattleInput): void {
  for (const unit of b.units) {
    const now = input.units.find((u) => u.id === unit.id)
    if (now) Object.assign(unit, { attack: now.attack, attacksPerSec: now.attacksPerSec, critChance: now.critChance })
  }
  b.wallHp *= input.wallHp / b.wallMaxHp
  b.wallMaxHp = input.wallHp
  b.rerollsLeft = Math.max(0, b.rerollsLeft + input.rerolls - b.rerolls)
  b.rerolls = input.rerolls
}

/** 1/30초 진행한다. 진행 중일 때만 움직인다. */
export function step(b: Battle): BattleEvent[] {
  if (b.status !== 'running') return []
  const events: BattleEvent[] = []
  b.time += DT
  updateWaves(b, events)
  if (events.some((e) => e.type === 'wave')) {
    shellUp(b, restOnPad(b, events), events)
    winterStore(b, events)
  }
  moveEnemies(b, events)
  mendFoes(b, events)
  actBosses(b, DT, events)
  updateNaps(b)
  if (b.wallHp <= 0 && !holdWall(b, events)) {
    b.wallHp = 0
    b.status = 'lost'
    events.push({ type: 'lost' })
    return events
  }
  healWall(b, DT, events)
  updateBaths(b, DT)
  updateStatuses(b, events)
  for (const unit of b.units) attackWith(b, unit, events)
  updateSkills(b, DT, events)
  updateZones(b, events)
  updateTraps(b, events)
  moveShots(b, events)
  removeDead(b, events)
  if (b.wave === WAVE.count && b.queue.length === 0 && b.enemies.length === 0) {
    b.status = 'won'
    events.push({ type: 'won' })
    return events
  }
  checkLevelUp(b, events)
  return events
}

function moveEnemies(b: Battle, events: BattleEvent[]): void {
  const ghosts = hasteSources(b)
  const slip = slipFactor(b)
  for (const e of b.enemies) {
    const def = ENEMIES[e.kind]
    e.age += DT
    const growth = Math.min(def.growMax ?? 1, 1 + (def.growPerSec ?? 0) * e.age)
    const maxHp = e.baseHp * growth
    e.hp += maxHp - e.maxHp
    e.maxHp = maxHp

    if (isDisabled(e)) continue
    slide(e, DT)
    const stopY = stopLine(e)
    e.y = Math.min(stopY, e.y + e.speed * speedFactor(e) * bossPace(e) * angerFactor(e) * hasteFactor(ghosts, e) * wardFactor(b, e) * DT)
    // 비 온대는 번개로만 때린다(actBosses)
    if (e.y < stopY || e.boss === 'rainy-day') continue
    e.attackIn -= DT / slip
    if (e.attackIn > 0) continue
    e.attackIn += COMBAT.enemyAttackEvery
    strikeWall(b, e, e.damage * growth, e.x, events)
  }
}

function attackWith(b: Battle, unit: UnitState, events: BattleEvent[]): void {
  if (unit.attacksPerSec <= 0 || isAsleep(b, unit)) return
  unit.cooldown -= DT
  if (unit.cooldown > 0) return
  const gun = unit.id === 'dog' ? b.gun : 'single'
  const range = gun === 'spread' ? ITEM.spread.range : Infinity
  const targets = targetsByWall(b).filter((e) => distance(e, unit) <= range + e.radius)
  if (targets.length === 0) {
    unit.cooldown = 0
    return
  }
  const speed = unit.attacksPerSec * b.buffs.speed * (1 + passiveTotal(b, 'attackSpeed', unit.id) + cheerSpeed(b) + boostOf(b, 'speed'))
  unit.cooldown += 1 / (speed * (gun === 'rapid' || gun === 'blast' ? ITEM[gun].speed : 1))
  const extra = passiveTotal(b, 'extraShot', unit.id)
  const pierce = passiveTotal(b, 'pierce', unit.id)
  events.push({ type: 'shoot', unit: unit.id })
  if (gun === 'spread') {
    const { pellets, extraPellets, angle, power } = ITEM.spread
    const count = pellets + extra * extraPellets
    for (let i = 0; i < count; i++) {
      fire(b, unit, targets[0]!, { x: unit.x, turn: (i - (count - 1) / 2) * angle, power, pierce, range })
    }
    return
  }
  if (unit.id === 'dog') b.volleys++
  const golden = gun === 'golden' && b.volleys % ITEM.golden.every === 0
  const power = gun === 'rapid' || gun === 'blast' ? ITEM[gun].power : 1
  const count = 1 + extra
  for (let i = 0; i < count; i++) {
    // 적이 총알보다 적으면 남는 총알은 살짝 옆에서 나란히 쏜다
    const target = targets[i % targets.length]!
    const lane = Math.floor(i / targets.length)
    const x = unit.x + Math.ceil(lane / 2) * (lane % 2 ? 1 : -1) * SKILL_TIMING.shotSpread
    const big = golden && i === 0
    fire(b, unit, target, {
      x, turn: 0, range, big, power: big ? ITEM.golden.power : power, pierce: big ? Infinity : pierce,
      blast: gun === 'blast' ? ITEM.blast.radius : 0,
    })
  }
}

/** 적이 움직일 자리를 겨눠 한 발 쏜다. turn은 옆으로 트는 각도(라디안) */
function fire(
  b: Battle, unit: UnitState, target: Enemy,
  o: { x: number; turn: number; power: number; pierce: number; range: number; blast?: number; big?: boolean },
): void {
  const flight = distance(target, { x: o.x, y: unit.y }) / COMBAT.shotSpeed
  const dy = target.y + target.speed * speedFactor(target) * flight - unit.y
  const angle = Math.atan2(dy, target.x - unit.x) + o.turn
  b.shots.push({
    id: b.nextId++,
    owner: unit.id,
    element: unit.element,
    x: o.x,
    y: unit.y,
    vx: Math.cos(angle) * COMBAT.shotSpeed,
    vy: Math.sin(angle) * COMBAT.shotSpeed,
    damage: attackOf(b, unit) * o.power,
    crit: b.rng.next() < critOf(b, unit),
    pierce: o.pierce,
    range: o.range,
    blast: o.blast ?? 0,
    big: o.big ?? false,
    hitIds: [],
  })
}

/** 맞은 적 곁의 적도 함께 다친다. */
function explode(b: Battle, s: Shot, hit: Enemy, events: BattleEvent[]): void {
  events.push({ type: 'blast', x: hit.x, y: hit.y, radius: s.blast })
  for (const e of b.enemies) {
    if (e === hit || e.hp <= 0 || !onScreen(e) || distance(e, hit) > s.blast + e.radius) continue
    damageEnemy(b, e, s.damage * ITEM.blast.splash, { unit: s.owner, element: s.element, crit: s.crit }, events)
  }
}

function moveShots(b: Battle, events: BattleEvent[]): void {
  b.shots = b.shots.filter((s) => {
    s.x += s.vx * DT
    s.y += s.vy * DT
    const target = b.enemies.find(
      (e) => e.hp > 0 && !s.hitIds.includes(e.id) && distance(e, s) <= e.radius + (s.big ? ITEM.golden.radius : COMBAT.shotRadius),
    )
    if (target) {
      damageEnemy(b, target, s.damage, { unit: s.owner, element: s.element, crit: s.crit }, events)
      if (s.blast > 0) explode(b, s, target, events)
      s.hitIds.push(target.id)
      if (s.owner === 'cat' && passiveTotal(b, 'frozenDamage') > 0) {
        applyStatus(b, target, { kind: 'freeze', duration: LINK.icyClaw.freeze }, b.units.find((u) => u.id === 'cat')!, 1)
      }
      if (s.pierce-- <= 0) return false
    }
    s.range -= COMBAT.shotSpeed * DT
    return s.range > 0 && inField(s.x, s.y)
  })
}

function removeDead(b: Battle, events: BattleEvent[]): void {
  const dead = b.enemies.filter((e) => e.hp <= 0)
  if (dead.length === 0) return
  b.enemies = b.enemies.filter((e) => {
    if (!dead.includes(e)) return true
    if (e.boss === 'five-more-minutes' && e.acts === 0) {
      e.acts++
      e.hp = e.maxHp * MAIN_BOSS.revive
      e.statuses = []
      events.push({ type: 'revive', enemyId: e.id, x: e.x, y: e.y })
      return true
    }
    b.xp += e.role === 'normal' ? ENEMIES[e.kind].xp : e.role === 'midBoss' ? MID_BOSS.xp : MAIN_BOSS.xp
    events.push({ type: 'kill', enemyId: e.id, kind: e.kind, role: e.role, x: e.x, y: e.y })
    return false
  })
  const killed = dead.filter((e) => e.hp <= 0)
  const before = b.kills
  b.kills += killed.length
  // 터져서 새로 쓰러진 적은 다음 칸에 정리한다
  for (const e of killed) {
    popAll(b, e, 1, events)
    burstOnKill(b, e, events)
    splitOnDeath(b, e)
    enrageMate(b, e, events)
  }
  emptyDustbin(b, before, events)
}
