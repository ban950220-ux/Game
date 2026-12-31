import type { StatusKind } from '../core/battle/types'
import type { Element, UnitId } from '../core/types'
import { SKILL as N } from './balance'
import { LINKS } from './links'

export type UnlockLevel = 1 | 10 | 25 | 40
/** haste는 팀의 카드 스킬이 더 자주 나가는 비율, mud는 방어선 앞의 적이 느려지는 비율 */
export type PassiveStat = 'extraShot' | 'pierce' | 'attackSpeed' | 'bossDamage' | 'frozenDamage' | 'haste' | 'mud'

export type Effect =
  | {
      type: 'damage'
      /** single 가까운 하나, line 한 줄, area 모인 곳, all 전체, strongest 체력이 가장 많은 하나, multi 가까이 모인 여럿, front 방어선 앞 */
      shape: 'single' | 'line' | 'area' | 'all' | 'strongest' | 'multi' | 'front'
      power: number
      radius?: number
      count?: number
      hits?: number
      status?: { kind: StatusKind; duration: number; value?: number }
      depth?: number
      push?: number
      gather?: number
      /** 때리면서 방어선에 치는 보호막 */
      shield?: number
    }
  | { type: 'zone'; power: number; radius: number; duration: number; slow?: number }
  | { type: 'shield'; ratio: number }
  /** 그동안 방어선이 깎이지 않는다 */
  | { type: 'guard'; seconds: number }
  | { type: 'passive'; stat: PassiveStat; value: number }
  | { type: 'bulletElement' }

export interface SkillBase {
  id: string
  owner: UnitId
  name: string
  desc: string
  tag: 'attack' | 'defense'
  cooldown: number
  effect: Effect
}

export interface SkillDef extends SkillBase {
  unlockLevel: UnlockLevel
}

export const UNITS: Record<UnitId, { name: string; element: Element | null }> = {
  dog: { name: '강아지', element: null },
  chick: { name: '매운 병아리', element: 'fire' },
  sparrow: { name: '참새 떼', element: 'wood' },
  cat: { name: '길고양이', element: 'electric' },
  owl: { name: '부엉이', element: 'water' },
  worm: { name: '책벌레', element: 'wood' },
  mole: { name: '화분 두더지', element: 'earth' },
  raccoon: { name: '빨래 너구리', element: 'water' },
  gorilla: { name: '고릴라 코치', element: 'fire' },
  turtle: { name: '거북이 러너', element: 'earth' },
  vacuum: { name: '로봇청소기', element: 'electric' },
}

type Hit = Extract<Effect, { type: 'damage' }>
type Numbers = { cooldown: number } & Omit<Hit, 'type' | 'shape' | 'status'>

const def = (
  owner: UnitId, unlockLevel: UnlockLevel, name: string, desc: string, cooldown: number, effect: Effect,
  tag: SkillDef['tag'] = 'attack', id = `${owner}-${unlockLevel}`,
): SkillDef => ({ id, owner, unlockLevel, name, desc, tag, cooldown, effect })

/** 적을 늦추거나 멈추거나 밀어내면 방어 스킬로 친다. 자동 선택 성향이 이 구분을 쓴다. */
const HOLDS_BACK: StatusKind[] = ['slow', 'freeze', 'stun', 'bubble']

const hit = (
  owner: UnitId, level: UnlockLevel, name: string, desc: string, shape: Hit['shape'],
  { cooldown, ...n }: Numbers & { status?: { duration: number; value?: number } }, kind?: StatusKind,
): SkillDef => {
  const { status, ...rest } = n
  return def(owner, level, name, desc, cooldown, {
    type: 'damage', shape, ...rest, ...(status && kind ? { status: { kind, ...status } } : {}),
  }, n.push || n.gather || (kind && HOLDS_BACK.includes(kind)) ? 'defense' : 'attack')
}

const passive = (owner: UnitId, level: UnlockLevel, name: string, desc: string, stat: PassiveStat, value: number) =>
  def(owner, level, name, desc, 0, { type: 'passive', stat, value })

const zone = (
  owner: UnitId, level: UnlockLevel, name: string, desc: string,
  { cooldown, ...n }: { cooldown: number } & Omit<Extract<Effect, { type: 'zone' }>, 'type'>, tag: SkillDef['tag'],
) => def(owner, level, name, desc, cooldown, { type: 'zone', ...n }, tag)

const LIST: SkillDef[] = [
  passive('dog', 1, '총알 추가', '총알을 한 발 더 쏴요', 'extraShot', N.dog1.value),
  def('dog', 1, '속성 탄환', '강아지 총알에 속성이 생겨요', 0, { type: 'bulletElement' }, 'attack', 'dog-bullet'),
  passive('dog', 10, '관통탄', '총알이 적을 하나 더 뚫어요', 'pierce', N.dog10.value),
  passive('dog', 25, '연속 사격', '강아지가 더 빨리 쏴요', 'attackSpeed', N.dog25.value),
  hit('dog', 40, '황금 뼈다귀', '거대한 뼈다귀로 한 줄을 휩쓸어요', 'line', N.dog40),

  hit('owl', 1, '얼음 화살', '적 하나를 맞히고 느리게 해요', 'single', N.owl1, 'slow'),
  hit('owl', 10, '얼음 화살비', '넓은 곳에 화살이 쏟아져요', 'area', N.owl10, 'slow'),
  hit('owl', 25, '눈보라', '모든 적이 느려져요', 'all', N.owl25, 'slow'),
  hit('owl', 40, '빙하기', '모든 적을 잠시 얼려요', 'all', N.owl40, 'freeze'),

  hit('chick', 1, '불씨 뱉기', '적 하나를 맞히고 불태워요', 'single', N.chick1, 'burn'),
  hit('chick', 10, '고추 폭탄', '모인 적에게 터뜨려요', 'area', N.chick10),
  hit('chick', 25, '불길 돌진', '한 줄을 태우며 달려가요', 'line', N.chick25, 'burn'),
  hit('chick', 40, '매운맛 폭발', '아주 크게 터뜨려요', 'area', N.chick40),

  hit('mole', 1, '흙 던지기', '적 하나를 뒤로 밀어내요', 'single', N.mole1),
  hit('mole', 10, '땅굴 습격', '체력이 가장 많은 적을 덮쳐요', 'strongest', N.mole10),
  def('mole', 25, '화분 방패', '방어선에 보호막을 쳐요', N.mole25.cooldown, { type: 'shield', ratio: N.mole25.ratio }, 'defense'),
  hit('mole', 40, '지진', '모든 적이 잠시 멈춰요', 'all', N.mole40, 'stun'),

  hit('sparrow', 1, '쪼기', '적 하나를 빠르게 쪼아요', 'single', N.sparrow1),
  hit('sparrow', 10, '잎사귀 날리기', '적 셋에게 잎사귀를 날려요', 'multi', N.sparrow10),
  passive('sparrow', 25, '둥지 부르기', '참새가 한 마리 더 와서 쏴요', 'extraShot', N.sparrow25.value),
  hit('sparrow', 40, '참새 폭풍', '모든 적을 여러 번 쪼아요', 'all', N.sparrow40),

  hit('worm', 1, '갉아먹기', '적 하나를 계속 갉아먹어요', 'single', N.worm1, 'burn'),
  hit('worm', 10, '종이 화살', '한 줄을 꿰뚫어요', 'line', N.worm10),
  zone('worm', 25, '낱말 덫', '밟으면 아픈 덫을 깔아요', N.worm25, 'attack'),
  hit('worm', 40, '두꺼운 사전', '커다란 사전을 떨어뜨려요', 'area', N.worm40),

  hit('cat', 1, '정전기 발톱', '적 하나를 세게 할퀴어요', 'single', N.cat1),
  hit('cat', 10, '번개 할퀴기', '번개가 옆 적에게 번져요', 'multi', N.cat10),
  passive('cat', 25, '급소 노리기', '팀이 보스에게 주는 피해가 늘어요', 'bossDamage', N.cat25.value),
  hit('cat', 40, '털 세우기', '주변 적을 기절시켜요', 'area', N.cat40, 'stun'),

  hit('raccoon', 1, '물 튀기기', '적 하나를 맞히고 느리게 해요', 'single', N.raccoon1, 'slow'),
  hit('raccoon', 10, '비눗방울', '적 셋을 방울에 잠깐 가둬요', 'multi', N.raccoon10, 'bubble'),
  zone('raccoon', 25, '세탁 소용돌이', '밟으면 아프고 느려지는 물웅덩이예요', N.raccoon25, 'defense'),
  hit('raccoon', 40, '물벼락', '파도가 모든 적을 밀어내요', 'all', N.raccoon40),

  hit('gorilla', 1, '아령 던지기', '적 하나를 세게 밀어내요', 'single', N.gorilla1),
  hit('gorilla', 10, '불타는 스쿼트', '모인 적을 불태워요', 'area', N.gorilla10, 'burn'),
  passive('gorilla', 25, '한 세트 더', '팀의 카드 스킬이 더 자주 나가요', 'haste', N.gorilla25.value),
  hit('gorilla', 40, '불꽃 어퍼컷', '한 줄을 태우며 멀리 날려요', 'line', N.gorilla40, 'burn'),

  hit('turtle', 1, '등딱지 던지기', '등딱지가 적 셋에게 튕겨요', 'multi', N.turtle1),
  def('turtle', 10, '등딱지 방패', '방어선에 보호막을 쳐요', N.turtle10.cooldown, { type: 'shield', ratio: N.turtle10.ratio }, 'defense'),
  hit('turtle', 25, '전력 질주', '방어선 앞의 적을 모두 밀어내요', 'front', N.turtle25),
  def('turtle', 40, '등딱지 요새', '잠시 방어선이 깎이지 않아요', N.turtle40.cooldown, { type: 'guard', seconds: N.turtle40.seconds }, 'defense'),

  hit('vacuum', 1, '먼지 흡입', '한 줄을 휩쓸어요', 'line', N.vacuum1),
  hit('vacuum', 10, '정전기 브러시', '가까운 적 셋을 기절시켜요', 'multi', N.vacuum10, 'stun'),
  hit('vacuum', 25, '꼼꼼 청소', '체력이 가장 많은 적을 여러 번 닦아요', 'strongest', N.vacuum25),
  hit('vacuum', 40, '최대 흡입', '모든 적을 한곳에 모아요', 'all', N.vacuum40),
]

/** 카드로 얻는 모든 스킬. 링크 스킬에는 해금 레벨이 없다 */
export const SKILLS: Record<string, SkillBase & { unlockLevel?: UnlockLevel }> = Object.fromEntries(
  [...LIST, ...LINKS].map((s) => [s.id, s]),
)

export function unlockedSkills(owner: UnitId, level: number): string[] {
  return LIST.filter((s) => s.owner === owner && s.unlockLevel <= level).map((s) => s.id)
}

/** 해금되는 순서대로 늘어놓은 스킬 */
export const companionSkills = (owner: UnitId): SkillDef[] =>
  LIST.filter((s) => s.owner === owner).sort((a, b) => a.unlockLevel - b.unlockLevel)
