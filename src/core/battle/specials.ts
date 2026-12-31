import { FIELD, ITEM, LINK, SPECIAL } from '../../data/balance'
import type { CompanionId } from '../types'
import { attackOf, damageEnemy, distance, onScreen, passiveTotal, targetsByWall } from './combat'
import { onLine } from './skills'
import { mend, stash } from './tricks'
import type { Battle, BattleEvent, Enemy, UnitState } from './types'

const OPEN = 3
const STRONG = 5

/** 특수 스킬이 열린 동료를 준다. 출전하지 않았거나 3성이 안 됐으면 없다. */
function holder(b: Battle, id: CompanionId): UnitState | undefined {
  return b.units.find((u) => u.id === id && u.star >= OPEN)
}

const valueFor = (unit: UnitState, [star3, star5]: readonly [number, number]) => (unit.star >= STRONG ? star5 : star3)

/** 방어선 앞에서의 속도 비율. 부엉이 '얼음 결계'와 링크 '진흙탕' */
export function wardFactor(b: Battle, e: Enemy): number {
  const left = FIELD.wallY - e.y
  const owl = left <= SPECIAL.owl.depth ? holder(b, 'owl') : undefined
  const mud = left <= LINK.mud.depth ? passiveTotal(b, 'mud') : 0
  return (owl ? 1 - valueFor(owl, SPECIAL.owl.slow) : 1) * (1 - mud)
}

/** 적이 방어선을 때리는 간격의 배수. 빨래 너구리 '미끌미끌 바닥'과 쿨매트 */
export function slipFactor(b: Battle): number {
  const raccoon = holder(b, 'raccoon')
  const mat = b.pad?.kind === 'cool' ? 1 + ITEM.pad.cool[b.pad.grade] : 1
  return (raccoon ? 1 + valueFor(raccoon, SPECIAL.raccoon.slip) : 1) * mat
}

/** 고릴라 코치 '근성': 방어선이 위태로울 때 팀 공격력의 배수 */
export function grit(b: Battle): number {
  if (b.wallHp >= b.wallMaxHp * SPECIAL.gorilla.below) return 1
  const gorilla = holder(b, 'gorilla')
  return gorilla ? 1 + valueFor(gorilla, SPECIAL.gorilla.attack) : 1
}

/** 웨이브가 시작할 때의 보호막. 거북이 러너 '느려도 끝까지'에 푹신 방석이 채우고 넘친 양을 더한다. 웨이브마다 쌓이지는 않는다. */
export function shellUp(b: Battle, spill: number, events: BattleEvent[]): void {
  const turtle = holder(b, 'turtle')
  const shell = turtle ? b.wallMaxHp * valueFor(turtle, SPECIAL.turtle.shield) : 0
  b.shield = Math.max(b.shield, shell + spill)
  if (turtle) events.push({ type: 'special', unit: 'turtle', x: turtle.x, y: turtle.y, radius: 0 })
}

/** 로봇청소기 '먼지통 비우기': 정해진 수를 잡을 때마다 가까운 적 쪽으로 한 줄을 쓴다. */
export function emptyDustbin(b: Battle, before: number, events: BattleEvent[]): void {
  const vacuum = holder(b, 'vacuum')
  if (!vacuum) return
  const { every, power, radius } = SPECIAL.vacuum
  const full = valueFor(vacuum, every)
  const all = targetsByWall(b)
  if (Math.floor(b.kills / full) === Math.floor(before / full) || !all[0]) return
  events.push({ type: 'special', unit: 'vacuum', x: all[0].x, y: all[0].y, radius })
  for (const e of onLine(all, vacuum, all[0], radius)) {
    damageEnemy(b, e, attackOf(b, vacuum) * power, { unit: 'vacuum', element: vacuum.element, crit: false }, events)
  }
}

/** 참새 '짹짹 신호': 팀 전체의 공격 속도 보너스 */
export function cheerSpeed(b: Battle): number {
  const sparrow = holder(b, 'sparrow')
  return sparrow ? valueFor(sparrow, SPECIAL.sparrow.speed) : 0
}

/** 두더지 '새싹 응원': 정해진 간격마다 방어선 회복 */
export function healWall(b: Battle, dt: number, events: BattleEvent[]): void {
  const { every, heal } = SPECIAL.mole
  if (Math.floor(b.time / every) === Math.floor((b.time - dt) / every)) return
  const mole = holder(b, 'mole')
  if (!mole) return
  mend(b, b.wallMaxHp * valueFor(mole, heal))
  events.push({ type: 'special', unit: 'mole', x: mole.x, y: mole.y, radius: 0 })
}

/** 병아리 '화끈한 마무리': 쓰러진 자리가 터진다 */
export function burstOnKill(b: Battle, dead: Enemy, events: BattleEvent[]): void {
  const chick = holder(b, 'chick')
  if (!chick || (dead.lastHitBy !== 'chick' && chick.star < STRONG)) return
  const { radius, power } = SPECIAL.chick
  events.push({ type: 'special', unit: 'chick', x: dead.x, y: dead.y, radius })
  for (const e of b.enemies) {
    if (!onScreen(e) || distance(e, dead) > radius) continue
    damageEnemy(b, e, attackOf(b, chick) * power, { unit: 'chick', element: chick.element, crit: false }, events)
  }
}

/** 길고양이 '아홉 목숨': 방어선이 무너질 때 한 번 버틴다. 버텼으면 true */
export function holdWall(b: Battle, events: BattleEvent[]): boolean {
  const cat = holder(b, 'cat')
  if (!cat || b.usedLife) return false
  b.usedLife = true
  b.safeUntil = b.time + SPECIAL.cat.safeFor
  b.wallHp = 0
  mend(b, b.wallMaxHp * valueFor(cat, SPECIAL.cat.heal))
  b.wallHp = Math.max(1, b.wallHp)
  events.push({ type: 'special', unit: 'cat', x: cat.x, y: cat.y, radius: 0 })
  return true
}

/** 모닥불 여우 '잔불': 불씨가 터질 때 몇에게, 얼마나 세게, 어디까지 옮겨붙는지 */
export function emberSpread(b: Battle): { count: number; share: number; reach: number } {
  const fox = holder(b, 'fox')
  const { spread, share, reach } = SPECIAL.fox
  return { count: fox ? valueFor(fox, spread) : 0, share, reach }
}

/** 라디오 앵무새 '신청곡': 카드 스킬이 한 번 더 나갈 확률 */
export function againChance(b: Battle): number {
  const parrot = holder(b, 'parrot')
  return parrot ? valueFor(parrot, SPECIAL.parrot.again) : 0
}

/** 선인장 고슴도치 '까칠함': 방어선을 때린 적이 늘 되맞는 위력 */
export function prickly(b: Battle): number {
  const hedgehog = holder(b, 'hedgehog')
  return hedgehog ? valueFor(hedgehog, SPECIAL.hedgehog.power) : 0
}

/** 도토리 다람쥐 '겨울 준비': 웨이브가 시작할 때 도토리를 모은다 */
export function winterStore(b: Battle, events: BattleEvent[]): void {
  const squirrel = holder(b, 'squirrel')
  if (!squirrel) return
  stash(b, valueFor(squirrel, SPECIAL.squirrel.acorns))
  events.push({ type: 'special', unit: 'squirrel', x: squirrel.x, y: squirrel.y, radius: 0 })
}

/** 목욕 오리 '뽀송뽀송': 방어선을 채우는 모든 효과의 배수 */
export function healFactor(b: Battle): number {
  const duck = holder(b, 'duck')
  return duck ? 1 + valueFor(duck, SPECIAL.duck.more) : 1
}
