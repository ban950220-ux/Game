import type { CompanionId } from '../core/types'

export interface SpecialDef {
  name: string
  /** 3성에서 열리는 효과 */
  star3: string
  /** 5성에서 강해지는 점 */
  star5: string
}

/** 카드 없이 전투 시작부터 항상 작동한다. 효과는 core/battle/specials.ts에 있다. */
export const SPECIALS: Record<CompanionId, SpecialDef> = {
  owl: { name: '얼음 결계', star3: '방어선 앞의 적이 항상 느려져요', star5: '더 많이 느려져요' },
  chick: { name: '화끈한 마무리', star3: '병아리가 쓰러뜨린 적이 터져요', star5: '누가 쓰러뜨려도 터져요' },
  mole: { name: '새싹 응원', star3: '10초마다 방어선을 조금 회복해요', star5: '두 배로 회복해요' },
  sparrow: { name: '짹짹 신호', star3: '팀 전체의 공격이 빨라져요', star5: '더 빨라져요' },
  worm: { name: '밑줄 긋기', star3: '책벌레가 맞힌 적은 피해를 더 받아요', star5: '보스에게는 효과가 두 배예요' },
  cat: { name: '아홉 목숨', star3: '방어선이 무너질 때 한 번 버텨요', star5: '버티면서 체력 30%를 회복해요' },
}
