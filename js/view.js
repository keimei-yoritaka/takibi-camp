// 見た目:3Dモデルの組み立て、エフェクト、ラベル
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const K = {
  bark: hex('#7a5236'), wood: hex('#b9824f'), cut: hex('#e8c08a'), pine: hex('#2f7d67'), pine2: hex('#3c9478'), snow: hex('#f6faff'),
  stone: hex('#7f8896'), dark: hex('#3b3f4c'), iron: hex('#565d6c'), skin: hex('#ffd0a8'), red: hex('#e2483d'), fur: hex('#fff3e2'), pants: hex('#38507a'),
  boot: hex('#5a3a28'), raw: hex('#f0686c'), fat: hex('#ffd9d6'), cooked: hex('#a3562a'), glaze: hex('#c97a35'), cash: hex('#54b863'), cash2: hex('#dff5d2'),
  deer: hex('#b67c4c'), belly: hex('#f0dcc0'), antler: hex('#ead9bd'), bear: hex('#f4f1ea'), bear2: hex('#d9d3c8'), ice: hex('#9fdcff'),
  fire: hex('#ff7a1c'), fire2: hex('#ffc936'), white: [1, 1, 1], orange: hex('#ff9d2e'), black: hex('#22242c'), blue: hex('#2f7fd6'), fish: hex('#5b9fd8'), rock: hex('#6d6470'), rock2: hex('#8b8290'), ore: hex('#ff9a3d'), steel: hex('#cfd8e6'), pool: hex('#5fd6cf'), yeti: hex('#e9f2ff'), yeti2: hex('#8fb2dc'), magma: hex('#4a3a40'), fish2: hex('#dff0fb'), broth: hex('#f0a04a'), deep: hex('#123a5e'), wolf: hex('#7d8799'), wolf2: hex('#dfe4ec'), green: hex('#4c9a5b'), violet: hex('#8a63c9'),
};
const COATS = ['#4f8fd0', '#d98a3a', '#7b6bc4', '#4fa58c', '#c75b7a', '#8c8f5a'].map(hex);
const View = { t: 0, parts: [], texts: [], flakes: [], cam: { x: 0, y: 0, z: 3 }, shake: 0, storm: 0, top: 0, pop: {} };
const { at, part } = GLR;

function burst(x, y, z, col, n, sp = 3, size = 0.16, e = 0, up = 3) {
  for (let i = 0; i < n && View.parts.length < 350; i++) {
    const a = rand(0, 6.28), s = rand(0.3, 1) * sp;
    View.parts.push({ x, y, z, vx: Math.cos(a) * s, vy: rand(0.5, 1) * up, vz: Math.sin(a) * s, life: 1, k: rand(1.2, 2.2), col, size: size * rand(0.6, 1.3), e, g: e ? 1 : 9 });
  }
}
function floatText(text, x, y, z, color, size = 20) { View.texts.push({ text, x, y, z, color, size, t: 0 }); }

/* ---- モデル ---- */
function item(type, x, y, z, ry = 0, s = 1) { // 現在の at() からの相対位置
  if (type === 'log') { part('cyl', x, y, z, .24 * s, .8 * s, .24 * s, K.wood, 0, 0, ry, 1.5708); part('cyl', x, y, z, .17 * s, .82 * s, .17 * s, K.cut, .1, 0, ry, 1.5708); }
  else if (type === 'cash') { part('box', x, y, z, .58 * s, .12 * s, .34 * s, K.cash, .15, 0, ry); part('box', x, y, z, .16 * s, .13 * s, .35 * s, K.cash2, .2, 0, ry); }
  else if (type === 'fish') { part('sph', x, y, z, .74 * s, .24 * s, .34 * s, K.fish, .1, 0, ry); part('sph', x, y - .03 * s, z, .62 * s, .22 * s, .28 * s, K.fish2, .1, 0, ry); part('cone', x - Math.cos(ry) * .42 * s, y, z + Math.sin(ry) * .42 * s, .34 * s, .3 * s, .08 * s, K.fish, .1, 0, ry, -1.5708); }
  else if (type === 'ore') { part('sph', x, y, z, .56 * s, .34 * s, .46 * s, K.rock, .08, 0, ry); part('box', x + .08 * s, y + .06 * s, z, .2 * s, .24 * s, .2 * s, K.ore, .7, .6, ry); part('box', x - .12 * s, y + .04 * s, z + .1 * s, .14 * s, .18 * s, .14 * s, K.ore, .7, .3, ry); }
  else if (type === 'tool') { part('cyl', x, y, z, .1 * s, .72 * s, .1 * s, K.bark, .1, 0, ry, 1.5708); part('box', x + Math.cos(ry) * .28 * s, y, z - Math.sin(ry) * .28 * s, .22 * s, .22 * s, .46 * s, K.steel, .2, 0, ry); }
  else if (type === 'soup') { part('cyl', x, y, z, .56 * s, .22 * s, .56 * s, K.bark, .05); part('cyl', x, y + .1 * s, z, .46 * s, .06 * s, .46 * s, K.broth, .3); part('box', x + .08 * s, y + .13 * s, z, .14 * s, .05 * s, .12 * s, K.fish2, .3); }
  else if (type === 'arrow') part('box', x, y, z, .1, .1, .9, K.wood, .2, 0, ry);
  else {
    const c = type === 'raw' ? K.raw : K.cooked;
    part('sph', x, y, z, .56 * s, .26 * s, .4 * s, c, .08, 0, ry); part('sph', x, y + .04 * s, z, .36 * s, .24 * s, .24 * s, type === 'raw' ? K.fat : K.glaze, .12, 0, ry);
    part('cyl', x, y, z, .1 * s, .78 * s, .1 * s, K.fur, .1, 0, ry, 1.5708);
  }
}
function person(e, o) {
  const trim = o.trim || K.fur, run = e.moving ? 1 : 0, ph = e.walk * 3.2, sw = Math.sin(ph) * .8 * run, bob = Math.abs(Math.sin(ph)) * .08 * run + Math.sin(View.t * 3 + e.x) * .012;
  at(e.x, bob + (o.y || 0), e.z, e.dir, o.s || 1);
  part('box', -.17, .46, 0, .24, .46, .28, o.pants, 0, sw, 0, 0, -.2); part('box', .17, .46, 0, .24, .46, .28, o.pants, 0, -sw, 0, 0, -.2);
  part('box', -.17, .46, 0, .27, .16, .38, K.boot, 0, sw, 0, 0, -.38); part('box', .17, .46, 0, .27, .16, .38, K.boot, 0, -sw, 0, 0, -.38);
  part('cyl', 0, .8, 0, .74, .66, .58, o.coat); part('cyl', 0, .52, 0, .8, .12, .64, trim);
  part('sph', 0, 1.14, 0, .7, .26, .6, trim);
  part('sph', 0, 1.42, 0, .62, .6, .58, o.skin); part('sph', 0, 1.5, -.05, .7, .62, .62, o.coat);
  part('cyl', 0, 1.6, 0, .72, .14, .66, trim, 0, -.15); part('sph', 0, 1.86, -.06, .2, .2, .2, trim);
  part('sph', -.12, 1.4, .27, .08, .11, .05, K.black); part('sph', .12, 1.4, .27, .08, .11, .05, K.black); part('sph', 0, 1.33, .3, .09, .08, .08, o.nose || o.skin);
  const hold = o.hold ? -1.2 : 0, atk = e.swing > 0 ? -2.6 * Math.sin(e.swing * 3.14) : 0;
  part('box', -.44, 1.02, 0, .2, .52, .24, o.coat, 0, hold || -sw, 0, -.15, -.2); part('sph', -.44, 1.02, 0, .22, .2, .22, trim, 0, hold || -sw, 0, -.15, -.48);
  const ra = atk || hold || sw;
  part('box', .44, 1.02, 0, .2, .52, .24, o.coat, 0, ra, 0, .15, -.2); part('sph', .44, 1.02, 0, .22, .2, .22, trim, 0, ra, 0, .15, -.48);
  if (o.tool && !o.hold) { // 手の先に斧
    const a = ra + 1.3, hy = 1.02 - Math.cos(ra) * .48, hz = -Math.sin(ra) * .48, L = o.big ? 1.25 : 1;
    part('cyl', .5, hy, hz, .08, .9 * L, .08, K.bark, 0, a, 0, 0, .3);
    part('box', .5, hy, hz, .1, .3 * L, .42 * L, o.blade, .1, a, 0, 0, .68 * L);
  }
}
function backpack(p, base = .75) { // 種類ごとに列を分けて背中に積む
  const cols = Object.keys(p.bag).filter(k => p.bag[k] > 0);
  cols.forEach((k, c) => {
    const n = Math.min(p.bag[k], 35), z = -.5 - c * .46, h = Math.min(k === 'log' ? .23 : .25, 4.2 / n), lean = (p.moving ? .006 : .001);
    for (let i = 0; i < n; i++) item(k, Math.sin(View.t * 5 + i * .25) * i * .003, base + i * h, z - i * i * lean * .35, 0, .92);
  });
}
function tree(t) {
  const wob = t.shake > 0 ? Math.sin(t.shake * 50) * t.shake * .25 : 0;
  if (t.dead) {
    at(t.x, 0, t.z); part('cyl', 0, .16, 0, .52, .32, .52, K.bark); part('cyl', 0, .33, 0, .44, .03, .44, K.cut);
    if (t.fall > .7) return;
    at(t.x, .2, t.z, t.ry, t.s * (1 - Math.max(0, t.fall - .45) * 4), Math.min(1.5, t.fall * t.fall * 6));
  } else at(t.x, 0, t.z, t.ry, t.s * (.2 + .8 * t.grow), wob);
  part('cyl', 0, .5, 0, .42, 1, .42, K.bark);
  part('cone', 0, 1.35, 0, 2.1, 1.5, 2.1, K.pine); part('cone', 0, 2.15, 0, 1.65, 1.35, 1.65, K.pine2); part('cone', 0, 2.95, 0, 1.15, 1.2, 1.15, K.pine);
  for (const [y, w, h, f] of [[1.35, 2.1, 1.5, .84], [2.15, 1.65, 1.35, .82], [2.95, 1.15, 1.2, .75]]) part('cone', 0, y + h / 2 - h * f / 2 + .05, 0, w * f * 1.04, h * f, w * f * 1.04, K.snow, 0, 0, .3);
}
function deer(d) {
  if (d.dead) return;
  const sw = d.moving ? Math.sin(d.walk * 5) * .6 : 0, c = d.hit > 0 ? K.white : K.deer, e = d.hit > 0 ? .8 : 0;
  at(d.x, d.moving ? Math.abs(Math.sin(d.walk * 5)) * .08 : 0, d.z, d.dir, 1.05);
  for (const [x, z, s] of [[-.18, .35, 1], [.18, .35, -1], [-.18, -.35, -1], [.18, -.35, 1]]) part('box', x, .62, z, .13, .62, .13, c, e, sw * s, 0, 0, -.3);
  part('sph', 0, .82, 0, .62, .6, 1.15, c, e); part('sph', 0, .72, 0, .5, .5, .9, K.belly); part('sph', 0, .95, -.58, .2, .22, .2, K.snow);
  part('cyl', 0, 1.1, .48, .26, .6, .28, c, e, .5); part('sph', 0, 1.42, .66, .36, .36, .52, c, e); part('sph', 0, 1.36, .9, .17, .15, .14, K.black);
  for (const s of [-1, 1]) {
    part('sph', s * .15, 1.48, .76, .07, .09, .07, K.black); part('sph', s * .25, 1.56, .52, .22, .12, .1, c, e);
    part('cyl', s * .14, 1.55, .55, .06, .6, .06, K.antler, 0, -.2, 0, -s * .5, .3); part('cyl', s * .3, 1.85, .5, .05, .34, .05, K.antler, 0, .7, 0, s * .2, .15);
  }
}
function bear(b, size = 1.25) {
  if (b.dead) return;
  const sw = b.moving ? Math.sin(b.walk * 2.6) * .6 : 0, c = b.hit > 0 ? K.red : K.bear, e = b.hit > 0 ? .5 : .06, up = b.swing || 0;
  at(b.x, 0, b.z, b.dir, size, -up * .35);
  for (const [x, z, s] of [[-.36, .5, 1], [.36, .5, -1], [-.36, -.5, -1], [.36, -.5, 1]]) { part('cyl', x, .58, z, .38, .62, .4, c, e, sw * s - (z > 0 ? up : 0), 0, 0, -.28); }
  part('sph', 0, .98, -.1, 1.2, 1.1, 1.75, c, e); part('sph', 0, 1.05, .6, .95, .9, .85, c, e);
  part('sph', 0, 1.25, 1.02, .74, .68, .68, c, e); part('sph', 0, 1.14, 1.34, .36, .3, .38, K.bear2); part('sph', 0, 1.2, 1.5, .16, .13, .12, K.black);
  for (const s of [-1, 1]) { part('sph', s * .27, 1.56, .92, .22, .22, .14, K.bear2); part('sph', s * .17, 1.34, 1.31, .08, .1, .07, b.raid ? K.red : K.black, b.raid ? 1 : 0); }
}
function furnace() {
  const lv = fireLv(), s = 1 + lv * .22, f = clamp(G.fuel / (CFG.fire.max[lv] * .5), 0, 1);
  at(0, 0, 0, 0, s);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; part('sph', Math.cos(a) * 1.12, .16, Math.sin(a) * 1.12, .56, .46, .5, K.stone, 0, 0, a); }
  part('cyl', 0, .06, 0, 2.1, .12, 2.1, K.dark, lit() ? .1 : 0);
  for (let i = 0; i < 5; i++) part('cyl', 0, .3, 0, .22, 1.7, .22, K.bark, 0, 1.15, i * 1.257);
  if (lv) for (const x of [-1, 1]) { part('cyl', x * 1.35, 1.1, 0, .16, 2.2, .16, K.iron); if (lv < 2) part('sph', x * 1.35, 2.25, 0, .24, .24, .24, K.orange, .5); }
  if (lv === 1) part('cyl', 0, 2.2, 0, .1, 2.7, .1, K.iron, 0, 0, 0, 1.5708);
  if (lv === 2) for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785; part('cyl', Math.cos(a) * 1.35, 1.3, Math.sin(a) * 1.35, .2, 2.6, .2, K.iron); part('cone', Math.cos(a) * 1.35, 2.75, Math.sin(a) * 1.35, .4, .5, .4, K.fire2, .9); }
  if (lit()) {
    const h = .55 + f * .85, t = View.t;
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + t * .7, w = 1 + Math.sin(t * 11 + i * 2) * .18;
      part('cone', Math.cos(a) * .42, .25 + .55 * h * w, Math.sin(a) * .42, .62, 1.25 * h * w, .62, K.fire, 1, Math.sin(t * 6 + i) * .1);
    }
    part('cone', 0, .3 + .9 * h, 0, .9, 1.9 * h * (1 + Math.sin(t * 13) * .1), .9, K.fire2, 1);
    part('cone', 0, .3 + .55 * h, 0, .5, 1.2 * h, .5, K.white, 1);
    if (Math.random() < .3 + f * .3) View.parts.push({ x: rand(-.4, .4), y: 1.4 * s, z: rand(-.4, .4), vx: rand(-.5, .5), vy: rand(2, 4), vz: rand(-.5, .5), life: 1, k: .8, col: Math.random() < .5 ? K.fire2 : K.fire, size: rand(.06, .14), e: 1, g: -.5 });
  }
}
function grill(g) {
  if (g.in === 'fish') return pot(g);
  if (g.in === 'ore') return forge(g);
  const pop = View.pop[g.id] || 0; at(g.x, 0, g.z, 0, 1 + pop * .3);
  for (const [x, z] of [[-.6, -.4], [.6, -.4], [-.6, .4], [.6, .4]]) part('cyl', x, .3, z, .13, .6, .13, K.iron);
  part('box', 0, .62, 0, 1.6, .3, 1.15, K.dark); const hot = lit() && g.raw > 0;
  part('box', 0, .78, 0, 1.45, .04, 1, hot ? K.fire : K.iron, hot ? .9 : 0);
  for (let k = -3; k <= 3; k++) part('box', k * .2, .83, 0, .05, .05, 1.1, K.stone);
  for (let k = 0; k < Math.min(6, g.raw); k++) item('raw', -.45 + (k % 3) * .45, .95, k < 3 ? -.25 : .25, .3, .8);
  if (hot && Math.random() < .12) View.parts.push({ x: g.x + rand(-.5, .5), y: 1.1, z: g.z, vx: 0, vy: 1.2, vz: 0, life: 1, k: .9, col: K.snow, size: .18, e: .5, g: -.3 });
  part('box', 1.25, .32, 0, .75, .64, 1, K.wood); part('box', 1.25, .66, 0, .85, .06, 1.1, K.cut); // 焼き上がり台
  for (let k = 0; k < Math.min(12, g.cooked); k++) item('cooked', 1.25, .8 + (k >> 1) * .24, k % 2 ? .24 : -.24, .1, .85);
}
function counter() {
  at(COUNTER.x, 0, COUNTER.z);
  part('box', 0, .45, 0, 2.5, .9, 1, K.wood); part('box', 0, .93, 0, 2.7, .12, 1.2, K.cut);
  for (let k = -2; k <= 2; k++) part('box', k * .5, .45, .51, .05, .8, .03, K.bark);
  for (const x of [-1.25, 1.25]) part('cyl', x, 1.5, -.7, .12, 3, .12, K.bark);
  for (let k = 0; k < 6; k++) part('box', -1.25 + k * .5, 2.95, -.75, .5, .1, 1.1, k % 2 ? K.fur : K.red, 0, .35);
  const other = stage().stations[1].out;
  if (G.stage) for (let k = 0; k < 8; k++) { if (k < G.stock.cooked) item('cooked', -.95 + (k % 2) * .5, 1.12 + (k >> 1) * .24, 0, 1.2, .85); if (k < G.stock[other]) item(other, .4 + (k % 2) * .55, 1.12 + (k >> 1) * .24, 0, 0, .9); }
  else for (let k = 0; k < Math.min(16, G.stock.cooked); k++) item('cooked', -.85 + (k % 4) * .57, 1.12 + (k >> 2) * .24, 0, 1.2, .85);
  at(CASH.x, 0, CASH.z); part('box', 0, .05, 0, 1.5, .1, 1.3, K.bark);
  const n = Math.min(72, Math.ceil(G.cash / 5));
  for (let k = 0; k < n; k++) item('cash', -.33 + (k % 2) * .66, .17 + (k / 6 | 0) * .13, -.4 + ((k >> 1) % 3) * .4);
}
function pot(g) {
  const p = View.pop[g.id] || 0, hot = lit() && g.raw > 0; at(g.x, 0, g.z, 0, 1 + p * .3);
  for (let i = 0; i < 6; i++) { const a = i * 1.047; part('sph', Math.cos(a) * .62, .14, Math.sin(a) * .62, .36, .3, .34, K.stone); }
  if (hot) for (let i = 0; i < 4; i++) part('cone', Math.cos(i * 1.6) * .3, .3, Math.sin(i * 1.6) * .3, .3, .5 + Math.sin(View.t * 12 + i) * .12, .3, K.fire, 1);
  part('sph', 0, .82, 0, 1.45, 1.1, 1.45, K.dark); part('cyl', 0, 1.2, 0, 1.36, .14, 1.36, K.iron); part('cyl', 0, 1.24, 0, 1.16, .1, 1.16, K.broth, hot ? .35 : .1);
  for (let k = 0; k < Math.min(4, g.raw); k++) item('fish', Math.cos(k * 1.57 + View.t) * .3, 1.33, Math.sin(k * 1.57 + View.t) * .3, k * 1.57 + View.t, .6);
  if (hot && Math.random() < .15) View.parts.push({ x: g.x + rand(-.4, .4), y: 1.5, z: g.z, vx: 0, vy: 1.3, vz: 0, life: 1, k: .8, col: K.snow, size: .22, e: .5, g: -.3 });
  at(g.x, 0, g.z); part('box', 1.35, .32, 0, .75, .64, 1, K.wood); part('box', 1.35, .66, 0, .85, .06, 1.1, K.cut);
  for (let k = 0; k < Math.min(12, g.cooked); k++) item('soup', 1.35, .82 + (k >> 1) * .24, k % 2 ? .26 : -.26, 0, .85);
}
function forge(g) {
  const hot = lit() && g.raw > 0, e = hot ? .8 + Math.sin(View.t * 9) * .15 : 0; at(g.x, 0, g.z, 0, 1 + (View.pop[g.id] || 0) * .3);
  part('box', -.35, .65, -.25, 1.2, 1.3, 1, K.rock); part('box', -.35, 1.4, -.25, 1, .3, .8, K.rock2); part('cyl', -.35, 1.95, -.3, .44, 1, .44, K.rock); // 炉
  part('box', -.35, .55, .27, .66, .56, .06, hot ? K.fire2 : K.black, e);
  part('box', .5, .25, .35, .34, .5, .3, K.dark); part('box', .5, .58, .35, .74, .2, .36, K.iron); // 金床
  if (hot) { part('box', .5, .71, .35, .4, .07, .14, K.fire, 1); if (Math.random() < .2) burst(g.x + .5, .8, g.z + .35, K.fire2, 3, 1.4, .08, 1, 2.5); }
  for (let k = 0; k < Math.min(5, g.raw); k++) item('ore', -.95 + (k % 2) * .4, .2 + (k >> 1) * .26, .62, k, .8);
  part('box', 1.35, .32, 0, .75, .64, 1, K.wood); part('box', 1.35, .66, 0, .85, .06, 1.1, K.cut);
  for (let k = 0; k < Math.min(12, g.cooked); k++) item('tool', 1.35, .82 + (k >> 1) * .22, k % 2 ? .25 : -.25, 0, .9);
}
function oreNode(h) {
  const j = h.shake > 0 ? Math.sin(h.shake * 50) * .06 : 0; at(h.x + j, 0, h.z, h.x * 3);
  if (h.dead) { for (let i = 0; i < 4; i++) part('sph', Math.cos(i * 1.7) * .45, .1, Math.sin(i * 1.7) * .4, .4, .26, .36, K.rock); return; }
  at(h.x + j, 0, h.z, h.x * 3, .3 + .7 * h.grow);
  part('sph', 0, .5, 0, 1.7, 1.5, 1.5, K.rock); part('sph', .55, .3, .3, .9, .8, .9, K.rock2); part('sph', -.5, .25, .4, .8, .7, .8, K.rock); part('sph', -.1, 1.12, -.1, .9, .35, .8, K.snow);
  for (const [x, y, z, a] of [[.35, 1, .5, .4], [-.45, .8, .6, -.5], [.75, .75, .1, .9], [-.75, .7, -.1, -.8], [.05, .65, .82, .1]]) part('cone', x, y, z, .26, .6, .26, K.ore, .65, .5, 0, -a);
}
function spring(s) {
  at(s.x, 0, s.z); part('cyl', 0, .02, 0, s.r * 2, .06, s.r * 2, hex('#a08c84'), .1); part('cyl', 0, .05, 0, s.r * 1.62, .06, s.r * 1.62, K.pool, .45 + Math.sin(View.t * 2) * .05);
  for (let i = 0; i < 11; i++) { const a = i * .571; part('sph', Math.cos(a) * s.r * .92, .14, Math.sin(a) * s.r * .92, .62, .42, .55, i % 3 ? K.rock2 : K.rock); }
  if (Math.random() < .25) View.parts.push({ x: s.x + rand(-1.5, 1.5), y: .3, z: s.z + rand(-1.5, 1.5), vx: .2, vy: 1.1, vz: 0, life: 1, k: .55, col: K.snow, size: .24, e: .6, g: -.2 });
}
function volcano() {
  at(0, 0, -47); part('cone', 0, 9, 0, 40, 20, 26, K.magma); part('cone', 0, 15.6, 0, 15, 7.6, 9.8, K.snow); part('cyl', 0, 17.6, 0, 6, 2.4, 4.4, K.magma); part('cyl', 0, 18.9, 0, 4.8, .3, 3.4, K.fire, 1);
  for (const [x, a] of [[-3, .35], [2.6, -.3]]) part('box', x, 11, 7.4, .9, 11, .5, K.fire, .9, -.55, 0, a);
}
function yeti(b) {
  if (b.dead) return;
  const sw = b.moving ? Math.sin(b.walk * 2.6) * .6 : 0, c = b.hit > 0 ? K.red : K.yeti, e = b.hit > 0 ? .5 : .06, th = (b.swing || 0) * -2.6;
  at(b.x, 0, b.z, b.dir, 1.25);
  for (const s of [-1, 1]) { part('cyl', s * .3, .55, 0, .42, .6, .46, c, e, sw * s, 0, 0, -.24); part('cyl', s * .72, 1.55, .05, .36, 1.05, .38, c, e, s > 0 && th ? th : -sw * s, 0, s * .18, -.42); part('sph', s * .72, 1.55, .05, .42, .36, .42, K.yeti2, 0, s > 0 && th ? th : -sw * s, 0, s * .18, -1); }
  part('sph', 0, 1.25, 0, 1.4, 1.5, 1.1, c, e); part('sph', 0, 1.15, .28, .9, 1, .7, K.yeti2); part('sph', 0, 2.05, .12, .92, .85, .82, c, e); part('sph', 0, 2, .42, .62, .5, .36, K.yeti2);
  for (const s of [-1, 1]) { part('cone', s * .42, 2.42, .05, .18, .5, .18, K.antler, 0, 0, 0, -s * .6); part('sph', s * .15, 2.1, .6, .1, .12, .06, K.black); part('cone', s * .12, 1.83, .6, .08, .16, .06, K.white, .3, 3.1416); }
}
function golem(b) {
  if (b.dead) return;
  const C = CFG.golem, rage = b.hp < C.hp / 2, sw = b.moving ? Math.sin(b.walk * 1.8) * .45 : 0, c = b.hit > 0 ? K.white : K.magma, e = b.hit > 0 ? .5 : 0, g = (rage ? .95 : .75) + Math.sin(View.t * 5) * .05, up = b.slam > 0 ? -2.7 : -(b.swing || 0) * 2.4;
  slamRing(b, C); at(b.x, b.moving ? Math.abs(sw) * .2 : 0, b.z, b.dir, 1.9);
  for (const s of [-1, 1]) {
    part('box', s * .42, .75, 0, .52, .75, .6, c, e, sw * s, 0, 0, -.35); part('sph', s * .42, .75, .05, .36, .24, .72, K.fire, g, sw * s, 0, 0, -.05);
    part('box', s * 1.05, 2, 0, .5, 1, .56, c, e, up || -sw * s, 0, s * .12, -.4); part('sph', s * 1.05, 2, 0, .86, .8, .86, c, e, up || -sw * s, 0, s * .12, -1.15); part('sph', s * 1.05, 2, 0, .56, .26, .6, K.fire, g, up || -sw * s, 0, s * .12, -.8);
    part('sph', s * .98, 2.15, 0, .8, .7, .8, c, e); part('sph', s * .16, 2.5, .44, .16, .12, .1, K.fire2, 1);
  }
  part('box', 0, 1.62, 0, 1.5, 1.35, 1, c, e); part('box', 0, 1.62, .5, .16, 1.1, .06, K.fire, g, 0, 0, .35); part('box', .22, 1.7, .5, .12, .8, .06, K.fire2, g, 0, 0, -.7); part('box', -.32, 1.5, .5, .1, .7, .06, K.fire, g, 0, 0, -.5);
  part('box', 0, 2.5, .1, .76, .56, .66, c, e); part('cone', 0, 3, 0, .6, .7 + Math.sin(View.t * 11) * .12, .6, K.fire, 1); part('cone', 0, 2.95, 0, .34, .5, .34, K.fire2, 1);
}
function slamRing(b, C) { // 叩きつけの予告
  if (!(b.slam > 0)) return; const k = 1 - b.slam / C.slamWait; at(b.x, 0, b.z);
  part('cyl', 0, .05, 0, C.slamR * 2, .06, C.slamR * 2, hex('#ff8a80'), .7); part('cyl', 0, .07, 0, C.slamR * 2 * k, .06, C.slamR * 2 * k, K.red, .9);
}
function hazard(h) {
  const k = 1 - h.t / h.delay, rock = h.type === 'rock'; at(h.x, 0, h.z);
  part('cyl', 0, .09, 0, h.r * 2, .05, h.r * 2, rock ? hex('#ff8a80') : hex('#a8d4ff'), .8); part('cyl', 0, .11, 0, h.r * 2 * k, .05, h.r * 2 * k, rock ? K.red : K.blue, .95);
  const f = h.from; // 投げた物は弧を描き、噴火の岩は真上から落ちる
  if (f) at(f.x + (h.x - f.x) * k, 2.6 * (1 - k) + Math.sin(k * 3.14) * 3.5 + .3, f.z + (h.z - f.z) * k, k * 9, 1, k * 7); else at(h.x, (1 - k) * (1 - k * .3) * 20 + .4, h.z - (1 - k) * 5, k * 9, 1, k * 7);
  if (rock) { part('sph', 0, 0, 0, 1.2, 1.1, 1.1, K.magma); part('box', .1, .1, .1, .8, .5, .8, K.fire, .95); } else part('sph', 0, 0, 0, .75, .75, .75, K.snow, .3);
}
function hole(h) {
  if (h.type === 'ore') return oreNode(h);
  const j = h.shake > 0 ? h.shake * .4 : 0; at(h.x, 0, h.z);
  part('cyl', 0, .03, 0, 1.75, .08, 1.75, K.snow, .1); part('cyl', 0, .05, 0, 1.35 + j, .08, 1.35 + j, h.dead ? K.ice : K.deep, .15);
  if (!h.dead) for (let i = 0; i < 2; i++) { const a = View.t * (1 + i * .3) + i * 3 + h.x; part('sph', Math.cos(a) * .32, .09, Math.sin(a) * .32, .16, .05, .46, K.fish, .1, 0, -a); }
}
function wolf(b) {
  if (b.dead) return;
  const sw = b.moving ? Math.sin(b.walk * 3.4) * .8 : 0, c = b.hit > 0 ? K.white : K.wolf, e = b.hit > 0 ? .8 : .05, up = b.swing || 0;
  at(b.x, b.moving ? Math.abs(Math.sin(b.walk * 3.4)) * .1 : 0, b.z, b.dir, 1.05, -up * .4);
  for (const [x, z, s] of [[-.2, .42, 1], [.2, .42, -1], [-.2, -.42, -1], [.2, -.42, 1]]) part('box', x, .56, z, .16, .58, .17, c, e, sw * s, 0, 0, -.28);
  part('sph', 0, .78, 0, .62, .6, 1.3, c, e); part('sph', 0, .84, .36, .66, .68, .66, K.wolf2); part('cone', 0, .92, -.8, .24, .75, .24, c, e, -1.9);
  part('sph', 0, 1.12, .72, .48, .46, .5, c, e); part('box', 0, 1.02, 1.02, .2, .18, .36, K.wolf2); part('sph', 0, 1.09, 1.2, .1, .09, .09, K.black);
  for (const s of [-1, 1]) { part('cone', s * .15, 1.42, .64, .17, .3, .12, c, e); part('sph', s * .12, 1.2, .93, .08, .08, .06, K.fire2, 1); }
}
function boss(b) {
  if (b.dead) return;
  const C = CFG.boss;
  slamRing(b, C);
  bear({ ...b, raid: true, swing: b.slam > 0 ? 1.5 : b.swing }, 2.5);
  for (let i = 0; i < 5; i++) part('cone', 0, 1.62 - i * .05, .5 - i * .36, .3, .8 - i * .06, .3, K.ice, .45, -.35);
  for (const s of [-1, 1]) { part('cone', s * .5, 1.5, .1, .26, .7, .26, K.ice, .45, 0, 0, -s * .6); part('cone', s * .12, .95, 1.5, .08, .3, .08, K.white, .4, 3.1416); }
}
function belts() {
  const seen = new Set(), sp = CFG.belt.speed;
  for (const path of beltPaths()) for (let i = 1; i < path.length; i++) { // 2本が合流する部分は1回だけ描く
    const [ax, az] = path[i - 1], [bx, bz] = path[i], key = [ax, az, bx, bz].join(); if (seen.has(key)) continue; seen.add(key);
    const L = Math.hypot(bx - ax, bz - az), a = Math.atan2(bx - ax, bz - az); at(ax, 0, az, a);
    part('box', 0, .13, L / 2, .84, .2, L + .84, K.iron); part('box', 0, .24, L / 2, .66, .04, L + .66, K.dark);
    for (let d = View.t * sp % .55; d < L; d += .55) part('box', 0, .265, d, .62, .02, .1, K.orange, .3);
    for (let d = .4; d < L; d += 1.4) for (const s of [-1, 1]) part('cyl', s * .42, .13, d, .2, .08, .2, K.steel, .1, 0, 0, 1.5708);
  }
  for (const b of G.belts) { const q = beltPos(b.path, b.d); if (q) { at(q.x, .42, q.z, .6); item(b.type, 0, 0, 0, 0, .85); } }
}
function machine(m) { // 材料を送り出す機械。上に何が出るかを見せる
  const pop = View.pop[m.type === 'log' ? 'beltWood' : 'beltFood'] || 0, hum = Math.sin(View.t * 14) * .012; at(m.x, 0, m.z, 0, 1 + pop * .3);
  part('box', 0, .75 + hum, 0, 1.5, 1.5, 1.5, m.type === 'log' ? K.green : K.blue); part('box', 0, .12, 0, 1.7, .24, 1.7, K.iron); part('box', 0, 1.55 + hum, 0, 1.66, .16, 1.66, K.steel);
  part('box', .74, .5, 0, .1, .7, .84, K.black); for (let i = 0; i < 4; i++) part('box', -.05, .85, .78, .74, .15, .08, K.fire2, .3, 0, 0, View.t * 2 + i * .7854); part('cyl', -.05, .85, .8, .34, .12, .34, K.orange, .3, 1.5708);
  part('cyl', -.5, 2, -.45, .26, .9, .26, K.iron); item(m.type, .15, 2 + Math.sin(View.t * 3) * .08, .1, View.t, 1.25);
  if (Math.random() < .08) View.parts.push({ x: m.x - .5, y: 2.5, z: m.z - .45, vx: .2, vy: 1.2, vz: 0, life: 1, k: .8, col: K.snow, size: .2, e: .4, g: -.3 });
}
function hut(p) {
  at(HUT.x, 0, HUT.z, .35, 1 + p * .3);
  part('box', 0, .95, 0, 3, 1.9, 2.5, K.wood); for (let i = 0; i < 4; i++) part('box', 0, .3 + i * .45, 0, 3.08, .08, 2.58, K.bark);
  part('box', -.85, 2.35, 0, 2.15, .18, 3, K.red, 0, 0, 0, .65); part('box', .85, 2.35, 0, 2.15, .18, 3, K.red, 0, 0, 0, -.65);
  part('box', -.9, 2.46, 0, 1.9, .14, 2.8, K.snow, 0, 0, 0, .65); part('box', .9, 2.46, 0, 1.9, .14, 2.8, K.snow, 0, 0, 0, -.65);
  part('box', 0, 2.2, 0, 1.4, .8, 2.4, K.wood); part('box', -.5, .7, 1.28, .8, 1.35, .08, K.bark); part('box', .7, 1.1, 1.28, .7, .6, .08, K.fire2, .9);
}
function tower(w) {
  const p = View.pop[w.id] || 0; at(w.x, 0, w.z, 0, 1 + p * .3);
  for (const [x, z] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) part('cyl', x, 1.7, z, .18, 3.4, .18, K.bark);
  for (let i = 0; i < 3; i++) part('box', 0, .7 + i, .7, 1.5, .1, .1, K.wood, 0, 0, 0, i % 2 ? .5 : -.5);
  part('box', 0, 3.4, 0, 2, .16, 2, K.wood); for (const s of [-1, 1]) { part('box', s * .95, 3.75, 0, .1, .5, 2, K.cut); part('box', 0, 3.75, s * .95, 2, .5, .1, K.cut); }
  part('cyl', .8, 4.9, -.8, .08, 2.6, .08, K.bark); part('box', .4, 5.9, -.8, .8, .5, .05, K.red);
  person({ x: w.x, z: w.z, dir: 0, walk: 0, moving: false, swing: 0 }, { coat: K.violet, pants: K.pants, skin: K.skin, y: 3.48 });
}

function drawParts(dt) {
  for (const q of View.parts) {
    q.life -= dt * q.k; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vy -= q.g * dt; if (q.y < .05) { q.y = .05; q.vx *= .8; q.vz *= .8; }
    if (q.life > 0) { at(q.x, q.y, q.z, q.life * 4); part('box', 0, 0, 0, q.size * q.life + .02, q.size * q.life + .02, q.size * q.life + .02, q.col, q.e); }
  }
  View.parts = View.parts.filter(q => q.life > 0);
}
function drawGuide(p) {
  // 案内の矢印:目的地の上と、足もとの向き
  const g = View.guide;
  if (g && !(p.frozen > 0)) {
    const y = 2.9 + Math.sin(View.t * 6) * .25 + (g.o === FURNACE ? 1.2 : g.o === COUNTER ? .9 : 0) + (g.o.type === 'log' ? 1.6 : g.o === G.boss ? 3.4 : 0);
    at(g.x, y, g.z, View.t * 2); part('cone', 0, 0, 0, .8, .8, .8, K.fire2, .8, 3.1416); part('cyl', 0, .65, 0, .34, .6, .34, K.fire2, .8);
    if (dist(g, p) > 4) { const a = Math.atan2(g.x - p.x, g.z - p.z), r = 1.3 + Math.sin(View.t * 6) * .12; at(p.x + Math.sin(a) * r, .12, p.z + Math.cos(a) * r, a); part('cone', 0, 0, 0, .55, .6, .12, K.fire2, .8, 1.5708); }
  }
}

function drawWorld(dt) {
  const f = View.cam, near = (o, m = 0) => Math.abs(o.x - f.x) < View.hw + 3 + m && o.z - f.z < 14 + m && o.z - f.z > -24 - m;
  at(0, 0, 0); part('box', 0, -.05, 0, 160, .1, 160, K.white, -1);
  for (const t of G.trees) if (near(t)) tree(t);
  for (const d of G.deer) if (near(d)) deer(d);
  for (const h of G.holes) if (near(h)) hole(h);
  for (const b of G.bears) if (near(b, 3)) ({ bear, wolf, boss, yeti, golem })[b.kind](b);
  stage().springs.forEach(s => near(s, 2) && spring(s)); G.hazards.forEach(hazard);
  if (stage().lava && f.z < -8) volcano();
  furnace(); activeGrills().forEach(grill); counter();
  belts(); machines().forEach(machine);
  if (has('hut')) hut(View.pop.hut || 0);
  activeTowers().forEach(tower);
  for (const pad of openPads()) {
    const fill = (G.paid[pad.id] || 0) / pad.cost, can = G.money > 0 ? .5 + Math.sin(View.t * 4) * .2 : .2;
    at(pad.x, 0, pad.z); part('box', 0, .03, 0, 2.4, .06, 2.4, K.white, .5); part('box', 0, .05, 0, 2.16, .06, 2.16, hex('#3f6ea8'), can * .6);
    if (fill > 0) part('box', 0, .07, 1.08 - 1.08 * fill, 2.16, .06, 2.16 * fill, K.cash, .5);
  }
  const p = G.player;
  person(p, { coat: p.frozen > 0 ? K.ice : K.red, pants: K.pants, skin: p.frozen > 0 ? K.ice : K.skin, tool: true, blade: [K.stone, hex('#cfd8e6'), K.fire2][levelOf('axe1', 'axe2')], big: has('axe2') });
  backpack(p);
  if (p.frozen > 0) { at(p.x, 0, p.z, .4); for (let i = 0; i < 6; i++) part('box', Math.cos(i) * .5, .35, Math.sin(i) * .5, .5, .8 + i % 3 * .3, .5, K.ice, .3, .2, i); }
  for (const w of G.workers) {
    person(w, { coat: { lumber: K.green, hunter: K.orange, server: K.white, fisher: K.blue, miner: K.violet }[w.job], pants: K.pants, skin: K.skin, tool: w.job !== 'server', blade: K.stone, hold: w.job === 'server' && SELL.some(t => w.bag[t] > 0) });
    if (w.job === 'server') SELL.flatMap(t => Array(w.bag[t]).fill(t)).forEach((t, i) => item(t, 0, 1 + i * .2, .62, 0, .8)); else backpack(w);
  }
  for (const c of G.customers) {
    const k = 1 - c.warm; person(c, { coat: mix(COATS[c.look], K.ice, k * .55), pants: mix(K.pants, K.ice, k * .4), skin: mix(K.skin, K.ice, k * .7), hold: c.got > 0 });
    if (c.got) item(c.type, 0, 1, .6, 0, .9);
  }
  for (const d of G.drops) { const k = Math.min(1, d.t / .45); at(d.ox + (d.x - d.ox) * k, .2 + Math.sin(k * 3.14) * 1.2 + (k === 1 ? Math.sin(View.t * 4 + d.x) * .06 : 0), d.oz + (d.z - d.oz) * k); item(d.type, 0, 0, 0, d.x * 5); }
  for (const l of G.flyers) {
    const k = l.t, y1 = l.to.y ?? 1.4; at(l.x + (l.to.x - l.x) * k, l.y + (y1 - l.y) * k + (l.type === 'arrow' ? 0 : Math.sin(k * 3.14) * 1.1), l.z + (l.to.z - l.z) * k, l.type === 'arrow' ? Math.atan2(l.to.x - l.x, l.to.z - l.z) : l.spin + k * 5); item(l.type, 0, 0, 0);
  }
  drawParts(dt); drawGuide(p);
}

/* ---- 2Dオーバーレイ(ラベル・ゲージ・雪) ---- */
function ink(c, W, H) { // 文字と箱を描く道具
  c.clearRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const font = (s, w = 900) => { c.font = `${w} ${s}px "M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif`; };
  const text = (s, x, y, size, fill = '#fff', line = '#1c3350') => { font(size); c.strokeStyle = line; c.lineWidth = size / 4.5; c.strokeText(s, x, y); c.fillStyle = fill; c.fillText(s, x, y); };
  const box = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  return { font, text, box };
}
function drawTexts(c, text, dt) {
  for (const t of View.texts) { t.t += dt * 1.1; const [x, y] = GLR.project(t.x, t.y + t.t * 1.6, t.z); c.globalAlpha = clamp((1 - t.t) * 2.5, 0, 1); text(t.text, x, y, t.size * (t.t < .12 ? .6 + t.t * 5 : 1.1), t.color); }
  c.globalAlpha = 1; View.texts = View.texts.filter(t => t.t < 1);
}
function drawOverlay(c, W, H, dt) {
  const { font, text, box } = ink(c, W, H);
  for (const p of openPads()) {
    const [x, y] = GLR.project(p.x, .1, p.z); if (x < -80 || x > W + 80 || y < -50 || y > H + 50) continue;
    font(25); c.fillStyle = '#fff'; c.fillText(p.icon, x, y - 9);
    text('$' + (p.cost - (G.paid[p.id] || 0)), x, y + 15, 17, '#c9ff9a'); text(p.name, x, y + 38, 13);
  }
  for (const q of G.customers) if (!q.done && !q.moving && (q.front || G.stage && dist(q, G.player) < 8)) {
    const [x, y] = GLR.project(q.x, 2.5, q.z); box(x - 29, y - 17, 58, 32, 12, '#fff'); c.beginPath(); c.moveTo(x - 6, y + 14); c.lineTo(x + 6, y + 14); c.lineTo(x, y + 22); c.fill();
    font(17); c.fillStyle = '#24344d'; c.fillText(({ cooked: '🍖', soup: '🍲', tool: '🔨' })[q.type] + (q.want - q.got), x, y);
  }
  for (const b of G.bears) if (!b.dead && b !== G.boss && (b.hp < CFG[b.kind].hp || dist(b, G.player) < 7)) { const [x, y] = GLR.project(b.x, 3, b.z); box(x - 24, y, 48, 7, 4, '#1c3350'); box(x - 22.5, y + 1.5, 45 * Math.max(0, b.hp) / CFG[b.kind].hp, 4, 2, '#ff5147'); }
  for (const d of G.deer) if (!d.dead && d.hp < CFG.deer.hp) { const [x, y] = GLR.project(d.x, 2.5, d.z); box(x - 18, y, 36, 6, 3, '#1c3350'); box(x - 17, y + 1, 34 * Math.max(0, d.hp) / CFG.deer.hp, 4, 2, '#ffb02e'); }
  for (const g of activeGrills()) if (g.raw > 6) { const [x, y] = GLR.project(g.x, 1.2, g.z); text(FOOD[g.in][0] + ' ' + g.raw, x, y - 12, 13); }
  const p = G.player, cap = capacity();
  if (!p.frozen && p.hp < 99) { const [x, y] = GLR.project(p.x, 2.5, p.z); box(x - 26, y, 52, 9, 5, '#1c3350'); box(x - 24, y + 2, 48 * p.hp / 100, 5, 3, p.hp < 35 ? '#ff5147' : '#59c8ff'); }
  if (Object.keys(p.bag).some(k => p.bag[k] >= cap)) { const [x, y] = GLR.project(p.x, 2.9, p.z); text('いっぱい', x, y - 10, 16, '#ffd34d'); }
  if (!lit() && G.everLit) { const [x, y] = GLR.project(0, 2.4, 0); text('ひが きえた!', x, y, 18, '#ffb0a8'); }
  drawTexts(c, text, dt);
  if (G.boss) { const w = Math.min(320, W - 60), x = W / 2 - w / 2, y = View.top + 138; text(stage().boss.name, W / 2, y - 14, 17); box(x, y, w, 16, 8, '#0d1c30'); box(x + 3, y + 3, (w - 6) * Math.max(0, G.boss.hp) / CFG[G.boss.kind].hp, 10, 5, '#ff5147'); }
  // 雪
  const n = View.calm ? 25 : 70 + View.storm * 190, wind = 25 + View.storm * (stage().weather.erupt ? 60 : 420); while (View.flakes.length < 260) View.flakes.push({ x: Math.random(), y: Math.random(), s: rand(1, 3.2), p: rand(0, 6) });
  c.fillStyle = stage().weather.erupt && G.bliz.on ? 'rgba(255,170,90,.8)' : 'rgba(255,255,255,.85)'; c.beginPath();
  View.flakes.forEach((k, i) => {
    k.y += (30 + k.s * 22) * (1 + View.storm * 2) * dt / H; k.x += (wind * k.s * .4 + Math.sin(View.t + k.p) * 12) * dt / W; if (k.y > 1) k.y = 0; if (k.x > 1) k.x = 0;
    if (i < n) { c.moveTo(k.x * W + k.s, k.y * H); c.arc(k.x * W, k.y * H, k.s, 0, 6.28); }
  }); c.fill();
}

function drawFrame(ctx, W, H, dt) {
  View.t += dt; const f = View.cam, p = G.player, k = Math.min(1, dt * 6);
  f.x += (p.x - f.x) * k; f.z += (p.z - .5 - f.z) * k; View.shake = Math.max(0, View.shake - dt * 2.5);
  View.storm += ((G.bliz.on ? 1 : 0) - View.storm) * Math.min(1, dt * 1.2);
  for (const i in View.pop) View.pop[i] = Math.max(0, View.pop[i] - dt * 2.5);
  const asp = W / H, fov = .7, tan = Math.tan(fov / 2), dst = clamp(6.6 / (tan * asp), 25, 42); View.hw = dst * tan * asp * 1.35;
  const s = View.calm ? 0 : View.shake * .35, foc = { x: f.x + Math.sin(View.t * 61) * s, y: 0, z: f.z + Math.cos(View.t * 53) * s };
  const L = stage().lake; GLR.camera(foc, dst, fov); drawWorld(dt);
  GLR.render(foc, { R: G.radius, storm: View.storm, time: View.t, night: stage().night, tint: stage().tint, fog: stage().fog, lava: stage().lava, lake: L ? [L.x, L.z, L.rx, L.rz] : [0, 0, 0, 0] }); drawOverlay(ctx, W, H, dt);
}
