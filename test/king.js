// 「おうさまの とりで」の自動プレイ。案内どおりに動く人と、ほとんど動かない人の両方で確かめる
const fs = require('fs'), path = require('path');
const src = ['config', 'game', 'king-config', 'king'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n');
const { K, dist, KCFG } = new Function('module', src + '\nreturn {K:KING,dist,KCFG}')({}); const G = K.G;
function step(p, g, dt, slow) { // 壁の向こうへは、近い門を通って行く
  let t = g; const W = KCFG.wallZ;
  if (g && p.z > W !== g.z > W || Math.abs(p.z - W) < 1.1) { const d = KCFG.lanes.slice().sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x))[0]; t = Math.abs(p.x - d) > 0.6 ? { x: d, z: p.z + (Math.abs(p.z - W) < 1.1 ? 0 : Math.sign(W - p.z) * Math.max(0, Math.abs(p.z - W) - 1.4)) } : { x: d, z: g && g.z > W ? W + 2 : W - 2 }; }
  p.vx = p.vz = 0; if (!t) return; const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz); if (d < 0.3) return; p.vx = dx / d * slow; p.vz = dz / d * slow;
  const c = KCFG.castle; { const o = c, r = o.r + 0.7, ex = p.x - o.x, ez = p.z - o.z, l = Math.hypot(ex, ez); if (l < r && (p.vx * ex + p.vz * ez) < 0) { const s = Math.sign(ex * p.vz - ez * p.vx) || 1; p.vx = -ez / l * s; p.vz = ex / l * s; } }
  for (const h of G.hazards) { const a = p.x - h.x, b = p.z - h.z, l = Math.hypot(a, b) || 1; if (l < h.r + 0.4 && h.t < 0.9) { p.vx = a / l; p.vz = b / l; } }
}
function run(stage, mode, verbose) {
  K.newGame(null, stage); const dt = 1 / 30, p = G.player; let ko = 0, gates = 0, max = 0, idle = 0, goal = null, log = [];
  while (!G.won && G.time < 3600) {
    let g = K.guide(); if (mode === 'child') { if ((idle -= dt) <= 0) { idle = 3; goal = Math.random() < 0.5 ? g && { ...g } : { x: Math.random() * 16 - 8, z: Math.random() * 6 - 5 }; } g = goal; } // 3秒に1回だけ気が向いた方へ
    step(p, g, dt, mode === 'child' ? 0.7 : 1); K.update(dt); max = Math.max(max, G.foes.length);
    for (const e of G.events) { if (e.type === 'ko') ko++; if (e.type === 'gate') gates++; if (e.type === 'buy') log.push(`${G.wave}:${e.data.id}`); if (e.type === 'lose') log.push(`${G.wave}:LOSE`); } G.events.length = 0;
    for (const v of [p.x, p.z, p.hp, G.money, G.castle, ...G.foes.flatMap(f => [f.x, f.z, f.hp])]) if (!Number.isFinite(v)) throw Error('NaN'); if (G.money < 0) throw Error('負の値');
  }
  console.log(`とりで${stage + 1} ${mode} clear=${G.won} ${(G.time / 60).toFixed(1)}分 負け=${G.loses} たおれた=${ko} 門=${gates} 敵の最大数=${max} 残金=${G.money}`); if (verbose) console.log('  ' + log.join(' ')); return G.won;
}
function rules() {
  let ok = true; const bad = m => { ok = false; console.log(m); };
  K.newGame(null, 1); G.money = 77; G.wave = 4; G.owned = { bow1: true, ally1: true }; const s = JSON.parse(JSON.stringify(K.saveData())); K.newGame(s);
  if (G.stage !== 1 || G.money !== 77 || G.wave !== 4 || G.allies.length !== 1) bad('とりで:セーブ復元NG');
  // 壁はどちらからも抜けられず、門は王さまだけ通れる
  for (const [x, vz, z, pass] of [[3.5, 1, -9, false], [3.5, -1, -3, false], [0, 1, -9, true], [0, -1, -3, true]]) { K.newGame(null, 0); const p = G.player; p.x = x; p.z = z; p.vz = vz; for (let i = 0; i < 40; i++) K.update(1 / 30); if ((p.z > KCFG.wallZ !== z > KCFG.wallZ) !== pass) bad(`とりで:壁NG x=${x} z=${p.z}`); }
  // お城が落ちても、同じ回から買った物を持ってやり直せる
  K.newGame({ v: 1, stage: 0, wave: 3, money: 40, kills: 9, owned: { bow1: true } }); G.castle = 0; K.update(1 / 30); if (G.loses !== 1 || G.wave !== 3 || !K.has('bow1') || G.castle <= 0 || G.money < 40) bad('とりで:やり直しNG');
  // 壁ぎわを横に歩いて、はしからはしまで行ける(やぐらのすき間にはさまらない)
  K.newGame({ v: 1, stage: 0, wave: 1, owned: Object.fromEntries(['towerL', 'towerC', 'towerR', 'cannon'].map(k => [k, true])) }); G.player.x = 11; G.player.z = -4.8; G.player.vx = -1; for (let i = 0; i < 30 * 6; i++) K.update(1 / 30); if (G.player.x > -11) bad(`とりで:はさまりNG x=${G.player.x}`);
  return ok;
}
module.exports = { run, rules };
if (require.main === module) { const [s, m = 'guide', n = 5] = process.argv.slice(2); let ok = true; for (let i = 0; i < n; i++) ok = run(+s, m, !i) && ok; process.exit(ok ? 0 : 1); }
