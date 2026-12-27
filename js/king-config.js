// 「おうさまの とりで」のゲームバランス
const KCFG = {
  world: { x: 12, minZ: -19, maxZ: 10.5 },
  wallZ: -6, lanes: [-7, 0, 7], gateHalf: 1.3, gateHp: [70, 140, 260],
  castle: { x: 0, z: 5, r: 2.4, hp: [100, 200] },
  king: { speed: 5, boots: 1.3, range: 9, every: 0.55, dmg: [1, 2, 3, 5], arrows: [1, 2, 3], hp: 100, regen: 6, rest: 3, magnet: 2.6 },
  ally: { range: 8.5, every: 1.05, speed: 6.5 },
  tower: { range: 12, every: 0.9, dmg: 2 },
  cannon: { range: 17, every: 2.6, dmg: 5, r: 2.3 },
  foe: {
    small: { hp: 3, speed: 1.7, dmg: 3, coin: 1, size: 0.95 },
    fast: { hp: 2, speed: 3, dmg: 2, coin: 1, size: 0.8 },
    big: { hp: 14, speed: 1.15, dmg: 9, coin: 5, size: 1.45 },
    boss: { hp: 420, speed: 0.95, dmg: 16, coin: 30, size: 2.7, slam: 30, slamR: 3.6, slamWait: 1.4, slamEvery: 6, skill: 5 },
  },
  rest: 7,       // つぎの敵が来るまでの秒数
  assist: 0.85,  // 負けるたびに敵の体力へ掛ける倍率(最低 0.45)
};
// 床パネル。同じ場所のものは req の順に入れ替わる
const KPADS = [
  { id: 'bow1',    icon: '🏹', name: 'ゆみを つよく',       cost: 30,  x: -3.6, z: -1.2, req: [] },
  { id: 'ally1',   icon: '🙋', name: 'なかまを よぶ',       cost: 50,  x: 3.6,  z: -1.2, req: ['bow1'] },
  { id: 'towerC',  icon: '🗼', name: 'まんなかの やぐら',   cost: 80,  x: -3.5, z: -4.3, req: ['ally1'] },
  { id: 'multi1',  icon: '✌️', name: 'やを 2ほん うつ',     cost: 110, x: 0,    z: -1.2, req: ['ally1'] },
  { id: 'towerL',  icon: '🗼', name: 'ひだりの やぐら',     cost: 130, x: -10.2, z: -4.3, req: ['towerC'] },
  { id: 'towerR',  icon: '🗼', name: 'みぎの やぐら',       cost: 130, x: 10.2, z: -4.3, req: ['towerC'] },
  { id: 'gate1',   icon: '🚪', name: 'もんを つよく',       cost: 150, x: -6,   z: 3,    req: ['towerC'] },
  { id: 'ally2',   icon: '🙋', name: 'なかまを ふやす',     cost: 160, x: 3.6,  z: -1.2, req: ['ally1', 'multi1'] },
  { id: 'bow2',    icon: '🏹', name: 'もっと つよい ゆみ',  cost: 220, x: -3.6, z: -1.2, req: ['multi1'] },
  { id: 'boots',   icon: '🥾', name: 'はやい くつ',         cost: 200, x: 6,    z: 3,    req: ['ally2'] },
  { id: 'cannon',  icon: '💣', name: 'たいほう',            cost: 280, x: 3.5,  z: -4.3, req: ['bow2'] },
  { id: 'ally3',   icon: '🙋', name: 'なかまを ふやす',     cost: 300, x: 3.6,  z: -1.2, req: ['ally2', 'bow2'] },
  { id: 'castle',  icon: '🏰', name: 'おしろを おおきく',   cost: 340, x: 0,    z: 0.9,  req: ['towerL', 'towerR'] },
  { id: 'multi2',  icon: '🎯', name: 'やを 3ぼん うつ',     cost: 420, x: 0,    z: -1.2, req: ['cannon'] },
  { id: 'gate2',   icon: '🚪', name: 'もっと つよい もん',  cost: 420, x: -6,   z: 3,    req: ['gate1', 'castle'] },
  { id: 'ally4',   icon: '🙋', name: 'なかまを ふやす',     cost: 480, x: 3.6,  z: -1.2, req: ['ally3', 'castle'] },
  { id: 'bow3',    icon: '👑', name: 'おうさまの ゆみ',     cost: 600, x: -3.6, z: -1.2, req: ['multi2'] },
];
// waves: 何回来るか / count: [最初の人数, 1回ごとに増える人数] / hp: 体力の倍率と1回ごとの増え方 / shore: 川岸の位置
const KSTAGES = [
  { name: 'はらっぱの とりで', foe: 'どろぼう', look: 'thief', boss: 'どろぼうの おやぶん', waves: 10, count: [4, 2.2], hp: [1, 0.24], coin: 11, shore: null, night: 0, seed: 11,
    tint: [1.08, 1.02, 0.86], fog: [0.95, 1.05, 0.82] },
  { name: 'かわの とりで', foe: 'かいぞく', look: 'pirate', boss: 'かいぞく せんちょう', waves: 11, count: [5, 2.3], hp: [1.1, 0.26], coin: 11, shore: -12.5, night: 0, seed: 29,
    tint: [1.02, 1.02, 0.92], fog: [0.85, 1.02, 1.02] },
  { name: 'おばけの よる', foe: 'ゾンビ', look: 'zombie', boss: 'ゾンビ だいおう', waves: 12, count: [6, 2.4], hp: [1.15, 0.28], coin: 10, shore: null, night: 1, seed: 47,
    tint: [0.72, 0.78, 1.0], fog: [0.34, 0.42, 0.66] },
];
