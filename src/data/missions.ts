import { BUFF } from './balance'

export type BuffKind = 'dogAttack' | 'wallHp' | 'reroll' | 'idleGold'

/** 화면에 보여 줄 효과 설명 */
export const BUFF_TEXT: Record<BuffKind, string> = {
  dogAttack: `강아지 공격력 +${Math.round(BUFF.dogAttack * 100)}%`,
  wallHp: `방어선 체력 +${Math.round(BUFF.wallHp * 100)}%`,
  reroll: `카드 다시 뽑기 +${BUFF.reroll}번`,
  idleGold: `방치 골드 +${Math.round(BUFF.idleGold * 100)}%`,
}

export interface MissionDef {
  id: string
  name: string
  /** 완료 기준 */
  rule: string
  buff: BuffKind
  custom: boolean
}

export const BASIC_MISSIONS: MissionDef[] = [
  { id: 'walk', name: '강아지 산책', rule: '20분 이상', buff: 'dogAttack', custom: false },
  { id: 'workout', name: '운동', rule: '20분 이상', buff: 'wallHp', custom: false },
  { id: 'read', name: '책읽기', rule: '15분 이상', buff: 'reroll', custom: false },
  { id: 'clean', name: '청소', rule: '한 구역 또는 10분', buff: 'idleGold', custom: false },
]
