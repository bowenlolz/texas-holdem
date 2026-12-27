// 公平性：發牌是否平均、同樣打法時每個座位是否一樣、電腦有沒有看到不該看的牌。jsc engine.js pro.js bigtwo.js mahjong.js test-fair.js -- 項目 種子 數量
const out = typeof print === 'function' ? print : console.log, [what, sd0 = 1, N0] = arguments; let sd = +sd0 * 7919;
const rng = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const B = BigTwo, M = Mahjong, P = Poker, copy = o => JSON.parse(JSON.stringify(o)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// 卡方換成 z：|z| < 4 算正常
const chi = (cells, exp, df) => { const x = cells.reduce((s, c) => s + (c - exp) ** 2 / exp, 0); return (x - df) / Math.sqrt(2 * df); };
const seats = (name, rows) => { const n = rows.length, k = rows[0].length, r = []; let worst = 0; for (let i = 0; i < k; i++) { const m = rows.reduce((s, x) => s + x[i], 0) / n, se = Math.sqrt(rows.reduce((s, x) => s + (x[i] - m) ** 2, 0)) / n; worst = Math.max(worst, Math.abs(m / se)); r.push(`${m.toFixed(1)}±${se.toFixed(1)}`); } out(`${name} 各座位平均輸贏 ${r.join('  ')}　最大偏差 ${worst.toFixed(1)} 倍標準誤 ${worst < 3.5 ? '正常' : '異常'}`); };
if (what === 'deal') { // 用瀏覽器實際使用的 Math.random
  const N = +N0 || 40000, R = Math.random, t = (n, k) => Array.from({ length: n }, () => Array(k).fill(0)), pk = t(6, 52), b2 = t(3, 52), jp = t(4, 136), tw = t(4, 144), d0 = [0, 0, 0, 0], st = [0, 0, 0], bt = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < N; i++) {
    const g = P.newGame(Array(6).fill('x'), 2000, R); P.startHand(g, R); bt[g.button]++; g.players.forEach((p, s) => p.cards.forEach(c => pk[s][c]++));
    const h = B.newGame({}); st[h.turn]++; h.hands.forEach((x, s) => x.forEach(c => b2[s][c]++));
    if (i % 4 === 0) { const a = M.newGame({ game: 'jp' }), b = M.newGame({ game: 'tw' }); d0[a.dealer]++; d0[b.dealer]++; const first = (g, q, tb) => g.hands[q].forEach(c => { if (c !== g.drawn) tb[(q - g.dealer + 4) % 4][c]++; }); for (let q = 0; q < 4; q++) { first(a, q, jp); g.flowers; } b.hands.forEach((x, q) => x.forEach(c => { if (c !== b.drawn) tw[q][c]++; })); }
  }
  pk.forEach((r, s) => out(`德州 座位${s} z=${chi(r, N * 2 / 52, 51).toFixed(1)}`)); out(`德州 莊家位置 z=${chi(bt, N / 6, 5).toFixed(1)}`);
  b2.forEach((r, s) => { const e = r.slice(1), m = e.reduce((a, b) => a + b) / 51; out(`大老二 座位${s} 平均 ${(r.reduce((a, b) => a + b) / N).toFixed(3)} 張 z=${chi(e, m, 50).toFixed(1)}`); }); out(`大老二 先手 z=${chi(st, N / 3, 2).toFixed(1)}`);
  jp.forEach((r, s) => out(`日麻 ${'東南西北'[s]}家 z=${chi(r, r.reduce((a, b) => a + b) / 136, 135).toFixed(1)}`)); tw.forEach((r, s) => { const e = r.slice(0, 136); out(`台麻 座位${s} z=${chi(e, e.reduce((a, b) => a + b) / 136, 135).toFixed(1)}`); }); out(`麻將 起莊 z=${chi(d0, d0.reduce((a, b) => a + b) / 4, 3).toFixed(1)}`);
}
const stepM = (g, lv = 2, r = rng) => { if (g.phase === 'done') M.nextHand(g, r); else if (g.phase === 'claim') { for (const p of Object.keys(g.claims)) if (g.claims?.[p] && !g.say[p]) M.answer(g, +p, M.decideClaim(g, +p, r, lv)); } else M.act(g, M.decideSelf(g, r, lv)); };
if (what === 'jp' || what === 'tw') {
  const rows = [], st = { 局: 0, 和: 0, 自摸: 0, 流局: 0, 立直: 0, 巡: 0, 點: 0, 副露: 0 };
  for (let i = 0; i < (+N0 || 400); i++) { const g = M.newGame({ game: what, rounds: 1, rng }); for (let k = 0; k < 20000 && g.phase !== 'over'; k++) { const was = g.phase; stepM(g); if ((g.phase === 'done' || g.phase === 'over') && was !== 'done') { const r = g.result; st.局++; st.流局 += r.type === 'draw'; st.立直 += g.riichi.filter(Boolean).length / 4; st.副露 += g.melds.filter(m => m.some(x => x.k !== 'ankan')).length / 4; if (r.type !== 'draw') { st.和++; st.自摸 += r.type === 'tsumo'; st.點 += r.points; st.巡 += Math.max(...g.discs.map(d => d.length)); } } } rows.push(g.score.map(s => s - (what === 'jp' ? 25000 : 5000))); }
  seats(what === 'jp' ? '日麻' : '台麻', rows); const n = st.局; out(`  每局 流局率 ${(st.流局 / n * 100).toFixed(1)}% 和牌中自摸 ${(st.自摸 / st.和 * 100).toFixed(1)}% 每人立直率 ${(st.立直 / n * 100).toFixed(1)}% 每人副露率 ${(st.副露 / n * 100).toFixed(1)}% 平均和牌巡目 ${(st.巡 / st.和).toFixed(1)} 平均和牌點 ${(st.點 / st.和).toFixed(0)}`);
}
if (what === 'big') { const rows = [], role = []; for (let i = 0; i < (+N0 || 300); i++) { const g = B.newGame({ rounds: 1, rng }), f = g.turn; while (g.phase === 'play') { const m = B.decide(g, rng, 2); m ? B.play(g, m.cards) : B.pass(g); } rows.push(g.score); role.push([0, 1, 2].map(k => g.score[(f + k) % 3])); } seats('大老二', rows); seats('  依出牌順序（先手、第二、第三）', role); }
if (what === 'poker') { // 六人同一種職業打法；每手重設籌碼，統計每個座位
  const rows = [], g0 = P.newGame(Array(6).fill('x'), 2000, rng), sty = { tight: .3, aggr: .5, bluff: .15, trap: .2 }; let peek = 0, pt = 0;
  for (let i = 0; i < (+N0 || 150); i++) { g0.players.forEach(p => p.chips = 2000); g0.hand = 0; P.startHand(g0, rng); for (let k = 0; k < 200 && g0.phase !== 'done'; k++) { if (g0.toAct < 0) { P.advance(g0); continue; }
    if (i % 10 === 0) { const a = copy(g0), me = a.toAct, pool = [...a.deck, ...a.players.flatMap((p, j) => j === me ? [] : p.cards)].reverse(); a.players.forEach((p, j) => { if (j !== me) p.cards = pool.splice(0, p.cards.length); }); a.deck = pool; const s = sd; const x = P.decide(copy(g0), sty, rng, 3); sd = s; const y = P.decide(a, sty, rng, 3); pt++; peek += same(x, y); }
    P.act(g0, ...P.decide(g0, sty, rng, 3)); } rows.push(g0.players.map(p => p.chips - 2000)); }
  seats('德州', rows); out(`  不看別人的牌 ${peek}/${pt} ${peek === pt ? '正常' : '異常'}`);
}
if (what === 'turn') { // 整桌轉 r 個座位再打一次：每一步都一樣，結果也只差座位，代表程式沒有偏袒任何座位
  let n = 0, y = 0; const rot = (a, r) => a.map((_, i) => a[(i + 4 - r) % 4]);
  for (const kind of ['jp', 'tw']) for (let i = 0; i < (+N0 || 60); i++) { const g = M.newGame({ game: kind, rounds: 1, rng }), r = 1 + i % 3, h = copy(g); for (const k of ['hands', 'melds', 'river', 'flowers', 'discs', 'riichi', 'ipp', 'temp', 'firstGo', 'safe', 'waits', 'score']) h[k] = rot(h[k], r); for (const k of ['dealer', 'first', 'turn']) h[k] = (h[k] + r) % 4;
    const play = x => { for (let k = 0; k < 2000 && x.phase !== 'done' && x.phase !== 'over'; k++) stepM(x); return x; }; play(g); play(h); n++; y += same(rot(g.score, r), h.score) && same(rot(g.result.gain, r), h.result.gain) && g.result.type === h.result.type; }
  out(`麻將換座位重打結果相同 ${y}/${n} ${y === n ? '正常' : '異常'}`);
}
if (what === 'peek') { // 換掉別人的手牌與牌山，決定必須完全相同；包含吃碰與大老二專家打法
  let n = [0, 0, 0], y = [0, 0, 0]; const chk = (i, f, g, a) => { const s = sd, u = f(g); sd = s; const v = f(a); n[i]++; y[i] += same(u, v); };
  for (let i = 0; i < 30; i++) { const g = B.newGame({ rng }); while (g.phase === 'play') { const p = g.turn, a = copy(g), rest = a.hands.flatMap((h, j) => j === p ? [] : h).reverse(); if (!g.first) { a.hands = a.hands.map((h, j) => j === p ? h : rest.splice(0, h.length)); chk(0, x => B.decide(x, rng, 2), copy(g), a); } const m = B.decide(g, rng, 2); m ? B.play(g, m.cards) : B.pass(g); } }
  for (const kind of ['jp', 'tw']) for (let i = 0; i < 25; i++) { const g = M.newGame({ game: kind, rng }); for (let k = 0; k < 9000 && g.phase !== 'over'; k++) {
    const swap = p => { const a = copy(g), pool = [...a.wall, ...a.hands.flatMap((h, j) => j === p ? [] : h)].reverse(); a.hands = a.hands.map((h, j) => j === p ? h : pool.splice(0, h.length)); a.wall = pool; a.waits = a.waits.map((w, q) => q === p ? w : []); a.ura = []; a.dead = []; a.inds = []; return a; };
    if (g.phase === 'discard' && k % 5 === 0) chk(1, x => M.decideSelf(x, rng, 2), copy(g), swap(g.turn)); else if (g.phase === 'claim') for (const p of Object.keys(g.claims)) { const a = swap(+p); for (const q in a.claims) if (q !== p) delete a.claims[q]; const o = copy(g); chk(2, x => M.decideClaim(x, +p, rng, 2), o, a); }
    stepM(g); } }
  ['大老二', '麻將打牌', '麻將吃碰'].forEach((s, i) => out(`${s} 不看別人的牌 ${y[i]}/${n[i]} ${y[i] === n[i] ? '正常' : '異常'}`));
}
