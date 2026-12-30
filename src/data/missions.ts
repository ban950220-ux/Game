export type BuffKind = 'dogAttack' | 'wallHp' | 'reroll' | 'idleGold'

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
