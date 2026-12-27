const B = BigTwo, out = typeof print === 'function' ? print : console.log; let bad = 0; const ok = (n, v) => { if (!v) { bad++; out('FAIL ' + n); } };
const C = s => s.split(' ').map(x => ['3','4','5','6','7','8','9','10','J','Q','K','A','2'].indexOf(x.slice(1)) * 4 + 'cdhs'.indexOf(x[0])), k = s => B.classify(C(s));
ok('straight', k('c3 d4 h5 s6 c7').kind === 'straight'); ok('no JQKA2', !k('cJ dQ hK sA c2')); ok('no flush', !k('c3 c5 c7 c9 cJ')); ok('no triple', !k('c3 d3 h3'));
ok('A2345 lowest', B.beats(k('c3 d4 h5 s6 c7'), k('sA s2 h3 h4 s5'))); ok('23456 top', B.beats(k('d2 c3 d4 h5 s6'), k('c10 dJ hQ sK sA')));
ok('suit', B.beats(k('s2'), k('h2')) && B.beats(k('h3'), k('d3'))); ok('pair suit', B.beats(k('c9 s9'), k('d9 h9')));
ok('quad bombs', B.beats(k('c3 d3 h3 s3 c9'), k('s2')) && B.beats(k('c3 d3 h3 s3 c9'), k('h2 s2')) && B.beats(k('c3 c4 c5 c6 c7'), k('c2 d2 h2 s2 c9')));
ok('full needs full', !B.beats(k('c4 d4 h4 s3 c3'), k('c3 d4 h5 s6 c7'))); ok('full by triple', B.beats(k('c4 d4 h4 s3 c3'), k('d3 h3 s3 hA sA')));
ok('penalty', B.penalty(C('c3 c4')) === 2 && B.penalty(C('c3 s2')) === 4 && B.penalty(C('c3 c4 c5 c6 c7 c8 c9 c10 cJ cQ')) === 20);
let seed = +(arguments?.[0] || 1); const rng = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// 各強度混桌：每一手都合法、總分為零；分數比較
const pts = {}, N = +(arguments?.[1] || 60); let max = 0;
for (let i = 0; i < N; i++) { const lv = [0, 1, 2].map((_, j) => [[2, 1, 1], [1, 0, 0], [2, 0, 1]][i % 3][(j + (i / 3 | 0)) % 3]), g = B.newGame({ rounds: 2, rng }); 
  { const n = g.hands.map(h => h.length).sort().join(); ok('deal ' + n, n === '17,17,18' && new Set(g.hands.flat()).size === 52 && g.hands[g.turn].length === 18 && g.hands[g.turn].includes(0)); }
  for (let s = 0; s < 900 && g.phase !== 'over'; s++) { if (g.phase === 'done') { B.deal(g, rng); continue; } const p = g.turn, t = Date.now(), m = B.decide(g, rng, lv[p]); max = Math.max(max, Date.now() - t); if (m) { const e = B.legal(g, p, m.cards); ok('legal ' + e, !e); const c = B.classify(m.cards); ok('class', c.kind === m.kind && c.key === m.key); B.play(g, m.cards); } else { ok('can pass', !!g.last); B.pass(g); } }
  ok('ended', g.phase === 'over'); ok('zero sum', g.score.reduce((a, b) => a + b) === 0); const kk = i % 3; if (kk < 2) { const hi = lv.indexOf(kk ? 1 : 2); (pts[kk ? '普通 vs 新手' : '高手 vs 普通'] ||= []).push(g.score[hi] / 2); } }
for (const n in pts) { const a = pts[n], m = a.reduce((x, y) => x + y) / a.length, sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length / a.length); out(`${n} 每局 ${m.toFixed(1)} ± ${sd.toFixed(1)}`); }
// 沒偷看：換掉別人的牌，決定不變
let same = 0, tot = 0; for (let i = 0; i < 40; i++) { const g = B.newGame({ rng }); for (let s = 0; s < 14 && g.phase === 'play'; s++) { const p = g.turn, a = JSON.parse(JSON.stringify(g)), rest = a.hands.flatMap((h, j) => j === p ? [] : h); if (!(g.first && !g.last)) { rest.reverse(); a.hands = a.hands.map((h, j) => j === p ? h : rest.splice(0, h.length)); for (const lv of [1]) { tot++; same += JSON.stringify(B.decide(g, () => .3, lv)) === JSON.stringify(B.decide(a, () => .3, lv)); } } const m = B.decide(g, rng, 1); m ? B.play(g, m.cards) : B.pass(g); } }
ok('no peek', same === tot); out(`沒偷看 ${same}/${tot}；最久思考 ${max} ms；${bad ? '失敗 ' + bad : '全部通過'}`);
