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
  {
    id: 'link-mud', pair: ['mole', 'raccoon'], owner: 'mole', name: '진흙탕', tag: 'defense',
    desc: '방어선 앞이 진흙이 되어 적이 크게 느려져요', cooldown: 0,
    effect: { type: 'passive', stat: 'mud', value: N.mud.slow },
  },
  {
    id: 'link-steam', pair: ['raccoon', 'gorilla'], owner: 'raccoon', name: '사우나 증기', tag: 'attack',
    desc: '모든 적이 잠시 피해를 더 받아요', cooldown: N.steam.cooldown,
    effect: { type: 'damage', shape: 'all', power: N.steam.power, status: { kind: 'mark', ...N.steam.status } },
  },
  {
    id: 'link-lava', pair: ['gorilla', 'turtle'], owner: 'gorilla', name: '용암 구르기', tag: 'attack',
    desc: '넓은 한 줄을 태우며 굴러가요', cooldown: N.lava.cooldown,
    effect: {
      type: 'damage', shape: 'line', radius: N.lava.radius, power: N.lava.power,
      status: { kind: 'burn', ...N.lava.status },
    },
  },
  {
    id: 'link-magnet', pair: ['turtle', 'vacuum'], owner: 'turtle', name: '자석 방벽', tag: 'defense',
    desc: '방어선에 보호막을 치고 앞의 적을 튕겨 내요', cooldown: N.magnet.cooldown,
    effect: {
      type: 'damage', shape: 'front', depth: N.magnet.depth, power: N.magnet.power, push: N.magnet.push,
      shield: N.magnet.shield,
    },
  },
  {
    id: 'link-overheat', pair: ['vacuum', 'chick'], owner: 'vacuum', name: '과열 폭주', tag: 'attack',
    desc: '과열된 먼지통이 아주 크게 터져요', cooldown: N.overheat.cooldown,
    effect: { type: 'damage', shape: 'area', radius: N.overheat.radius, power: N.overheat.power },
  },
  {
    id: 'link-potato', pair: ['fox', 'mole'], owner: 'fox', name: '군고구마', tag: 'attack',
    desc: '뜨거운 고구마가 솟아 맞은 자리마다 불씨를 남겨요', cooldown: N.potato.cooldown,
    effect: {
      type: 'damage', shape: 'multi', count: N.potato.count, power: N.potato.power,
      status: { kind: 'ember', ...N.potato.status },
    },
  },
  {
    id: 'link-chorus', pair: ['parrot', 'sparrow'], owner: 'parrot', name: '새벽 합창', tag: 'attack',
    desc: '팀이 얻은 카드 스킬을 한 번씩 불러요', cooldown: N.chorus.cooldown,
    effect: { type: 'echo', pick: 'all', count: Infinity, power: N.chorus.power },
  },
  {
    id: 'link-prickle', pair: ['hedgehog', 'cat'], owner: 'hedgehog', name: '건드리지 마', tag: 'defense',
    desc: '방어선 앞에 가시 번개를 둘러 다가온 적을 기절시켜요', cooldown: N.prickle.cooldown,
    effect: {
      type: 'damage', shape: 'front', depth: N.prickle.depth, power: N.prickle.power,
      status: { kind: 'stun', ...N.prickle.status },
    },
  },
  {
    id: 'link-bank', pair: ['squirrel', 'turtle'], owner: 'squirrel', name: '도토리 저금통', tag: 'attack',
    desc: '도토리가 쏟아지고 방어선에 보호막이 생겨요', cooldown: N.bank.cooldown,
    effect: {
      type: 'damage', shape: 'area', radius: N.bank.radius, power: N.bank.power,
      shield: N.bank.shield, stash: N.bank.stash,
    },
  },
  {
    id: 'link-mop', pair: ['duck', 'vacuum'], owner: 'duck', name: '물걸레 대청소', tag: 'defense',
    desc: '모든 적을 닦아 밀어내고 방어선을 채워요', cooldown: N.mop.cooldown,
    effect: { type: 'damage', shape: 'all', power: N.mop.power, push: N.mop.push, heal: N.mop.heal },
  },
]
