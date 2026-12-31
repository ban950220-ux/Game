import { UNITS } from '../data/companions'
import { ITEMS, SLOTS } from '../data/items'
import { joinFriends } from './friends'
import { addItem, equip } from './items'
import { countDays } from './milestones'
import { newCompanion, type GameState } from './state'

export type LoadResult = { ok: true; state: GameState } | { ok: false; reason: 'broken' | 'newer-version' }

/** 망가진 숫자가 저장되면 기록을 통째로 잃으므로, 저장하기 전에 멈춘다. */
export function serialize(s: GameState): string {
  return JSON.stringify(s, (key, value: unknown) => {
    if (typeof value === 'number' && !Number.isFinite(value)) throw new Error(`저장할 수 없는 숫자: ${key}`)
    return value
  })
}

/** 저장 글을 읽는다. 빠진 항목은 fresh의 값으로 채운다. */
export function parseSave(raw: string, fresh: GameState): LoadResult {
  try {
    const data: unknown = JSON.parse(raw)
    if (!isRecord(data) || typeof data.version !== 'number') return { ok: false, reason: 'broken' }
    if (data.version > fresh.version) return { ok: false, reason: 'newer-version' }
    // 끼운 장비는 비어 있을 수 있어서 아래에서 따로 읽는다
    const { equipped, ...rest } = data
    const worn = record(equipped ?? fresh.equipped)
    const s = fill(fresh, rest) as GameState
    s.version = fresh.version
    s.companions = Object.fromEntries(
      Object.entries(record(data.companions ?? fresh.companions))
        .filter(([id]) => id !== 'dog' && Object.hasOwn(UNITS, id))
        .map(([id, c]) => [id, fill(newCompanion(), c)]),
    )
    s.items = list(data.items ?? fresh.items).map((i) => fill({ uid: '', kind: '', grade: 0 }, i)) as GameState['items']
    s.items = s.items.filter((i) => Object.hasOwn(ITEMS, i.kind))
    s.missions.custom = list(record(data.missions ?? {}).custom ?? []).map((m) =>
      fill({ id: '', name: '', rule: '', buff: '', custom: true }, m)) as GameState['missions']['custom']
    s.missions.days = Object.fromEntries(
      Object.entries(record(record(data.missions ?? {}).days ?? {})).map(([day, ids]) => [day, list(ids).map(String)]),
    )
    if (record(data.missions ?? {}).total === undefined) s.missions.total = countDays(s.missions.days)
    s.team = s.team.filter((id) => s.companions[id])
    s.greet = s.greet.filter((id) => s.companions[id])
    for (const slot of SLOTS) {
      const uid = worn[slot] ?? null
      s.equipped[slot] = s.items.some((i) => i.uid === uid && ITEMS[i.kind].slot === slot) ? (uid as string) : null
    }
    // 새 동료가 생기기 전에 그 스테이지를 지난 기록이면 지금 합류한다
    return { ok: true, state: joinFriends(worn.pad === undefined ? givePad(s) : s) }
  } catch {
    return { ok: false, reason: 'broken' }
  }
}

/** 방석 칸이 없던 기록에 하나 끼워 준다. */
function givePad(s: GameState): GameState {
  const { state, item } = addItem(s, 'puffy-pad', 0)
  return equip(state, item.uid)
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function record(v: unknown): Record<string, unknown> {
  if (!isRecord(v)) throw new Error('묶음이 아니다')
  return v
}

function list(v: unknown): unknown[] {
  if (!Array.isArray(v)) throw new Error('목록이 아니다')
  return v
}

/** 본보기에 있는 항목만 골라 담는다. 없으면 본보기 값을 쓰고, 종류가 다르면 깨진 것으로 본다. */
function fill(template: unknown, value: unknown): unknown {
  if (value === undefined) return structuredClone(template)
  if (Array.isArray(template)) return [...list(value)]
  if (isRecord(template)) {
    const from = record(value)
    return Object.fromEntries(Object.entries(template).map(([key, t]) => [key, fill(t, from[key])]))
  }
  if (template !== null && typeof value !== typeof template) throw new Error('종류가 다르다')
  return value
}
