import { useState } from 'preact/hooks'
import { goldForHours, levelOf, upgradeAll, upgradeCost } from '../../core/economy'
import type { DogStat } from '../../core/state'
import { dogStat, isMaxLevel } from '../../core/stats'
import { companionSkills } from '../../data/companions'
import { formatNumber } from '../format'
import { useGame } from '../game-context'
import { Coin } from '../icons'
import { percent } from '../labels'
import { Choice } from '../Toggle'
import { Gear } from './Gear'

const STATS: { stat: DogStat; name: string; show(v: number): string; gain(from: number, to: number): string }[] = [
  { stat: 'attack', name: '공격력', show: formatNumber, gain: (a, b) => formatNumber(Math.floor(b) - Math.floor(a)) },
  { stat: 'speed', name: '공격 속도', show: (v) => `초당 ${v.toFixed(2)}발`, gain: (a, b) => (b - a).toFixed(2) },
  { stat: 'crit', name: '치명타', show: percent, gain: (a, b) => percent(b - a) },
  { stat: 'wall', name: '방어선 체력', show: formatNumber, gain: (a, b) => formatNumber(Math.floor(b) - Math.floor(a)) },
]

const TABS = [['stats', '능력치'], ['gear', '장비']] as const

export function Upgrade() {
  const [tab, setTab] = useState<'stats' | 'gear'>('stats')
  return (
    <div class="scroll">
      <Choice label="강화 메뉴" kind="tab" options={TABS} value={tab} onChange={(t) => setTab(t)} />
      {tab === 'stats' ? <Stats /> : <Gear />}
    </div>
  )
}

function Stats() {
  const { state, dispatch } = useGame()
  const next = companionSkills('dog').find((s) => s.unlockLevel > state.dog.attack)
  return (
    <>
      <header>
        <h2>강아지 <small>Lv.{state.dog.attack}</small></h2>
        <button class="all" disabled={upgradeAll(state) === state} onClick={() => dispatch({ type: 'upgrade-all' })}>모두 강화</button>
      </header>
      {STATS.map(({ stat, name, show, gain }) => {
        const target = { kind: 'dog', stat } as const
        const level = levelOf(state, target)!
        const cost = upgradeCost(target, level)
        const value = dogStat(stat, level)
        const max = isMaxLevel(target, level)
        return (
          <div class="row" key={stat} data-testid={`upgrade-${stat}`}>
            <div>
              <b>{name}</b><small>Lv.{level}</small>
              <p>{show(value)} {!max && <ins>+{gain(value, dogStat(stat, level + 1))}</ins>}</p>
            </div>
            <button
              class="gold" aria-label={max ? `${name} 최고 레벨` : `${name} 강화, 골드 ${formatNumber(cost)}`}
              disabled={max || state.gold < cost} onClick={() => dispatch({ type: 'upgrade', target })}
            >{max ? '최고' : <><Coin />{formatNumber(cost)}</>}</button>
          </div>
        )
      })}
      <p class="note">
        방치 수입은 1시간에 {formatNumber(goldForHours(state, 1))}골드예요.
        {next && ` 공격력 Lv.${next.unlockLevel}이 되면 '${next.name}' 카드가 나와요.`}
      </p>
    </>
  )
}
