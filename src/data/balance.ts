/** 조정할 숫자는 모두 이 파일에 둔다. 시간은 초, 거리는 전장 좌표(가로 420, 세로 400) 기준이다. */
export const ELEMENT = { strong: 1.5, weak: 0.75 }

export const FIELD = {
  width: 420,
  spawnY: -30,
  /** 적이 나오는 가로 범위 */
  spawnLeft: 50,
  spawnRight: 370,
  /** 여기까지 내려와야 공격할 수 있다. 그 위는 화면 위쪽 정보에 가려진다 */
  sightY: 40,
  /** 적이 방어선에 닿는 높이 */
  wallY: 352,
  unitY: 392,
  dogX: 210,
  companionX: [112, 316, 46, 374],
}

/** 1레벨 능력치. 공격력은 레벨마다 perLevel배가 된다 */
export const UNIT = {
  perLevel: 1.1,
  dog: { attack: 8, attacksPerSec: 1.6, critChance: 0.05 },
  chick: { attack: 8, attacksPerSec: 1, critChance: 0.05 },
  sparrow: { attack: 4, attacksPerSec: 2.2, critChance: 0.05 },
  cat: { attack: 12, attacksPerSec: 0.8, critChance: 0.1 },
  owl: { attack: 7, attacksPerSec: 1, critChance: 0.05 },
  worm: { attack: 6, attacksPerSec: 1.2, critChance: 0.05 },
  mole: { attack: 10, attacksPerSec: 0.7, critChance: 0.05 },
  raccoon: { attack: 7, attacksPerSec: 1.1, critChance: 0.05 },
  gorilla: { attack: 10, attacksPerSec: 0.7, critChance: 0.05 },
  turtle: { attack: 9, attacksPerSec: 0.8, critChance: 0.05 },
  vacuum: { attack: 7, attacksPerSec: 1.1, critChance: 0.05 },
  fox: { attack: 7, attacksPerSec: 1, critChance: 0.05 },
  parrot: { attack: 7, attacksPerSec: 1.1, critChance: 0.05 },
  hedgehog: { attack: 10, attacksPerSec: 0.7, critChance: 0.05 },
  squirrel: { attack: 8, attacksPerSec: 0.9, critChance: 0.05 },
  duck: { attack: 7, attacksPerSec: 1, critChance: 0.05 },
}

export const COMBAT = {
  critMultiplier: 2,
  shotSpeed: 560,
  shotRadius: 7,
  /** 적이 방어선을 때리는 간격 */
  enemyAttackEvery: 1,
}

export const WAVE = {
  count: 10,
  /** 적이 남아 있어도 이 시간이 지나면 다음 웨이브가 온다 */
  every: 22,
  /** 모두 잡았을 때 다음 웨이브까지 쉬는 시간 */
  gapAfterClear: 1,
  /** 한 웨이브의 적이 나뉘어 나오는 시간 */
  spawnSpan: 12,
  /** 한 웨이브에 나올 적의 양. 적 하나는 체력 배수만큼 쓴다 */
  budget: 5,
  budgetPerWave: 1.2,
  midBossWave: 5,
  midBossBudget: 0.5,
  lastBudget: 1.7,
  /** 마지막 웨이브에서 떼가 차지하는 몫. 멀리서 멈춰 때리는 벌레는 몰리면 더 버거워서 적게 온다 */
  hordeShare: { dust: 0.5, bug: 0.4, delivery: 0.4 },
}

/** 난이도. 모든 적의 체력과 공격력에 곱한다. 1.3이면 우리 편이 30% 더 세야 같은 판을 이긴다 */
export const DIFFICULTY = 1.3
export const ENEMY_HP = { base: 56, perStage: 1.22, perWave: 0.12 }
export const ENEMY_DAMAGE = { perStage: 1.2 }
export const MID_BOSS = { hp: 12, damage: 4, speed: 0.7, size: 2, xp: 20 }
/** 메인 보스. revive는 다시 일어날 때의 체력 비율, budget은 함께 나오는 적의 양 */
export const MAIN_BOSS = {
  every: 5, hp: 17, damage: 6, speed: 0.6, radius: 58, xp: 30, budget: 0.5,
  revive: 0.5, summonEvery: 6, summonCount: 3,
}
/** 보스마다 다른 움직임. 시간은 초 */
export const BOSS_ACT = {
  /** 남은 체력이 at을 지날 때마다 접시 plates장을 쏟는다 */
  later: { at: [0.75, 0.5, 0.25], plates: 3 },
  /** every마다 warn 동안 멈췄다가 dash 동안 pace배로 달려든다 */
  rider: { every: 8, warn: 1, dash: 1.2, pace: 8 },
  /** every마다 최대 체력의 heal만큼, max번까지 되찾는다 */
  episode: { every: 8, heal: 0.08, max: 3 },
  /** 쿠션을 down 동안 내리고 up 동안 세운다 */
  sofa: { down: 5, up: 4 },
  /** 화면에 들어온 뒤 every초를 하루로 쳐서, 날마다 받는 피해의 비율 */
  days: { every: 10, rate: [0.35, 0.6, 0.85, 1.3] },
  /** every마다 동료 하나를 warn 뒤에 nap초 동안 재운다 */
  tome: { every: 7, warn: 1.2, nap: 4 },
  /** stopY에서 멈춰 every마다 번개를 친다. warn 동안 떨어질 자리를 보여 주고, 방어선을 한 번 때릴 때의 power배로 때린다 */
  rain: { stopY: 170, every: 3, warn: 1, power: 1.6 },
  /** 남은 체력이 at을 지날 때마다 부르기, 이불, 달려들기로 넘어간다 */
  king: { at: [2 / 3, 1 / 3], summon: { every: 6, count: 3 }, dash: { every: 5, warn: 0.8, dash: 1, pace: 7 } },
}
/** 보스가 있는 스테이지를 통과하면 받는 조각 */
export const BOSS_SHARDS = { mid: 1, main: 5 }
/** 보스는 얼리기, 기절, 느려짐, 밀치기를 이만큼만 받는다 */
export const BOSS_CONTROL = 0.5

export const ENEMY = {
  blanket: { hp: 3, speed: 14, damage: 2, radius: 24, pack: 1, xp: 5, weight: 3 },
  dust: { hp: 0.6, speed: 26, damage: 0.5, radius: 14, pack: 4, xp: 1, weight: 3 },
  ramen: { hp: 1.6, speed: 18, damage: 1.5, radius: 20, pack: 1, xp: 3, weight: 2, growPerSec: 0.03, growMax: 2 },
  bug: { hp: 0.9, speed: 22, damage: 0.6, radius: 16, pack: 1, xp: 2, weight: 2, stopY: 160 },
  /** split장의 접시로 갈라진다 */
  dishes: { hp: 1.8, speed: 15, damage: 1.5, radius: 21, pack: 1, xp: 3, weight: 3, split: 2 },
  plate: { hp: 0.5, speed: 24, damage: 0.5, radius: 13, pack: 1, xp: 1, weight: 0 },
  delivery: { hp: 0.8, speed: 42, damage: 0.8, radius: 17, pack: 1, xp: 2, weight: 3 },
  /** 남은 체력이 guardUntil보다 많은 동안 쿠션이 막는다 */
  potato: { hp: 2.2, speed: 13, damage: 2, radius: 23, pack: 1, xp: 5, weight: 3, guardUntil: 0.5 },
  /** radius 안의 다른 적이 value만큼 빨라진다 */
  remote: { hp: 1.2, speed: 17, damage: 0.6, radius: 17, pack: 1, xp: 3, weight: 1.5, haste: { radius: 95, value: 0.35 } },
  /** 맞으면 옆으로 distance만큼 튕긴다. 한 번 튕기면 rest초 동안은 다시 튕기지 않는다 */
  paper: { hp: 1, speed: 24, damage: 0.9, radius: 17, pack: 2, xp: 2, weight: 3, hop: { distance: 48, rest: 0.6, speed: 220 } },
  /** every초마다 radius 안의 다른 적에게 제 체력의 value만큼 채워 준다 */
  dozy: { hp: 2, speed: 15, damage: 1, radius: 21, pack: 1, xp: 4, weight: 1.5, mend: { every: 4, radius: 95, value: 0.25 } },
  /** 짝이 쓰러지면 anger배로 빨라진다 */
  shoe: { hp: 1.45, speed: 21, damage: 1.4, radius: 19, pack: 2, xp: 2, weight: 3, anger: 2.4 },
  /** 처음 blocks번은 세기와 상관없이 튕겨 낸다. 중간 보스는 midBlocks번 */
  umbrella: { hp: 1.95, speed: 17, damage: 1.3, radius: 21, pack: 1, xp: 4, weight: 3, blocks: 5, midBlocks: 16 },
}
/** 쿠션이 막는 동안 받는 피해의 비율 */
export const GUARD = 0.5
/** 튕겨 내기 한 번을 체력으로 친 값. 한 웨이브의 양을 맞출 때 쓴다 */
export const BLOCK_WORTH = 0.08

/** 한 장소의 스테이지 수 */
export const PLACE_STAGES = 10

export const CARD = {
  xpBase: 6,
  xpGrowth: 1.28,
  offers: 3,
  maxRank: 3,
  /** 강화 한 단계마다 처음 위력의 이만큼 더 세진다 */
  powerPerRank: 0.4,
  /** 해금 레벨이 높은 카드일수록 자주 나온다 */
  weight: { 1: 1, 10: 1.3, 25: 1.7, 40: 2.2 },
  repair: 0.15,
  snackAttack: 0.05,
  wagSpeed: 0.05,
}

/** 연타의 간격, 지속 피해가 들어가는 간격, 여러 발을 쏠 때 총알 사이 간격 */
export const SKILL_TIMING = { hitEvery: 0.14, tickEvery: 0.5, shotSpread: 14 }
/** 끌어모을 자리를 찾을 때 한 무리로 보는 거리 */
export const GATHER_RADIUS = 70

/** 불씨는 붙은 지 delay초 뒤에 터져서 radius 안의 적이 함께 다친다 */
export const EMBER = { delay: 2, radius: 55 }
/** 다람쥐가 모아 둘 수 있는 도토리 */
export const ACORNS = { max: 12 }
/** 숨겨 둔 도토리를 밟았다고 보는 거리 */
export const TRAP_STEP = 16
/** 따라 하는 스킬들 사이의 간격, 신청곡으로 한 번 더 나가기까지의 시간 */
export const ECHO = { gap: 0.25, again: 0.4 }
/** 적이 방어선을 때릴 자리에 이만큼 다가오면 웅크린다 */
export const THORNS_WAIT = 40
/** 방어선이 이보다 덜 찼을 때만 채우는 스킬을 쓴다 */
export const WORTH_MENDING = 0.97

/**
 * power는 주인 공격력의 배수, cooldown과 duration은 초, slow의 value는 줄어드는 속도 비율.
 * push는 위로 밀어내는 거리, gather는 모인 곳으로 끌어당기는 비율, depth는 방어선 앞의 거리.
 * ratio, heal, healPerHit는 방어선 최대 체력에 대한 비율
 */
export const SKILL = {
  dog1: { value: 1 },
  dog10: { value: 1 },
  dog25: { value: 0.25 },
  dog40: { cooldown: 10, power: 7, radius: 46 },
  owl1: { cooldown: 3.5, power: 2.4, status: { duration: 2, value: 0.35 } },
  owl10: { cooldown: 7, power: 1.8, radius: 75, status: { duration: 2, value: 0.35 } },
  owl25: { cooldown: 12, power: 0.8, status: { duration: 4, value: 0.45 } },
  owl40: { cooldown: 18, power: 1, status: { duration: 2.5 } },
  chick1: { cooldown: 3.5, power: 1.4, status: { duration: 4, value: 0.5 } },
  chick10: { cooldown: 6, power: 2.4, radius: 55 },
  chick25: { cooldown: 8, power: 3.4, radius: 26, status: { duration: 3, value: 0.5 } },
  chick40: { cooldown: 13, power: 6, radius: 110 },
  mole1: { cooldown: 4, power: 2.4, push: 45 },
  mole10: { cooldown: 7, power: 6.2 },
  mole25: { cooldown: 12, ratio: 0.18 },
  mole40: { cooldown: 13, power: 4, status: { duration: 1.5 } },
  sparrow1: { cooldown: 3, power: 0.6, hits: 5 },
  sparrow10: { cooldown: 5, power: 1.8, count: 3 },
  sparrow25: { value: 1 },
  sparrow40: { cooldown: 13, power: 0.7, hits: 4 },
  worm1: { cooldown: 3.5, power: 0.6, status: { duration: 5, value: 0.8 } },
  worm10: { cooldown: 5, power: 2.4, radius: 20 },
  worm25: { cooldown: 9, power: 0.9, radius: 62, duration: 5 },
  worm40: { cooldown: 12, power: 5.2, radius: 100 },
  cat1: { cooldown: 3.5, power: 3.2 },
  cat10: { cooldown: 6, power: 2.2, count: 3 },
  cat25: { value: 0.25 },
  cat40: { cooldown: 12, power: 2.6, radius: 90, status: { duration: 1.8 } },
  raccoon1: { cooldown: 3.5, power: 2.4, status: { duration: 2.5, value: 0.4 } },
  raccoon10: { cooldown: 8, power: 1.6, count: 3, status: { duration: 2 } },
  raccoon25: { cooldown: 10, power: 0.8, radius: 70, duration: 5, slow: 0.45 },
  raccoon40: { cooldown: 13, power: 1.8, push: 70 },
  gorilla1: { cooldown: 4, power: 2.4, push: 70 },
  gorilla10: { cooldown: 6.5, power: 1.6, radius: 60, status: { duration: 3, value: 0.5 } },
  gorilla25: { value: 0.12 },
  gorilla40: { cooldown: 12, power: 4, radius: 30, push: 110, status: { duration: 3, value: 0.6 } },
  turtle1: { cooldown: 4, power: 2.2, count: 3 },
  turtle10: { cooldown: 12, ratio: 0.09 },
  turtle25: { cooldown: 9, power: 2.8, depth: 130, push: 90 },
  turtle40: { cooldown: 16, seconds: 3.5 },
  vacuum1: { cooldown: 4, power: 2.2, radius: 20 },
  vacuum10: { cooldown: 7, power: 1.6, count: 3, status: { duration: 1.2 } },
  vacuum25: { cooldown: 7, power: 1.3, hits: 5 },
  vacuum40: { cooldown: 14, power: 1.8, gather: 0.75 },
  fox1: { cooldown: 4, power: 0.5, count: 3, status: { duration: EMBER.delay, value: 0.85 } },
  fox10: { cooldown: 7, power: 0.5, depth: 150, status: { duration: EMBER.delay, value: 1 } },
  /** power는 바로 터뜨릴 때 불씨의 피해에 곱하는 값 */
  fox25: { cooldown: 7, power: 2.5 },
  fox40: { cooldown: 13, power: 1.6, radius: 105, duration: 7 },
  parrot1: { cooldown: 3.5, power: 1.9, count: 3 },
  /** power는 따라 한 스킬의 위력에 곱하는 값 */
  parrot10: { cooldown: 6, power: 0.6, count: 1 },
  parrot25: { cooldown: 11, value: 0.2, seconds: 5 },
  parrot40: { cooldown: 13, power: 0.7, count: 3 },
  /** angle은 부채꼴의 반쪽 각도(라디안), radius는 닿는 거리 */
  hedgehog1: { cooldown: 4, power: 2.4, radius: 300, angle: 0.35 },
  hedgehog10: { cooldown: 9, power: 1.8, seconds: 5 },
  /** every초 뒤에 돌아온다 */
  hedgehog25: { cooldown: 7, power: 2.8, radius: 28, hits: 2, every: 0.7 },
  /** 방어선 최대 체력만큼 맞을 때마다 per배씩 더 세지고, max까지만 친다 */
  hedgehog40: { cooldown: 13, power: 4, soak: { per: 4, max: 0.75 } },
  squirrel1: { cooldown: 3, power: 3.2, stash: 1 },
  /** 도토리 하나의 위력. min개가 모여야 쏟는다 */
  squirrel10: { cooldown: 6, power: 1.4, min: 3 },
  /** 한 번에 count개, 모두 max개까지 */
  squirrel25: { cooldown: 8, power: 4, radius: 55, count: 2, max: 6 },
  squirrel40: { cooldown: 11, power: 4.2, radius: 100, perAcorn: 0.12 },
  duck1: { cooldown: 3.5, power: 3.5, healPerHit: 0.015 },
  duck10: { cooldown: 11, ratio: 0.12, seconds: 5 },
  duck25: { cooldown: 7, power: 2.5, count: 4, healPerHit: 0.01 },
  duck40: { cooldown: 15, ratio: 0.2, boost: { value: 0.35, seconds: 7 } },
}

/** 출전 준비와 결과 화면에서 저절로 넘어가기까지의 시간 */
export const PREP_SECONDS = 5
export const RESULT_SECONDS = 3

/** 카드 자동 선택까지 기다리는 시간 */
export const AUTO_PICK_AFTER = 2

/** 링크 스킬. level은 두 동료가 갖춰야 하는 레벨 */
export const LINK = {
  level: 15,
  /** 카드로 나올 가중치 */
  weight: 2.5,
  firebird: { cooldown: 7, power: 2, count: 5, status: { duration: 4, value: 0.5 } },
  thunder: { cooldown: 6, power: 2.4, count: 6 },
  icyClaw: { bonus: 1, freeze: 0.6 },
  midnight: { cooldown: 11, power: 1.8, radius: 95, status: { duration: 3.5 } },
  vine: { cooldown: 10, power: 2.4, radius: 95, status: { duration: 3.5 } },
  /** 방어선 앞 depth 안에서 slow만큼 느려진다 */
  mud: { depth: 130, slow: 0.4 },
  steam: { cooldown: 11, power: 1, status: { duration: 4, value: 0.25 } },
  lava: { cooldown: 9, power: 4.5, radius: 50, status: { duration: 3, value: 0.6 } },
  magnet: { cooldown: 11, power: 2, depth: 140, push: 80, shield: 0.1 },
  overheat: { cooldown: 12, power: 7, radius: 125 },
  potato: { cooldown: 8, power: 1.8, count: 4, status: { duration: EMBER.delay, value: 1.8 } },
  chorus: { cooldown: 14, power: 0.6 },
  prickle: { cooldown: 10, power: 2.4, depth: 120, status: { duration: 1.6 } },
  bank: { cooldown: 11, power: 2.6, radius: 100, shield: 0.08, stash: 3 },
  mop: { cooldown: 12, power: 1.6, push: 60, heal: 0.06 },
}

/** 추천 팀을 고르는 점수. skillsPerSec는 스킬까지 더한 초당 공격 횟수를 어림한 값 */
export const TEAM = { size: 4, perLink: 0.08, skillsPerSec: 1.5 }

/** 성마다 처음 공격력의 perStar만큼 오른다. 5성에서 남는 같은 동료는 방치 extraHours시간치 골드가 된다 */
export const STAR = { max: 5, perStar: 0.2, shardsPerCopy: 10, extraHours: 2 }

/** 특수 스킬. 값이 둘이면 [3성, 5성] */
export const SPECIAL = {
  owl: { depth: 110, slow: [0.25, 0.4] as const },
  chick: { radius: 60, power: 1.5 },
  mole: { every: 10, heal: [0.03, 0.06] as const },
  sparrow: { speed: [0.1, 0.2] as const },
  worm: { mark: 0.15, duration: 4, bossRate: 2 },
  /** safeFor초 동안은 방어선이 깎이지 않는다 */
  cat: { safeFor: 3, heal: [0, 0.3] as const },
  /** 적이 방어선을 때리는 간격이 이만큼 길어진다 */
  raccoon: { slip: [0.25, 0.4] as const },
  /** 방어선이 below 아래면 팀 공격력이 이만큼 는다 */
  gorilla: { below: 0.5, attack: [0.2, 0.4] as const },
  turtle: { shield: [0.04, 0.08] as const },
  /** 이만큼 잡을 때마다 한 줄을 쓴다 */
  vacuum: { every: [30, 20] as const, power: 3, radius: 24 },
  /** 불씨가 터지면 reach 안의 적 몇에게, share만큼의 세기로 옮겨붙는다 */
  fox: { spread: [1, 2] as const, share: 0.8, reach: 130 },
  /** 카드 스킬이 한 번 더 나갈 확률 */
  parrot: { again: [0.12, 0.22] as const },
  /** 방어선을 때린 적이 고슴도치 공격력의 이만큼 다친다 */
  hedgehog: { power: [0.5, 1] as const },
  squirrel: { acorns: [2, 4] as const },
  duck: { more: [0.25, 0.5] as const },
}

/** 뽑기. rates와 itemGrades(일반, 희귀, 영웅, 전설)는 화면에 그대로 공개한다 */
export const GACHA = {
  price: 50, pity: 50, welcomeCount: 10, goldHours: 16, shards: [1, 3] as const,
  rates: { companion: 0.15, item: 0.35, shards: 0.35, gold: 0.15 },
  itemGrades: [0.75, 0.2, 0.05, 0],
}

/** 아이템 효과는 등급마다 bonus만큼. 샷건은 pellets발을 퍼뜨리고 range까지만 닿는다 */
export const ITEM = {
  mergeCount: 3,
  bonus: [0.05, 0.1, 0.2, 0.4] as const,
  /** 동료 공격력은 네 명이 함께 오르므로 이만큼만 붙는다 */
  friends: 0.5,
  spread: { pellets: 5, extraPellets: 2, power: 0.38, range: 290, angle: 0.13 },
  /** speed는 쏘는 빠르기의 배수, power는 한 발의 배수 */
  rapid: { speed: 2.6, power: 0.42 },
  /** 맞은 적에게서 radius 안의 적은 splash만큼 함께 다친다 */
  blast: { speed: 0.55, power: 1.25, radius: 55, splash: 0.65 },
  /** every번째마다 radius가 큰 뼈다귀가 줄을 꿰뚫는다 */
  golden: { every: 10, power: 5, radius: 22 },
  /** 방석의 성격, 등급 순서. puffy는 채우는 비율, cool은 때리는 간격이 느는 비율, pressure는 강아지 공격력의 배수 */
  pad: {
    puffy: [0.06, 0.1, 0.16, 0.25] as const,
    cool: [0.09, 0.14, 0.22, 0.35] as const,
    pressure: [0.18, 0.28, 0.45, 0.7] as const,
  },
  /** 칸 강화 하나가 올리는 비율과 가장 높은 강화 */
  plus: 0.05,
  plusMax: 5,
}

/** 미션을 지금까지 한 횟수로 받는 선물. steps 뒤로는 every번마다 있다 */
export const MILESTONE = { steps: [10, 30, 100], every: 50, gems: 200, customGems: [200, 300, 500] }

/** 강아지 능력치. perLevel은 공격력과 방어선은 배수, 공격 속도와 치명타는 더하는 값 */
export const DOG = {
  attack: { base: UNIT.dog.attack, perLevel: UNIT.perLevel },
  speed: { base: UNIT.dog.attacksPerSec, perLevel: 0.05, max: 4 },
  crit: { base: UNIT.dog.critChance, perLevel: 0.01, max: 0.5 },
  wall: { base: 85, perLevel: 1.1 },
}

/** 강화 비용. 레벨마다 growth배가 되고, steadyFrom 레벨부터는 steadyGrowth배가 된다. fullPriceAt 레벨 전에는 낮을수록 더 싸다 */
export const COST = { base: 18_000, fullPriceAt: 18, growth: 1.109, steadyFrom: 80, steadyGrowth: 1.103, speed: 1.5, crit: 1.5 }

/**
 * 방치 수입. 초당 골드는 통과한 스테이지마다 perStage배가 된다.
 * buyGems개로 buyHours시간치를 바로 받을 수 있다.
 */
export const IDLE = { base: 1.5, perStage: 1.22, maxHours: 24, buyGems: 100, buyHours: 7 }

/** 이기면 방치 winMinutes분치, 지면 그 lossShare만큼에서 도달한 웨이브 비율로 받는다 */
export const REWARD = { winMinutes: 30, lossShare: 0.9 }

export const REROLLS = 2

export const MISSION = {
  gems: 100, fullBonus: 100, perDay: 4, sameLimit: 2,
  /** 날짜가 바뀌는 시각 */
  dayStartsAt: 4,
  keepDays: 60,
}
/** 그날의 효과. reroll은 더해지는 횟수, 나머지는 늘어나는 비율 */
export const BUFF = { dogAttack: 0.2, wallHp: 0.2, reroll: 1, idleGold: 0.2 }

/**
 * 이어하기. everyMs마다 한 번까지 저장하고, offerStage를 깨면 한 번 권한다. bootWaitMs는 켤 때 서버를 기다리는 시간.
 * 답을 못 받은 저장은 rememberTries번까지 기억한다(끊긴 채 세 시간쯤)
 */
export const CLOUD = { everyMs: 120_000, offerStage: 5, bootWaitMs: 2000, timeoutMs: 15_000, rememberTries: 100 }
