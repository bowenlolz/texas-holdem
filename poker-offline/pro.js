// 「職業」強度的決策。只讀自己的底牌與公開資訊（公共牌、籌碼、下注紀錄 g.acts）。
(root => {
// 快速比牌：四個花色的點數遮罩
const BITS = new Uint8Array(8192), STR = new Uint8Array(8192), TOP = [0, 1, 2, 3, 4, 5].map(() => new Uint16Array(8192));
for (let m = 1; m < 8192; m++) {
  BITS[m] = BITS[m >> 1] + (m & 1);
  for (let h = 12; h >= 4 && !STR[m]; h--) if ((m >> (h - 4) & 31) === 31) STR[m] = h + 1;
  if (!STR[m] && (m & 0x100f) === 0x100f) STR[m] = 4;
  for (let k = 1, left = m, got = 0; k < 6; k++) { if (left) { const b = 1 << (31 - Math.clz32(left)); got |= b; left ^= b; } TOP[k][m] = got; }
}
const [, T1, T2, T3, , T5] = TOP;
// 四個花色的點數遮罩 → 可比大小的整數
function val(a, b, c, d) {
  const f = BITS[a] > 4 ? a : BITS[b] > 4 ? b : BITS[c] > 4 ? c : BITS[d] > 4 ? d : 0, all = a | b | c | d;
  if (f && STR[f]) return 8 << 26 | STR[f];
  const q = a & b & c & d;
  if (q) return 7 << 26 | q << 13 | T1[all ^ q];
  const two = a & b | c & d | (a | b) & (c | d), three = a & b & (c | d) | c & d & (a | b);
  if (three) { const t = T1[three], r = two ^ t; if (r) return 6 << 26 | t << 13 | T1[r]; }
  if (f) return 5 << 26 | T5[f];
  if (STR[all]) return 4 << 26 | STR[all];
  if (three) return 3 << 26 | three << 13 | T2[all ^ three];
  if (two) { if (two & two - 1) { const p = T2[two]; return 2 << 26 | p << 13 | T1[all ^ p]; } return 1 << 26 | two << 13 | T3[all ^ two]; }
  return T5[all];
}

// 起手牌強弱：由 169×169 兩兩勝率算出的百分位（千分之幾，越小越強），順序 AA AKs AKo … 22
const PCT = [2,24,38,27,54,44,71,60,94,80,128,100,172,119,198,137,247,134,238,154,262,160,281,163,311,7,77,106,87,148,116,189,166,302,207,377,222,419,232,434,253,449,287,513,317,528,326,558,11,122,216,157,293,204,368,256,459,323,537,320,549,341,588,353,630,362,679,395,721,16,178,332,210,401,271,489,347,606,356,649,383,712,425,745,443,769,471,796,20,229,410,268,477,344,597,389,691,468,787,498,824,522,842,543,851,31,275,504,350,615,392,703,495,814,579,887,621,896,637,923,48,338,573,386,667,465,778,567,860,673,941,697,959,64,359,658,440,760,564,869,643,932,754,995,84,428,736,519,833,640,914,730,986,112,483,805,582,878,685,950,141,624,905,727,968,182,751,977,225];
// 短籌碼全下／跟全下的均衡範圍（%）。列：後面還有 1–8 人；欄：STACKS 個大盲
const STACKS = [2, 4, 6, 8, 10, 13, 17], PUSH = [[[82,74,68,62,57,49,43],[82,49,42,37,34,28,25],[60,42,36,32,26,21,16],[54,34,27,24,19,16,12],[51,30,22,18,15,12,9],[50,23,18,15,12,10,7],[49,21,16,13,10,8,6],[49,18,14,11,9,6,5]],[[98,84,80,75,72,65,59],[98,72,55,50,45,39,35],[98,57,45,38,35,32,26],[98,50,36,32,29,23,19],[98,46,31,26,23,18,15],[98,44,28,23,18,15,11],[98,41,23,19,17,14,10],[98,41,20,16,14,10,9]]], CALL = [[[100,67,51,42,36,30,23],[100,47,32,25,21,16,12],[61,30,22,16,13,10,7],[56,24,17,12,10,7,5],[54,20,13,10,8,6,4],[53,16,11,8,6,5,4],[53,14,9,7,5,4,3],[53,12,8,6,4,4,3]],[[100,90,70,60,51,43,36],[100,84,51,39,32,26,20],[100,53,35,28,23,18,13],[100,48,29,22,17,13,10],[100,46,25,17,14,10,8],[100,45,21,15,11,8,6],[100,43,18,12,9,7,5],[100,42,16,11,8,6,4]]];
const CA = [], CB = [], CP = [], ID = Array.from({ length: 52 }, () => []); // 1326 種底牌
{
  const base = x => { let s = 0; for (let k = 12; k > x; k--) s += 2 * k + 1; return s; };
  for (let a = 0; a < 52; a++) for (let b = 0; b < a; b++) {
    const x = a >> 2, y = b >> 2;
    ID[a][b] = ID[b][a] = CA.length;
    CA.push(a); CB.push(b); CP.push(PCT[base(x) + (x === y ? 0 : 2 * (x - y) - ((a & 3) === (b & 3) ? 1 : 0))] / 1000);
  }
}
const BEST = CP.map((_, i) => i).sort((a, b) => CP[a] - CP[b]);
const M = CA.length, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sig = x => 1 / (1 + Math.exp(-x));
const ROOM = [0, .8, .44, .29, .22, .18, .155, .135, .12]; // 後面還有幾人時的開池範圍
const T = { real: .86, ip: .1, crowd: .035, phi: .06, memo: 1, bets: .45, icm: 1.4, three: .27, bluff3: .3, N: 60, iters: 45, open: 1, floor: .04, resp: 1, mwBet: .03, vs2: .4, vs3: .65, sb: .5 };

function table(t, m, s) {
  const r = t[clamp(m, 1, 8) - 1]; s = clamp(s, 2, 17);
  let k = 0; while (k < 5 && s > STACKS[k + 1]) k++;
  return (r[k] + (r[k + 1] - r[k]) * (s - STACKS[k]) / (STACKS[k + 1] - STACKS[k])) / 100;
}
// 在 i 之後還要行動、尚未棄牌的人數（翻牌前）
function behind(g, i, folded) {
  const n = g.players.length, bb = g.bbSeat ?? 0; let m = 0;
  for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (i === bb) break; if (!g.players[j].out && !folded.has(j)) m++; if (j === bb) break; }
  return m;
}
const mask = cards => { const m = [0, 0, 0, 0]; for (const c of cards) m[c & 3] |= 1 << (c >> 2); return m; };
function valFast(m, a, b) {
  let p = m[0], q = m[1], r = m[2], s = m[3]; const x = 1 << (a >> 2), y = 1 << (b >> 2);
  switch (a & 3) { case 0: p |= x; break; case 1: q |= x; break; case 2: r |= x; break; default: s |= x; }
  switch (b & 3) { case 0: p |= y; break; case 1: q |= y; break; case 2: r |= y; break; default: s |= y; }
  return val(p, q, r, s);
}
function runouts(board, dead, k, rng) {
  if (board.length === 5) return [[]];
  const no = new Set([...board, ...dead]), deck = []; for (let c = 0; c < 52; c++) if (!no.has(c)) deck.push(c);
  const need = 5 - board.length, out = [];
  if (need === 1 && deck.length <= k) return deck.map(c => [c]);
  for (let t = 0; t < k; t++) {
    for (let j = 0; j < need; j++) { const x = j + Math.floor(rng() * (deck.length - j)); [deck[j], deck[x]] = [deck[x], deck[j]]; }
    out.push(deck.slice(0, need));
  }
  return out;
}
// 每種底牌在這個牌面的強度百分位（0 最弱、1 最強，含聽牌的成牌機會）
const seen = new Map;
function strengths(board) {
  const key = board.join(); let e = seen.get(key);
  if (!e) {
    if (seen.size > 40) seen.clear();
    let x = board.reduce((a, c) => a * 53 + c + 1, 7) | 0;
    e = compute(board, () => { x = x + 0x6D2B79F5 | 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; });
    e.order = Uint16Array.from([...Array(M).keys()].filter(i => e[i] >= 0).sort((a, b) => e[a] - e[b]));
    seen.set(key, e);
  }
  return e;
}
function compute(board, rng) {
  const sum = new Float64Array(M), cnt = new Uint16Array(M), dead = new Uint8Array(52), v = new Int32Array(M), rs = runouts(board, [], board.length === 3 ? 16 : 14, rng);
  for (const c of board) dead[c] = 1;
  for (const r of rs) {
    const m = mask([...board, ...r]); for (const c of r) dead[c] = 1;
    const ids = []; for (let i = 0; i < M; i++) if (!dead[CA[i]] && !dead[CB[i]]) { v[i] = valFast(m, CA[i], CB[i]); ids.push(i); }
    const s = Int32Array.from(ids, i => v[i]).sort(), n = s.length, rank = new Map;
    for (let a = 0; a < n;) { let b = a; while (b < n && s[b] === s[a]) b++; rank.set(s[a], (a + b) / 2 / n); a = b; }
    for (const i of ids) { sum[i] += rank.get(v[i]); cnt[i]++; }
    for (const c of r) dead[c] = 0;
  }
  const e = new Float32Array(M); for (let i = 0; i < M; i++) e[i] = cnt[i] ? sum[i] / cnt[i] : -1;
  return e;
}

// ── 讀牌：只用公開的下注紀錄 g.acts，把每個人可能的底牌加上權重 ──
function ranges(g, rng) {
  const n = g.players.length, W = g.players.map(p => p.folded ? null : new Float32Array(M).fill(1)), folded = new Set, S = {}, fl = T.floor;
  const mul = (i, f) => { const w = W[i]; if (w) for (let c = 0; c < M; c++) w[c] *= f(c); };
  const top = (x, soft = .025) => c => fl + (1 - fl) * sig((x - CP[c]) / Math.max(.006, Math.min(soft, x * .25)));
  let raises = 0, wide = 1;
  // 觀察到的習慣和一般人相比：手數少時幾乎不調整
  const habit = g.players.map(p => { const h = T.memo && p.seen || { n: 0, v: 0, r: 0, o: 0, b: 0 }, fair = clamp(1.3 / g.players.filter(q => !q.out).length + .08, .16, .7);
    return { bet: (h.b + T.bets * 12) / (h.o + 12) / T.bets, open: clamp((h.r + fair * 25) / (h.n + 25) / fair, .5, 2.5), call: clamp((h.v + fair * 1.5 * 25) / (h.n + 25) / (fair * 1.5), .6, 2) }; });
  for (const a of g.acts || []) {
    const { i, s, t } = a;
    if (s === 0) {
      if (t === 'f') { folded.add(i); continue; }
      const m = behind(g, i, folded), bbs = a.stack / g.bb, big = a.to > a.stack * .5;
      if (t === 'r') {
        let x = raises === 0 ? (ROOM[clamp(m, 1, 8)] || .1) * (g.ante ? 1.15 : 1) * 1.15 : raises === 1 ? clamp(wide * .33, .045, .2) : .035;
        if (raises === 0 && big && bbs < 20) x = table(PUSH[g.ante ? 1 : 0], m || 1, bbs);
        else if (raises && big && bbs < 20) x = clamp(wide * .5, .05, .4);
        x = clamp(x * habit[i].open, .02, .95); mul(i, top(x)); raises++; wide = x;
      } else if (t === 'c') {
        const cheap = a.call / (a.pot + a.call), x = raises === 0 ? .6 : raises === 1 ? clamp(.12 + wide * .55 + (.33 - cheap) * .8, .1, .7) : clamp(wide * 1.2, .05, .2) * habit[i].call, y = a.call > a.stack * .5 ? 0 : raises ? .035 : .1;
        mul(i, c => top(x, .05)(c) * (CP[c] < y ? .3 : 1));
      } else mul(i, c => CP[c] < .1 ? .35 : 1);
    } else {
      if (t === 'f') { folded.add(i); continue; }
      if (!W[i]) continue;
      const b = s + 2, e = S[s] ||= strengths(g.board.slice(0, b)), w = W[i];
      // 以他目前範圍內的百分位來看，而不是全部 1326 種
      const q = within(w, e);
      if (t === 'r') {
        const size = clamp((a.to - a.cur + (a.cur ? a.call * .5 : 0)) / Math.max(1, a.pot + a.call), .2, 2), v = a.cur ? .2 : clamp(.5 - size * .16, .22, .46), bl = clamp((a.cur ? .1 : [0, .42, .34, .27][s]) * T.resp * habit[i].bet ** 2, .03, 1);
        mul(i, c => q[c] < 0 ? 0 : bl + (1 - bl) * sig((q[c] - (1 - v)) / .07));
      } else if (t === 'c') {
        const size = a.call / Math.max(1, a.pot - a.call), def = clamp(1 / (1 + size) + .02, .3, .85), slow = s === 3 ? .45 : .6;
        mul(i, c => q[c] < 0 ? 0 : (.05 + .95 * sig((q[c] - (1 - def)) / .06)) * (q[c] > .93 ? slow : 1));
      } else mul(i, c => q[c] < 0 ? 0 : 1 - .5 * sig((q[c] - .72) / .07));
    }
  }
  const dead = new Uint8Array(52); for (const c of g.board) dead[c] = 1;
  W.forEach(w => { if (w) for (let c = 0; c < M; c++) if (dead[CA[c]] || dead[CB[c]]) w[c] = 0; });
  return { W, S, wide, raises, folded };
}
function within(w, e) {
  const ids = e.order; let tot = 0; for (const i of ids) tot += w[i];
  const q = new Float32Array(M).fill(-1); let acc = 0;
  for (const i of ids) { q[i] = (acc + w[i] / 2) / tot; acc += w[i]; }
  return q;
}
// 依權重抽底牌
function sampler(w, dead) {
  const ids = [], cum = []; let t = 0;
  for (let i = 0; i < M; i++) if (w[i] > 0 && !dead[CA[i]] && !dead[CB[i]]) { t += w[i]; ids.push(i); cum.push(t); }
  return rng => { const x = rng() * t; let a = 0, b = cum.length - 1; while (a < b) { const m = a + b >> 1; if (cum[m] > x) b = m; else a = m + 1; } return ids[a]; };
}
// 對多個範圍的勝率；fold[j] 為該對手棄牌的強度門檻，回傳各種結果
function versus(me, board, ws, sims, rng, e, cut) {
  const dead = new Uint8Array(52); for (const c of [...me, ...board]) dead[c] = 1;
  const pick = ws.map(w => sampler(w, dead)), bm = mask(board), need = 5 - board.length; let win = 0, all = 0, callers = 0, n = 0;
  const used = new Uint8Array(52), h = [];
  for (let t = 0; t < sims; t++) {
    used.set(dead); h.length = 0; let ok = true, live = 0;
    for (const f of pick) { let c, k = 0; do c = f(rng); while ((used[CA[c]] || used[CB[c]]) && ++k < 20); if (k >= 20) { ok = false; break; } used[CA[c]] = used[CB[c]] = 1; h.push(c); }
    if (!ok) continue;
    n++;
    const m = bm.slice(); for (let k = 0; k < need;) { const c = Math.floor(rng() * 52); if (used[c]) continue; used[c] = 1; m[c & 3] |= 1 << (c >> 2); k++; }
    const v = valFast(m, me[0], me[1]); let tie = 1, lost = false;
    h.forEach((c, j) => { if (cut && e(c) < cut[j]) return; live++; if (lost) return; const x = valFast(m, CA[c], CB[c]); if (x > v) lost = true; else if (x === v) tie++; });
    if (!live) all++; else { callers += live; if (!lost) win += 1 / tie; }
  }
  const met = n - all;
  return { eq: met ? win / met : .5, folds: n ? all / n : 0, callers: met ? callers / met : 0 };
}

// ── 單挑底池：把雙方範圍各取樣，現場以 CFR+ 求解這條街的混合策略 ──
function pickHands(w, e, dead, n, rng) {
  const ids = []; let t = 0;
  for (const i of e.order) if (w[i] > 0 && !dead[CA[i]] && !dead[CB[i]]) { ids.push(i); t += w[i]; }
  const out = [], step = t / n; let x = rng() * step, acc = 0;
  for (const i of ids) { acc += w[i]; while (x < acc && out.length < n) { out.push(i); x += step; } }
  return out;
}
function solve(g, i, o, R, risk, rng) {
  const p = g.players[i], q = g.players[o], L = act0(g, i), river = g.board.length === 5, dead = new Uint8Array(52), boardDead = new Uint8Array(52);
  for (const c of g.board) dead[c] = boardDead[c] = 1;
  const e = R.S[g.board.length - 2] ||= strengths(g.board), meId = ID[p.cards[0]][p.cards[1]];
  const mine = [meId, ...pickHands(R.W[i], e, boardDead, T.N, rng)];
  for (const c of p.cards) dead[c] = 1;
  const his = pickHands(R.W[o], e, dead, T.N, rng), A = mine.length, B = his.length;
  if (!B) return null;
  // 兩兩勝率，衝突的牌記 0 權重
  const win = new Float32Array(A * B), ok = new Float32Array(A * B), cnt = new Uint16Array(A * B), va = new Int32Array(A), vb = new Int32Array(B);
  for (const r of runouts(g.board, p.cards, 30, rng)) {
    const m = mask([...g.board, ...r]), hit = c => r.includes(CA[c]) || r.includes(CB[c]);
    for (let a = 0; a < A; a++) va[a] = hit(mine[a]) ? -1 : valFast(m, CA[mine[a]], CB[mine[a]]);
    for (let b = 0; b < B; b++) vb[b] = hit(his[b]) ? -1 : valFast(m, CA[his[b]], CB[his[b]]);
    for (let a = 0, k = 0; a < A; a++) { const x = va[a]; for (let b = 0; b < B; b++, k++) { const y = vb[b]; if (x < 0 || y < 0) continue; cnt[k]++; win[k] += x > y ? 1 : x === y ? .5 : 0; } }
  }
  for (let a = 0, k = 0; a < A; a++) for (let b = 0; b < B; b++, k++) {
    const x = mine[a], y = his[b]; ok[k] = CA[x] === CA[y] || CA[x] === CB[y] || CB[x] === CA[y] || CB[x] === CB[y] ? 0 : 1;
    win[k] = ok[k] ? cnt[k] ? win[k] / cnt[k] : .5 : 0;
  }
  // 下注樹。lv：本輪下注額；超過對手籌碼的部分會退回，先扣掉
  const cap = Math.min(p.bet + p.chips, q.bet + q.chips), start = [p.bet, Math.min(q.bet, cap)], pot0 = total(g) - (q.bet - start[1]), late = pos(g, i, o);
  const min = g.lastRaise, N = [A, B];
  const node = (who, lv, left, closing, inc) => {
    const owe = lv[1 - who] - lv[who], P = pot0 + lv[0] + lv[1] - start[0] - start[1], acts = [], hi = Math.max(...lv);
    if (owe > 0) acts.push({ k: 'fold', leaf: 'f', by: who, lv });
    const even = [hi, hi];
    acts.push(owe > 0 || closing ? { k: 'call', leaf: 's', lv: even, more: !river && hi < cap } : { k: 'call', ...node(1 - who, lv, left, true, inc) });
    const can = who === 0 && hi === Math.max(...start) && lv[0] === start[0] ? L.canRaise : true;
    if (left && hi < cap && can && (who || p.chips > owe) && (!who || q.chips > 0)) {
      const base = P + owe, to = new Set, spr = (cap - hi) / base;
      for (const f of owe > 0 ? [.75] : river ? [.33, .75, 1.3] : [.33, .75]) { let x = Math.max(hi + inc, hi + f * base); if (x > hi + (cap - hi) * .66) x = cap; to.add(Math.min(cap, Math.round(x))); }
      if (spr < 2) to.add(cap);
      for (const x of to) { const n = lv.slice(); n[who] = x; acts.push({ k: 'raise', to: x, ...node(1 - who, n, left - 1, true, Math.max(inc, x - hi)) }); }
    }
    return { who, acts, R: acts.map(() => new Float32Array(N[who])), sum: null };
  };
  const root = node(0, start, 3, late, min);
  root.sum = root.acts.map(() => new Float32Array(A));
  const put = (lv, k) => lv[k] - start[k];
  const leaf = (n, me, reach) => {
    const K = N[me], O = N[1 - me], out = new Float32Array(K), x = put(n.lv, me), y = put(n.lv, 1 - me), lose = x * (1 + (me ? 0 : risk));
    const fold = n.leaf === 'f', u = fold ? n.by === me ? -lose : pot0 + y : 0, P = pot0 + x + y;
    // 還有下一條街：強牌之後還能多贏一些，後位兌現勝率較容易
    const more = n.more ? T.phi * Math.min(P, cap - n.lv[0]) : 0, edge = n.more ? P * .035 * ((me === 0) === late ? 1 : -1) : 0;
    const a1 = pot0 + y + lose + 2 * more, a0 = -lose - more + edge;
    for (let h = 0; h < K; h++) {
      let s = 0, z = 0;
      if (me === 0) { const at = h * B; for (let j = 0; j < O; j++) { const r = reach[j]; z += r * ok[at + j]; s += r * win[at + j]; } }
      else for (let j = 0, at = h; j < O; j++, at += B) { const r = reach[j], v = ok[at]; z += r * v; s += r * (v - win[at]); }
      out[h] = fold ? u * z : a1 * s + a0 * z;
    }
    return out;
  };
  const sigma = n => {
    const K = N[n.who], m = n.acts.length, out = n.acts.map(() => new Float32Array(K));
    for (let h = 0; h < K; h++) { let t = 0; for (let a = 0; a < m; a++) t += n.R[a][h]; for (let a = 0; a < m; a++) out[a][h] = t > 0 ? n.R[a][h] / t : 1 / m; }
    return out;
  };
  const walk = (n, me, reach, it) => {
    if (n.leaf) return leaf(n, me, reach);
    const s = sigma(n), K = N[me], out = new Float32Array(K);
    if (n.who === me) {
      const us = n.acts.map(c => walk(c, me, reach, it));
      us.forEach((u, a) => { for (let h = 0; h < K; h++) out[h] += s[a][h] * u[h]; });
      us.forEach((u, a) => { const r = n.R[a]; for (let h = 0; h < K; h++) r[h] = Math.max(0, r[h] + u[h] - out[h]); });
      if (n.sum) s.forEach((x, a) => { for (let h = 0; h < K; h++) n.sum[a][h] += x[h] * it; });
    } else n.acts.forEach((c, a) => {
      const r = new Float32Array(reach.length); for (let h = 0; h < r.length; h++) r[h] = reach[h] * s[a][h];
      const u = walk(c, me, r, it); for (let h = 0; h < K; h++) out[h] += u[h];
    });
    return out;
  };
  const ra = new Float32Array(A).fill(1); ra[0] = .02; const rb = new Float32Array(B).fill(1);
  for (let it = 1; it <= T.iters; it++) { walk(root, 1, ra, it); walk(root, 0, rb, it); }
  // 去掉很少用的選項，再依比例抽一個
  const w = root.acts.map((_, a) => root.sum[a][0]), t = w.reduce((x, y) => x + y, 0), f = w.map(x => x / t < .12 ? 0 : x);
  let x = rng() * f.reduce((a, b) => a + b, 0), k = 0; while (k < f.length - 1 && (x -= f[k]) > 0) k++;
  while (!f[k] && k) k--;
  const c = root.acts[k];
  return c.k === 'raise' ? ['raise', c.to] : [c.k];
}
const total = g => g.players.reduce((s, p) => s + p.total, 0), act0 = (g, i) => root.Poker.legal(g, i);
// 我是否在 o 之後行動（翻牌後）
function pos(g, i, o) { const n = g.players.length, d = j => (j - g.button - 1 + n) % n; return d(i) > d(o); }

function pro(g, base, rng) {
  const i = g.toAct, p = g.players[i], L = act0(g, i), P = total(g), R = ranges(g, rng), foes = g.players.map((_, j) => j).filter(j => j !== i && !g.players[j].folded);
  const press = root.Poker.pressure(g), stack = p.chips + p.bet, big = press && stack > g.tour.avg * 1.3, risk = press * T.icm * (big ? .6 : 1);
  const eff = Math.min(stack, Math.max(...foes.map(j => g.players[j].chips + g.players[j].bet))), frac = L.toCall / stack;
  const nice = x => ['raise', x >= L.max * .97 ? L.max : clamp(Math.round(x / 5) * 5, L.min, L.max)];
  const lean = 1 + ((base.aggr ?? .5) - .5) * .12 - ((base.tight ?? .5) - .5) * .12; // 個性只留下一點點差別
  // 跟注划不划算：贏得底池對上輸掉跟注額，risk 讓輸掉的籌碼更痛
  const callEV = (eq, real, cost, pot) => eq * real * (pot + cost * (1 + risk * frac)) - cost * (1 + risk * frac);
  if (g.phase === 'preflop') {
    const me = CP[ID[p.cards[0]][p.cards[1]]], m = behind(g, i, R.folded), bbs = eff / g.bb, ante = g.ante ? 1 : 0, bb = i === g.bbSeat;
    const suited = (p.cards[0] & 3) === (p.cards[1] & 3), pair = p.cards[0] >> 2 === p.cards[1] >> 2, gap = Math.abs((p.cards[0] >> 2) - (p.cards[1] >> 2));
    const inIt = foes.filter(j => (g.acts || []).some(a => a.i === j && a.t !== 'x')), limp = !R.raises && inIt.length;
    // 全下的期望值。已加注的人用他範圍的前段來跟（面對再加注時範圍更強、更少棄牌），還沒動的人用均衡跟注表
    const shove = (pot, cost) => {
      let none = 1, top = null, best = -1;
      const base = table(CALL[ante], m || 1, bbs) * Math.max(.3, 1 - risk * .35);
      for (const j of foes) {
        const q = g.players[j], raised = R.raises && inIt.includes(j) && (g.acts.some(a => a.i === j && a.t === 'r'));
        let w = new Float32Array(M), x;
        if (q.allin) { x = 1; w = R.W[j]; }
        else if (inIt.includes(j)) {
          x = raised ? clamp(R.raises > 1 ? T.vs3 : T.vs2 + 1.5 / bbs, .1, .95) : .22;
          const src = R.W[j]; let all = 0, acc = 0; for (let c = 0; c < M; c++) all += src[c];
          for (const c of BEST) { if (acc < all * x) w[c] = src[c]; else w[c] = src[c] * .02; acc += src[c]; }
        } else { x = R.raises ? Math.min(base, R.wide * .3) : base; for (let c = 0; c < M; c++) w[c] = CP[c] < Math.max(x, .02) ? 1 : .01; }
        none *= 1 - x; if (x >= best) { best = x; top = w; }
      }
      const eq = versus(p.cards, [], [top], 700, rng).eq;
      return none * pot + (1 - none) * (eq * (pot + eff - p.bet - L.toCall) - (1 - eq) * cost * (1 + risk));
    };
    if (!R.raises) {
      const open = (m === 1 && g.button !== i ? T.sb : ROOM[clamp(m, 1, 8)] || .3) * lean * T.open * (g.ante ? 1.15 : 1) * (limp ? .7 : 1) * (1 - risk * (big ? 0 : .2)) * (big ? 1.2 : 1);
      if (bbs <= 11 && L.canRaise) {
        const ev = shove(P, Math.min(p.chips, eff - p.bet));
        if (ev > (bb ? P * .4 : 0)) return ['raise', L.max];
        return [L.toCall ? 'fold' : 'call'];
      }
      if (L.canRaise && (me < open - .02 || me < open + .02 && rng() < .5)) return nice(g.bb * ((m === 1 ? 2.7 : 2.3) + inIt.length) + (g.ante ? g.bb * .2 : 0));
      if (!L.toCall) return ['call'];
      if (limp && L.toCall <= g.bb && bbs > 20 && me < .5 && (suited || pair) || m === 1 && L.toCall < g.bb && me < .75) return ['call'];
      return ['fold'];
    }
    // 有人加注：先算對他們範圍的勝率
    const live = inIt.slice(0, 4), ws = live.map(j => R.W[j]), eq = versus(p.cards, [], ws, 1200, rng).eq, ip = live.every(j => pos(g, i, j)), wait = foes.length - live.length;
    const allin = L.toCall >= p.chips || live.every(j => g.players[j].allin) || L.toCall > stack * .45;
    let real = allin ? 1 : T.real + (ip ? T.ip : 0) + (suited ? .05 : 0) + (pair || gap === 1 ? .03 : 0) - (!suited && !pair && gap > 4 ? .05 : 0) - (live.length > 1 ? .04 : 0);
    real -= wait * T.crowd;
    if (L.canRaise && !allin) {
      const cur = g.currentBet, jam = bbs <= 22 || cur * 2.8 > eff * .4;
      if (jam) { const ev = shove(P, Math.min(p.chips, eff - p.bet)), cv = callEV(eq, real, L.toCall, P); if (ev > Math.max(0, cv) + P * .03) return ['raise', L.max]; }
      else {
        const v = R.raises === 1 ? clamp(R.wide * T.three, .03, .16) * lean : .022, bluff = R.raises === 1 && live.length === 1 && suited && me > v && me < R.wide * 1.3 && rng() < T.bluff3 * (1 - risk);
        if (me < v && rng() < .92 || bluff) return nice(cur * (ip ? 3 : 3.7) + (P - cur * 2) * .25 * (live.length - 1 || 0));
      }
    }
    return [callEV(eq, real, L.toCall, P) > (allin ? 0 : g.bb * .1) ? 'call' : 'fold'];
  }
  if (foes.length === 1) { const a = solve(g, i, foes[0], R, risk, rng); if (a) return a[0] === 'raise' ? nice(a[1]) : a; }
  // 多人底池：模擬「下注後各家以自己範圍的前段繼續」的期望值，選最高的
  const s = g.board.length - 2, e = R.S[s] ||= strengths(g.board), ws = foes.map(j => R.W[j]), river = s === 3, ip = foes.every(j => pos(g, i, j));
  const real = river ? 1 : .9 + (ip ? .08 : 0), eq = versus(p.cards, g.board, ws, 1500, rng).eq;
  let best = L.toCall ? 0 : eq * real * P, pick = [L.toCall ? 'fold' : 'call'];
  if (L.toCall) { const v = callEV(eq, frac > .6 ? 1 : real, L.toCall, P); if (v > best) { best = v; pick = ['call']; } }
  if (L.canRaise && g.raises < 3) {
    const qs = ws.map(w => within(w, e)), base0 = P + L.toCall;
    for (const f of L.toCall ? [.8] : [.45, .8]) {
      let to = g.currentBet + f * base0; if (to < L.min) to = L.min; if (to > L.max * .66) to = L.max;
      const add = to - p.bet, facing = to - g.currentBet, def = clamp(1 - Math.pow(facing / (base0 + facing), 1 / foes.length) + (L.toCall ? .05 : .08), .15, .8);
      const cuts = foes.map((j, k) => { if (g.players[j].allin) return -9; let lo = 2; const q = qs[k]; for (let c = 0; c < M; c++) if (q[c] >= 1 - def && e[c] < lo) lo = e[c]; return lo; });
      const r = versus(p.cards, g.board, ws, 1200, rng, c => e[c], cuts), won = P + r.callers * facing;
      const ev = r.folds * P + (1 - r.folds) * (r.eq * won - (1 - r.eq) * add * (1 + risk * add / stack)) - P * T.mwBet * (1 + f);
      if (ev > best) { best = ev; pick = nice(to); }
    }
  }
  return pick;
}
root.Pro = { pro, pctOf: c => CP[ID[c[0]][c[1]]], T, val };
})(globalThis);
