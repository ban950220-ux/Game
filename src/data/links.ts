import type { CompanionId } from '../core/types'
import { LINK as N } from './balance'
import type { SkillBase } from './companions'

export interface LinkDef extends SkillBase {
  /** 둘 다 출전하고 자격 레벨을 넘어야 카드로 나온다 */
  pair: [CompanionId, CompanionId]
}

/** owner는 피해를 주는 쪽이다. 그 동료의 공격력과 속성을 쓴다. */
export const LINKS: LinkDef[] = [
  {
    id: 'link-firebird', pair: ['chick', 'sparrow'], owner: 'chick', name: '불새 떼', tag: 'attack',
    desc: '불새들이 쫓아가서 태워요', cooldown: N.firebird.cooldown,
    effect: {
      type: 'damage', shape: 'multi', count: N.firebird.count, power: N.firebird.power,
      status: { kind: 'burn', ...N.firebird.status },
    },
  },
  {
    id: 'link-thunder', pair: ['sparrow', 'cat'], owner: 'cat', name: '천둥 깃털', tag: 'attack',
    desc: '번개가 적에게서 적으로 번져요', cooldown: N.thunder.cooldown,
    effect: { type: 'damage', shape: 'multi', count: N.thunder.count, power: N.thunder.power },
  },
  {
    id: 'link-icy-claw', pair: ['cat', 'owl'], owner: 'cat', name: '얼음 발톱', tag: 'attack',
    desc: '언 적은 피해를 2배로 받고, 길고양이도 적을 얼려요', cooldown: 0,
    effect: { type: 'passive', stat: 'frozenDamage', value: N.icyClaw.bonus },
  },
  {
    id: 'link-midnight', pair: ['owl', 'worm'], owner: 'owl', name: '한밤의 독서', tag: 'defense',
    desc: '책을 읽어 줘서 적들을 재워요', cooldown: N.midnight.cooldown,
    effect: {
      type: 'damage', shape: 'area', radius: N.midnight.radius, power: N.midnight.power,
      status: { kind: 'sleep', ...N.midnight.status },
    },
  },
  {
    id: 'link-vine', pair: ['worm', 'mole'], owner: 'mole', name: '덩굴 화분', tag: 'defense',
    desc: '덩굴이 자라 적들을 묶어요', cooldown: N.vine.cooldown,
    effect: {
      type: 'damage', shape: 'area', radius: N.vine.radius, power: N.vine.power,
      status: { kind: 'root', ...N.vine.status },
    },
  },
]
