// ゲームバランスはすべてこのファイルで調整できます
const CFG = {
  world: { minX: -25, maxX: 25, minZ: -33, maxZ: 21 },
  player: { speed: 5.2, boots: 1.3, reach: 1.9, swing: 0.45, cap: [10, 20, 35], dmg: [1, 2, 4], targets: [1, 2, 4] },
  cold: { drain: 2.2, blizzard: 2, heal: 14 },
  // 焚き火レベルごとの値
  fire: { max: [30, 60, 100], burn: [0.2, 0.34, 0.5], radius: [9.5, 13, 18] },
  // cap: 焼けた肉の上限 / rawCap: 自分が置ける生肉の上限 / workerCap: 狩人が補充をやめる数
  grill: { time: 1.0, cap: 24, rawCap: 999, workerCap: 12 },
  counterCap: 40,
  tree: { hp: 4, respawn: 22 },
  deer: { count: 12, hp: 3, meat: 3, respawn: 10 },
  bear: { count: 4, hp: 16, meat: 9, respawn: 35, speed: 3.7, dmg: 14, aggro: 6.5 },
  wolf: { hp: 6, meat: 2, respawn: 28, speed: 4.7, dmg: 7, aggro: 7.5 },
  boss: { hp: 320, meat: 24, respawn: 5, speed: 3.3, dmg: 14, slam: 34, slamR: 4.2, slamWait: 1.25, slamEvery: 5 },
  // range: この距離から雪玉を投げる / delay: 着弾までの秒数 / r: 当たる範囲
  yeti: { hp: 18, meat: 4, respawn: 32, speed: 3.4, dmg: 12, aggro: 8.5, range: 6, every: 2.6, delay: 0.95, r: 1.5 },
  golem: { hp: 460, meat: 0, respawn: 5, speed: 2.9, dmg: 16, slam: 36, slamR: 4.4, slamWait: 1.25, slamEvery: 6.5, rockEvery: 4.2, rockDmg: 18, rockR: 1.9, rockWait: 1.3 },
  erupt: { every: 0.75, dmg: 16, r: 1.8, delay: 1.4 }, // 噴火中に降る岩
  hole: { hp: 5, respawn: 12 },
  ore: { hp: 6, respawn: 15 },
  coat: { cold: 0.45, dmg: 0.7 }, // 防寒コート:寒さとダメージの倍率
  foodPrice: { cooked: 1, soup: 1.7, tool: 1.9 }, // 肉を1としたときの値段の倍率
  customer: { every: 2.6, everyHut: 1.5, max: 8 },
  // ベルトコンベヤ:speed は流れる速さ、数字は1個を送り出す間隔(秒)
  belt: { speed: 2.6, shop: 0.3, wood: 1.1, food: 1.1 },
  tower: { range: 13, dmg: 3, every: 1.0 },
};
const FURNACE = { x: 0, z: 0, r: 1.7 };
const COUNTER = { x: 4, z: 4.6, r: 1.1 };
const CASH = { x: 1.7, z: 5.4 };
// ベルトの道すじ。food と shop は設備(GRILL とその2台目)ごとに1本
const BELTS = {
  wood: [[[-10, -1.9], [-1.7, -1.9]]],
  food: [[[-10, 4.2], [-5, 4.2]], [[-10, 8], [-5, 8]]],
  shop: [4.2, 8].map(z => [[-2.6, z], [-1.8, z], [-1.8, 6.45], [2.9, 6.45], [2.9, 5.1]]),
};
const HUT = { x: 8, z: -5.5, r: 1.9 };

// 床パネル。req がそろうと出現し、上に立つと支払う
const PADS1 = [
  { id: 'axe1',     icon: '🪓', name: 'おのを つよく',     cost: 30,   x: -3.6, z: -3.8, req: [] },
  { id: 'bag1',     icon: '🎒', name: 'かばんを おおきく',   cost: 60,   x: 3.6,  z: -3.8, req: ['axe1'] },
  { id: 'lumber1',  icon: '🌲', name: 'きこりを よぶ', cost: 90,   x: -6.6, z: 0,    req: ['axe1'] },
  { id: 'hunter1',  icon: '🏹', name: 'かりうどを よぶ',   cost: 150,  x: 6.6,  z: 0,    req: ['lumber1'] },
  { id: 'grill2',   icon: '🔥', name: 'グリルを ふやす',   cost: 180,  x: -4,   z: 8,    req: ['bag1'] },
  { id: 'furnace2', icon: '🏕️', name: 'たきびを おおきく',  cost: 260,  x: 0,    z: 3.1,  req: ['lumber1', 'bag1'] },
  { id: 'server1',  icon: '🍖', name: 'はこぶひとを よぶ', cost: 280,  x: 0,    z: 8,    req: ['hunter1'] },
  { id: 'boots',    icon: '🥾', name: 'ゆきぐつ',       cost: 250,  x: 0,    z: -5.4, req: ['furnace2'] },
  { id: 'hut',      icon: '🏠', name: 'おうちを たてる',   cost: 400,  x: 8,    z: -5.5, req: ['furnace2'] },
  { id: 'axe2',     icon: '🪓', name: 'すごい おの',     cost: 450,  x: -3.6, z: -3.8, req: ['furnace2'] },
  { id: 'bag2',     icon: '🎒', name: 'でっかい かばん',   cost: 500,  x: 3.6,  z: -3.8, req: ['server1'] },
  { id: 'hunter2',  icon: '🏹', name: 'かりうど もうひとり', cost: 600, x: 6.6, z: 0,    req: ['hut', 'hunter1'] },
  { id: 'tower',    icon: '🗼', name: 'みはりだい',     cost: 700,  x: 0,    z: -8.6, req: ['axe2'] },
  { id: 'beltShop', icon: '⚙️', name: 'おみせの ベルト',   cost: 400, x: 0,    z: 8,    req: ['server1', 'hut'] },
  { id: 'beltWood', icon: '⚙️', name: 'きの ベルト',       cost: 500, x: -6.6, z: 0,    req: ['beltShop', 'hunter1'] },
  { id: 'beltFood', icon: '⚙️', name: 'おにくの ベルト', cost: 650, x: 0,    z: 8,    req: ['beltShop'] },
  { id: 'furnace3', icon: '🔥', name: 'すごい たきび',   cost: 1800, x: 0,    z: 3.1,  req: ['tower', 'hunter2', 'server1'] },
];

const PADS2 = [
  { id: 'axe1',     icon: '🪓', name: 'おのを つよく',       cost: 40,   x: -3.6, z: -3.8, req: [] },
  { id: 'pot',      icon: '🍲', name: 'スープの なべ', cost: 80,   x: -4,   z: 8,    req: ['axe1'] },
  { id: 'bag1',     icon: '🎒', name: 'かばんを おおきく',     cost: 120,  x: 3.6,  z: -3.8, req: ['axe1'] },
  { id: 'lumber1',  icon: '🌲', name: 'きこりを よぶ',   cost: 180,  x: -6.6, z: 0,    req: ['pot'] },
  { id: 'fisher1',  icon: '🎣', name: 'つりびとを よぶ',   cost: 300,  x: 6.6,  z: 0,    req: ['lumber1'] },
  { id: 'furnace2', icon: '🏕️', name: 'たきびを おおきく',    cost: 480,  x: 0,    z: 3.1,  req: ['lumber1', 'bag1'] },
  { id: 'server1',  icon: '🍖', name: 'はこぶひとを よぶ',   cost: 520,  x: 0,    z: 8,    req: ['fisher1'] },
  { id: 'boots',    icon: '🥾', name: 'すべらない くつ',     cost: 450,  x: 0,    z: -5.4, req: ['furnace2'] },
  { id: 'hunter1',  icon: '🏹', name: 'かりうどを よぶ',     cost: 600,  x: -6.6, z: 0,    req: ['furnace2'] },
  { id: 'hut',      icon: '🏠', name: 'おうちを たてる',     cost: 800,  x: 8,    z: -5.5, req: ['furnace2'] },
  { id: 'axe2',     icon: '🪓', name: 'すごい おの',       cost: 900,  x: -3.6, z: -3.8, req: ['furnace2'] },
  { id: 'bag2',     icon: '🎒', name: 'でっかい かばん',     cost: 1000, x: 3.6,  z: -3.8, req: ['server1', 'furnace2'] },
  { id: 'fisher2',  icon: '🎣', name: 'つりびと もうひとり', cost: 1100, x: 6.6, z: 0,   req: ['hut'] },
  { id: 'tower',    icon: '🗼', name: 'みはりだい',       cost: 1200, x: 0,    z: -8.6, req: ['axe2'] },
  { id: 'tower2',   icon: '🗼', name: 'みはりだい もうひとつ', cost: 1500, x: -8.4, z: -5, req: ['tower'] },
  { id: 'beltShop', icon: '⚙️', name: 'おみせの ベルト',   cost: 800, x: 0,    z: 8,    req: ['server1', 'hut'] },
  { id: 'beltWood', icon: '⚙️', name: 'きの ベルト',       cost: 950, x: -6.6, z: 0,    req: ['beltShop', 'hunter1'] },
  { id: 'beltFood', icon: '⚙️', name: 'ざいりょうの ベルト', cost: 1200, x: 0,    z: 8,    req: ['beltShop'] },
  { id: 'furnace3', icon: '🔥', name: 'すごい たきび',     cost: 3600, x: 0,    z: 3.1,  req: ['tower2', 'fisher2', 'server1'] },
];

const PADS3 = [
  { id: 'axe1',     icon: '⛏️', name: 'つるはしを つよく', cost: 50,   x: -3.6, z: -3.8, req: [] },
  { id: 'forge',    icon: '🔨', name: 'どうぐやさん', cost: 110,  x: -4,   z: 8,    req: ['axe1'] },
  { id: 'bag1',     icon: '🎒', name: 'かばんを おおきく',     cost: 180,  x: 3.6,  z: -3.8, req: ['axe1'] },
  { id: 'lumber1',  icon: '🌲', name: 'きこりを よぶ',   cost: 260,  x: -6.6, z: 0,    req: ['forge'] },
  { id: 'miner1',   icon: '⛏️', name: 'いしほりさんを よぶ',     cost: 420,  x: 6.6,  z: 0,    req: ['lumber1'] },
  { id: 'furnace2', icon: '🏕️', name: 'たきびを おおきく',    cost: 650,  x: 0,    z: 3.1,  req: ['lumber1', 'bag1'] },
  { id: 'server1',  icon: '🍖', name: 'はこぶひとを よぶ',   cost: 700,  x: 0,    z: 8,    req: ['miner1'] },
  { id: 'boots',    icon: '🥾', name: 'ゆきぐつ',         cost: 650,  x: 0,    z: -5.4, req: ['furnace2'] },
  { id: 'hunter1',  icon: '🏹', name: 'かりうどを よぶ',     cost: 850,  x: -6.6, z: 0,    req: ['furnace2'] },
  { id: 'coat',     icon: '🧥', name: 'あったかコート',     cost: 1100, x: 0,    z: -5.4, req: ['boots'] },
  { id: 'hut',      icon: '🏠', name: 'おうちを たてる',     cost: 1200, x: 8,    z: -5.5, req: ['furnace2'] },
  { id: 'axe2',     icon: '⛏️', name: 'すごい つるはし',   cost: 1400, x: -3.6, z: -3.8, req: ['furnace2'] },
  { id: 'bag2',     icon: '🎒', name: 'でっかい かばん',     cost: 1500, x: 3.6,  z: -3.8, req: ['server1', 'furnace2'] },
  { id: 'miner2',   icon: '⛏️', name: 'いしほり もうひとり', cost: 1700, x: 6.6,  z: 0,    req: ['hut'] },
  { id: 'tower',    icon: '🗼', name: 'みはりだい',       cost: 1800, x: 0,    z: -8.6, req: ['axe2'] },
  { id: 'tower2',   icon: '🗼', name: 'みはりだい もうひとつ', cost: 2200, x: -8.4, z: -5, req: ['tower'] },
  { id: 'beltShop', icon: '⚙️', name: 'おみせの ベルト',   cost: 1150, x: 0,    z: 8,    req: ['server1', 'hut'] },
  { id: 'beltWood', icon: '⚙️', name: 'きの ベルト',       cost: 1350, x: -6.6, z: 0,    req: ['beltShop', 'hunter1'] },
  { id: 'beltFood', icon: '⚙️', name: 'ざいりょうの ベルト', cost: 1700, x: 0,    z: 8,    req: ['beltShop'] },
  { id: 'furnace3', icon: '🔥', name: 'すごい たきび',     cost: 5000, x: 0,    z: 3.1,  req: ['tower2', 'miner2', 'server1', 'coat'] },
];

// ステージごとの違い。stations は「in を焼いて/煮て out にする」設備
const GRILL = { x: -4, z: 4.2, r: 1, in: 'raw', out: 'cooked' };
const STAGES = [
  {
    name: 'ゆきの もり', pads: PADS1, price: [5, 8, 12], night: 0, lake: null, seed: 7, deerSides: [-1, 1], deer: 12, node: 'fish', holes: [],
    stations: [GRILL, { ...GRILL, id: 'grill2', z: 8 }], towers: [{ id: 'tower', x: 0, z: -8.6, r: 1.1 }],
    foe: 'bear', foeName: 'くま', packs: [-16, -5.5, 5, 15.5].map(x => ({ x, n: 1 })), raid: n => Math.min(3, n - 1), boss: null, springs: [], tint: [1, 1, 1], fog: [1, 1, 1], lava: 0,
    weather: { erupt: false, warn: 'もうすぐ ふぶきが くるよ!', on: 'ふぶきだ! ひを けさないで', clear: 'ふぶきが おわったよ' },
    blizzard: { first: 80, every: 85, length: 20, warn: 4 },
  },
  {
    name: 'こおりの いけ', pads: PADS2, price: [7, 11, 16], night: 0.85, lake: { x: 18, z: 0, rx: 7.8, rz: 12 }, seed: 23, deerSides: [-1], deer: 8, node: 'fish',
    holes: [[13, -2], [13.5, 3.5], [16.5, -6.5], [17, 0.5], [17, 7], [21, -3.5], [21, 4]],
    stations: [GRILL, { ...GRILL, id: 'pot', z: 8, in: 'fish', out: 'soup' }],
    towers: [{ id: 'tower', x: 0, z: -8.6, r: 1.1 }, { id: 'tower2', x: -8.4, z: -5, r: 1.1 }],
    foe: 'wolf', foeName: 'おおかみ', packs: [-15, 0, 14].map(x => ({ x, n: 3 })), raid: n => Math.min(6, n + 1),
    boss: { kind: 'boss', name: 'こおりの おおぐま', won: 'おおぐまに かったよ!' }, springs: [], tint: [0.5, 0.6, 0.92], fog: [0.32, 0.42, 0.72], lava: 0,
    weather: { erupt: false, warn: 'もうすぐ ふぶきが くるよ!', on: 'ふぶきだ! ひを けさないで', clear: 'ふぶきが おわったよ' },
    blizzard: { first: 75, every: 75, length: 22, warn: 4 },
  },  {
    name: 'ひを ふく やま', pads: PADS3, price: [9, 14, 20], night: 0.8, lake: null, seed: 41, deerSides: [-1], deer: 8, node: 'ore',
    holes: [[13.5, -5], [14, 1.5], [16.5, -1.5], [17, 5], [18, -6.5], [20, 1.5], [21, -3], [14.5, -9.5]],
    springs: [{ x: 13, z: 10, r: 2.8 }, { x: -13.5, z: -11, r: 2.8 }, { x: 8, z: -19, r: 2.8 }], // 外で温まれる温泉
    stations: [GRILL, { ...GRILL, id: 'forge', z: 8, in: 'ore', out: 'tool' }],
    towers: [{ id: 'tower', x: 0, z: -8.6, r: 1.1 }, { id: 'tower2', x: -8.4, z: -5, r: 1.1 }],
    foe: 'yeti', foeName: 'ゆきおとこ', packs: [-18, -8, 1, 16].map(x => ({ x, n: 1 })), raid: n => Math.min(5, n),
    boss: { kind: 'golem', name: 'マグマの きょじん', won: 'きょじんに かったよ!' }, tint: [0.98, 0.68, 0.62], fog: [0.8, 0.45, 0.42], lava: 1,
    weather: { erupt: true, warn: 'ゴゴゴ… やまが おこってる!', on: 'ドッカーン! いわを よけて', clear: 'やまが しずかに なったよ' },
    blizzard: { first: 85, every: 75, length: 18, warn: 4 },
  },
];
