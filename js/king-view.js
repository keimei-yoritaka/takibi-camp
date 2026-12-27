// 「おうさまの とりで」の見た目。部品は view.js のものを使う
const KINGVIEW = (() => {
  const G = KING.G, C = KCFG;
  const Q = { leaf: hex('#4f9a3c'), leaf2: hex('#6bb54a'), wall: hex('#c9b08a'), wall2: hex('#a98f6b'), roof: hex('#3f6fc4'), roof2: hex('#5b8ce0'), gold: hex('#ffc93a'), cape: hex('#c8323a'), royal: hex('#3d62c9'), mask: hex('#4a3b52'), shirt: hex('#7a5a8c'),
    sea: hex('#2d3a5c'), stripe: hex('#e9e4d8'), zskin: hex('#a6ee7e'), zcoat: hex('#8fa9c4'), zpants: hex('#7a7088'), grave: hex('#8b93a5'), dead: hex('#6b5a5c'), blockt: hex('#6fae5a') };
  let trees = [], graves = [], key = -1;
  function scenery() { // 端に並ぶ木やお墓。壁の横もふさぐ
    if (key === G.stage) return; key = G.stage; trees = []; graves = []; let s = KING.stage().seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647, shore = KING.stage().shore;
    for (let i = 0; i < 900 && trees.length < 80; i++) {
      const x = r() * 44 - 22, z = r() * 48 - 32, side = Math.abs(x) > 13.4 || z > 13; if (!side || (shore !== null && z < shore + 1.5) || trees.some(t => Math.hypot(t.x - x, t.z - z) < 1.9)) continue; trees.push({ x, z, s: .8 + r() * .6, ry: r() * 6 });
    }
    if (KING.stage().look === 'zombie') for (const x of [-10.3, -3.5, 3.5, 10.3]) for (let i = 0; i < 3; i++) graves.push({ x: x + r() * 1.4 - .7, z: -12 - i * 3.2 + r(), a: r() * .5 - .25 });
  }
  function oak(t) {
    at(t.x, 0, t.z, t.ry, t.s); part('cyl', 0, .7, 0, .4, 1.4, .4, K.bark);
    if (KING.stage().look === 'zombie') { for (let i = 0; i < 4; i++) part('cyl', 0, 1.3, 0, .16, 1.7, .16, K.bark, 0, .75, i * 1.6, 0, .4); part('sph', 0, 2.2, 0, 1.3, 1, 1.3, Q.dead); return; }
    part('sph', 0, 2.05, 0, 2.1, 1.8, 2.1, Q.leaf); part('sph', .5, 2.6, .25, 1.3, 1.2, 1.3, Q.leaf2); part('sph', -.55, 2.4, -.2, 1.2, 1.1, 1.2, Q.leaf2);
  }
  function bow(aim) { // 左手の弓。体の前に構える
    const y = 1.1, z = .62; part('cyl', -.3, y + .3, z, .07, .7, .07, K.bark, .1, -.35); part('cyl', -.3, y - .3, z, .07, .7, .07, K.bark, .1, .35); part('box', -.3, y, z - .1 - aim * .3, .02, 1.2, .02, K.white, .4);
    if (aim) part('box', -.3, y, z - .05, .04, .04, .7, K.cut, .2);
  }
  function king() {
    const p = G.player, out = p.out > 0;
    person({ ...p, moving: p.moving && !out, swing: 0 }, { coat: Q.royal, trim: K.fur, pants: K.pants, skin: K.skin, s: out ? .85 : 1.12 });
    part('cyl', 0, 1.86, -.02, .56, .2, .56, Q.gold, .35); for (let i = 0; i < 5; i++) part('cone', Math.cos(i * 1.257) * .22, 2.06, Math.sin(i * 1.257) * .22 - .02, .16, .26, .16, Q.gold, .4);
    part('box', 0, .85, -.36, .74, .95, .08, Q.cape, 0, .14 + (p.moving ? .25 : 0)); part('sph', 0, 1.24, .3, .4, .26, .16, K.white, .1);
    if (out) for (let i = 0; i < 3; i++) part('sph', Math.cos(View.t * 5 + i * 2.1) * .5, 2.5, Math.sin(View.t * 5 + i * 2.1) * .5, .16, .16, .16, Q.gold, 1); else bow(p.aim > 0 ? 1 : 0);
  }
  function ally(a) { person({ ...a, swing: 0 }, { coat: K.green, trim: K.fur, pants: K.pants, skin: K.skin, s: .92 }); part('cone', .16, 1.98, -.1, .1, .5, .1, K.red, 0, -.4, 0, -.3); bow(a.aim > 0 ? 1 : 0); }
  function foe(f) {
    const F = C.foe[f.kind], look = KING.stage().look, hit = f.hit > 0, z = look === 'zombie', big = f.kind === 'big' || f.kind === 'boss', c = hit ? K.white : null;
    const up = f.rise > 0 ? -1.9 * Math.min(1, f.rise) * F.size : f.boat ? .35 : 0;
    if (f.rise > 0) { at(f.x, 0, f.z); part('cyl', 0, .04, 0, 1.3 * F.size, .1, 1.3 * F.size, K.bark); if (Math.random() < .2) burst(f.x, .2, f.z, K.bark, 2, 1, .14); }
    const o = { s: F.size, y: up, pants: c || (z ? Q.zpants : look === 'pirate' ? Q.sea : K.dark), skin: c || (z ? Q.zskin : K.skin), trim: z ? Q.zpants : look === 'pirate' ? Q.stripe : K.bark, coat: c || (z ? (f.kind === 'fast' ? hex('#b56b6b') : f.kind === 'small' ? Q.zcoat : hex('#a084cc')) : look === 'pirate' ? (f.kind === 'fast' ? K.red : big ? Q.sea : K.blue) : f.kind === 'fast' ? hex('#c27a35') : big ? hex('#8a4038') : Q.shirt), hold: z && !(f.swing > 0) };
    if (!z) { o.tool = true; o.big = big; o.blade = K.steel; }
    if (f.slam > 0) f.swing = .5;
    person(f, o);
    if (look === 'thief') { part('box', 0, 1.42, .27, .6, .15, .1, Q.mask); if (big) for (const s of [-1, 1]) part('cone', s * .32, 1.86, 0, .16, .42, .16, K.antler, 0, 0, 0, -s * .5); }
    if (look === 'pirate') { part('box', .12, 1.43, .3, .17, .15, .05, K.black); if (big) { part('box', 0, 1.8, 0, 1.05, .14, .6, K.black); part('sph', 0, 1.9, 0, .7, .4, .5, K.black); part('sph', 0, 1.88, .24, .18, .18, .1, K.white, .3); } }
    if (z) { for (const s of [-1, 1]) part('sph', s * .12, 1.41, .29, .14, .15, .05, K.white, .5); for (const s of [-1, 1]) part('sph', s * .12, 1.4, .32, .06, .07, .04, K.black); part('box', 0, 1.24, .3, .2, .05, .04, K.dark); }
    if (f.kind === 'boss') { if (z) { part('cyl', 0, 1.9, 0, .56, .18, .56, Q.gold, .3); for (let i = 0; i < 5; i++) part('cone', Math.cos(i * 1.257) * .22, 2.08, Math.sin(i * 1.257) * .22, .15, .24, .15, Q.gold, .3); } part('box', 0, .9, -.38, .8, 1, .08, z ? K.violet : K.red, 0, .2); slamRing(f, F); }
  }
  function boat(b) {
    const y = Math.sin(View.t * 3 + b.x) * .06 - (b.t > 1.5 ? (b.t - 1.5) * .9 : 0), s = b.big ? 1.3 : 1; at(b.x, y, b.z + .4, 0, s);
    part('box', 0, .16, 0, 3, .3, 3.6, K.bark); for (let i = -2; i <= 2; i++) part('box', i * .58, .3, 0, .5, .1, 3.5, K.wood); part('cone', 0, .18, 2.3, 2.6, 1.2, .34, K.bark, 0, 1.5708); part('box', -1.48, .45, 0, .12, .34, 3.5, K.wood); part('box', 1.48, .45, 0, .12, .34, 3.5, K.wood);
    part('cyl', 0, 1.9, -1.5, .14, 3.4, .14, K.bark); part('box', 0, 2.4, -1.45, 2.1, 1.5, .08, K.white, .1); part('box', 0, 2.4, -1.4, 2.12, .35, .08, K.red, .1);
  }
  function wall() {
    const stone = (x0, x1) => { const w = x1 - x0, x = (x0 + x1) / 2; at(x, 0, C.wallZ); part('box', 0, .7, 0, w, 1.4, .8, Q.wall); part('box', 0, .12, 0, w + .05, .24, .95, Q.wall2); const n = Math.max(2, Math.round(w / .85)); for (let i = 0; i < n; i++) part('box', -w / 2 + (i + .5) * w / n, 1.55, 0, w / n * .6, .36, .84, Q.wall); for (let i = 0; i < n; i++) part('box', -w / 2 + (i + .5) * w / n + .1, .5 + i % 2 * .42, .41, .34, .16, .03, Q.wall2); };
    const h = C.gateHalf; stone(-13, -7 - h); stone(-7 + h, -h); stone(h, 7 - h); stone(7 + h, 13);
    const lv = KING.level('gate1', 'gate2'), p = View.pop.gate1 || View.pop.gate2 || 0;
    G.gates.forEach(g => {
      const j = g.hit > 0 ? Math.sin(View.t * 60) * .06 : 0; at(g.x, 0, C.wallZ, 0, 1 + p * .1);
      for (const s of [-1, 1]) { part('box', s * (h + .1), 1.15, 0, .5, 2.3, 1, Q.wall2); part('cone', s * (h + .1), 2.6, 0, .85, .7, .85, Q.roof); }
      if (g.hp <= 0) { for (let i = 0; i < 4; i++) part('box', -1 + i * .65, .1, .5 + (i % 2) * .5, .28, .12, 1.1, K.wood, 0, 0, i * 1.3); return; }
      part('box', j, .72, 0, h * 2 - .3, 1.4, .24, lv > 1 ? K.iron : K.wood); for (let i = -2; i <= 2; i++) part('box', i * .46 + j, .74, 0, .06, 1.44, .28, lv > 1 ? K.steel : K.bark); for (const y of [.35, 1.1]) part('box', j, y, 0, h * 2 - .3, .16, .3, lv ? K.steel : K.bark);
    });
  }
  function castle() {
    const c = C.castle, big = KING.has('castle'), low = G.castle < KING.castleMax() * .35; at(c.x, 0, c.z, 0, 1 + (View.pop.castle || 0) * .2);
    part('box', 0, 1.2, 0, 3.4, 2.4, 2.8, Q.wall); part('box', 0, .15, 0, 3.7, .3, 3.1, Q.wall2); for (let i = -2; i <= 2; i++) for (const z of [-1.3, 1.3]) part('box', i * .75, 2.55, z, .42, .36, .3, Q.wall);
    part('box', 0, .8, 1.42, 1, 1.6, .1, K.bark); part('sph', 0, 1.6, 1.4, 1, .7, .16, K.bark); for (const x of [-1.05, 1.05]) part('box', x, 1.5, 1.42, .4, .6, .06, K.fire2, .9);
    for (const [x, z] of [[-1.75, -1.4], [1.75, -1.4], [-1.75, 1.4], [1.75, 1.4]]) { const h = big ? 3.8 : 2.9; part('cyl', x, h / 2, z, 1.05, h, 1.05, Q.wall); part('cone', x, h + .55, z, 1.4, 1.2, 1.4, Q.roof); if (big) part('sph', x, h + 1.2, z, .22, .22, .22, Q.gold, .5); }
    if (big) { part('cyl', 0, 3.3, -.2, 1.7, 2.2, 1.7, Q.wall); part('cyl', 0, 4.4, -.2, 2, .2, 2, Q.wall2); }
    const y = big ? 4.4 : 2.4; part('cyl', 0, y + 1.1, -.6, .1, 2.2, .1, K.bark); part('box', .55, y + 1.8, -.6 + Math.sin(View.t * 4) * .05, 1.1, .65, .05, Q.cape, .1, 0, Math.sin(View.t * 4) * .15); part('box', .5, y + 1.8, -.56, .3, .3, .05, Q.gold, .4);
    if (big) { person({ x: c.x, z: c.z + .3, dir: Math.PI, walk: 0, moving: false, swing: 0 }, { coat: K.green, pants: K.pants, skin: K.skin, y: 4.5, s: .85 }); bow(0); }
    if (low && Math.random() < .3) View.parts.push({ x: c.x + rand(-1.5, 1.5), y: 2.6, z: c.z + rand(-1, 1), vx: .3, vy: 1.6, vz: 0, life: 1, k: .7, col: K.iron, size: .3, e: .2, g: -.4 });
  }
  function cannon(w) {
    const near = G.foes.filter(f => f.z > -20).sort((a, b) => dist(a, w) - dist(b, w))[0], a = near ? Math.atan2(near.x - w.x, near.z - w.z) : Math.PI, k = clamp((G.towerT.cannon || 0) - C.cannon.every + .3, 0, .3); at(w.x, 0, w.z, 0, 1 + (View.pop.cannon || 0) * .3);
    part('cyl', 0, .5, 0, 1.7, 1, 1.7, Q.wall2); part('cyl', 0, 1.02, 0, 1.85, .12, 1.85, Q.wall); at(w.x - Math.sin(a) * k, 1.1, w.z - Math.cos(a) * k, a);
    for (const s of [-1, 1]) part('cyl', s * .42, .2, 0, .6, .14, .6, K.bark, 0, 0, 0, 1.5708); part('cyl', 0, .5, .35, .52, 1.5, .52, K.dark, 0, 1.25); part('cyl', 0, .72, 1.02, .62, .2, .62, K.iron, 0, 1.25);
  }
  const coin = (x, y, z, a, s = 1) => { at(x, y, z, a, s); part('cyl', 0, 0, 0, .46, .1, .46, Q.gold, .35, 1.5708); part('cyl', 0, 0, 0, .3, .13, .3, K.fire2, .6, 1.5708); };

  function world(dt) {
    scenery(); at(0, 0, 0); part('box', 0, -.05, 0, 160, .1, 160, K.white, -1); const f = View.cam;
    for (const t of trees) if (Math.abs(t.x - f.x) < View.hw + 4 && Math.abs(t.z - f.z) < 27) oak(t);
    for (const g of graves) { at(g.x, 0, g.z, g.a, 1, .08); part('box', 0, .45, 0, .75, .9, .22, Q.grave); part('sph', 0, .9, 0, .75, .5, .22, Q.grave); part('box', 0, .6, .12, .1, .46, .03, K.iron); part('box', 0, .68, .12, .32, .1, .03, K.iron); part('sph', 0, .03, .5, .9, .16, .8, K.bark); }
    wall(); castle(); for (const w of KING.towers()) w.id === 'cannon' ? cannon(w) : tower(w); G.boats.forEach(boat);
    for (const pad of KING.openPads()) {
      const fill = (G.paid[pad.id] || 0) / pad.cost, can = G.money > 0 ? .5 + Math.sin(View.t * 4) * .2 : .2; at(pad.x, 0, pad.z); part('box', 0, .03, 0, 2.4, .06, 2.4, K.white, .5); part('box', 0, .05, 0, 2.16, .06, 2.16, hex('#3f6ea8'), can * .6); if (fill > 0) part('box', 0, .07, 1.08 - 1.08 * fill, 2.16, .06, 2.16 * fill, K.cash, .5);
    }
    G.foes.forEach(foe); G.allies.forEach(ally); king(); G.hazards.forEach(hazard);
    for (const d of G.drops) { const k = Math.min(1, d.t / .45); coin(d.ox + (d.x - d.ox) * k, .35 + Math.sin(k * 3.14) * 1.3 + (k === 1 ? Math.sin(View.t * 4 + d.x) * .06 : 0), d.oz + (d.z - d.oz) * k, View.t * 3 + d.x, d.n > 20 ? 1.5 : 1); }
    for (const l of G.flyers) {
      const k = l.t, arrow = l.type === 'arrow', y = l.y + ((l.to.y ?? 1) - l.y) * k + (arrow ? .25 : l.type === 'ball' ? 3 : 1) * Math.sin(k * 3.14), x = l.x + (l.to.x - l.x) * k, z = l.z + (l.to.z - l.z) * k;
      if (l.type === 'coin') { coin(x, y, z, k * 8); continue; } at(x, y, z, Math.atan2(l.to.x - l.x, l.to.z - l.z)); if (arrow) { part('box', 0, 0, 0, .09, .09, 1, K.cut, .3); part('cone', 0, 0, .55, .2, .3, .2, K.steel, .3, 1.5708); part('box', 0, 0, -.45, .22, .05, .22, K.red, .3); } else part('sph', 0, 0, 0, .55, .55, .55, K.black);
    }
    drawParts(dt); if (!(G.player.out > 0)) drawGuide(G.player);
  }
  function overlay(c, W, H, dt) {
    const { font, text, box } = ink(c, W, H), bar = (x, y, w, r, col) => { box(x - w / 2, y, w, 8, 4, '#1c3350'); box(x - w / 2 + 1.5, y + 1.5, (w - 3) * clamp(r, 0, 1), 5, 2.5, col); };
    for (const p of KING.openPads()) { const [x, y] = GLR.project(p.x, .1, p.z); if (x < -80 || x > W + 80 || y < -50 || y > H + 50) continue; font(25); c.fillStyle = '#fff'; c.fillText(p.icon, x, y - 9); text('$' + (p.cost - (G.paid[p.id] || 0)), x, y + 15, 17, '#c9ff9a'); text(p.name, x, y + 38, 13); }
    for (const g of G.gates) { const [x, y] = GLR.project(g.x, 2.6, g.z); if (g.hp <= 0) text('こわれた!', x, y, 15, '#ffb0a8'); else if (g.hp < KING.gateMax()) bar(x, y, 56, g.hp / KING.gateMax(), g.hp < KING.gateMax() * .35 ? '#ff5147' : '#7fdc6a'); }
    for (const f of G.foes) if (f !== G.boss && f.hp < f.max) { const [x, y] = GLR.project(f.x, 2.3 * C.foe[f.kind].size, f.z); bar(x, y, f.kind === 'big' ? 48 : 34, f.hp / f.max, '#ff5147'); }
    const p = G.player; if (p.out > 0) { const [x, y] = GLR.project(p.x, 2.6, p.z); text('ひとやすみ…', x, y, 16, '#ffe08a'); } else if (p.hp < C.king.hp - 1) { const [x, y] = GLR.project(p.x, 2.9, p.z); bar(x, y, 54, p.hp / C.king.hp, p.hp < 35 ? '#ff5147' : '#59c8ff'); }
    if (!G.won && !G.fighting && G.restT < 4.2) text(`つぎまで あと ${Math.max(1, Math.ceil(G.restT))}`, W / 2, View.top + 66, 16);
    // 画面の外から敵が来ている門を、はしの印で教える
    for (const g of G.gates) { const n = G.foes.filter(f => C.lanes[f.lane] === g.x && f.z > -17 && !(f.rise > 0)).length; if (!n) continue; const [x] = GLR.project(g.x, 1, g.z); if (x > 10 && x < W - 10) continue; const l = x <= 10, k = l ? 26 : W - 26, y = H * .4; box(k - 20, y - 20, 40, 40, 20, g.hp < KING.gateMax() * .5 ? '#e2483d' : '#1c3350d9'); text(l ? '◀' : '▶', k, y - 5, 14); text('' + n, k, y + 10, 13, '#ffd34d'); }
    drawTexts(c, text, dt);
    if (G.boss) { const w = Math.min(320, W - 60), x = W / 2 - w / 2, y = View.top + 138; text(KING.stage().boss, W / 2, y - 14, 17); box(x, y, w, 16, 8, '#0d1c30'); box(x + 3, y + 3, (w - 6) * Math.max(0, G.boss.hp) / G.boss.max, 10, 5, '#ff5147'); }
  }
  function frame(ctx, W, H, dt) {
    View.t += dt; const f = View.cam, p = G.player, k = Math.min(1, dt * 6), S = KING.stage(); f.x += (p.x * .92 - f.x) * k; f.z += (p.z - 3 - f.z) * k; View.shake = Math.max(0, View.shake - dt * 2.5);
    for (const i in View.pop) View.pop[i] = Math.max(0, View.pop[i] - dt * 2.5);
    const asp = W / H, fov = .7, tan = Math.tan(fov / 2), dst = clamp(8 / (tan * asp), 27, 46); View.hw = dst * tan * asp * 1.35;
    const s = View.calm ? 0 : View.shake * .35, foc = { x: f.x + Math.sin(View.t * 61) * s, y: 0, z: f.z + Math.cos(View.t * 53) * s }; GLR.camera(foc, dst, fov); world(dt);
    GLR.render(foc, { R: S.night ? 11 : .01, storm: 0, time: View.t, night: S.night ? .85 : 1, tint: S.tint, fog: S.fog, lava: 0, lake: [0, 0, 0, 0], land: [1, S.shore ?? -99] }); overlay(ctx, W, H, dt);
  }
  return { frame };
})();
