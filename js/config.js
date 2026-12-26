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
  hole: { hp: 5, respawn: 12 },
  soupPrice: 1.7, // 肉に対するスープの値段の倍率
  customer: { every: 2.6, everyHut: 1.5, max: 8 },
  tower: { range: 13, dmg: 3, every: 1.0 },
};
const FURNACE = { x: 0, z: 0, r: 1.7 };
const COUNTER = { x: 4, z: 4.6, r: 1.1 };
const CASH = { x: 1.7, z: 5.4 };
const HUT = { x: 8, z: -5.5, r: 1.9 };

// 床パネル。req がそろうと出現し、上に立つと支払う
const PADS1 = [
  { id: 'axe1',     icon: '🪓', name: '斧を強化',     cost: 30,   x: -3.6, z: -3.8, req: [] },
  { id: 'bag1',     icon: '🎒', name: 'かばん拡張',   cost: 60,   x: 3.6,  z: -3.8, req: ['axe1'] },
  { id: 'lumber1',  icon: '🌲', name: 'きこりを雇う', cost: 90,   x: -6.6, z: 0,    req: ['axe1'] },
  { id: 'hunter1',  icon: '🏹', name: '狩人を雇う',   cost: 150,  x: 6.6,  z: 0,    req: ['lumber1'] },
  { id: 'grill2',   icon: '🔥', name: 'グリル増設',   cost: 180,  x: -4,   z: 8,    req: ['bag1'] },
  { id: 'furnace2', icon: '🏕️', name: '焚き火 Lv2',  cost: 260,  x: 0,    z: 3.1,  req: ['lumber1', 'bag1'] },
  { id: 'server1',  icon: '🍖', name: '配膳係を雇う', cost: 280,  x: 0,    z: 8,    req: ['hunter1'] },
  { id: 'boots',    icon: '🥾', name: '雪ぐつ',       cost: 250,  x: 0,    z: -5.4, req: ['furnace2'] },
  { id: 'hut',      icon: '🏠', name: '宿を建てる',   cost: 400,  x: 8,    z: -5.5, req: ['furnace2'] },
  { id: 'axe2',     icon: '🪓', name: '鋼の大斧',     cost: 450,  x: -3.6, z: -3.8, req: ['furnace2'] },
  { id: 'bag2',     icon: '🎒', name: '特大かばん',   cost: 500,  x: 3.6,  z: -3.8, req: ['server1'] },
  { id: 'hunter2',  icon: '🏹', name: '狩人をもう一人', cost: 600, x: 6.6, z: 0,    req: ['hut', 'hunter1'] },
  { id: 'tower',    icon: '🗼', name: '見張り塔',     cost: 700,  x: 0,    z: -8.6, req: ['axe2'] },
  { id: 'furnace3', icon: '🔥', name: '大かがり火',   cost: 1800, x: 0,    z: 3.1,  req: ['tower', 'hunter2', 'server1'] },
];

const PADS2 = [
  { id: 'axe1',     icon: '🪓', name: '斧を強化',       cost: 40,   x: -3.6, z: -3.8, req: [] },
  { id: 'pot',      icon: '🍲', name: 'スープ鍋を置く', cost: 80,   x: -4,   z: 8,    req: ['axe1'] },
  { id: 'bag1',     icon: '🎒', name: 'かばん拡張',     cost: 120,  x: 3.6,  z: -3.8, req: ['axe1'] },
  { id: 'lumber1',  icon: '🌲', name: 'きこりを雇う',   cost: 180,  x: -6.6, z: 0,    req: ['pot'] },
  { id: 'fisher1',  icon: '🎣', name: '釣り人を雇う',   cost: 300,  x: 6.6,  z: 0,    req: ['lumber1'] },
  { id: 'furnace2', icon: '🏕️', name: '焚き火 Lv2',    cost: 480,  x: 0,    z: 3.1,  req: ['lumber1', 'bag1'] },
  { id: 'server1',  icon: '🍖', name: '配膳係を雇う',   cost: 520,  x: 0,    z: 8,    req: ['fisher1'] },
  { id: 'boots',    icon: '🥾', name: 'スパイク靴',     cost: 450,  x: 0,    z: -5.4, req: ['furnace2'] },
  { id: 'hunter1',  icon: '🏹', name: '狩人を雇う',     cost: 600,  x: -6.6, z: 0,    req: ['furnace2'] },
  { id: 'hut',      icon: '🏠', name: '宿を建てる',     cost: 800,  x: 8,    z: -5.5, req: ['furnace2'] },
  { id: 'axe2',     icon: '🪓', name: '鋼の大斧',       cost: 900,  x: -3.6, z: -3.8, req: ['furnace2'] },
  { id: 'bag2',     icon: '🎒', name: '特大かばん',     cost: 1000, x: 3.6,  z: -3.8, req: ['server1', 'furnace2'] },
  { id: 'fisher2',  icon: '🎣', name: '釣り人をもう一人', cost: 1100, x: 6.6, z: 0,   req: ['hut'] },
  { id: 'tower',    icon: '🗼', name: '見張り塔',       cost: 1200, x: 0,    z: -8.6, req: ['axe2'] },
  { id: 'tower2',   icon: '🗼', name: '見張り塔をもう一つ', cost: 1500, x: -8.4, z: -5, req: ['tower'] },
  { id: 'furnace3', icon: '🔥', name: '大かがり火',     cost: 3600, x: 0,    z: 3.1,  req: ['tower2', 'fisher2', 'server1'] },
];

// ステージごとの違い。stations は「in を焼いて/煮て out にする」設備
const GRILL = { x: -4, z: 4.2, r: 1, in: 'raw', out: 'cooked' };
const STAGES = [
  {
    name: '雪の森', pads: PADS1, price: [5, 8, 12], night: 0, lake: null, seed: 7, deerSides: [-1, 1], deer: 12, holes: [],
    stations: [GRILL, { ...GRILL, id: 'grill2', z: 8 }], towers: [{ id: 'tower', x: 0, z: -8.6, r: 1.1 }],
    foe: 'bear', foeName: '熊', packs: [-16, -5.5, 5, 15.5].map(x => ({ x, n: 1 })), raid: n => Math.min(3, n - 1), boss: false,
    blizzard: { first: 80, every: 85, length: 20, warn: 4 },
  },
  {
    name: '氷の湖', pads: PADS2, price: [7, 11, 16], night: 0.85, lake: { x: 18, z: 0, rx: 7.8, rz: 12 }, seed: 23, deerSides: [-1], deer: 8,
    holes: [[13, -2], [13.5, 3.5], [16.5, -6.5], [17, 0.5], [17, 7], [21, -3.5], [21, 4]],
    stations: [GRILL, { ...GRILL, id: 'pot', z: 8, in: 'fish', out: 'soup' }],
    towers: [{ id: 'tower', x: 0, z: -8.6, r: 1.1 }, { id: 'tower2', x: -8.4, z: -5, r: 1.1 }],
    foe: 'wolf', foeName: '狼', packs: [-15, 0, 14].map(x => ({ x, n: 3 })), raid: n => Math.min(6, n + 1), boss: true,
    blizzard: { first: 75, every: 75, length: 22, warn: 4 },
  },
];
