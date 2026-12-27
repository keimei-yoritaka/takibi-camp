// 「おうさまの とりで」のルール(描画に依存しない)。rand などの小道具は game.js のものを使う
const KING = (() => {
  const G = {}, C = KCFG, CASTLE = C.castle;
  const stage = () => KSTAGES[G.stage], has = id => !!G.owned[id];
  const level = (...ids) => ids.filter(has).length;
  const emit = (type, x = 0, z = 0, data) => { if (G.events.length < 200) G.events.push({ type, x, z, data }); };
  const castleMax = () => CASTLE.hp[level('castle')], gateMax = () => C.gateHp[level('gate1', 'gate2')];
  const kingDmg = () => C.king.dmg[level('bow1', 'bow2', 'bow3')];
  const minZ = () => stage().shore !== null ? stage().shore + 0.6 : C.world.minZ;
  const TOWERS = ['towerL', 'towerC', 'towerR', 'cannon'];
  const towers = () => TOWERS.filter(has).map(id => KPADS.find(p => p.id === id));
  const openPads = () => G.money + G.kills <= 0 ? [] : KPADS.filter(p => !has(p.id) && p.req.every(has));

  function newGame(save, stageNo = 0) {
    G.stage = clamp(save && save.stage !== undefined ? save.stage | 0 : stageNo, 0, KSTAGES.length - 1);
    Object.assign(G, {
      time: 0, money: 0, owned: {}, paid: {}, kills: 0, wave: 1, loses: 0, won: false, fighting: false, restT: 5, waveT: 0, plan: [],
      foes: [], boats: [], drops: [], flyers: [], hazards: [], events: [], allies: [], trail: [], towerT: {}, boss: null,
      player: { x: 0, z: -2.8, dir: Math.PI, vx: 0, vz: 0, hp: C.king.hp, walk: 0, moving: false, shotT: 0, aim: 0, out: 0, safe: 0, payT: 0 },
    });
    if (save) {
      for (const k of ['money', 'kills', 'loses']) G[k] = Math.max(0, save[k] | 0);
      G.time = +save.time || 0; G.wave = clamp(save.wave | 0, 1, stage().waves);
      for (const p of KPADS) { if (save.owned && save.owned[p.id]) G.owned[p.id] = true; if (save.paid && save.paid[p.id]) G.paid[p.id] = save.paid[p.id] | 0; }
    }
    lineUp(); repair(); syncAllies();
  }
  function lineUp() { const p = G.player; G.trail = Array.from({ length: 24 }, (_, i) => ({ x: p.x - i * 0.24, z: p.z + Math.min(0.7, i * 0.08) })); } // 仲間が重ならないように並ばせる
  function saveData() { const { money, kills, loses, time, wave, won, owned, paid, stage } = G; return { v: 1, money, kills, loses, time, wave, won, owned, paid, stage }; }
  function repair() { G.castle = castleMax(); G.gates = C.lanes.map(x => ({ x, z: C.wallZ, hp: gateMax(), hit: 0 })); }
  function syncAllies() { while (G.allies.length < level('ally1', 'ally2', 'ally3', 'ally4')) G.allies.push({ x: G.player.x, z: G.player.z + 1, dir: Math.PI, walk: 0, moving: false, shotT: rand(0, 1), aim: 0 }); }

  /* ---- 敵の来かた ---- */
  function startWave() {
    const S = stage(), n = G.wave, last = n === S.waves, total = Math.round((S.count[0] + S.count[1] * (n - 1)) * (last ? 0.6 : 1));
    const lanes = n === 1 ? [1] : n === 2 ? [1, 0] : [0, 1, 2];
    G.plan = []; let t = 0.5;
    for (let i = 0, g = 0; i < total; g++) {
      const size = Math.min(total - i, 2 + Math.min(4, n >> 1) + (S.shore !== null ? 1 : 0)), kinds = [];
      for (let k = 0; k < size; k++, i++) kinds.push(n >= 3 && i % 7 === 5 ? 'big' : n >= 2 && i % 4 === 2 ? 'fast' : 'small');
      G.plan.push({ t, lane: lanes[(g + n) % lanes.length], kinds }); t += n < 3 ? 5 : 3.6;
    }
    if (last) G.plan.push({ t: 4, lane: 1, kinds: ['boss'] });
    G.plan.sort((a, b) => a.t - b.t); G.waveT = 0; G.fighting = true; emit('wave', 0, 0, n);
  }
  const hpScale = () => (stage().hp[0] + stage().hp[1] * (G.wave - 1)) * Math.max(0.45, C.assist ** G.loses);
  function addFoe(kind, lane, x, z, more) {
    const F = C.foe[kind], hp = Math.round(F.hp * (kind === 'boss' ? stage().hp[0] * (1 + G.stage * 0.35) * Math.max(0.45, C.assist ** G.loses) : hpScale()));
    const f = { kind, lane, off: clamp(x - C.lanes[lane], -0.8, 0.8), x, z, hp, max: hp, dir: 0, walk: rand(0, 6), moving: true, atk: rand(0.3, 1), swing: 0, hit: 0, rise: 0, boat: null, coming: 0, ...more };
    if (kind === 'boss') { f.off = 0; f.slamT = 5; f.slam = 0; f.skillT = 4; G.boss = f; emit('boss', x, z); }
    G.foes.push(f); return f;
  }
  function spawn(g) {
    const S = stage(), lx = C.lanes[g.lane], place = i => [(i % 3 - 1) * 0.95 + rand(-0.15, 0.15), (i / 3 | 0) * 1.1];
    if (S.shore !== null) {
      const b = { x: lx, z: -27, t: 0, big: g.kinds[0] === 'boss' }; G.boats.push(b);
      g.kinds.forEach((k, i) => { const [x, z] = k === 'boss' ? [0, 0] : place(i); addFoe(k, g.lane, lx + x, b.z + z - 0.5, { boat: b, bx: x, bz: z - 0.5 }); });
    } else if (S.look === 'zombie') {
      g.kinds.forEach((k, i) => addFoe(k, g.lane, lx + (k === 'boss' ? 0 : rand(-1.8, 1.8)), k === 'boss' ? -17 : rand(-18, -14.5), { rise: 1.4 + i * 0.25 }));
    } else g.kinds.forEach((k, i) => { const [x, z] = place(i); addFoe(k, g.lane, lx + (k === 'boss' ? 0 : x), -23 - z); });
  }
  function updateWave(dt) {
    if (G.won) return;
    if (!G.fighting) { if (G.kills || G.wave > 1 || G.time > 3) G.restT -= dt; if (G.restT <= 0) startWave(); return; }
    G.waveT += dt;
    while (G.plan.length && G.plan[0].t <= G.waveT) spawn(G.plan.shift());
    if (G.plan.length || G.foes.length) return;
    // 全部やっつけた。残ったコインは王さまに集まる
    G.fighting = false; G.hazards = []; for (const d of G.drops) d.fly = true;
    if (G.wave >= stage().waves) { G.won = true; emit('win'); return; }
    G.wave++; G.restT = C.rest; repair(); emit('clear');
  }
  function lose() {
    G.loses++; G.foes = []; G.boats = []; G.plan = []; G.hazards = []; G.flyers = []; G.boss = null; G.fighting = false; G.restT = C.rest;
    for (const d of G.drops) d.fly = true;
    Object.assign(G.player, { x: 0, z: -2.8, hp: C.king.hp, out: 0 }); lineUp(); repair(); emit('lose');
  }

  /* ---- 移動 ---- */
  function wall(e, r, foe) { // 壁は z=wallZ の横一列。門だけ通れる
    const half = 0.55 + r, dz = e.z - C.wallZ; if (Math.abs(dz) >= half) return;
    const g = G.gates.find(q => Math.abs(e.x - q.x) < C.gateHalf);
    if (g && (!foe || g.hp <= 0)) { e.x = clamp(e.x, g.x - C.gateHalf + Math.min(r, 0.4), g.x + C.gateHalf - Math.min(r, 0.4)); return; }
    const side = e.pz ?? dz;
    e.z = C.wallZ + (side < 0 ? -half : half);
  }
  function collide(e, r, foe) {
    // やぐらの下は通れる(壁とのすき間に王さまがはさまらないように)
    const o = CASTLE, dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz) || 0.001, m = o.r + r;
    if (d < m) { e.x = o.x + dx / d * m - dz / d * 0.02; e.z = o.z + dz / d * m + dx / d * 0.02; }
    wall(e, r, foe); e.x = clamp(e.x, -C.world.x, C.world.x);
  }
  function walk(e, x, z, speed, dt, stop = 0.1) {
    const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); e.moving = d > stop; if (!e.moving) return true;
    const s = Math.min(d, speed * dt); e.pz = e.z - C.wallZ; e.x += dx / d * s; e.z += dz / d * s; e.walk += s; turn(e, Math.atan2(dx, dz), dt); return false;
  }

  /* ---- 攻撃 ---- */
  const alive = f => f.hp > 0 && f.rise <= 0.6 && f.z > -22;
  function targets(from, range, n) { return G.foes.filter(f => alive(f) && f.hp > f.coming && dist(f, from) < range + (f.kind === 'boss' ? 1.5 : 0)).sort((a, b) => dist(a, from) - dist(b, from)).slice(0, n); }
  function shoot(from, y, t, dmg, type = 'arrow') {
    const ball = type === 'ball', aim = ball ? { x: t.x, z: t.z, y: 0.3 } : t;
    if (!ball) t.coming += dmg; // 倒せる分の矢が飛んでいる敵には撃たない
    G.flyers.push({ type, x: from.x, y, z: from.z, to: aim, t: 0, dur: ball ? 0.6 : 0.1 + dist(from, t) * 0.022, done: () => {
      if (!ball) { t.coming -= dmg; return damage(t, dmg); }
      emit('boom', aim.x, aim.z); for (const f of G.foes.slice()) if (alive(f) && dist(f, aim) < C.cannon.r + (f.kind === 'boss' ? 1.2 : 0)) damage(f, dmg);
    } });
  }
  function damage(f, n) {
    if (f.hp <= 0) return; f.hp -= n; f.hit = 0.15; emit('hit', f.x, f.z, n); if (f.hp > 0) return;
    G.kills++; const F = C.foe[f.kind], big = F.coin > 4 ? F.coin / 5 : 1; emit('kill', f.x, f.z, f.kind);
    for (let i = 0; i < F.coin / big; i++) { const a = rand(0, 6.28), r = rand(0.1, 0.9) * (f.kind === 'boss' ? 2 : 1); G.drops.push({ x: clamp(f.x + Math.cos(a) * r, -11.4, 11.4), z: Math.max(minZ() + 0.4, f.z + Math.sin(a) * r), ox: f.x, oz: f.z, t: 0, n: stage().coin * big }); }
    if (f === G.boss) { G.boss = null; G.hazards = []; G.plan = []; for (const o of G.foes) if (o !== f && o.hp > 0) damage(o, 9999); }
  }
  function hurtKing(n) {
    const p = G.player; if (p.out > 0) return; p.hp -= n; p.safe = 2.5; emit('hurt', p.x, p.z, n);
    if (p.hp <= 0) { p.hp = 0; p.out = C.king.rest; emit('ko', p.x, p.z); }
  }

  function updateKing(dt) {
    const p = G.player, K = C.king; p.aim = Math.max(0, p.aim - dt);
    if (p.out > 0) { if ((p.out -= dt) <= 0) { Object.assign(p, { out: 0, x: 0, z: -2.8, hp: K.hp, safe: 0 }); lineUp(); } return; }
    if ((p.safe -= dt) <= 0) p.hp = Math.min(K.hp, p.hp + K.regen * dt);
    const m = Math.hypot(p.vx, p.vz); p.moving = m > 0.05;
    if (p.moving) {
      const s = Math.min(1, m) * K.speed * (has('boots') ? K.boots : 1) * dt; p.pz = p.z - C.wallZ;
      p.x += p.vx / m * s; p.z += p.vz / m * s; p.walk += s; collide(p, 0.45, false); p.z = clamp(p.z, minZ(), C.world.maxZ);
      const l = G.trail[0]; if (!l || dist(l, p) > 0.25) { G.trail.unshift({ x: p.x, z: p.z }); G.trail.length = Math.min(G.trail.length, 40); }
    }
    p.shotT -= dt; const ts = targets(p, K.range, K.arrows[level('multi1', 'multi2')]);
    if (ts.length) turn(p, Math.atan2(ts[0].x - p.x, ts[0].z - p.z), dt); else if (p.moving) turn(p, Math.atan2(p.vx, p.vz), dt);
    if (ts.length && p.shotT <= 0) { p.shotT = K.every; p.aim = 0.35; for (const t of ts) shoot(p, 1.2, t, kingDmg()); emit('shoot', p.x, p.z); }
    // 床パネルへの支払い
    for (const pad of openPads()) {
      if (Math.abs(p.x - pad.x) > 1.15 || Math.abs(p.z - pad.z) > 1.15 || G.money <= 0) continue;
      p.payT += dt;
      while (p.payT > 0.04) {
        p.payT -= 0.04; const paid = G.paid[pad.id] || 0, n = Math.min(G.money, pad.cost - paid, Math.ceil(pad.cost / 30)); if (n <= 0) break;
        G.money -= n; G.paid[pad.id] = paid + n; G.flyers.push({ type: 'coin', x: p.x, y: 1.2, z: p.z, to: { x: pad.x, z: pad.z, y: 0.1 }, t: 0, dur: 0.22 }); emit('pay', pad.x, pad.z);
        if (G.paid[pad.id] >= pad.cost) { buy(pad); break; }
      }
    }
  }
  function buy(pad) {
    const g0 = gateMax(), c0 = castleMax(); G.owned[pad.id] = true; syncAllies();
    for (const g of G.gates) if (g.hp > 0) g.hp += gateMax() - g0; G.castle += castleMax() - c0;
    collide(G.player, 0.45, false); emit('buy', pad.x, pad.z, pad);
  }
  function updateAllies(dt) {
    G.allies.forEach((a, i) => {
      a.aim = Math.max(0, a.aim - dt); a.shotT -= dt;
      const q = G.trail[Math.min(G.trail.length - 1, 4 + i * 4)]; if (q && walk(a, q.x, q.z, C.ally.speed, dt, 0.15)) a.moving = false;
      if (G.player.out > 0) return; const t = targets(a, C.ally.range, 1)[0]; if (!t) return;
      turn(a, Math.atan2(t.x - a.x, t.z - a.z), dt); if (a.shotT <= 0) { a.shotT = C.ally.every; a.aim = 0.35; shoot(a, 1.1, t, Math.max(1, kingDmg() - 1)); }
    });
  }
  function updateTowers(dt) {
    for (const w of towers()) {
      if ((G.towerT[w.id] = (G.towerT[w.id] || 0) - dt) > 0) continue;
      const T = w.id === 'cannon' ? C.cannon : C.tower, t = targets(w, T.range, 1)[0]; if (!t) continue;
      G.towerT[w.id] = T.every; const d = Math.round(T.dmg * (1 + level('bow2', 'bow3') * 0.5)); T === C.cannon ? (shoot(w, 1.6, t, d, 'ball'), emit('cannon', w.x, w.z)) : shoot(w, 4.4, t, d);
    }
    if (has('castle') && (G.towerT.top = (G.towerT.top || 0) - dt) <= 0) { const t = targets(CASTLE, 15, 1)[0]; if (t) { G.towerT.top = 0.7; shoot(CASTLE, 5.5, t, 3); } }
  }

  /* ---- 敵 ---- */
  function updateFoe(f, dt) {
    const F = C.foe[f.kind], p = G.player, lane = C.lanes[f.lane], g = G.gates[f.lane], inside = f.z > C.wallZ;
    f.hit = Math.max(0, f.hit - dt); f.atk -= dt; f.swing = Math.max(0, f.swing - dt / 0.35);
    if (f.rise > 0) { f.rise -= dt; f.moving = false; return; }
    if (f.boat) { f.x = f.boat.x + f.bx; f.z = f.boat.z + f.bz; f.moving = false; if (f.boat.t <= 0) return; f.boat = null; f.z = Math.max(f.z, stage().shore + 0.3); }
    const strike = fn => { f.moving = false; if (f.atk <= 0) { f.atk = 1.2; f.swing = 1; fn(F.dmg); } };
    if (f.kind === 'boss') {
      if (f.slam > 0) { f.moving = false; if ((f.slam -= dt) > 0) return; f.slam = 0; f.swing = 1; emit('slam', f.x, f.z); if (dist(f, p) < F.slamR) hurtKing(F.slam); return; }
      f.slamT -= dt; if (f.slamT <= 0 && p.out <= 0 && dist(f, p) < F.slamR + 1) { f.slamT = F.slamEvery; f.slam = F.slamWait; emit('warnslam', f.x, f.z); return; }
      if ((f.skillT -= dt) <= 0 && f.z > -19) {
        f.skillT = F.skill; f.swing = 1;
        if (stage().look === 'zombie') for (let i = 0; i < 3; i++) addFoe('small', i, C.lanes[i] + rand(-1, 1), rand(-14, -11), { rise: 1.4 }); // 手下を呼ぶ
        else if (stage().look === 'pirate' && p.out <= 0) for (let i = 0; i < 3; i++) G.hazards.push({ x: p.x + (i ? rand(-3.5, 3.5) : 0), z: p.z + (i ? rand(-3.5, 3.5) : 0), r: 1.7, t: 1.5 + i * 0.12, delay: 1.5 + i * 0.12, type: 'rock', dmg: 16, from: { x: f.x, z: f.z } });
      }
    }
    // 近くに王さまがいて、壁にはばまれていなければ追いかける
    const same = p.z > C.wallZ === inside, d = dist(f, p), reach = 0.6 + F.size * 0.6;
    if (p.out <= 0 && same && d < 3.2 && f.kind !== 'boss') { if (d < reach) { turn(f, Math.atan2(p.x - f.x, p.z - f.z), dt); strike(hurtKing); } else walk(f, p.x, p.z, F.speed, dt); }
    else if (!inside && g.hp > 0) {
      const stop = C.wallZ - 0.75 - F.size * 0.4;
      if (f.z >= stop - 0.15 && Math.abs(f.x - lane) < 1.6) { turn(f, 0, dt); strike(n => { g.hp = Math.max(0, g.hp - n); g.hit = 0.2; emit(g.hp > 0 ? 'gatehit' : 'gate', g.x, g.z); }); }
      else walk(f, lane + f.off, stop, F.speed, dt, 0.05);
    } else if (f.z < C.wallZ + 1.4) walk(f, lane + (Math.abs(f.x - lane) > 1 || f.kind === 'boss' ? 0 : f.off), f.z < C.wallZ - 1.6 && Math.abs(f.x - lane) > 1.2 ? C.wallZ - 1.4 : C.wallZ + 2, F.speed, dt);
    else if (dist(f, CASTLE) < CASTLE.r + 0.5 + F.size * 0.5) { turn(f, Math.atan2(CASTLE.x - f.x, CASTLE.z - f.z), dt); strike(n => { G.castle = Math.max(0, G.castle - n); emit('castle', f.x, f.z, n); }); }
    else walk(f, CASTLE.x, CASTLE.z, F.speed, dt);
  }
  function updateFoes(dt) {
    for (const b of G.boats) { if (b.t > 0) b.t += dt; else { b.z += 2.4 * dt; if (b.z >= stage().shore - 0.6) b.t = 0.01; } } G.boats = G.boats.filter(b => b.t < 3);
    for (const f of G.foes.slice()) if (f.hp > 0) { updateFoe(f, dt); }
    G.foes = G.foes.filter(f => f.hp > 0);
    const L = G.foes; // 重ならないように押し合う
    for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.boat || a.rise > 0) continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.boat || b.rise > 0) continue; const dx = b.x - a.x, dz = b.z - a.z, m = (C.foe[a.kind].size + C.foe[b.kind].size) * 0.42, d = Math.hypot(dx, dz) || 0.01; if (d < m) { const k = (m - d) / d * 0.5, wa = a.kind === 'boss' ? 0 : b.kind === 'boss' ? 2 : 1, wb = 2 - wa; a.x -= dx * k * wa; a.z -= dz * k * wa; b.x += dx * k * wb; b.z += dz * k * wb; } } a.pz ??= a.z - C.wallZ; collide(a, 0.35, true); }
  }

  function update(dt) {
    G.time += dt; updateWave(dt); updateKing(dt); updateAllies(dt); updateTowers(dt); updateFoes(dt);
    const p = G.player; for (const g of G.gates) g.hit = Math.max(0, g.hit - dt);
    for (const h of G.hazards) if ((h.t -= dt) <= 0) { emit('impact', h.x, h.z, h.type); if (dist(h, p) < h.r) hurtKing(h.dmg); } G.hazards = G.hazards.filter(h => h.t > 0);
    const done = G.flyers.filter(f => (f.t += dt / f.dur) >= 1); G.flyers = G.flyers.filter(f => f.t < 1); for (const f of done) f.done?.();
    for (const d of G.drops) {
      d.t += dt; if (d.t < 0.45 || p.out > 0 || !(d.fly || dist(d, p) < C.king.magnet)) continue;
      d.gone = true; G.flyers.push({ type: 'coin', x: d.x, y: 0.3, z: d.z, to: p, t: 0, dur: d.fly ? 0.6 : 0.25, done: () => { G.money += d.n; emit('money', p.x, p.z, d.n); } });
    }
    G.drops = G.drops.filter(d => !d.gone);
    if (G.castle <= 0 && !G.won) lose();
  }

  /* ---- 次にやることの案内 ---- */
  function guide() {
    const p = G.player, at = (o, text) => ({ x: o.x, z: o.z, text, o }); if (p.out > 0 || G.won) return null;
    if (G.boss && G.boss.slam > 0 && dist(G.boss, p) < C.foe.boss.slamR + 0.5) { const a = Math.atan2(p.x - G.boss.x, p.z - G.boss.z); return at({ x: p.x + Math.sin(a) * 4, z: p.z + Math.cos(a) * 4 }, 'あかい まるから にげて!'); }
    const left = q => q.cost - (G.paid[q.id] || 0), pad = openPads().sort((a, b) => left(a) - left(b))[0], near = G.foes.filter(alive).sort((a, b) => b.z - a.z);
    if (pad && G.money >= left(pad)) return at(pad, `あおい ところで ${pad.name}`);
    if (near[0] && near[0].z > C.wallZ) return at(near[0], 'おしろに きたよ! やっつけよう');
    const coin = G.drops.filter(d => !near.some(f => dist(f, d) < 4.5)).sort((a, b) => dist(a, p) - dist(b, p))[0];
    if (coin && (dist(coin, p) < 6 || !near.length)) return at(coin, 'コインを ひろおう');
    if (near.length) { // 門がいちばん危ない道へ
      const risk = i => near.filter(f => f.lane === i).reduce((s, f) => s + f.max * (f.z + 30), 0) * (2 - G.gates[i].hp / gateMax()), i = [0, 1, 2].sort((a, b) => risk(b) - risk(a))[0];
      return at({ x: C.lanes[i], z: C.wallZ + 1.8 }, G.boss ? `${stage().boss}を やっつけよう!` : 'もんの ちかくで やっつけよう');
    }
    return at({ x: 0, z: C.wallZ + 1.8 }, G.fighting ? 'くるよ! もんを まもろう' : 'もんの まえで まとう');
  }
  return { G, stage, has, level, newGame, update, guide, saveData, openPads, towers, castleMax, gateMax };
})();
