/**
 * 같은 힘으로 붙여 차이만 본다: npm run compare -- places|bosses [판 수=120]
 * 이길 확률이 반쯤 되는 힘을 찾아, 기준과 얼마나 다른지 보여 준다.
 */
import { runSim } from './sim.mjs'

const TEAM = ['owl', 'chick', 'cat', 'mole']
const POWERS = [0.2, 0.26, 0.34, 0.44, 0.57, 0.74, 0.96]
const MODES = {
  places: [['침실', { stage: 4 }], ['주방', { stage: 14 }], ['거실', { stage: 24 }]],
  bosses: [
    ['5분만 더', { stage: 5, boss: 'five-more-minutes' }], ['이불 대왕', { stage: 5, boss: 'warm-blanket-king' }],
    ['이따 할게', { stage: 5, boss: 'do-it-later' }], ['배달 대왕', { stage: 5, boss: 'night-rider' }],
    ['한 편만 더', { stage: 5, boss: 'one-more-episode' }], ['소파 대왕', { stage: 5, boss: 'cozy-sofa' }],
  ],
}

const [mode = 'places', seeds = '120'] = process.argv.slice(2)
const rows = MODES[mode]
const jobs = rows.flatMap(([, over]) => POWERS.map((power) => ({ team: TEAM, seeds: Number(seeds), power, ...over })))
const results = await runSim('compare', 'compare', jobs)

console.log(`| | ${POWERS.map((p) => `힘 ${p}`).join(' | ')} | 반쯤 이기는 힘 | 한 판(분) |`)
console.log(`|---|${POWERS.map(() => '---|').join('')}---|---|`)
rows.forEach(([name], i) => {
  const mine = results.slice(i * POWERS.length, (i + 1) * POWERS.length)
  console.log(`| ${name} | ${mine.map((r) => `${Math.round(r.winRate * 100)}% ${r.waves.toFixed(1)}`).join(' | ')} | ${half(mine).toFixed(2)} | ${mine.at(-1).minutes.toFixed(1)} |`)
})

/** 이길 확률이 50%가 되는 힘. 두 점 사이는 곧게 잇는다 */
function half(list) {
  const i = list.findIndex((r) => r.winRate >= 0.5)
  if (i <= 0) return i === 0 ? POWERS[0] : NaN
  const [a, b] = [list[i - 1].winRate, list[i].winRate]
  return POWERS[i - 1] * (POWERS[i] / POWERS[i - 1]) ** ((0.5 - a) / (b - a))
}
