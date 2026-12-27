// 三人大老二規則與電腦。狀態是純資料，可直接存檔。牌 0–51：點數 c>>2（0 是 3，12 是 2），花色 c&3（梅花、方塊、紅心、黑桃）
(root => {
const R = c => c >> 2, S = c => c & 3, NAMES = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
const KIND = { single: '單張', pair: '對子', straight: '順子', full: '葫蘆', quad: '鐵支', sflush: '同花順' };
const POWER = { quad: 1, sflush: 2 }; // 鐵支、同花順可以壓任何牌型
const asc = (a, b) => a - b;
const shuffle = (a, rng) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 順子大小：A2345 最小，接著 34567 到 10JQKA，23456 最大；JQKA2 以上不算
function runKey(cs) { // cs 由小到大、點數各不相同
  const r = cs.map(R), s = r.join();
  if (s === '0,1,2,11,12') return S(cs[2]);             // A2345 比 5 的花色
  if (s === '0,1,2,3,12') return 40 + S(cs[4]);         // 23456 比 2 的花色
  return r[4] - r[0] === 4 && r[4] <= 11 ? (r[0] + 1) * 4 + S(cs[4]) : -1;
}
function classify(cards) {
  const cs = [...cards].sort(asc), n = cs.length;
  if (n === 1) return { kind: 'single', n, key: cs[0] };
  if (n === 2) return R(cs[0]) === R(cs[1]) ? { kind: 'pair', n, key: cs[1] } : null;
  if (n !== 5) return null;
  const by = {}; for (const c of cs) (by[R(c)] ||= []).push(c);
  const g = Object.entries(by).sort((a, b) => b[1].length - a[1].length);
  if (g.length === 2) return { kind: g[0][1].length === 4 ? 'quad' : 'full', n, key: +g[0][0] };
  if (g.length < 5) return null;
  const key = runKey(cs); if (key < 0) return null;
  return { kind: cs.every(c => S(c) === S(cs[0])) ? 'sflush' : 'straight', n, key };
}
function beats(a, b) {
  if (!b) return true;
  const pa = POWER[a.kind] || 0, pb = POWER[b.kind] || 0;
  if (pa !== pb) return pa > pb;
  return a.kind === b.kind && a.key > b.key;
}
// 列出一手牌所有能出的組合；同樣大小的牌型只留代表，避免數量爆炸
function combos(hand, only) {
  const out = [], by = Array.from({ length: 13 }, () => []); for (const c of [...hand].sort(asc)) by[R(c)].push(c);
  const add = (kind, cards, key) => out.push({ kind, n: cards.length, key, cards });
  if (!only || only === 'single') for (const c of hand) add('single', [c], c);
  if (!only || only === 'pair') for (const g of by) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) add('pair', [g[i], g[j]], g[j]);
  if (hand.length < 5) return out;
  const low = by.map((g, r) => [g, r]).filter(x => x[0].length);
  // 帶牌：挑散張裡最小的
  const spare = (r, k) => low.filter(([g, q]) => q !== r && g.length >= k).sort((a, b) => a[0].length - b[0].length || a[1] - b[1]).slice(0, 3);
  for (const [g, r] of low) {
    if (g.length >= 3 && (!only || only === 'full')) for (const [h] of spare(r, 2)) { add('full', [...g.slice(0, 3), ...h.slice(0, 2)], r); if (g.length === 4) break; }
    if (g.length === 4) for (const [h] of spare(r, 1)) add('quad', [...g, h[0]], r);
  }
  for (let s = -1; s <= 8; s++) { // -1 是 A2345，8 是 23456
    const rs = s === -1 ? [0, 1, 2, 11, 12] : s === 8 ? [0, 1, 2, 3, 12] : [s, s + 1, s + 2, s + 3, s + 4];
    if (rs.some(r => !by[r].length)) continue;
    const base = s === -1 ? 0 : s === 8 ? 40 : (s + 1) * 4, topAt = s === -1 ? 2 : 4;
    for (let q = 0; q < 4; q++) if (rs.every(r => by[r].some(c => S(c) === q))) add('sflush', rs.map(r => r * 4 + q), base + q);
    if (!only || only === 'straight') for (const t of by[rs[topAt]]) {
      const cs = rs.map((r, i) => i === topAt ? t : by[r][0]);
      if (cs.every(c => S(c) === S(cs[0]))) { const k = rs.findIndex((r, i) => i !== topAt && by[r].length > 1); if (k < 0) continue; cs[k] = by[rs[k]][1]; }
      add('straight', cs, base + S(t));
    }
  }
  return out;
}
function moves(g, p = g.turn) {
  const hand = g.hands[p], must = g.first && !g.last;
  const all = combos(hand, g.last && !POWER[g.last.kind] ? g.last.kind : g.last ? 'none' : '').filter(m => beats(m, g.last));
  if (!must) return all;
  const c0 = Math.min(...g.hands.flat()), ok = all.filter(m => m.cards.includes(c0)); // 第一手必須包含梅花 3
  return ok;
}
function legal(g, p, cards) {
  if (g.phase !== 'play' || g.turn !== p) return '還沒輪到你';
  if (!cards.length || !cards.every(c => g.hands[p].includes(c))) return '先選要出的牌';
  const m = classify(cards);
  if (!m) return '這不是能出的牌型';
  if (g.first && !g.last && !cards.includes(0)) return '第一手要包含梅花 3';
  if (!beats(m, g.last)) return g.last.n !== m.n && !POWER[m.kind] ? `要出${KIND[g.last.kind]}` : '沒有比上一手大';
  return '';
}

function newGame({ rounds = 4, level = 2, rng = Math.random } = {}) {
  const g = { game: 'bigtwo', rounds, level, round: 0, score: [0, 0, 0], log: [] };
  deal(g, rng); return g;
}
function deal(g, rng = Math.random) {
  const d = shuffle([...Array(52).keys()], rng);
  g.round++; g.hands = [0, 1, 2].map(i => d.slice(i * 17, i * 17 + 17));
  // 每人 17 張，剩下一張給拿到梅花 3 的人；剩的剛好是梅花 3 就隨機給一人
  g.turn = d[51] === 0 ? Math.floor(rng() * 3) : g.hands.findIndex(h => h.includes(0)); g.hands[g.turn].push(d[51]); g.hands.forEach(h => h.sort(asc));
  g.extra = g.turn; g.first = true; g.last = null; g.lastBy = -1;
  g.passed = [false, false, false]; g.shown = [null, null, null]; g.seen = []; g.phase = 'play'; g.result = null;
  g.log = [`# 第 ${g.round} 局`];
}
const text = cs => cs.map(c => '♣♦♥♠'[S(c)] + NAMES[R(c)]).join(' ');
function next(g) {
  for (let k = 1; k <= 3; k++) {
    const p = (g.turn + k) % 3;
    if (p === g.lastBy) { g.last = null; g.passed.fill(false); g.shown = g.shown.map((s, i) => i === p ? s : null); g.fresh = true; g.turn = p; return; }
    if (!g.passed[p]) { g.turn = p; return; }
  }
}
function play(g, cards) {
  const p = g.turn, m = classify(cards);
  if (g.fresh) { g.shown.fill(null); g.fresh = false; }
  g.hands[p] = g.hands[p].filter(c => !cards.includes(c));
  g.last = { ...m, cards: [...cards].sort(asc) }; g.lastBy = p; g.first = false; g.shown[p] = g.last.cards; g.seen.push(...cards);
  g.log.push([p, `${KIND[m.kind]} ${text(g.last.cards)}`]);
  if (!g.hands[p].length) return finish(g, p);
  next(g);
}
function pass(g) {
  if (!g.last) return;
  g.passed[g.turn] = true; g.shown[g.turn] = 'pass'; g.log.push([g.turn, '過']); next(g);
}
// 剩幾張扣幾分：10 張以上 2 倍，17 張 3 倍，手上每留一張 2 再加倍
const penalty = h => h.length * (h.length >= 17 ? 3 : h.length >= 10 ? 2 : 1) * 2 ** h.filter(c => R(c) === 12).length;
function finish(g, w) {
  const pay = g.hands.map(penalty), total = pay.reduce((a, b) => a + b, 0);
  g.result = { winner: w, gain: pay.map((v, i) => i === w ? total : -v) };
  g.score = g.score.map((s, i) => s + g.result.gain[i]);
  g.phase = g.round >= g.rounds ? 'over' : 'done';
}

// ── 電腦：只看自己的牌、桌上出過的牌與各家剩幾張 ──
// 估計手牌還要幾手才出得完，再扣掉小散張的負擔
function burden(hand) {
  if (!hand.length) return -8;
  const by = Array(13).fill(0); for (const c of hand) by[R(c)]++;
  const go = (b, left) => { // 拆成單張、對子、三條、鐵支
    let t = 0, p = 0, s = 0, low = 0;
    for (let r = 0; r < 13; r++) { const k = b[r]; if (k === 4) t += 1; else if (k === 3) t += 1; else if (k === 2) p++; else if (k === 1) s++; if (k && k < 3) low += Math.max(0, 8 - r) * .045 * (k === 1 ? 1 : .8) - (r === 12 ? .55 * k : r === 11 ? .22 * k : 0); }
    const tr = b.filter(k => k === 3).length, eat = Math.min(tr, p); // 三條帶對子變葫蘆
    return t + p - eat + s + (tr - eat) * .7 + low;
  };
  let best = go(by);
  for (let s = 0; s <= 7; s++) { // 抽出一條或兩條順子
    let ok = true; for (let i = 0; i < 5; i++) if (!by[s + i]) { ok = false; break; } if (!ok) continue;
    for (let i = 0; i < 5; i++) by[s + i]--;
    best = Math.min(best, 1 + go(by));
    for (let t = s; t <= 7; t++) { let k = true; for (let i = 0; i < 5; i++) if (!by[t + i]) { k = false; break; } if (!k) continue; for (let i = 0; i < 5; i++) by[t + i]--; best = Math.min(best, 2 + go(by)); for (let i = 0; i < 5; i++) by[t + i]++; }
    for (let i = 0; i < 5; i++) by[s + i]++;
  }
  return best;
}
function quick(g, ms) { // 快速決策：出完後負擔最小的一手，或保留實力不出
  const p = g.turn, hand = g.hands[p], now = burden(hand), nextLeft = Math.min(...[1, 2].map(k => g.hands[(p + k) % 3].length)), down = g.hands[(p + 1) % 3].length;
  let best = null, bv = g.last ? now + (nextLeft <= 3 ? 1.6 : .55) : Infinity;
  for (const m of ms) {
    if (m.n === hand.length) return m;
    let v = burden(hand.filter(c => !m.cards.includes(c))) + (g.last ? 0 : -m.n * .06);
    if (POWER[m.kind]) v += nextLeft > 4 ? 1.1 : 0;
    if (nextLeft <= 2 && m.n === 1) v -= m.key * .035;          // 有人快出完，單張往大的出
    if (down === 1 && m.n === 1) v += (51 - m.key) * .12;
    if (v < bv) { bv = v; best = m; }
  }
  return best;
}
const clone = g => ({ ...g, hands: g.hands.map(h => [...h]), passed: [...g.passed], shown: [...g.shown], seen: [], log: { push() {} }, score: [...g.score] });
function decide(g, rng = Math.random, level = g.level) {
  const ms = moves(g), p = g.turn;
  if (!ms.length) return null;
  if (level === 0) { // 新手：多半出最小的能出牌，偶爾忘了出
    if (g.last && rng() < .22) return null;
    const s = ms.filter(m => !POWER[m.kind]); const l = (s.length ? s : ms).sort((a, b) => (g.last ? 0 : b.n - a.n) * (rng() < .5) || a.key - b.key);
    return l[Math.min(l.length - 1, Math.floor(rng() * rng() * 3))];
  }
  if (level === 1) return quick(g, ms);
  // 高手：沒看到的牌隨機分給別人，每個候選都往後模擬
  const hand = g.hands[p], fin = ms.find(m => m.n === hand.length); if (fin) return fin;
  const rank = ms.map(m => [burden(hand.filter(c => !m.cards.includes(c))) + (POWER[m.kind] ? .8 : 0) - m.n * .05, m]).sort((a, b) => a[0] - b[0]);
  const cand = rank.slice(0, 6).map(x => x[1]); if (g.last) cand.push(null);
  const q = quick(g, ms); if (q && !cand.includes(q)) cand.push(q);
  if (cand.length === 1) return cand[0];
  const seen = new Set([...g.seen, ...hand]), unseen = []; for (let c = 0; c < 52; c++) if (!seen.has(c)) unseen.push(c);
  const sum = cand.map(() => 0);
  for (let t = 0; t < 60; t++) {
    shuffle(unseen, rng); const hs = []; let at = 0;
    for (let i = 0; i < 3; i++) hs[i] = i === p ? hand : unseen.slice(at, at += g.hands[i].length);
    cand.forEach((m, i) => {
      const s = clone({ ...g, hands: hs }); m ? play(s, m.cards) : pass(s);
      for (let k = 0; k < 90 && s.phase === 'play'; k++) { const mm = moves(s), a = mm.length ? quick(s, mm) : null; a ? play(s, a.cards) : s.last ? pass(s) : play(s, mm[0].cards); }
      sum[i] += s.result ? s.result.gain[p] : 0;
    });
  }
  let b = 0; for (let i = 1; i < cand.length; i++) if (sum[i] > sum[b]) b = i;
  return cand[b];
}
const hint = g => { const ms = moves(g); return ms.length ? quick(g, ms) || ms.sort((a, b) => a.key - b.key)[0] : null; };
root.BigTwo = { R, S, KIND, classify, beats, combos, moves, legal, newGame, deal, play, pass, penalty, decide, hint, text };
})(globalThis);
