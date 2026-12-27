// 入力・音・HUD・セーブ・メインループ
{
  const $ = id => document.getElementById(id);
  // 遊べるゲーム。A が今えらばれているもの
  const APPS = {
    camp: { G, stages: STAGES, newGame, update, guide, saveData, stage, frame: drawFrame, keys: ['takibi-camp-v1', 'takibi-camp-v1-s2', 'takibi-camp-v1-s3'], prog: 'takibi-camp-progress', title: 'たきび\nキャンプ', lead: 'きを あつめて たきびを つけよう。\nさむい みんなを たすけてね。', label: 'たきび', begun: () => G.everLit },
    king: { G: KING.G, stages: KSTAGES, newGame: KING.newGame, update: KING.update, guide: KING.guide, saveData: KING.saveData, stage: KING.stage, frame: KINGVIEW.frame, keys: ['ousama-toride-v1-s1', 'ousama-toride-v1-s2', 'ousama-toride-v1-s3'], prog: 'ousama-toride-progress', title: 'おうさまの\nとりで', lead: 'ゆみで てきを やっつけよう。\nコインで なかまを よんでね。', label: 'てき', begun: () => KING.G.wave > 1 || KING.G.kills > 0 },
  };
  let A = APPS.camp;
  const ov = $('overlay'), ctx = ov.getContext('2d');
  let W, H, running = false, last = 0, saveT = 0, warnT = 0;

  /* 音 */
  let ac = null, muted = false; const lastSnd = {};
  function tone(f, d, type = 'sine', v = .12, to = f, delay = 0) {
    if (!ac || muted) return; const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
  }
  let up = 0;
  const SND = {
    mine: () => { tone(1250, .07, 'triangle', .09, 700); tone(210, .06, 'square', .05, 120); }, throw: () => tone(260, .22, 'sine', .08, 620), impact: () => tone(120, .22, 'sawtooth', .1, 40),
    splash: () => tone(520, .16, 'sine', .1, 190), slam: () => tone(80, .5, 'sawtooth', .2, 30), warnslam: () => tone(330, .5, 'square', .05, 660), boss: () => tone(70, 1.2, 'sawtooth', .18, 140),
    chop: () => tone(190, .09, 'square', .07, 70), hit: () => tone(150, .12, 'sawtooth', .08, 60), pick: () => { up = Math.min(up + 1, 12); tone(420 * 1.05 ** up, .07, 'triangle', .08); },
    money: () => { up = Math.min(up + 1, 14); tone(780 * 1.05 ** up, .08, 'square', .035); }, pay: () => { up = Math.min(up + 1, 20); tone(300 * 1.05 ** up, .05, 'square', .035); },
    drop: () => tone(300, .06, 'triangle', .07, 200), fuel: () => tone(110, .2, 'sawtooth', .05, 60), sell: () => { tone(880, .09, 'triangle', .1); tone(1320, .14, 'triangle', .1, 1320, .07); },
    buy: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, 'triangle', .13, f, i * .07)), win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, .4, 'triangle', .14, f, i * .14)),
    cannon: () => tone(95, .3, 'sawtooth', .13, 45), boom: () => tone(70, .35, 'sawtooth', .13, 30), gatehit: () => tone(140, .1, 'square', .07, 90), castle: () => tone(120, .2, 'square', .09, 60), gate: () => tone(180, .5, 'sawtooth', .15, 40), wave: () => { tone(392, .25, 'square', .06); tone(523, .4, 'square', .06, 523, .22); }, ko: () => tone(500, .6, 'triangle', .12, 120), lose: () => [523, 440, 349, 262].forEach((f, i) => tone(f, .35, 'triangle', .12, f, i * .18)),
    hurt: () => tone(220, .25, 'sawtooth', .13, 50), freeze: () => tone(900, .7, 'sine', .12, 120), warn: () => { tone(440, .25, 'square', .06); tone(440, .25, 'square', .06, 440, .35); }, shoot: () => tone(700, .1, 'triangle', .05, 250), lit: () => tone(90, .6, 'sawtooth', .1, 300),
  };
  function play(k) { const n = performance.now(); if (!SND[k] || n - (lastSnd[k] || 0) < 35) return; if (n - (lastSnd.any || 0) > 500) up = 0; lastSnd[k] = lastSnd.any = n; SND[k](); }

  /* 画面の知らせ */
  function banner(text, kind = '') { const b = $('banner'); b.textContent = text; b.className = 'show ' + kind; warnT = 2.6; }
  function handleKing(e) {
    const { x, z } = e, S = KING.stage(); play(e.type === 'clear' ? 'buy' : e.type);
    if (e.type === 'hit') { burst(x, 1, z, K.white, 3); floatText('-' + e.data, x, 2, z, '#fff', 15); }
    if (e.type === 'kill') { burst(x, .8, z, S.look === 'zombie' ? K.green : K.cut, 12, 3.5, .22); if (e.data !== 'small' && e.data !== 'fast') View.shake = e.data === 'boss' ? 1.6 : .3; }
    if (e.type === 'money') floatText('+$' + e.data, x, 2.4, z, '#ffe08a', 16);
    if (e.type === 'hurt') { floatText('-' + e.data, x, 2.6, z, '#ff6b5e', 24); View.shake = .6; burst(x, 1, z, K.red, 6); }
    if (e.type === 'boom') { burst(x, .4, z, K.fire2, 14, 5, .22, 1, 4); burst(x, .4, z, K.dark, 8, 4, .24); View.shake = Math.max(View.shake, .3); }
    if (e.type === 'impact') { burst(x, .3, z, K.fire2, 10, 4, .18, 1, 4); View.shake = Math.max(View.shake, .35); }
    if (e.type === 'slam') { View.shake = 1.2; burst(x, .3, z, K.cut, 36, 8, .3, .1, 5); }
    if (e.type === 'gate') { banner('もんが こわれた!', 'cold'); burst(x, .8, z, K.wood, 24, 5, .3); View.shake = .9; }
    if (e.type === 'castle') { floatText('-' + e.data, x, 2.6, z, '#ff6b5e', 20); burst(x, 1, z, K.stone, 6); }
    if (e.type === 'wave') banner(e.data === S.waves ? 'さいごの たたかい!' : `${S.foe}が きたよ!`, 'cold');
    if (e.type === 'boss') { banner(S.boss + 'が でたよ!', 'cold'); View.shake = 1; }
    if (e.type === 'clear') { banner('やったね! まもれたよ'); save(); }
    if (e.type === 'ko') banner('ちょっと ひとやすみ…', 'cold');
    if (e.type === 'lose') { banner('おしろが あぶない! もういちど がんばろう', 'cold'); snapCam(); save(); }
    if (e.type === 'buy') { banner(e.data.name + '!'); burst(x, .4, z, K.fire2, 26, 4, .2, .6, 6); View.pop[e.data.id] = 1; save(); }
    if (e.type === 'win') won(S.boss + 'に かったよ!', S.foe);
  }
  function won(title, foe) { // クリア画面
    const app = A, g = A.G; prog.cleared = Math.max(prog.cleared, g.stage + 1); save(); setTimeout(() => {
      if (A !== app || !g.won || !running) return;
      const next = g.stage + 1 < A.stages.length; $('winT').textContent = title; $('next').hidden = !next; $('go').hidden = A === APPS.king; $('go').classList.toggle('main', !next);
      const m = Math.floor(g.time / 60), s = Math.floor(g.time % 60); $('result').textContent = `${m}ふん ${s}びょうで クリア!\n${foe}を ${g.kills}かい やっつけたよ。`; show('win');
    }, 2200);
  }
  function handle(e) {
    if (A === APPS.king) return handleKing(e);
    play(e.type); const { x, z } = e;
    if (e.type === 'chop') burst(x, 1, z, K.cut, 5), burst(x, 2.4, z, K.snow, 4, 1.5);
    if (e.type === 'splash') burst(x, .3, z, K.ice, 9, 2, .15, .3, 5);
    if (e.type === 'mine') burst(x, .9, z, K.ore, 5, 2.5, .13, .8), burst(x, .7, z, K.rock2, 4);
    if (e.type === 'impact') { if (e.data === 'rock') { burst(x, .3, z, K.fire2, 10, 4, .18, 1, 4); burst(x, .3, z, K.rock, 8, 4, .25); View.shake = Math.max(View.shake, .35); } else burst(x, .3, z, K.snow, 10, 3, .2); }
    if (e.type === 'boss') { banner(stage().boss.name + 'が でたよ!', 'cold'); View.shake = 1; }
    if (e.type === 'slam') { View.shake = 1.2; burst(x, .3, z, K.ice, 40, 9, .3, .3, 5); }
    if (e.type === 'fell') burst(x, .6, z, K.snow, 10, 3, .22);
    if (e.type === 'hit') { burst(x, 1, z, K.white, 5); floatText('-' + e.data, x, 1.8, z, '#fff', 17); }
    if (e.type === 'kill') burst(x, .8, z, K.snow, 14, 3.5, .25), View.shake = { bear: .5, boss: 1.5, golem: 1.8 }[e.data] || .15;
    if (e.type === 'money') floatText('+$' + e.data, x, 2.2, z, '#a8f07a', 17);
    if (e.type === 'sell') floatText('ありがとう!', x, 2.5, z, '#ffe08a', 15);
    if (e.type === 'full') floatText({ raw: 'おにく', log: 'き', cooked: 'やいた おにく', fish: 'おさかな', soup: 'スープ', ore: 'いし', tool: 'どうぐ' }[e.data] + 'は もう もてないよ!', x, 3.9, z, '#ffd34d', 17);
    if (e.type === 'hurt') { floatText('-' + e.data, x, 2.2, z, '#ff6b5e', 24); View.shake = .7; burst(x, 1, z, K.red, 8); }
    if (e.type === 'fuel') burst(0, 1.3, 0, K.fire2, 5, 1.5, .13, 1, 4);
    if (e.type === 'lit') { banner('たきびに ひが ついた!'); burst(0, 1, 0, K.fire2, 40, 5, .2, 1, 6); }
    if (e.type === 'out') banner('ひが きえた! きを いれよう', 'cold');
    if (e.type === 'warn') banner(stage().weather.warn, 'cold');
    if (e.type === 'blizzard') banner(stage().weather.on, 'cold');
    if (e.type === 'raid') banner(`${stage().foeName}が きたよ!`, 'cold');
    if (e.type === 'clear') banner(stage().weather.clear);
    if (e.type === 'freeze') { banner('カチコチに こおっちゃった…', 'cold'); burst(x, 1, z, K.ice, 20, 3, .2, .3); }
    if (e.type === 'buy') {
      banner(e.data.name + '!'); burst(x, .4, z, K.fire2, 26, 4, .2, .6, 6); burst(x, .4, z, K.cash, 14, 4, .2, .3, 6);
      View.pop[e.data.id] = 1; save();
    }
    if (e.type === 'win') won(stage().boss ? stage().boss.won : 'すごい たきびが できたよ!', stage().foeName);
  }

  /* 入力:画面のどこでも仮想スティック */
  const st = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, keys = {}, stick = $('stick'), knob = $('knob');
  ov.addEventListener('pointerdown', e => { if (st.id !== null || !running) return; st.id = e.pointerId; st.x = e.clientX; st.y = e.clientY; st.dx = st.dy = 0; try { ov.setPointerCapture(e.pointerId); } catch {} stick.style.display = 'block'; moveStick(); });
  ov.addEventListener('pointermove', e => {
    if (e.pointerId !== st.id) return; let dx = e.clientX - st.x, dy = e.clientY - st.y; const d = Math.hypot(dx, dy), R = 52;
    if (d > R) { st.x += dx - dx / d * R; st.y += dy - dy / d * R; dx *= R / d; dy *= R / d; } st.dx = dx / R; st.dy = dy / R; moveStick();
  });
  function endStick(e) { if (e && e.pointerId !== st.id) return; st.id = null; st.dx = st.dy = 0; stick.style.display = 'none'; }
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) ov.addEventListener(t, endStick);
  function moveStick() { stick.style.transform = `translate(${st.x - 60}px,${st.y - 60}px)`; knob.style.transform = `translate(${st.dx * 38}px,${st.dy * 38}px)`; }
  const MAP = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
  addEventListener('keydown', e => { if (MAP[e.code]) { keys[MAP[e.code]] = 1; if (running) e.preventDefault(); } });
  addEventListener('keyup', e => { if (MAP[e.code]) keys[MAP[e.code]] = 0; });
  function release() { endStick(); for (const k in keys) keys[k] = 0; }
  addEventListener('blur', release);
  function input() {
    let x = st.dx, y = st.dy; const kx = (keys.r || 0) - (keys.l || 0), ky = (keys.d || 0) - (keys.u || 0);
    if (kx || ky) { const l = Math.hypot(kx, ky); x = kx / l; y = ky / l; } if (Math.hypot(x, y) < .15) x = y = 0; A.G.player.vx = x; A.G.player.vz = y;
  }

  /* セーブ */
  const mem = {}; // 保存できない環境でも、開いている間はステージを行き来できる
  function read(k) { try { return JSON.parse(localStorage.getItem(k)) || mem[k] || null; } catch { return mem[k] || null; } }
  function write(k, v) { mem[k] = JSON.parse(JSON.stringify(v)); try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  let prog = { stage: 0, cleared: 0 };
  function save() { prog.stage = A.G.stage; write(A.keys[A.G.stage], A.saveData()); write(A.prog, prog); }
  function load(n) { const s = read(A.keys[n]); return s && s.v === 1 && !(A === APPS.king && s.won) ? { ...s, stage: n } : null; } // とりでは、クリアした面を最初から遊べる
  function openStage(n) { A.newGame(load(n), n); View.guide = null; snapCam(); prog.stage = n; stageUI(); }
  function stageUI() {
    $('start').textContent = A.begun() ? 'つづきから' : 'はじめる'; $('stages').hidden = !prog.cleared;
    [...$('stages').children].forEach((b, i) => { b.textContent = A.stages[i].name; b.disabled = i > prog.cleared; b.setAttribute('aria-pressed', i === A.G.stage); });
  }
  function openApp(id, snap) { // ゲームをえらぶ
    A = APPS[id]; prog = { stage: 0, cleared: 0, ...read(A.prog) };
    if (id === 'camp') { const old = load(0); if (old && old.won) prog.cleared = Math.max(prog.cleared, 1); } // ステージ追加前にクリアした人も進める
    A.newGame(snap || load(prog.stage), prog.stage); View.guide = null; View.pop = {}; warnT = 0; $('banner').className = ''; $('frost').style.opacity = 0; $('fire').classList.remove('low');
    $('name').innerText = A.title; $('lead').innerText = A.lead; $('fireL').textContent = A.label; $('mute').textContent = muted ? 'おと オフ' : 'おと オン'; document.body.dataset.game = id; stageUI(); snapCam();
  }

  /* 画面 */
  function show(id) { for (const s of ['games', 'title', 'menu', 'win', 'help']) $(s).hidden = s !== id; running = !id; if (id) release(); $('hud').classList.toggle('on', !!running || (id !== 'title' && id !== 'games')); }
  /* 全画面:ブラウザのメニューに触れて中断しないようにする */
  const root = document.documentElement, canFull = !!((document.fullscreenEnabled || document.webkitFullscreenEnabled) && (root.requestFullscreen || root.webkitRequestFullscreen));
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const isApp = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true; // ホーム画面から起動
  let wantFull = read('takibi-camp-full') !== 'off';
  function enterFull() {
    if (!canFull || !wantFull || isApp || isFull()) return;
    try { (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen())?.catch?.(() => {}); } catch {} // 断られても普通に遊べる
  }
  function fullUI() { $('full').textContent = wantFull ? 'おおきい がめん オン' : 'おおきい がめん オフ'; }
  for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, () => { resize(); if (!isFull() && running) { save(); show('menu'); } }); // 解除されたら止めて待つ
  $('full').hidden = !canFull || isApp; $('how').hidden = canFull || isApp || self !== top || !matchMedia('(pointer: coarse)').matches; // 他のページに埋め込まれているときは出さない
  fullUI();
  $('full').onclick = () => { wantFull = !wantFull; write('takibi-camp-full', wantFull ? 'on' : 'off'); fullUI(); if (wantFull) enterFull(); else if (isFull()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); };
  $('how').onclick = () => show('help'); $('back').onclick = () => show('title');
  function start() { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch {} ac?.resume?.(); show(null); enterFull(); }
  function snapCam() { View.cam.x = A.G.player.x; View.cam.z = A.G.player.z; View.parts = []; View.texts = []; View.storm = 0; }
  $('start').onclick = start; $('resume').onclick = start; $('go').onclick = start;
  $('open').onclick = () => { $('sure').hidden = true; $('reset').hidden = false; save(); show('menu'); };
  $('reset').onclick = () => { $('reset').hidden = true; $('sure').hidden = false; };
  $('sure').onclick = $('again').onclick = () => { A.newGame(null, A.G.stage); View.guide = null; snapCam(); save(); start(); };
  $('next').onclick = () => { save(); openStage(A.G.stage + 1); save(); start(); banner(`ステージ${A.G.stage + 1} ${A.stage().name}`); };
  $('pick').onclick = () => { save(); stageUI(); show('title'); };
  $('other').onclick = $('quit').onclick = () => { if (!$('menu').hidden) save(); show('games'); };
  for (const id in APPS) $('play-' + id).onclick = () => { openApp(id); write('takibi-camp-game', id); show('title'); };
  STAGES.forEach((_, i) => { const b = document.createElement('button'); b.onclick = () => { save(); openStage(i); }; $('stages').append(b); });
  $('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? 'おと オフ' : 'おと オン'; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (running) save(); release(); ac?.suspend?.(); } else ac?.resume?.(); });
  addEventListener('pagehide', () => { if (running) save(); });

  function resize() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; GLR.resize(W, H, d); ov.width = W * d; ov.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); View.top = $('open').getBoundingClientRect().top; }
  const set = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  function hud(dt) {
    if (A === APPS.king) {
      const g = KING.G, r = g.castle / KING.castleMax(); set($('money'), g.money.toLocaleString()); set($('fireL'), `てき ${g.wave}/${KING.stage().waves}`); $('fuel').style.width = r * 100 + '%'; $('fire').classList.toggle('low', r < .35); set($('fuelN'), 'おしろ ' + Math.ceil(g.castle)); set($('task'), g.player.out > 0 ? 'すぐに げんきに なるよ' : View.guide ? View.guide.text : ''); if ((warnT -= dt) <= 0) $('banner').className = ''; return;
    }
    set($('money'), G.money.toLocaleString()); const max = CFG.fire.max[fireLv()], r = clamp(G.fuel / max, 0, 1);
    $('fuel').style.width = r * 100 + '%'; $('fire').classList.toggle('low', r < .25); set($('fuelN'), `${Math.ceil(G.fuel)}/${max}`);
    set($('task'), G.player.frozen > 0 ? 'たきびまで はこんで もらってるよ…' : View.guide ? View.guide.text : ''); $('frost').style.opacity = isWarm(G.player) ? 0 : clamp(1.15 - G.player.hp / 100, .15, 1);
    if ((warnT -= dt) <= 0) $('banner').className = '';
  }
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (running) {
      input(); const n = Math.ceil(dt / .02); for (let i = 0; i < n; i++) A.update(dt / n);
      for (const e of A.G.events.splice(0)) handle(e);
      if ((saveT += dt) > 5) { saveT = 0; save(); }
      View.guide = A.guide(); hud(dt);
    }
    A.frame(ctx, W, H, running || !$('title').hidden || !$('games').hidden ? dt : 0);
  }
  const boot = snap => {
    View.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; const last = snap ? snap.game : read('takibi-camp-game'); openApp(APPS[last] ? last : 'camp', snap && snap.v === 1 ? snap : null);
    let ok = false; try { ok = GLR.init($('gl')); } catch (e) { console.error(e); }
    if (!ok) { $('gamesT').textContent = 'ごめんね。この スマホや パソコンでは あそべないよ。'; for (const id in APPS) $('play-' + id).hidden = true; return; }
    addEventListener('resize', resize); resize(); requestAnimationFrame(frame);
  };
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ ...A.saveData(), game: A === APPS.king ? 'king' : 'camp' }));
  if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
