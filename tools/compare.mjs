/**
 * 같은 힘으로 붙여 차이만 본다: npm run compare -- places|bosses|team|gear [판 수]
 * places, bosses는 이길 확률이 반쯤 되는 힘을 찾아 견준다.
 * team은 4명을 뽑는 모든 팀을 한 번씩 붙여, 그 동료가 낀 팀들의 평균을 견준다.
 * gear는 영웅 등급 장비를 하나씩 끼워 견준다.
 */
import { runSim } from './sim.mjs'

const TEAM = ['owl', 'chick', 'cat', 'mole']
const POWERS = [0.2, 0.26, 0.34, 0.44, 0.57, 0.74, 0.96]
const ROWS = {
  places: [['침실', { stage: 4 }], ['주방', { stage: 14 }], ['거실', { stage: 24 }], ['서재', { stage: 34 }], ['현관', { stage: 44 }]],
  bosses: [
    ['5분만 더', { stage: 5, boss: 'five-more-minutes' }], ['이불 대왕', { stage: 5, boss: 'warm-blanket-king' }],
    ['이따 할게', { stage: 5, boss: 'do-it-later' }], ['배달 대왕', { stage: 5, boss: 'night-rider' }],
    ['한 편만 더', { stage: 5, boss: 'one-more-episode' }], ['소파 대왕', { stage: 5, boss: 'cozy-sofa' }],
    ['작심삼일', { stage: 5, boss: 'three-days' }], ['백과사전', { stage: 5, boss: 'sleepy-tome' }],
    ['비 온대', { stage: 5, boss: 'rainy-day' }], ['만사귀찮', { stage: 5, boss: 'lazy-king' }],
  ],
}
const FIRST_SIX = ['chick', 'sparrow', 'cat', 'owl', 'worm', 'mole']
const COMPANIONS = [...FIRST_SIX, 'raccoon', 'gorilla', 'turtle', 'vacuum', 'fox', 'parrot', 'hedgehog', 'squirrel', 'duck']
const GEAR = [
  'bone-pistol', 'snack-shotgun', 'squeaky-machinegun', 'tennis-bazooka', 'golden-bone-gun',
  'red-scarf', 'bell-collar', 'squeaky-ball', 'tug-rope', 'check-scarf',
  'puffy-pad', 'cool-mat', 'pressure-mat',
]
// 처음 만났을 때와 다 자랐을 때
const GROWN = [['10레벨 1성', { level: 10, star: 1, power: 0.8 }], ['40레벨 3성', { level: 40, star: 3, power: 0.6 }]]

const percent = (n) => `${Math.round(n * 100)}%`

const [mode = 'places', seeds] = process.argv.slice(2)
if (mode === 'team') await compareTeams(Number(seeds ?? 6))
else if (mode === 'gear') await compareGear(Number(seeds ?? 60))
else await compareRows(ROWS[mode], Number(seeds ?? 120))

async function compareRows(rows, seeds) {
  const jobs = rows.flatMap(([, over]) => POWERS.map((power) => ({ team: TEAM, seeds, power, ...over })))
  const results = await runSim('compare', 'compare', jobs)
  console.log(`| | ${POWERS.map((p) => `힘 ${p}`).join(' | ')} | 반쯤 이기는 힘 | 한 판(분) |`)
  console.log(`|---|${POWERS.map(() => '---|').join('')}---|---|`)
  rows.forEach(([name], i) => {
    const mine = results.slice(i * POWERS.length, (i + 1) * POWERS.length)
    console.log(`| ${name} | ${mine.map((r) => `${percent(r.winRate)} ${r.waves.toFixed(1)}`).join(' | ')} | ${half(mine).toFixed(2)} | ${mine.at(-1).minutes.toFixed(1)} |`)
  })
}

async function compareGear(seeds) {
  const teams = [TEAM, ['raccoon', 'gorilla', 'turtle', 'vacuum'], ['sparrow', 'worm', 'chick', 'raccoon'], ['cat', 'gorilla', 'mole', 'sparrow']]
  const jobs = GROWN.flatMap(([, over]) => GEAR.flatMap((item) => teams.map((team) => ({ team, item, seeds, stage: 14, ...over }))))
  const results = await runSim('compare', 'compare', jobs)
  GROWN.forEach(([name], g) => {
    const rows = GEAR.map((item, i) => {
      const mine = results.slice((g * GEAR.length + i) * teams.length, (g * GEAR.length + i + 1) * teams.length)
      return { item, waves: mine.reduce((n, r) => n + r.waves, 0) / mine.length, winRate: mine.reduce((n, r) => n + r.winRate, 0) / mine.length }
    })
    console.log(`\n${name}\n| 장비 | 승률 | 버틴 웨이브 | 뼈다귀 권총과의 차이 |\n|---|---|---|---|`)
    for (const r of rows) console.log(`| ${r.item} | ${percent(r.winRate)} | ${r.waves.toFixed(2)} | ${((r.waves / rows[0].waves - 1) * 100).toFixed(1)}% |`)
  })
}

async function compareTeams(seeds) {
  const teams = choose(COMPANIONS, 4)
  const jobs = GROWN.flatMap(([, over]) => teams.map((team) => ({ team, seeds, stage: 14, ...over })))
  const results = await runSim('compare', 'compare', jobs)
  GROWN.forEach(([name], g) => {
    const all = teams.map((team, i) => ({ team, ...results[g * teams.length + i] }))
    const average = (of) => ({
      waves: of.reduce((n, r) => n + r.waves, 0) / of.length, winRate: of.reduce((n, r) => n + r.winRate, 0) / of.length,
    })
    const base = average(all.filter((r) => r.team.every((id) => FIRST_SIX.includes(id))))
    console.log(`\n${name}. 처음 여섯만으로 짠 팀의 평균: 승률 ${percent(base.winRate)}, 버틴 웨이브 ${base.waves.toFixed(2)}`)
    console.log('| 낀 동료 | 승률 | 버틴 웨이브 | 처음 여섯과의 차이 |\n|---|---|---|---|')
    for (const id of COMPANIONS) {
      const mine = average(all.filter((r) => r.team.includes(id)))
      console.log(`| ${id} | ${percent(mine.winRate)} | ${mine.waves.toFixed(2)} | ${((mine.waves / base.waves - 1) * 100).toFixed(1)}% |`)
    }
    const sorted = all.toSorted((a, b) => b.waves - a.waves)
    for (const [label, list] of [['가장 강한 팀', sorted.slice(0, 3)], ['가장 약한 팀', sorted.slice(-3)]]) {
      console.log(`${label}: ${list.map((r) => `${r.team.join('+')} ${r.waves.toFixed(1)}`).join(', ')}`)
    }
  })
}

function choose(list, n) {
  if (n === 0) return [[]]
  return list.flatMap((first, i) => choose(list.slice(i + 1), n - 1).map((rest) => [first, ...rest]))
}

/** 이길 확률이 50%가 되는 힘. 두 점 사이는 곧게 잇는다 */
function half(list) {
  const i = list.findIndex((r) => r.winRate >= 0.5)
  if (i <= 0) return i === 0 ? POWERS[0] : NaN
  const [a, b] = [list[i - 1].winRate, list[i].winRate]
  return POWERS[i - 1] * (POWERS[i] / POWERS[i - 1]) ** ((0.5 - a) / (b - a))
}
