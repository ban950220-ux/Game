import { describe, expect, test } from 'vitest'
import { Session } from '../../src/app/session'
import { openStore } from '../../src/app/store'
import { serialize } from '../../src/core/save'
import { newCompanion, newGame, type GameState, type Settings } from '../../src/core/state'

const FULL = { ...newCompanion(), level: 20 }
function open(over: Partial<GameState> = {}, settings: Partial<Settings> = {}, seed = 1, clock = { now: 0 }) {
  const fresh = newGame(0, 1)
  const raw = serialize({ ...fresh, ...over, settings: { ...fresh.settings, ...settings } })
  const { store } = openStore({ getItem: (k) => (k === 'guard-dog' ? raw : null), setItem() {} }, { now: 0, seed: 1, id: 'x' })
  let next = seed
  const session = new Session(store!, { moment: () => ({ now: clock.now, tz: 0 }), seed: () => next++ })
  return { store: store!, session }
}
/** 화면처럼 0.05초씩 끊어서 진행한다. */
function wait(session: Session, seconds: number, until: () => boolean = () => false) {
  for (let t = 0; t < seconds && !until(); t += 0.05) session.advance(50)
}
const strong = { dog: { attack: 60, speed: 40, crit: 30, wall: 60 } }
const weak = { bestStage: 30 }

describe('출전 준비', () => {
  test('다음 스테이지를 보여주고 5초 뒤 저절로 출전한다', () => {
    const { session } = open({ bestStage: 3 })
    expect(session.phase).toBe('prep')
    expect(session.plan.stage).toBe(4)
    wait(session, 4.8)
    expect(session.phase).toBe('prep')
    wait(session, 0.4)
    expect(session.phase).toBe('battle')
  })

  test('바로 출전할 수 있다', () => {
    const { session } = open()
    session.go()
    expect(session.phase).toBe('battle')
  })

  test('팀을 바꾸는 중에는 멈추고, 다 바꾸면 다시 5초를 센다', () => {
    const { session } = open()
    wait(session, 3)
    session.editTeam(true)
    wait(session, 20)
    expect(session.phase).toBe('prep')
    session.editTeam(false)
    expect(session.countdown).toBe(5)
    wait(session, 5.1)
    expect(session.phase).toBe('battle')
  })

  test('자동 편성을 켜 두면 이번 적에게 맞는 팀으로 바꾼다', () => {
    const companions = { cat: FULL, owl: FULL, chick: FULL, worm: FULL, mole: FULL, sparrow: FULL }
    const start = ['cat', 'owl'] as const
    const on = open({ companions, team: [...start] }, { autoTeam: true })
    expect(on.store.state.team).toHaveLength(4)
    expect(on.session.battle.units).toHaveLength(5)
    const off = open({ companions, team: [...start] }, { autoTeam: false })
    expect(off.store.state.team).toEqual(start)
  })

  test('준비하는 동안 직접 바꾼 팀이 그대로 나간다', () => {
    const { store, session } = open()
    session.setTeam(['cat'])
    expect(store.state.settings.autoTeam).toBe(false)
    expect(session.battle.units.map((u) => u.id)).toEqual(['dog', 'cat'])
    session.go()
    expect(session.battle.units.map((u) => u.id)).toEqual(['dog', 'cat'])
  })

  test('추천 팀으로 바꾸면 자동 편성이 켜진다', () => {
    const { store, session } = open({}, { autoTeam: false })
    session.setTeam([])
    session.recommendTeam()
    expect(store.state.team.toSorted()).toEqual(['cat', 'owl'])
    expect(store.state.settings.autoTeam).toBe(true)
  })
})

describe('전투', () => {
  test('카드는 2초 뒤 저절로 고르고, 자동 선택을 끄면 기다린다', () => {
    const { session } = open(strong)
    session.go()
    wait(session, 60, () => session.battle.status === 'choosing')
    expect(session.battle.status).toBe('choosing')
    wait(session, 1.8)
    expect(session.battle.status).toBe('choosing')
    wait(session, 0.4)
    expect(session.battle.status).toBe('running')

    const manual = open(strong, { autoCard: false }).session
    manual.go()
    wait(manual, 60, () => manual.battle.status === 'choosing')
    wait(manual, 20)
    expect(manual.battle.status).toBe('choosing')
    manual.pick(0)
    expect(manual.battle.status).toBe('running')
  })

  test('2배속이면 같은 시간에 두 배로 진행한다', () => {
    const at = (speed: 1 | 2) => {
      const { session } = open({}, { speed })
      session.go()
      wait(session, 4)
      return session.battle.time
    }
    expect(at(2)).toBeCloseTo(at(1) * 2, 0)
  })

  test('싸우는 중에 강화하면 이번 판에도 바로 세진다', () => {
    const { store, session } = open({ gold: 1e6 })
    session.go()
    wait(session, 1)
    const dog = () => session.battle.units[0]!.attack
    const [attack, wall] = [dog(), session.battle.wallMaxHp]
    session.battle.wallHp = 50
    store.dispatch({ type: 'upgrade', target: { kind: 'dog', stat: 'attack' } })
    store.dispatch({ type: 'upgrade', target: { kind: 'dog', stat: 'wall' } })
    expect(dog()).toBeGreaterThan(attack)
    expect(session.battle.wallMaxHp).toBeGreaterThan(wall)
    // 남은 비율은 그대로라서, 장비를 바꿔 끼워 체력을 채울 수 없다
    expect(session.battle.wallHp / session.battle.wallMaxHp).toBeCloseTo(50 / wall)
  })

  test('싸우는 중에 새벽 4시를 넘기면 어제 미션의 효과가 바로 사라진다', () => {
    const HOUR = 3_600_000
    const clock = { now: 3.9 * HOUR }
    const { store, session } = open({}, {}, 1, clock)
    session.go()
    wait(session, 1)
    const dog = () => session.battle.units[0]!.attack
    const plain = dog()
    store.dispatch({ type: 'check-mission', id: 'walk', day: 'today', at: { now: clock.now, tz: 0 } })
    expect(dog()).toBeCloseTo(plain * 1.2)
    clock.now = 4.1 * HOUR
    store.dispatch({ type: 'collect-idle', at: { now: clock.now, tz: 0 } })
    expect(dog()).toBeCloseTo(plain)
  })

  test('싸우는 중에 책읽기를 하면 이번 판의 다시 뽑기도 는다', () => {
    const { store, session } = open()
    session.go()
    wait(session, 1)
    session.battle.rerollsLeft = 1
    const at = { now: 0, tz: 0 }
    store.dispatch({ type: 'check-mission', id: 'read', day: 'today', at })
    expect(session.battle.rerollsLeft).toBe(2)
    // 되돌리면 다시 준다. 눌렀다 되돌리기를 거듭해 늘릴 수 없다
    store.dispatch({ type: 'undo-mission', id: 'read', day: 'today', at })
    expect(session.battle.rerollsLeft).toBe(1)
  })

  test('싸우는 중에 팀을 바꾸면 다음 판부터 나간다', () => {
    const { session } = open()
    session.go()
    wait(session, 1)
    session.setTeam(['cat'])
    expect(session.battle.units).toHaveLength(3)
  })
})

describe('결과와 연속 도전', () => {
  const finish = (s: Session) => wait(s, 900, () => s.phase === 'result')

  test('이기면 골드를 받고 다음 스테이지로 간다', () => {
    const { store, session } = open(strong)
    session.go()
    finish(session)
    expect(session.outcome).toMatchObject({ won: true, stage: 1 })
    expect(session.outcome!.gold).toBeGreaterThan(0)
    expect(store.state.bestStage).toBe(1)
    wait(session, 4)
    expect(session.phase).toBe('prep')
    expect(session.plan.stage).toBe(2)
  })

  test('지면 자동으로 강화하고 같은 스테이지에 다시 도전한다', () => {
    const { store, session } = open({ ...weak, gold: 500 })
    session.go()
    finish(session)
    expect(session.outcome).toMatchObject({ won: false, stage: 31 })
    expect(session.outcome!.levelUps).toBeGreaterThan(0)
    expect(store.state.dog.attack).toBeGreaterThan(1)
    wait(session, 4)
    expect(session.phase).toBe('prep')
    expect(session.plan.stage).toBe(31)
  })

  test('연속 도전을 끄면 누를 때까지 결과에 머문다', () => {
    const { store, session } = open({ ...weak, gold: 500 }, { autoContinue: false })
    session.go()
    finish(session)
    expect(session.outcome!.levelUps).toBe(0)
    expect(store.state.dog.attack).toBe(1)
    wait(session, 60)
    expect(session.phase).toBe('result')
    session.next()
    expect(session.phase).toBe('prep')
  })

  test('보스 조각은 이겼을 때만 결과에 나온다', () => {
    const won = open({ ...strong, bestStage: 4 }).session
    won.go()
    finish(won)
    expect(won.outcome!.won).toBe(true)
    expect(won.outcome!.shards.reduce((n, s) => n + s.amount, 0)).toBe(6)
    const lost = open(weak).session
    lost.go()
    finish(lost)
    expect(lost.outcome!.shards).toEqual([])
  })

  test('결과는 한 판에 한 번만 받는다', () => {
    const { store, session } = open(strong, { autoContinue: false })
    session.go()
    finish(session)
    const gold = store.state.gold
    wait(session, 10)
    expect(store.state.gold).toBe(gold)
  })
})

test('화면을 오래 비웠다 돌아와도 한꺼번에 진행되지 않는다', () => {
  const { session } = open()
  session.advance(600_000)
  expect(session.phase).toBe('prep')
  session.go()
  session.advance(600_000)
  expect(session.battle.time).toBeLessThan(0.5)
})
