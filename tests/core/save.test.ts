import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { parseSave, serialize } from '../../src/core/save'
import { newCompanion, newGame } from '../../src/core/state'
import { JOINS } from '../../src/data/companions'

const fresh = () => newGame(1000, 7)
const load = (raw: string) => parseSave(raw, fresh())
const without = (key: string) => {
  const s = JSON.parse(serialize(fresh()))
  delete s[key]
  return JSON.stringify(s)
}

test('새 게임은 길고양이와 부엉이, 일반 뼈다귀 권총과 푹신 방석, 보석 0개로 시작한다', () => {
  const s = fresh()
  expect(Object.keys(s.companions).sort()).toEqual(['cat', 'owl'])
  expect(s.team.toSorted()).toEqual(['cat', 'owl'])
  expect(s.items).toMatchObject([{ kind: 'bone-pistol', grade: 0 }, { kind: 'puffy-pad', grade: 0 }])
  expect(s.equipped).toEqual({ gun: s.items[0]!.uid, scarf: null, toy: null, pad: s.items[1]!.uid })
  expect(s.plus).toEqual({ gun: 0, scarf: 0, toy: 0, pad: 0 })
  expect(s.gems).toBe(0)
  expect(s.welcomed).toBe(false)
})

test('저장했다가 불러오면 같다', () => {
  const s = { ...fresh(), gold: 123.5, bestStage: 12 }
  s.missions.days['2027-01-01'] = ['walk', 'read']
  s.missions.custom.push({ id: 'custom-1', name: '물 마시기', rule: '한 잔', buff: 'reroll', custom: true })
  expect(load(serialize(s))).toEqual({ ok: true, state: s })
})

test('깨진 저장은 broken이다', () => {
  for (const raw of ['{', '', 'null', '[]', '{}', '"글자"', JSON.stringify({ ...fresh(), gold: '많이' }), JSON.stringify({ ...fresh(), team: 3 })]) {
    expect(load(raw), raw).toEqual({ ok: false, reason: 'broken' })
  }
})

test('더 새로운 버전의 저장은 건드리지 않는다', () => {
  expect(load(JSON.stringify({ ...fresh(), version: 99 }))).toEqual({ ok: false, reason: 'newer-version' })
})

test('빠진 항목은 새 게임 값으로 채운다', () => {
  for (const key of ['welcomed', 'pity', 'missions', 'settings', 'equipped']) {
    expect(load(without(key)), key).toEqual({ ok: true, state: fresh() })
  }
  const partial = { ...fresh(), settings: { speed: 2 } }
  expect(load(JSON.stringify(partial))).toEqual({ ok: true, state: { ...fresh(), settings: { ...fresh().settings, speed: 2 } } })
})

test('없는 동료나 없는 아이템을 가리키면 빼고 불러온다', () => {
  const s = fresh()
  const odd = { ...s, team: ['cat', 'mole', 'dragon'], equipped: { ...s.equipped, scarf: 'gone', toy: 'i1' } }
  const loaded = load(JSON.stringify(odd))
  expect(loaded).toMatchObject({ ok: true, state: { team: ['cat'], equipped: { gun: 'i1', scarf: null, toy: null } } })
})

test('옛 버전의 기록은 불러오면 지금 버전이 된다', () => {
  const loaded = load(JSON.stringify({ ...fresh(), version: 0 }))
  expect(loaded).toEqual({ ok: true, state: fresh() })
})

test('끼운 총이 사라져도 다시 저장하고 불러올 수 있다', () => {
  const s = fresh()
  const first = load(JSON.stringify({ ...s, items: [{ ...s.items[0], kind: 'old-gun' }] }))
  expect(first).toMatchObject({ ok: true, state: { items: [], equipped: { gun: null, pad: null } } })
  expect(load(serialize(first.ok ? first.state : s))).toEqual(first)
})

test('숫자가 망가진 상태는 저장하지 않는다', () => {
  expect(() => serialize({ ...fresh(), gold: NaN })).toThrow()
  expect(() => serialize({ ...fresh(), gold: Infinity })).toThrow()
})

/** 새 버전이 채워 넣는 항목 */
const added = { version: 3, walk: 'not-yet', greet: [], plus: { gun: 0, scarf: 0, toy: 0, pad: 0 } }
/** 방석이 없던 기록에는 일반 푹신 방석을 하나 끼워 준다 */
const padded = (old: any) => ({
  items: [...old.items, { uid: `i${old.nextId}`, kind: 'puffy-pad', grade: 0 }],
  equipped: { ...old.equipped, pad: `i${old.nextId}` },
  nextId: old.nextId + 1,
})

test('방석이 없던 기록에만 푹신 방석을 끼워 준다', () => {
  const first = load(readFileSync('tests/fixtures/save-v2.json', 'utf8')) as any
  expect(load(serialize(first.state))).toEqual(first)
  // 방석 칸을 아는 기록이면 비어 있어도 다시 주지 않는다
  const bare = { ...first.state, items: first.state.items.filter((i: any) => i.kind !== 'puffy-pad'), equipped: { ...first.state.equipped, pad: null } }
  expect(load(JSON.stringify(bare))).toEqual({ ok: true, state: bare })
})

test('1차에서 진행하던 기록은 버전만 바뀌고 그대로 이어진다', () => {
  const raw = readFileSync('tests/fixtures/save-v1.json', 'utf8')
  const old = JSON.parse(raw)
  const { total } = (load(raw) as any).state.missions
  const none = { walk: 0, workout: 0, read: 0, clean: 0, custom: 0 }
  expect(load(raw)).toEqual({ ok: true, state: { ...old, ...added, ...padded(old), missions: { ...old.missions, total, gifts: none } } })
  // 남아 있는 날들에서 지금까지 한 횟수를 센다
  const ids = Object.values(old.missions.days as Record<string, string[]>).flat()
  expect(ids.length).toBeGreaterThan(0)
  for (const id of ['walk', 'workout', 'read', 'clean']) expect(total[id], id).toBe(ids.filter((d) => d === id).length)
  expect(total.custom).toBe(ids.filter((d) => d.startsWith('custom-')).length)
})

test('2차에서 진행하던 기록도 그대로 이어진다', () => {
  const raw = readFileSync('tests/fixtures/save-v2.json', 'utf8')
  const old = JSON.parse(raw)
  expect(old.bestStage).toBeGreaterThan(50)
  // 이미 지난 스테이지의 새 동료는 팀에서 가장 낮은 레벨로 합류한다
  const greet = JOINS.map((j) => j.id)
  const friends = Object.fromEntries(greet.map((id) => [id, { ...newCompanion(), level: 114 }]))
  expect(load(raw)).toEqual({ ok: true, state: { ...old, ...added, ...padded(old), greet, companions: { ...old.companions, ...friends } } })
})

test('세어 둔 횟수가 있으면 날짜 기록으로 다시 세지 않는다', () => {
  const s = fresh()
  s.missions.days['2027-01-01'] = ['walk']
  s.missions.total.walk = 75
  expect(load(serialize(s))).toEqual({ ok: true, state: s })
})
