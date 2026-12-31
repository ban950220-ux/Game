import type { CompanionId } from '../core/types'
import { SPECIAL } from './balance'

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
  raccoon: { name: '미끌미끌 바닥', star3: '적이 방어선을 더 느리게 때려요', star5: '더 느리게 때려요' },
  gorilla: { name: '근성', star3: '방어선이 절반 아래면 팀 공격력이 늘어요', star5: '두 배로 늘어요' },
  turtle: { name: '느려도 끝까지', star3: '웨이브마다 방어선에 작은 보호막이 생겨요', star5: '보호막이 두 배로 커져요' },
  vacuum: { name: '먼지통 비우기', star3: `적 ${SPECIAL.vacuum.every[0]}마리를 잡을 때마다 한 줄을 쓸어요`, star5: `${SPECIAL.vacuum.every[1]}마리마다 쓸어요` },
  fox: { name: '잔불', star3: '불씨가 터지면 옆의 적에게 옮겨붙어요', star5: '둘에게 옮겨붙어요' },
  parrot: { name: '신청곡', star3: '팀의 카드 스킬이 가끔 한 번 더 나가요', star5: '더 자주 한 번 더 나가요' },
  hedgehog: { name: '까칠함', star3: '방어선을 때리는 적이 늘 조금 다쳐요', star5: '두 배로 다쳐요' },
  squirrel: { name: '겨울 준비', star3: `웨이브마다 도토리를 ${SPECIAL.squirrel.acorns[0]}개 모아요`, star5: `${SPECIAL.squirrel.acorns[1]}개씩 모아요` },
  duck: { name: '뽀송뽀송', star3: '방어선을 채우는 모든 효과가 커져요', star5: '더 크게 채워요' },
}
