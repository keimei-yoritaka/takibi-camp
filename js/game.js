// ゲームのルール(描画に依存しない)。update(dt) を呼ぶだけで進む
const G = {};
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const has = id => !!G.owned[id];
let PADS = STAGES[0].pads;
const SELL = ['cooked', 'soup', 'tool'];
const NODE = { log: 'tree', fish: 'hole', ore: 'ore' }; // 採れる物 → CFG の設定名
const perFood = f => Object.fromEntries(SELL.map(t => [t, f(t)]));
const stage = () => STAGES[G.stage];
const emit = (type, x = 0, z = 0, data) => { if (G.events.length < 200) G.events.push({ type, x, z, data }); };
const levelOf = (a, b) => (has(b) ? 2 : has(a) ? 1 : 0);
const fireLv = () => levelOf('furnace2', 'furnace3');
const capacity = () => CFG.player.cap[levelOf('bag1', 'bag2')];
const lit = () => G.fuel > 0;
function warmRadius() {
  if (!lit()) return 0;
  const lv = fireLv();
  return CFG.fire.radius[lv] * (0.55 + 0.45 * clamp(G.fuel / (CFG.fire.max[lv] * 0.35), 0, 1));
}
const isWarm = e => dist(e, FURNACE) < G.radius || stage().springs.some(s => dist(e, s) < s.r);

function newBag() { return { log: 0, raw: 0, fish: 0, ore: 0, cooked: 0, soup: 0, tool: 0 }; }

function newGame(save, stageNo = 0) {
  G.stage = clamp(save && save.stage !== undefined ? save.stage | 0 : stageNo, 0, STAGES.length - 1);
  const S = stage(); PADS = S.pads;
  Object.assign(G, {
    time: 0, money: 0, earned: 0, owned: {}, paid: {}, fuel: 0, fuelIn: 0, radius: 0, won: false, everLit: false,
    stock: perFood(() => 0), stockIn: perFood(() => 0), hazards: [], rockT: 0, cash: 0, sellT: 0, custT: 0, customers: [],
    grills: S.stations.map(g => ({ ...g, raw: 0, rawIn: 0, cooked: 0, t: 0 })),
    player: { x: 0, z: 5.5, dir: Math.PI, vx: 0, vz: 0, sx: 0, sz: 0, hp: 100, bag: newBag(), inc: newBag(), swingT: 0, swing: 0, frozen: 0, act: 0, payT: 0, walk: 0 },
    holes: S.holes.map(([x, z]) => ({ x, z, type: S.node, hp: CFG[NODE[S.node]].hp, shake: 0, dead: 0, grow: 1 })), boss: null,
    trees: [], deer: [], bears: [], workers: [], drops: [], flyers: [], events: [], fullT: 0, belts: [], beltT: {},
    bliz: { on: false, t: S.blizzard.first, n: 0, warned: false }, towerT: {}, kills: 0,
  });
  if (save) {
    G.money = save.money | 0; G.earned = save.earned | 0; G.time = +save.time || 0; G.won = !!save.won;
    G.fuel = +save.fuel || 0; G.everLit = !!save.everLit; G.kills = save.kills | 0;
    for (const p of PADS) { if (save.owned && save.owned[p.id]) G.owned[p.id] = true; if (save.paid && save.paid[p.id]) G.paid[p.id] = save.paid[p.id] | 0; }
    G.stock = perFood(t => (save.stock ? save.stock[t] : t === 'cooked' ? save.counter : 0) | 0); G.cash = save.cash | 0;
  }
  // 木:キャンプと南の道を避けて配置
  let seed = S.seed; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600 && G.trees.length < 135; i++) {
    const x = CFG.world.minX + r() * 50, z = CFG.world.minZ + r() * 54, d = Math.hypot(x, z);
    if (d < 11 || (x > 1 && x < 7 && z > 0)) continue;
    if (Math.abs(x) > 13 && Math.abs(x) < 22 && Math.abs(z) < 8 && r() < 0.88) continue; // 狩り場の空き地
    if (x > -12 && x < -4 && z > 2 && z < 10) continue; // ベルトの機械を置く場所
    if (S.lake && lakeDist({ x, z }) < 1.25) continue;
    if (S.springs.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 1.3) || (S.node === 'ore' && S.holes.some(h => Math.hypot(h[0] - x, h[1] - z) < 2.4))) continue;
    if (z < -20 && r() < 0.55) continue;
    if (G.trees.some(t => Math.hypot(t.x - x, t.z - z) < 1.9)) continue;
    G.trees.push({ x, z, type: 'log', hp: CFG.tree.hp, s: 0.85 + r() * 0.5, shake: 0, dead: 0, grow: 1, ry: r() * 6 });
  }
  for (let i = 0; i < S.deer; i++) {
    const side = S.deerSides[i % S.deerSides.length], home = { x: side * rand(13.5, 20), z: rand(-7, 7) };
    G.deer.push({ kind: 'deer', home, x: home.x, z: home.z, tx: home.x, tz: home.z, hp: CFG.deer.hp, dir: rand(0, 6), wait: rand(0, 3), flee: 0, dead: 0, hit: 0, walk: 0 });
  }
  for (const p of S.packs) { const z = rand(-29, -24); for (let i = 0; i < p.n; i++) addFoe({ x: p.x + i * 1.8, z: z + i % 2 * 1.6 }, false); }
  for (const id in G.owned) hire(id);
  if (S.boss && has('furnace3') && !G.won) spawnBoss(); // ボス戦の途中で閉じた場合
  G.radius = warmRadius();
}
const lakeDist = e => { const l = stage().lake; return l ? Math.hypot((e.x - l.x) / l.rx, (e.z - l.z) / l.rz) : 9; };

function saveData() {
  const { money, earned, time, won, fuel, everLit, kills, owned, paid, stock, cash, stage } = G;
  return { v: 1, money, earned, time, won, fuel, everLit, kills, owned, paid, stock, cash, stage };
}

function spawnBoss() {
  addFoe({ x: 0, z: -24 }, true, stage().boss.kind); G.boss = G.bears[G.bears.length - 1]; G.boss.slamT = 4; G.boss.rockT = 3; G.boss.slam = 0; emit('boss');
}
function addFoe(home, raid, kind = stage().foe) {
  G.bears.push({ kind, raid, home, x: home.x, z: home.z, tx: home.x, tz: home.z, hp: CFG[kind].hp, dir: 0, wait: 1, atk: 0, eat: 0, dead: 0, hit: 0, walk: 0 });
}
function hire(id) {
  const job = id.replace(/\d$/, '');
  if (!['lumber', 'hunter', 'fisher', 'miner', 'server'].includes(job)) return;
  const p = PADS.find(q => q.id === id);
  G.workers.push({ job, x: p.x, z: p.z, dir: 0, bag: newBag(), swingT: 0, swing: 0, walk: 0, act: 0, target: null });
}

/* ---- 移動と衝突 ---- */
function solids() {
  const s = [FURNACE, COUNTER, ...activeGrills(), ...activeTowers()];
  if (has('hut')) s.push(HUT);
  for (const m of machines()) s.push(m);
  return s;
}
function collide(e, rad, slip) {
  const push = (o, r) => {
    const dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz) || 0.001, m = r + rad;
    if (d < m) {
      const nx = dx / d, nz = dz / d;
      e.x = o.x + nx * m; e.z = o.z + nz * m;
      if (slip) { e.x += -nz * slip; e.z += nx * slip; } // 正面衝突で止まらないよう横に流す
    }
  };
  for (const o of G.solid) push(o, o.r);
  for (const t of G.trees) if (!t.dead) push(t, 0.4);
  if (stage().node === 'ore') for (const t of G.holes) if (!t.dead) push(t, 0.65);
  e.x = clamp(e.x, CFG.world.minX, CFG.world.maxX); e.z = clamp(e.z, CFG.world.minZ, CFG.world.maxZ);
}
function turn(e, a, dt) {
  const d = Math.atan2(Math.sin(a - e.dir), Math.cos(a - e.dir));
  e.dir += d * Math.min(1, dt * 14);
}
function walkTo(e, x, z, speed, dt, stop = 0.1, solid = true) {
  const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz);
  if (d <= stop) return true;
  const s = Math.min(speed * dt, d);
  e.x += dx / d * s; e.z += dz / d * s; e.walk += s;
  turn(e, Math.atan2(dx, dz), dt);
  if (solid) collide(e, 0.35, speed * dt * 0.8);
  return false;
}
const nearest = (list, from, ok = () => true) => {
  let b = null, bd = 1e9;
  for (const o of list) if (!o.dead && ok(o)) { const d = dist(o, from); if (d < bd) { bd = d; b = o; } }
  return b;
};

/* ---- アイテムの受け渡し ---- */
function fly(type, from, to, done, dur = 0.32) {
  G.flyers.push({ type, x: from.x, y: from.y ?? 1.2, z: from.z, to, t: 0, dur, done, spin: rand(0, 6) });
}
const roomFor = type => G.player.bag[type] + G.player.inc[type] < capacity();
function give(type, from) {
  const p = G.player; p.inc[type]++;
  fly(type, from, p, () => { p.inc[type]--; p.bag[type]++; emit('pick', p.x, p.z, type); });
}
function drop(type, n, at) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, 6.28), r = rand(0.4, 1.2);
    G.drops.push({ type, x: at.x + Math.cos(a) * r, z: at.z + Math.sin(a) * r, ox: at.x, oz: at.z, t: 0 });
  }
}

/* ---- 攻撃 ---- */
function hitNode(t, dmg, who) { // 木と釣り穴
  const type = t.type, wood = type === 'log';
  const n = Math.min(dmg, t.hp);
  t.hp -= n; t.shake = 0.3; emit({ log: 'chop', fish: 'splash', ore: 'mine' }[type], t.x, t.z);
  if (who === G.player) for (let i = 0; i < n; i++) roomFor(type) ? give(type, t) : drop(type, 1, t);
  else who.bag[type] += n;
  if (t.hp <= 0) { t.dead = CFG[NODE[type]].respawn * rand(0.8, 1.3); t.fall = 0; if (wood) emit('fell', t.x, t.z); }
}
function hitAnimal(a, dmg, who) {
  if (who === G.player) a.mine = true;
  a.hp -= dmg; a.hit = 0.18; emit('hit', a.x, a.z, dmg);
  if (a.kind === 'deer') { a.flee = 0.8; a.fx = a.x - who.x; a.fz = a.z - who.z; }
  if (a.hp > 0) return;
  const c = CFG[a.kind];
  a.dead = c.respawn; emit('kill', a.x, a.z, a.kind);
  if (a.kind !== 'deer') G.kills++;
  if (a === G.boss && !G.won) { G.boss = null; G.hazards = []; G.won = true; emit('win'); }
  if (who.job === 'hunter' && !a.mine) who.bag.raw += c.meat; else drop('raw', c.meat, a);
}

function updatePlayer(dt) {
  const p = G.player, C = CFG.player;
  if (p.frozen > 0) {
    p.frozen -= dt;
    if (p.frozen <= 0) { p.frozen = 0; p.x = 0; p.z = 2.6; p.hp = 65; p.sx = p.sz = 0; p.bag = newBag(); emit('revive', p.x, p.z); }
    return;
  }
  const sp = C.speed * (has('boots') ? C.boots : 1), m = Math.hypot(p.vx, p.vz);
  if (m > 0.05) {
    p.walk += Math.min(1, m) * sp * dt;
  }
  // 氷の上はすべる(スパイク靴で解消)
  const k = m > 0.05 ? Math.min(1, m) * sp / m : 0, grip = lakeDist(p) < 1 && !has('boots') ? Math.min(1, dt * 2.6) : 1;
  p.sx += (p.vx * k - p.sx) * grip; p.sz += (p.vz * k - p.sz) * grip;
  if (Math.hypot(p.sx, p.sz) > 0.05) { p.x += p.sx * dt; p.z += p.sz * dt; collide(p, 0.45); }
  p.moving = m > 0.05;

  // 近くの獲物・木を自動で攻撃(動物を優先)
  p.swingT -= dt; p.swing = Math.max(0, p.swing - dt / 0.3);
  const lv = levelOf('axe1', 'axe2'), inR = r => o => !o.dead && dist(o, p) < C.reach + r;
  let ts = [...G.bears.filter((o => inR(o === G.boss ? 1.9 : 0.7)(o))), ...G.deer.filter(inR(0.3))];
  if (!ts.length) ts = [...G.trees, ...G.holes].filter(o => roomFor(o.type) && inR(0)(o));
  ts.sort((a, b) => dist(a, p) - dist(b, p));
  if (ts.length) turn(p, Math.atan2(ts[0].x - p.x, ts[0].z - p.z), dt);
  else if (p.moving) turn(p, Math.atan2(p.vx, p.vz), dt);
  if (ts.length && p.swingT <= 0) {
    p.swingT = C.swing; p.swing = 1;
    for (const t of ts.slice(0, C.targets[lv])) t.kind ? hitAnimal(t, C.dmg[lv], p) : hitNode(t, C.dmg[lv], p);
  }

  // 体温
  if (p.hp > 0 && isWarm(p)) p.hp = Math.min(100, p.hp + CFG.cold.heal * dt);
  else p.hp -= CFG.cold.drain * (G.bliz.on && !stage().weather.erupt ? CFG.cold.blizzard : 1) * (has('coat') ? CFG.coat.cold : 1) * dt;
  if (p.hp <= 0) { p.hp = 0; p.frozen = 2.6; p.swing = 0; emit('freeze', p.x, p.z); return; }

  // 設備とのやりとり
  p.act -= dt;
  if (p.act <= 0) {
    p.act = 0.07;
    const near = (o, r = 1.4) => dist(o, p) < o.r + r;
    if (near(FURNACE) && p.bag.log > 0 && addFuel(p)) p.bag.log--;
    for (const g of activeGrills()) if (near(g)) {
      if (p.bag[g.in] > 0 && addRaw(g, p)) p.bag[g.in]--;
      if (g.cooked > 0 && roomFor(g.out)) { g.cooked--; give(g.out, g); }
    }
    if (near(COUNTER)) for (const t of SELL) if (p.bag[t] > 0 && addCounter(p, t)) p.bag[t]--;
    if (G.cash > 0 && dist(CASH, p) < 1.7) {
      const n = Math.min(G.cash, Math.max(5, Math.ceil(G.cash / 8)));
      G.cash -= n; fly('cash', { x: CASH.x, z: CASH.z, y: 0.4 }, p, () => { G.money += n; emit('money', p.x, p.z, n); }, 0.25);
    }
  }
  // 床パネルへの支払い
  for (const pad of openPads()) {
    if (Math.abs(p.x - pad.x) > 1.15 || Math.abs(p.z - pad.z) > 1.15 || G.money <= 0) continue;
    p.payT += dt;
    while (p.payT > 0.04) {
      p.payT -= 0.04;
      const paid = G.paid[pad.id] || 0, n = Math.min(G.money, pad.cost - paid, Math.ceil(pad.cost / 35));
      if (n <= 0) break;
      G.money -= n; G.paid[pad.id] = paid + n;
      fly('cash', p, { x: pad.x, z: pad.z, y: 0.1 }, null, 0.22); emit('pay', pad.x, pad.z);
      if (G.paid[pad.id] >= pad.cost) { buy(pad); break; }
    }
  }
}
function buy(pad) {
  G.owned[pad.id] = true; hire(pad.id); emit('buy', pad.x, pad.z, pad);
  G.solid = solids(); // 建物の中に閉じ込めないよう即時に押し出す
  if (pad.id === 'furnace3' && !G.won) {
    G.fuel = CFG.fire.max[2];
    if (stage().boss) spawnBoss(); else { G.won = true; emit('win'); }
  }
}
const openPads = () => G.earned <= 0 ? [] : PADS.filter(p => !G.owned[p.id] && p.req.every(has));
const activeGrills = () => G.grills.filter(g => !g.id || has(g.id));
const activeTowers = () => stage().towers.filter(t => has(t.id));

function addFuel(from) {
  if (G.fuel + G.fuelIn >= CFG.fire.max[fireLv()]) return false;
  G.fuelIn++;
  fly('log', from, { x: 0, z: 0, y: 1 }, () => {
    G.fuelIn--; G.fuel = Math.min(G.fuel + 1, CFG.fire.max[fireLv()]);
    if (!G.everLit) { G.everLit = true; emit('lit'); }
    emit('fuel');
  });
  return true;
}
function addRaw(g, from) {
  // 狩人が埋めつくすと、プレイヤーが肉を下ろせず拾えなくなるので上限を分ける
  if (g.raw + g.rawIn >= (from === G.player ? CFG.grill.rawCap : CFG.grill.workerCap)) return false;
  g.rawIn++; fly(g.in, from, { x: g.x, z: g.z, y: 1 }, () => { g.rawIn--; g.raw++; emit('drop', g.x, g.z); });
  return true;
}
function addCounter(from, type) {
  if (G.stock[type] + G.stockIn[type] >= CFG.counterCap) return false;
  G.stockIn[type]++; fly(type, from, { x: COUNTER.x, z: COUNTER.z, y: 1.2 }, () => { G.stockIn[type]--; G.stock[type]++; emit('drop', COUNTER.x, COUNTER.z); });
  return true;
}

/* ---- ベルトコンベヤ ---- */
// 材料や木を作って送り出す機械
function machines() {
  const m = ([[x, z]], type) => ({ x, z, r: 0.9, type });
  return [...(has('beltWood') ? [m(BELTS.wood[0], 'log')] : []), ...(has('beltFood') ? G.grills.flatMap((g, i) => !g.id || has(g.id) ? [m(BELTS.food[i], g.in)] : []) : [])];
}
const beltPaths = () => [...(has('beltWood') ? BELTS.wood : []), ...['food', 'shop'].flatMap(k => has(k === 'food' ? 'beltFood' : 'beltShop') ? BELTS[k].filter((_, i) => !G.grills[i].id || has(G.grills[i].id)) : [])];
function beltPos(path, d) {
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i], l = Math.hypot(bx - ax, bz - az);
    if (d <= l) return { x: ax + (bx - ax) * d / l, z: az + (bz - az) * d / l };
    d -= l;
  }
  return null; // 終点に着いた
}
function updateBelts(dt) {
  const B = CFG.belt;
  const send = (key, every, ok, type, path, done) => {
    G.beltT[key] = Math.max(0, (G.beltT[key] || 0) - dt); if (G.beltT[key] > 0 || !ok()) return;
    G.beltT[key] = every; G.belts.push({ type, path, d: 0, done });
  };
  // 流れている分も数えて、行き先があふれないようにする
  if (has('beltWood')) send('wood', B.wood, () => G.everLit && G.fuel + G.fuelIn < CFG.fire.max[fireLv()] && ++G.fuelIn, 'log', BELTS.wood[0], () => { G.fuelIn--; G.fuel = Math.min(G.fuel + 1, CFG.fire.max[fireLv()]); emit('fuel'); });
  G.grills.forEach((g, i) => {
    if (g.id && !has(g.id)) return;
    if (has('beltFood')) send('food' + i, B.food, () => g.raw + g.rawIn < CFG.grill.workerCap && ++g.rawIn, g.in, BELTS.food[i], () => { g.rawIn--; g.raw++; });
    if (has('beltShop')) send('shop' + i, B.shop, () => g.cooked > 0 && G.stock[g.out] + G.stockIn[g.out] < CFG.counterCap && g.cooked-- && ++G.stockIn[g.out], g.out, BELTS.shop[i], () => { G.stockIn[g.out]--; G.stock[g.out]++; });
  });
  for (const b of G.belts) { b.d += B.speed * dt; if (!beltPos(b.path, b.d)) { b.gone = true; b.done(); } }
  G.belts = G.belts.filter(b => !b.gone);
}

/* ---- なかま ---- */
function updateWorker(w, dt) {
  w.swingT -= dt; w.swing = Math.max(0, w.swing - dt / 0.3); w.act -= dt; w.moving = false;
  const go = (o, stop, sp = 3.6) => { const ok = walkTo(w, o.x, o.z, sp, dt, stop); w.moving = !ok; return ok; };
  const face = o => turn(w, Math.atan2(o.x - w.x, o.z - w.z), dt);
  const strike = fn => { face(w.target); if (w.swingT <= 0) { w.swingT = 0.6; w.swing = 1; fn(); } };
  if (w.job === 'server') {
    const total = () => SELL.reduce((n, t) => n + w.bag[t], 0), load = total();
    if (load > 0 && (w.deliver || load >= 10)) {
      w.deliver = true;
      if (go(COUNTER, COUNTER.r + 0.9) && w.act <= 0) { w.act = 0.09; for (const t of SELL) if (w.bag[t] > 0 && addCounter(w, t)) { w.bag[t]--; break; } }
      if (!total()) w.deliver = false;
      return;
    }
    // 売り場に少ない品を優先して運ぶ
    const score = g => Math.min(g.cooked, 10) - G.stock[g.out] * 0.4;
    const g = activeGrills().slice().sort((a, b) => score(b) - score(a))[0];
    if (go(g, g.r + 0.9) && w.act <= 0) {
      w.act = 0.12;
      if (g.cooked > 0) { g.cooked--; w.bag[g.out]++; w.idle = 0; }
      else if (load && (w.idle = (w.idle || 0) + 0.12) > 0.6) w.deliver = true;
    }
    return;
  }
  const J = { lumber: ['log', 8, G.trees], hunter: ['raw', 6, G.deer], fisher: ['fish', 6, G.holes], miner: ['ore', 6, G.holes] }[w.job];
  const [item, full, list] = J, animal = w.job === 'hunter';
  if (w.bag[item] >= full) w.deliver = true;
  if (w.deliver) {
    const s = item === 'log' ? FURNACE : activeGrills().filter(g => g.in === item).sort((a, b) => a.raw - b.raw)[0];
    if (s && go(s, s.r + 0.9) && w.act <= 0) { w.act = 0.09; if (item === 'log' ? addFuel(w) : addRaw(s, w)) w.bag[item]--; }
    if (w.bag[item] <= 0) { w.deliver = false; w.target = null; }
    return;
  }
  if (!w.target || w.target.dead) {
    const others = G.workers.filter(o => o !== w).map(o => o.target);
    w.target = nearest(list, w, o => !others.includes(o) && o.z > -20);
  }
  if (w.target && go(w.target, animal ? 1.5 : 1.1, animal ? 4.4 : 3.6)) strike(() => animal ? hitAnimal(w.target, 1, w) : hitNode(w.target, 1, w));
}

/* ---- 落下物:予告の円が出て、時間が来たら当たる ---- */
function addHazard(x, z, r, delay, dmg, type, from) { G.hazards.push({ x, z, r, t: delay, delay, dmg, type, from }); }
function updateHazards(dt) {
  const p = G.player;
  if (G.bliz.on && stage().weather.erupt && !G.boss && (G.rockT -= dt) <= 0) {
    const C = CFG.erupt, aim = Math.random() < 0.5, s = aim ? 1.5 : 9; G.rockT = C.every;
    addHazard(p.x + rand(-s, s), p.z + rand(-s, s), C.r, C.delay, C.dmg, 'rock');
  }
  for (const h of G.hazards) if ((h.t -= dt) <= 0) {
    emit('impact', h.x, h.z, h.type);
    if (!p.frozen && dist(h, p) < h.r) hurt(h.dmg);
  }
  G.hazards = G.hazards.filter(h => h.t > 0);
}

/* ---- 動物 ---- */
function hurt(n) { const p = G.player; if (has('coat')) n = Math.round(n * CFG.coat.dmg); p.hp -= n; emit('hurt', p.x, p.z, n); }
function wander(a, dt, r, sp) {
  a.wait -= dt;
  if (a.wait <= 0) { a.wait = rand(2, 5); a.tx = a.home.x + rand(-r, r); a.tz = a.home.z + rand(-r, r); }
  a.moving = !walkTo(a, a.tx, a.tz, sp, dt, 0.3);
}
function respawn(a, c, dt) {
  a.dead -= dt;
  if (a.dead <= 0) { a.dead = 0; a.mine = false; a.hp = c.hp; a.x = a.tx = a.home.x; a.z = a.tz = a.home.z; a.flee = 0; }
}
function updateDeer(d, dt) {
  if (d.dead) return respawn(d, CFG.deer, dt);
  d.hit = Math.max(0, d.hit - dt);
  if (d.flee > 0) { d.flee -= dt; d.moving = true; walkTo(d, d.x + d.fx, d.z + d.fz, 2.6, dt); } else wander(d, dt, 3, 1.1);
}
function updateBear(b, dt) {
  if (stage().boss && b.kind === stage().boss.kind) return updateBoss(b, dt);
  const p = G.player, C = CFG[b.kind];
  if (b.dead) { if (b.raid) b.gone = (b.dead -= dt) < C.respawn - 1; else respawn(b, C, dt); return; }
  b.hit = Math.max(0, b.hit - dt); b.atk -= dt; b.swing = Math.max(0, (b.swing || 0) - dt / 0.3);
  if (b.raid && !G.bliz.on) { // 吹雪がやんだら退散
    b.moving = true;
    if (walkTo(b, b.home.x, b.home.z, C.speed, dt, 1)) b.gone = true;
    return;
  }
  const d = dist(b, p), chase = !p.frozen && d < (b.raid ? (C.range || 2.5) + 1 : C.aggro) && (b.raid || (!isWarm(p) && dist(b, b.home) < 13));
  if (chase && C.range) { // 離れて雪玉を投げる
    b.moving = !walkTo(b, p.x, p.z, C.speed, dt, C.range); turn(b, Math.atan2(p.x - b.x, p.z - b.z), dt);
    if (d < C.range + 1 && b.atk <= 0) { b.atk = C.every; b.swing = 1; addHazard(p.x + p.sx * 0.35, p.z + p.sz * 0.35, C.r, C.delay, C.dmg, 'snow', { x: b.x, z: b.z }); emit('throw', b.x, b.z); }
  } else if (chase) {
    b.moving = !walkTo(b, p.x, p.z, C.speed, dt, 1.4);
    if (d < 1.9 && b.atk <= 0) {
      b.atk = 1.2; b.swing = 1; hurt(C.dmg);
    }
  } else if (b.raid) {
    const food = SELL.find(k => G.stock[k] > 0), t = food ? COUNTER : G.grills[0];
    b.moving = !walkTo(b, t.x, t.z, 2.8, dt, t.r + 1);
    if (!b.moving && (b.eat -= dt) <= 0) {
      b.eat = 0.8; b.swing = 1;
      if (food || t.cooked > 0) { food ? G.stock[food]-- : t.cooked--; emit('eat', t.x, t.z); }
    }
  } else wander(b, dt, 4, 1.3);
}

function updateBoss(b, dt) {
  const p = G.player, C = CFG[b.kind];
  if (b.dead) { b.gone = (b.dead -= dt) < C.respawn - 0.6; return; }
  b.hit = Math.max(0, b.hit - dt); b.atk -= dt; b.slamT -= dt; b.swing = Math.max(0, b.swing - dt / 0.3 || 0); b.moving = false;
  if (b.slam > 0) { // 予告の円が出ている間に離れれば当たらない
    if ((b.slam -= dt) > 0) return;
    b.slam = 0; b.swing = 1; emit('slam', b.x, b.z);
    if (!p.frozen && dist(b, p) < C.slamR) { hurt(C.slam); }
    return;
  }
  if (C.rockEvery && !p.frozen && (b.rockT -= dt) <= 0) { // 岩投げ。体力が半分を切ると数が増える
    b.rockT = C.rockEvery; b.swing = 1; emit('throw', b.x, b.z);
    for (let i = 0, n = b.hp < C.hp / 2 ? 5 : 3; i < n; i++) addHazard(p.x + (i ? rand(-4.5, 4.5) : 0), p.z + (i ? rand(-4.5, 4.5) : 0), C.rockR, C.rockWait + i * 0.12, C.rockDmg, 'rock', { x: b.x, z: b.z });
  }
  const t = p.frozen > 0 ? COUNTER : p, d = dist(b, p);
  b.moving = !walkTo(b, t.x, t.z, C.speed, dt, 2.3);
  if (p.frozen > 0) return;
  if (b.slamT <= 0 && d < 5) { b.slamT = C.slamEvery; b.slam = C.slamWait; emit('warnslam', b.x, b.z); }
  else if (d < 2.9 && b.atk <= 0) { b.atk = 1.5; b.swing = 1; hurt(C.dmg); }
}

/* ---- お客さん ---- */
const queuePos = i => ({ x: COUNTER.x + (i % 2 ? 0.25 : 0), z: COUNTER.z + 2.1 + i * 1.35 });
function updateCustomers(dt) {
  G.custT -= dt;
  const q = G.customers.filter(c => !c.done);
  if (G.custT <= 0 && G.everLit && q.length < CFG.customer.max) {
    G.custT = has('hut') ? CFG.customer.everyHut : CFG.customer.every;
    const early = G.earned < 60;
    const menu = activeGrills().map(g => g.out);
    G.customers.push({ type: menu[Math.random() * menu.length | 0], x: COUNTER.x + rand(-1, 1), z: 23, dir: Math.PI, want: early ? 1 + (Math.random() < 0.4) : 1 + (Math.random() * 3 | 0), got: 0, warm: 0, walk: 0, look: Math.random() * 6 | 0, done: false });
  }
  G.sellT -= dt;
  G.customers.filter(c => !c.done).forEach((c, i) => {
    const t = queuePos(i); c.moving = !walkTo(c, t.x, t.z, 3.4, dt, 0.08, false);
    c.front = i === 0 && !c.moving;
    if (!c.moving) turn(c, Math.PI, dt);
    // 品切れの人がいても、買える人から順に買える
    if (!c.moving && G.stock[c.type] > 0 && G.sellT <= 0) {
      G.sellT = 0.2; G.stock[c.type]--; c.got++;
      fly(c.type, { x: COUNTER.x, z: COUNTER.z, y: 1.3 }, c, null, 0.2);
      if (c.got >= c.want) {
        const pay = Math.round(c.want * stage().price[fireLv()] * CFG.foodPrice[c.type]);
        c.done = true; c.out = c.x + 2.6;
        fly('cash', c, { x: CASH.x, z: CASH.z, y: 0.3 }, () => { G.cash += pay; }, 0.35);
        G.earned += pay; emit('sell', c.x, c.z, pay);
      }
    }
  });
  for (const c of G.customers) if (c.done) {
    c.warm = Math.min(1, c.warm + dt * 2); c.moving = true;
    if (c.x < c.out - 0.1 && !c.side) walkTo(c, c.out, c.z + 0.6, 3, dt, 0.1, false); else { c.side = true; walkTo(c, c.out, 24, 3.6, dt, 0.1, false); }
  }
  G.customers = G.customers.filter(c => !(c.done && c.z > 23));
}

function updateWeather(dt) {
  const b = G.bliz, C = stage().blizzard;
  if (!G.everLit) return;
  b.t -= dt;
  if (!b.on && b.t < C.warn && !b.warned) { b.warned = true; emit('warn'); }
  if (b.t > 0) return;
  b.on = !b.on; b.warned = false;
  if (b.on) {
    b.t = C.length; b.n++; emit('blizzard');
    if (fireLv() >= 1) { const n = G.boss ? 0 : stage().raid(b.n); for (let i = 0; i < n; i++) addFoe({ x: -9 + (i % 3) * 9, z: -21 - (i / 3 | 0) * 2 }, true); if (n) emit('raid'); }
  } else { b.t = C.every; emit('clear'); }
}

function updateTowers(dt) {
  for (const w of activeTowers()) {
    if ((G.towerT[w.id] = (G.towerT[w.id] || 0) - dt) > 0) continue;
    const t = nearest(G.bears, w, b => dist(b, w) < CFG.tower.range);
    if (!t) continue;
    G.towerT[w.id] = CFG.tower.every; emit('shoot', w.x, w.z);
    G.flyers.push({ type: 'arrow', x: w.x, y: 4.6, z: w.z, to: t, t: 0, dur: 0.25, spin: 0, done: () => { if (!t.dead) hitAnimal(t, CFG.tower.dmg, w); } });
  }
}

function update(dt) {
  G.time += dt; G.solid = solids();
  if (G.fuel > 0) {
    G.fuel = Math.max(0, G.fuel - CFG.fire.burn[fireLv()] * (G.bliz.on ? (stage().weather.erupt ? 1.2 : 1.7) : 1) * dt);
    if (G.fuel === 0) emit('out');
  }
  G.radius += (warmRadius() - G.radius) * Math.min(1, dt * 3);
  updatePlayer(dt);
  for (const w of G.workers) updateWorker(w, dt);
  for (const t of [...G.trees, ...G.holes]) {
    t.shake = Math.max(0, t.shake - dt); t.grow = Math.min(1, t.grow + dt * 1.5);
    if (t.dead) { t.fall += dt; if ((t.dead -= dt) <= 0) { t.dead = 0; t.hp = CFG[NODE[t.type]].hp; t.grow = 0; } }
  }
  for (const d of G.deer) updateDeer(d, dt);
  for (const b of G.bears) updateBear(b, dt);
  G.bears = G.bears.filter(b => !b.gone);
  for (const g of activeGrills()) {
    if (g.raw > 0 && lit() && g.cooked < CFG.grill.cap) { if ((g.t += dt) >= CFG.grill.time) { g.t = 0; g.raw--; g.cooked++; emit('cooked', g.x, g.z); } }
  }
  updateBelts(dt); updateCustomers(dt); updateWeather(dt); updateTowers(dt); updateHazards(dt);
  for (const f of G.flyers) if ((f.t += dt / f.dur) >= 1 && f.done) f.done();
  G.flyers = G.flyers.filter(f => f.t < 1);
  const p = G.player;
  for (const d of G.drops) {
    d.t += dt;
    if (d.t > 0.45 && !p.frozen && dist(d, p) < 2.3 && roomFor(d.type)) { d.gone = true; give(d.type, { x: d.x, z: d.z, y: 0.3 }); }
    else if (d.t > 0.45 && !p.frozen && dist(d, p) < 1.6 && !roomFor(d.type) && G.time > (G.fullT || 0)) { G.fullT = G.time + 1.6; emit('full', p.x, p.z, d.type); }
    if (d.t > 60) d.gone = true;
  }
  G.drops = G.drops.filter(d => !d.gone);
}

/* ---- 次にやることの案内 ---- */
const FOOD = { raw: ['おにく', 'しかの おにくを あつめよう'], fish: ['おさかな', 'あなで おさかなを つろう'], cooked: ['やいた おにく'], soup: ['スープ'],
  ore: ['いし', 'ひかる いしを ほろう'], tool: ['どうぐ'] };
const COOK = { raw: ['グリル', 'おにくを グリルで やこう'], fish: ['なべ', 'おさかなを なべに いれよう'], ore: ['どうぐやさん', 'いしを どうぐやさんへ'] };
function guide() {
  const p = G.player, b = p.bag, at = (o, text) => ({ x: o.x, z: o.z, text, o });
  const max = CFG.fire.max[fireLv()], cap = capacity(), gs = activeGrills();
  const tree = nearest(G.trees, p, t => t.z > -20);
  const place = g => at(g, b[g.in] >= cap ? `${FOOD[g.in][0]}が いっぱい! ${COOK[g.in][0]}へ` : COOK[g.in][1]);
  if (!G.everLit) return b.log >= 5 || (b.log && dist(p, FURNACE) < 4) ? at(FURNACE, 'たきびに きを いれよう') : at(tree, 'きの ちかくへ いこう');
  if (G.boss) return at(G.boss, G.boss.slam > 0 ? 'あかい まるから にげて!' : stage().boss.name + 'を やっつけよう!');
  if (p.hp < 30 && lit() && !isWarm(p)) return at(FURNACE, 'さむいよ! たきびへ いこう');
  if (G.fuel < max * 0.25) return b.log >= Math.min(8, cap) || (b.log && dist(p, FURNACE) < 4) ? at(FURNACE, 'ひが ちいさい! きを いれよう') : at(tree, 'ひが ちいさい! きを あつめよう');
  const pad = openPads().sort((x, y) => (x.cost - (G.paid[x.id] || 0)) - (y.cost - (G.paid[y.id] || 0)))[0];
  if (pad && G.money >= pad.cost - (G.paid[pad.id] || 0)) return at(pad, `あおい ところで ${pad.name}`);
  if (G.cash >= 5 && (G.cash >= 60 || dist(p, CASH) < 7 || (pad && G.money + G.cash >= pad.cost - (G.paid[pad.id] || 0)))) return at(CASH, 'おかねを ひろおう');
  const near = (x, y) => dist(x, p) - dist(y, p);
  const full = gs.filter(g => b[g.in] >= cap).sort(near)[0];
  if (full) return place(full);
  for (const t of SELL) if (b[t] && G.stock[t] < CFG.counterCap - 2) return at(COUNTER, `${FOOD[t][0]}を おみせへ`);
  const put = gs.filter(g => b[g.in] && (b[g.in] >= cap * 0.8 || dist(p, g) < 4)).sort((x, y) => x.raw - y.raw)[0];
  if (put) return place(put);
  if (!has('server1') && !has('beltShop')) {
    const ready = gs.slice().sort((x, y) => y.cooked - x.cooked)[0];
    if (ready.cooked >= 3 && G.stock[ready.out] < 15) return at(ready, `${FOOD[ready.out][0]}を もらおう`);
    if (ready.raw + ready.cooked > 0 && !b[ready.in] && dist(p, ready) < 4) return at(ready, 'できるまで まとう');
  }
  if (has('beltFood') && has('beltShop')) return at(CASH, 'ベルトが はたらいてるよ! おかねを まとう');
  // 在庫の少ない食材を集めに行く。集めかけの食材があれば続ける
  const amount = g => g.raw + g.cooked + G.stock[g.out] - b[g.in] * 5;
  const need = gs.slice().sort((x, y) => amount(x) - amount(y))[0];
  const src = need.in === 'raw' ? nearest(G.deer, p) : nearest(G.holes, p);
  return at(src || tree, src ? FOOD[need.in][1] : 'きを あつめよう');
}
if (typeof module !== 'undefined') module.exports = {};
