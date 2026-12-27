// 案内矢印どおりに動くボットで、最後までクリアできるか・何分かかるかを確認する
const fs = require('fs'), path = require('path');
const src = ['config', 'game'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n');
const { G, newGame, update, guide, saveData, dist, addHazard, PADSOF } = new Function('module', src + '\nreturn {G,newGame,update,guide,saveData,dist,addHazard,PADSOF:n=>STAGES[n].pads}')({});
function run(verbose, stage) {
  newGame(null, stage); const dt = 1 / 30; let freezes = 0, outs = 0, maxLate = 0;
  while (!G.won && G.time < 3600) {
    const g = guide(), p = G.player, dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz), stop = (g.o && g.o.kind) || g.o.hp ? 1.3 : g.o.r ? g.o.r + 0.8 : 0.4;
    const k = d > stop ? 1 / d : 0; p.vx = dx * k; p.vz = dz * k;
    // 障害物にひっかかったら横に逃げる
    if (k && p.lx !== undefined && Math.hypot(p.x - p.lx, p.z - p.lz) < 0.05) { p.side = 0.5; p.turn = -(p.turn || -1); } // 避けても進めなければ反対側へ
    if ((p.side = (p.side || 0) - dt) > 0) { const v = p.vx, r = 1.5 * p.turn; p.vx += p.vz * r; p.vz -= v * r; }
    if (G.boss && G.boss.slam > 0) { const a = p.x - G.boss.x, b = p.z - G.boss.z, l = Math.hypot(a, b) || 1; if (l < 5) { p.vx = a / l; p.vz = b / l; } }
    for (const h of G.hazards) { const a = p.x - h.x, b = p.z - h.z, l = Math.hypot(a, b) || 1; if (l < h.r + 0.4 && h.t < 0.9) { p.vx = a / l; p.vz = b / l; } } // 人の反応の遅れを考え、着弾0.9秒前から避ける
    p.lx = p.x; p.lz = p.z;
    update(dt);
    for (const e of G.events) {
      if (e.type === 'buy' && verbose) console.log((G.time / 60).toFixed(1) + '分', e.data.name);
      if (e.type === 'freeze') freezes++; if (e.type === 'out') outs++;
    }
    G.events.length = 0;
    for (const v of [p.x, p.z, p.hp, G.money, G.fuel]) if (!Number.isFinite(v)) throw Error('NaN');
    if (G.money < 0 || Object.values(G.stock).some(v => v < 0)) throw Error('負の値');
  }
  console.log(`ステージ${stage + 1} clear=${G.won} ${(G.time / 60).toFixed(1)}分 凍結=${freezes} 火が消えた=${outs} 倒した敵=${G.kills}`);
  return G.won;
}
// 引数なしなら各テストを別プロセスで同時に実行する
const part = process.argv[2];
if (part === undefined) {
  const { spawn } = require('child_process');
  const jobs = ['0', '1', '2', 'rules', 'k0', 'k1', 'k2', 'krules'].map(a => new Promise(done => spawn(process.execPath, [__filename, a], { stdio: 'inherit' }).on('exit', done)));
  Promise.all(jobs).then(c => process.exit(c.some(Boolean) ? 1 : 0));
} else if (part[0] === 'k') { // もう1本のゲーム「おうさまの とりで」
  const king = require('./king.js'); let ok = part !== 'krules' || king.rules();
  if (part !== 'krules') for (const mode of ['guide', 'child']) for (let i = 0; i < 5; i++) ok = king.run(+part[1], mode, false) && ok;
  process.exit(ok ? 0 : 1);
} else if (part !== 'rules') {
  let ok = true; for (let i = 0; i < 5; i++) ok = run(i === 0, +part) && ok;
  process.exit(ok ? 0 : 1);
} else rules();

function rules() {
let ok = true;
// ステージ1の古いセーブ(stage や stock がない)も読める
newGame({ v: 1, owned: { axe1: true, lumber1: true }, counter: 7, money: 50, fuel: 9, everLit: true });
if (G.stage !== 0 || G.stock.cooked !== 7 || G.workers.length !== 1) { ok = false; console.log('旧セーブNG'); }
// ボス戦の途中で閉じても、開き直すとボスがいる
newGame(null, 1); G.owned.furnace3 = true; G.stock.soup = 3; newGame(JSON.parse(JSON.stringify(saveData())));
if (G.stage !== 1 || !G.boss || G.stock.soup !== 3) { ok = false; console.log('セーブ復元NG'); }
// 狩人がグリルを満杯にしても、プレイヤーは生肉を下ろして鹿肉を拾える
newGame({ owned: { axe1: 1, bag1: 1, lumber1: 1, hunter1: 1, hunter2: 1 }, fuel: 0, earned: 100, everLit: true });
for (let i = 0; i < 30 * 240; i++) { G.player.hp = 100; G.player.x = 0; G.player.z = -5; update(1 / 30); G.events.length = 0; }
const gr = G.grills[0], p = G.player, before = gr.raw;
p.bag.raw = 20; p.x = gr.x; p.z = gr.z + 2;
for (let i = 0; i < 90; i++) { p.hp = 100; update(1 / 30); }
G.drops.push({ type: 'raw', x: p.x, z: p.z, ox: p.x, oz: p.z, t: 0 });
for (let i = 0; i < 20; i++) update(1 / 30);
const emptied = p.bag.raw <= 1; // 下ろし終えて、落ちた肉を拾えた状態
console.log('グリル満杯からの受け渡し:', before, '→', gr.raw, '落ちた肉の残り', G.drops.filter(d => dist(d, p) < 2).length);
if (before < 10 || before > 12 || !emptied || G.drops.some(d => dist(d, p) < 2)) { ok = false; console.log('肉の詰まりNG'); }
// 凍結から復帰したあとも、落ちた肉を拾える
newGame(); G.player.hp = 0; for (let i = 0; i < 120; i++) update(1 / 30);
const q = G.player; G.drops.push({ type: 'raw', x: q.x, z: q.z, ox: q.x, oz: q.z, t: 0 });
for (let i = 0; i < 60; i++) update(1 / 30);
console.log('凍結からの復帰後に拾えた生肉:', q.bag.raw);
if (q.frozen !== 0 || q.bag.raw !== 1) { ok = false; console.log('復帰後の拾得NG'); }
// 落下物は円の中だけに当たる。温泉では焚き火がなくても温まる
newGame(null, 2); const w = G.player; w.hp = 90; w.x = -13.5; w.z = -11; update(1 / 30);
const warmed = w.hp > 90; w.hp = 90; w.x = 0; w.z = 6;
addHazard(0, 9, 1.8, 0.1, 16, 'rock'); for (let i = 0; i < 6; i++) update(1 / 30); const missed = w.hp > 88;
addHazard(0, 6, 1.8, 0.1, 16, 'rock'); for (let i = 0; i < 6; i++) update(1 / 30);
if (!warmed || !missed || w.hp > 75) { ok = false; console.log('温泉・落下物NG', warmed, missed, w.hp); }
// ベルトが3本そろうと、何もしなくても火が消えず、料理が売れ続ける。流れている途中の数もずれない
for (let st = 0; st < 3; st++) {
  const all = Object.fromEntries(PADSOF(st).filter(p => !/^(lumber|hunter|fisher|miner|server|furnace3)/.test(p.id)).map(p => [p.id, true]));
  newGame({ v: 1, stage: st, owned: all, fuel: 30, earned: 9, everLit: true }); let low = 99, over = 0;
  for (let i = 0; i < 30 * 240; i++) { G.player.hp = 100; G.player.x = -8; G.player.z = -8; G.player.bag.log = 0; update(1 / 30); G.events.length = 0; G.bears.forEach(b => { b.dead = 99; }); low = Math.min(low, G.fuel); over = Math.max(over, ...Object.values(G.stock), ...G.grills.map(g => g.raw)); }
  console.log(`ベルトだけで4分: ステージ${st + 1} 売上=${G.earned} 火の最小=${low.toFixed(0)}`);
  if (G.workers.length || G.earned < 1000 || low < 5 || over > 40 || G.fuelIn < 0) { ok = false; console.log('ベルトNG', G.earned, low, over); }
}
// 幼児向け:画面に出る文字に漢字を使わない(コメントと検索用の説明文は対象外)
for (const f of ['index.html', 'js/config.js', 'js/game.js', 'js/view.js', 'js/main.js', 'js/king-config.js', 'js/king.js', 'js/king-view.js']) {
  let text = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  text = f.endsWith('.html') ? text.replace(/<meta[^>]*>/g, '') : text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
  const kanji = text.match(/.{0,8}[\u3400-\u9fff々].{0,8}/g);
  if (kanji) { ok = false; console.log('漢字が残っています', f, kanji); }
}
process.exit(ok ? 0 : 1);

}
