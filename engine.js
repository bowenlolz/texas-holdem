// 無限注德州撲克引擎。牌為 0–51：點數 = c>>2（0 是 2，12 是 A），花色 = c&3。
// 牌局狀態 g 是純 JSON，可直接存檔。
(root => {
const RANKS = '2 3 4 5 6 7 8 9 10 J Q K A'.split(' ');
const HANDS = ['高牌', '一對', '兩對', '三條', '順子', '同花', '葫蘆', '四條', '同花順'];
const LEVELS = [[10, 20], [15, 30], [25, 50], [50, 100], [75, 150], [100, 200], [200, 400], [400, 800], [600, 1200], [1000, 2000], [1500, 3000], [2500, 5000], [4000, 8000], [6000, 12000]];
const HANDS_PER_LEVEL = 8, ANTE_FROM = 4; // 錦標賽從第 5 級開始收前注，每人約大盲的八分之一
function level(hand, antes, per = HANDS_PER_LEVEL) { // per：每幾手升一級
  const i = Math.min(LEVELS.length - 1, Math.floor((hand - 1) / per)), [sb, bb] = LEVELS[i];
  return { sb, bb, ante: antes && i >= ANTE_FROM ? Math.ceil(bb / 40) * 5 : 0, top: i === LEVELS.length - 1 };
}
const fmt = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
const rank = c => c >> 2, suit = c => c & 3;

function straightHigh(m) {
  for (let h = 12; h >= 4; h--) if (((m >> (h - 4)) & 31) === 31) return h;
  return (m & 0x100f) === 0x100f ? 3 : -1; // A2345
}
function pack(cat, ks) { let s = cat; for (let i = 0; i < 5; i++) s = s * 13 + (ks[i] || 0); return s; }

// 5 到 7 張牌的強度，數字越大越強；同分即平手
function score(cards) {
  const n = new Array(13).fill(0), sc = [0, 0, 0, 0], sm = [0, 0, 0, 0];
  let mask = 0;
  for (const c of cards) { const r = c >> 2, s = c & 3; n[r]++; sc[s]++; sm[s] |= 1 << r; mask |= 1 << r; }
  const fs = sc.findIndex(x => x >= 5);
  if (fs >= 0) { const h = straightHigh(sm[fs]); if (h >= 0) return pack(8, [h]); }
  const quads = [], trips = [], pairs = [], all = [];
  for (let r = 12; r >= 0; r--) {
    if (!n[r]) continue;
    all.push(r);
    if (n[r] === 4) quads.push(r); else if (n[r] === 3) trips.push(r); else if (n[r] === 2) pairs.push(r);
  }
  const rest = (k, ...no) => all.filter(r => !no.includes(r)).slice(0, k);
  if (quads.length) return pack(7, [quads[0], ...rest(1, quads[0])]);
  if (trips.length && (trips.length > 1 || pairs.length)) return pack(6, [trips[0], Math.max(trips[1] ?? -1, pairs[0] ?? -1)]);
  if (fs >= 0) return pack(5, rest(13).filter(r => sm[fs] >> r & 1).slice(0, 5));
  const h = straightHigh(mask);
  if (h >= 0) return pack(4, [h]);
  if (trips.length) return pack(3, [trips[0], ...rest(2, trips[0])]);
  if (pairs.length > 1) return pack(2, [pairs[0], pairs[1], ...rest(1, pairs[0], pairs[1])]);
  if (pairs.length) return pack(1, [pairs[0], ...rest(3, pairs[0])]);
  return pack(0, rest(5));
}
function handName(s) {
  const cat = Math.floor(s / 13 ** 5), a = Math.floor(s / 13 ** 4) % 13, b = Math.floor(s / 13 ** 3) % 13;
  if (cat === 8 && a === 12) return '皇家同花順';
  if (cat === 2) return `兩對 ${RANKS[a]} 和 ${RANKS[b]}`;
  if (cat === 4 || cat === 8 || cat === 5) return `${HANDS[cat]}，最大 ${RANKS[a]}`;
  return `${HANDS[cat]} ${RANKS[a]}`;
}
function bestFive(cards) {
  let best = -1, out = cards;
  const n = cards.length;
  if (n <= 5) return cards.slice();
  for (let i = 0; i < n; i++) for (let j = i + (n - 6); j < n; j++) {
    if (n === 7 && i === j) continue;
    const five = cards.filter((_, k) => k !== i && k !== j);
    if (five.length !== 5) continue;
    const s = score(five);
    if (s > best) { best = s; out = five; }
  }
  return out;
}
function shuffle(a, rng) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function newGame(names, chips = 2000, rng = Math.random) {
  return { players: names.map(name => ({ name, chips, cards: [], bet: 0, total: 0, folded: true, allin: false, acted: false, actedAt: 0, last: '' })),
    button: Math.floor(rng() * names.length), hand: 0, phase: 'done', board: [], deck: [], toAct: -1, results: [], log: [] };
}
const inHand = g => g.players.filter(p => !p.folded);
const pot = g => g.players.reduce((s, p) => s + p.total, 0);
function next(g, i, ok) {
  for (let k = 1; k <= g.players.length; k++) { const j = (i + k) % g.players.length; if (ok(g.players[j])) return j; }
  return -1;
}
function put(p, n) { n = Math.min(n, p.chips); p.chips -= n; p.bet += n; p.total += n; if (!p.chips) p.allin = true; }
const say = (g, t) => g.log.push(t);

function startHand(g, rng = Math.random) {
  const alive = p => p.chips > 0;
  if (g.players.filter(alive).length < 2) return false;
  g.hand++;
  // 每個人的公開打法紀錄（跟著選手換桌）：n 手數、v 入池、r 翻牌前加注、o 翻牌後可先下注的次數、b 其中真的下注
  for (const [i, p] of g.players.entries()) {
    if (p.out || p.empty || !g.acts?.length) continue;
    const mine = g.acts.filter(a => a.i === i), pf = mine.filter(a => !a.s), free = mine.filter(a => a.s && !a.cur), h = p.seen ||= { n: 0, v: 0, r: 0, o: 0, b: 0 };
    if (h.n >= 150) for (const k in h) h[k] /= 2;
    h.n++; h.v += pf.some(a => a.t === 'r' || a.t === 'c'); h.r += pf.some(a => a.t === 'r'); h.o += free.length; h.b += free.filter(a => a.t === 'r').length;
  }
  ({ sb: g.sb, bb: g.bb, ante: g.ante } = level(g.hand, g.antes, g.per));
  g.deck = shuffle([...Array(52).keys()], rng);
  Object.assign(g, { board: [], results: [], phase: 'preflop', reveal: false, acts: [], raises: 0, preRaises: 0, currentBet: g.bb, lastRaise: g.bb, showdown: false });
  g.log = g.log.slice(-160);
  for (const p of g.players) Object.assign(p, { bet: 0, total: 0, folded: p.chips <= 0, out: p.chips <= 0, allin: false, acted: false, actedAt: 0, last: '', cards: [] });
  g.button = next(g, g.button, alive);
  const headsUp = g.players.filter(alive).length === 2;
  const sb = headsUp ? g.button : next(g, g.button, alive), bb = next(g, sb, alive);
  g.bbSeat = bb;
  for (let k = 0; k < 2; k++) for (const p of g.players) if (!p.out) p.cards.push(g.deck.pop());
  // 前注直接進底池，不算本輪下注
  if (g.ante) for (const p of g.players) if (!p.out) { put(p, g.ante); p.bet = 0; if (p.allin) p.last = '全下'; }
  put(g.players[sb], g.sb); g.players[sb].last = '小盲';
  put(g.players[bb], g.bb); g.players[bb].last = '大盲';
  say(g, `# 第 ${g.hand} 手，盲注 ${g.sb}/${g.bb}${g.ante ? `，前注 ${g.ante}` : ''}`);
  seek(g, bb);
  return true;
}

function needs(g, p) {
  if (p.folded || p.allin) return false;
  const others = inHand(g).filter(q => q !== p);
  if (others.every(q => q.allin) && p.bet >= Math.max(...others.map(q => q.bet))) return false;
  return !p.acted || p.bet < g.currentBet;
}
function seek(g, from) {
  g.toAct = next(g, from, p => needs(g, p));
  if (g.toAct < 0 && inHand(g).length > 1 && inHand(g).filter(p => !p.allin).length <= 1) g.reveal = true;
}

function legal(g, i = g.toAct) {
  const p = g.players[i], toCall = Math.min(p.chips, Math.max(0, g.currentBet - p.bet)), max = p.bet + p.chips;
  const reopened = !p.acted || g.currentBet - p.actedAt >= g.lastRaise;
  const canRaise = max > g.currentBet && reopened && inHand(g).some(q => q !== p && !q.allin);
  return { toCall, canRaise, max, min: Math.min(max, g.currentBet + g.lastRaise) };
}

// type: 'fold' | 'call'（跟注或過牌）| 'raise'（to 為加注後的本輪總額）
function act(g, type, to) {
  const i = g.toAct, p = g.players[i], L = legal(g);
  if (type === 'raise' && !L.canRaise) type = 'call';
  // 公開的下注紀錄，職業強度用來讀牌
  const note = { i, s: Math.max(0, g.board.length - 2), t: type === 'raise' ? 'r' : type === 'fold' ? 'f' : L.toCall ? 'c' : 'x', call: L.toCall, pot: pot(g), cur: g.currentBet, stack: p.chips + p.bet };
  if (type === 'fold') { p.folded = true; p.last = '棄牌'; }
  else if (type === 'call') { put(p, L.toCall); p.last = L.toCall ? (p.allin ? `全下 ${fmt(p.bet)}` : `跟注 ${fmt(L.toCall)}`) : '過牌'; }
  else {
    to = Math.max(L.min, Math.min(L.max, Math.round(to)));
    const opening = g.currentBet === 0, diff = to - g.currentBet;
    put(p, to - p.bet);
    if (diff >= g.lastRaise) g.lastRaise = diff;
    g.currentBet = to; g.raises++;
    if (g.phase === 'preflop') g.preRaises++;
    p.last = p.allin ? `全下 ${fmt(to)}` : opening ? `下注 ${fmt(to)}` : `加注到 ${fmt(to)}`;
  }
  note.to = p.bet; (g.acts ||= []).push(note);
  p.acted = true; p.actedAt = g.currentBet;
  say(g, `${p.name}${p.last}`);
  if (inHand(g).length === 1) { g.toAct = -1; finish(g); } else seek(g, i);
}

// 本輪下注結束（toAct 為 -1）後呼叫：發下一條街或攤牌
function advance(g) {
  if (g.phase === 'done' || g.toAct >= 0) return;
  if (g.phase === 'river') return finish(g);
  for (const p of g.players) { p.bet = 0; p.acted = false; p.actedAt = 0; if (!p.folded && !p.allin) p.last = ''; }
  Object.assign(g, { currentBet: 0, lastRaise: g.bb, raises: 0 });
  g.phase = { preflop: 'flop', flop: 'turn', turn: 'river' }[g.phase];
  g.deck.pop(); // 燒牌
  const fresh = [];
  for (let k = g.phase === 'flop' ? 3 : 1; k--;) fresh.push(g.deck.pop());
  g.board.push(...fresh);
  say(g, `${{ flop: '翻牌', turn: '轉牌', river: '河牌' }[g.phase]}：${fresh.map(cardText).join(' ')}`);
  seek(g, g.button);
}
const cardText = c => '♣♦♥♠'[c & 3] + RANKS[c >> 2];

function finish(g) {
  const ps = g.players, live = ps.map((p, i) => i).filter(i => !ps[i].folded);
  // 退回沒人跟的部分
  const top = ps.map((p, i) => i).sort((a, b) => ps[b].total - ps[a].total);
  const extra = ps[top[0]].total - ps[top[1]].total;
  if (extra > 0) { ps[top[0]].total -= extra; ps[top[0]].chips += extra; }
  const won = ps.map(() => 0);
  g.showdown = live.length > 1; g.reveal = g.showdown;
  const s = ps.map((p, i) => live.includes(i) && g.showdown ? score([...p.cards, ...g.board]) : -1);
  let floor = 0;
  for (const lv of [...new Set(live.map(i => ps[i].total))].sort((a, b) => a - b)) {
    const amount = ps.reduce((t, p) => t + Math.max(0, Math.min(p.total, lv) - floor), 0);
    const can = live.filter(i => ps[i].total >= lv), best = Math.max(...can.map(i => s[i]));
    const win = [];
    for (let k = 1; k <= ps.length; k++) { const j = (g.button + k) % ps.length; if (can.includes(j) && s[j] === best) win.push(j); }
    win.forEach((j, k) => won[j] += Math.floor(amount / win.length) + (k < amount % win.length ? 1 : 0));
    floor = lv;
  }
  g.finalPot = pot(g);
  won.forEach((w, i) => { if (w) ps[i].chips += w; });
  g.results = won.map((w, i) => ({ i, amount: w, name: g.showdown ? handName(s[i]) : '', five: g.showdown && w ? bestFive([...ps[i].cards, ...g.board]) : [] })).filter(r => r.amount);
  if (g.showdown) for (const i of live) say(g, `${ps[i].name}亮牌 ${ps[i].cards.map(cardText).join(' ')}，${handName(s[i])}`);
  for (const r of g.results) say(g, `${ps[r.i].name}贏得 ${fmt(r.amount)}`);
  for (const p of ps) { p.bet = 0; p.total = 0; }
  g.phase = 'done'; g.toAct = -1;
}

// ── 電腦玩家：只看自己的手牌與公開資訊 ──
const pre = (a, b) => { const x = Math.max(a >> 2, b >> 2), y = Math.min(a >> 2, b >> 2); return x === y ? 20 + x * 2 : x * 1.6 + y + ((a & 3) === (b & 3) ? 3 : 0) - Math.min(4, x - y - 1); };
function equity(cards, board, opps, tight, sims, rng) {
  const seen = new Set([...cards, ...board]), deck = [...Array(52).keys()].filter(c => !seen.has(c));
  let won = 0;
  for (let t = 0; t < sims; t++) {
    let n = 0;
    const draw = () => { const j = n + Math.floor(rng() * (deck.length - n)); [deck[n], deck[j]] = [deck[j], deck[n]]; return deck[n++]; };
    const hands = [];
    for (let o = 0; o < opps; o++) {
      let h = [draw(), draw()];
      // 對手加注過，就假設他的起手牌較強
      if (o < tight) { const h2 = [draw(), draw()]; if (pre(...h2) > pre(...h)) h = h2; }
      hands.push(h);
    }
    const b = board.slice(); while (b.length < 5) b.push(draw());
    const me = score([...cards, ...b]);
    let ties = 1, lost = false;
    for (const h of hands) { const s = score([...h, ...b]); if (s > me) { lost = true; break; } if (s === me) ties++; }
    if (!lost) won += 1 / ties;
  }
  return won / sims;
}
// 位置：0 是翻牌後最先動，1 是最後動（莊家），只算還沒棄牌的人
function position(g, i) {
  const n = g.players.length, order = [];
  for (let k = 1; k <= n; k++) { const j = (g.button + k) % n; if (!g.players[j].folded) order.push(j); }
  return order.length > 1 ? order.indexOf(i) / (order.length - 1) : 1;
}
// 獎金壓力 0–1：越接近進圈越高，進圈後剩名次獎金的壓力，剩兩人歸零。g.tour 是公開資訊 { left, paid, avg }
function pressure(g) {
  const t = g.tour;
  if (!t?.paid || t.left < 3) return 0;
  return t.left > t.paid ? Math.max(0, 1 - (t.left - t.paid - 1) / (t.paid * .6 + 1)) : .35;
}
// tight 緊、aggr 兇、bluff 詐唬、trap 慢打，皆 0–1；level 強度：0 新手、1 普通、2 高手
// 新手常看錯牌力、捨不得棄牌、少加注；高手估得準、個性往緊兇修正，並把對手下注當成有牌的訊號
// 各項調整的幅度，由新舊版同牌換邊對打調出來；aware 依強度，push 是改打全下或棄牌的大盲數
const TUNE = { aware: [0, .6, 1], mid: 1, pr: .4, pc: .8, pb: .1, pf: .6, pa: .06, icm: 2, push: 10, open: 1.35, call: 1.8 };
function decide(g, base, rng = Math.random, level = 1, sims = level === 2 ? 400 : 260) {
  if (level === 3) { if (root.Pro) return root.Pro.pro(g, base, rng); level = 2; }
  let st = base;
  if (level === 0) st = { tight: st.tight * .3 - .5, aggr: st.aggr * .3, bluff: st.bluff * .5 };
  if (level === 2) st = { tight: st.tight * .2 + .6, aggr: st.aggr * .2 + .95, bluff: st.bluff * .1 + .05 };
  const trap = (base.trap || 0) * [.4, 1, .6][level];
  const i = g.toAct, p = g.players[i], L = legal(g), P = pot(g), n = inHand(g).length - 1, share = 1 / (n + 1);
  const eq = equity(p.cards, g.board, n, level ? g.preRaises : 0, sims, rng) + (rng() - .5) * [.3, .05, 0][level];
  // 新手不看位置與獎金；普通打六成
  const aware = TUNE.aware[level], a = (position(g, i) - TUNE.mid) * aware, icm = pressure(g) * aware * TUNE.icm;
  const stack = p.chips + p.bet, risk = L.toCall / stack, bully = icm && stack > g.tour.avg * 1.3 ? icm : 0;
  const raise = to => {
    if (!L.canRaise) return ['call'];
    if (to - p.bet > p.chips * .6) to = eq > .62 ? L.max : 0;
    return to ? ['raise', Math.max(L.min, Math.round(to / 5) * 5)] : ['call'];
  };
  const size = () => g.currentBet + (P + L.toCall) * (.4 + rng() * .4);
  if (g.phase === 'preflop') {
    const rel = eq / share, commit = risk;
    // 籌碼不到十個大盲：不是全下就是棄牌
    const bbs = stack / g.bb;
    if (aware && TUNE.push && bbs <= TUNE.push && L.canRaise) {
      const need = (g.raises ? TUNE.call : TUNE.open) - (a + aware / 2) * .5 - (TUNE.push - bbs) * .03 - st.aggr * .1 + st.tight * .1 + icm * .3 * (1 - bully / 2);
      if (rel > need) return ['raise', L.max];
      return [!L.toCall || L.toCall / (P + L.toCall) < eq * .8 && risk < .15 ? 'call' : 'fold'];
    }
    if (rel > 1.75 - st.aggr * .35 - a * TUNE.pr - bully * .1 && g.raises < 2 + (eq > .5) && rng() < .45 + st.aggr * .5) return raise(g.raises ? g.currentBet * 2.6 : g.bb * (2.3 + rng()));
    if (!L.toCall) return ['call'];
    if (!g.raises && rng() < st.bluff * (.25 + a * .5) + bully * .12) return raise(g.bb * 2.5);
    const need = n === 1 ? L.toCall / (P + L.toCall) / share + st.tight * .1 : .92 + st.tight * .4 + (g.raises ? .1 : 0) + commit * .8 - (g.ante ? .06 : 0) - a * TUNE.pc + icm * commit * .6; // 有前注時底池較大，跟寬一點
    return [rel > need ? 'call' : 'fold'];
  }
  if (!L.toCall) {
    // 慢打：牌很強卻先過牌，等別人下注再加注
    if (trap && g.phase !== 'river' && eq > share * .6 + .4 && rng() < trap) return ['call'];
    if (eq > share * .8 + .3 - st.aggr * .08 - a * TUNE.pb && rng() < .4 + st.aggr * .55) return raise(size());
    if (n < 3 && rng() < st.bluff * .45 * (1 + a * TUNE.pf)) return raise(size());
    return ['call'];
  }
  const odds = L.toCall / (P + L.toCall), adj = eq - Math.min(.12, .16 * odds + .03 * g.raises) + a * TUNE.pa - icm * risk * .12;
  if (adj > share * .5 + .42 && (g.raises < 3 || eq > .85) && rng() < .3 + st.aggr * .6 + trap * .4) return raise(size() + g.currentBet * .5);
  if (g.raises === 1 && n === 1 && rng() < st.bluff * .12) return raise(size());
  return [adj > odds + st.tight * .08 - .02 ? 'call' : 'fold'];
}

// ── 多桌錦標賽：g 是玩家（座位 0）那桌，g.field.tables 是其他桌，每桌固定 9 個座位 ──
const SEATS = 9;
const tables = g => [g, ...g.field.tables], living = t => t.players.filter(p => p.chips > 0).length;
const left = g => tables(g).reduce((s, t) => s + living(t), 0);
// 併桌與補位，玩家永遠留在原桌；回傳換過人的座位與是否少了桌
function reseat(g, rng = Math.random) {
  const before = tables(g).length, need = Math.ceil(left(g) / SEATS), joined = [];
  const pick = a => a[Math.floor(rng() * a.length)], least = ts => ts.reduce((a, b) => living(b) < living(a) ? b : a);
  const move = (from, i, to) => {
    const j = pick(to.players.map((p, k) => k).filter(k => to.players[k].chips <= 0));
    to.players[j] = from.players[i];
    from.players[i] = { name: '', who: 0, chips: 0, cards: [], bet: 0, total: 0, folded: true, allin: false, last: '', out: true, empty: true };
    if (to === g) joined.push(j);
  };
  while (tables(g).length > need) {
    const t = least(g.field.tables);
    g.field.tables = g.field.tables.filter(x => x !== t);
    t.players.forEach((p, i) => p.chips > 0 && move(t, i, least(tables(g))));
  }
  for (;;) {
    const ts = tables(g), lo = least(ts), hi = ts.reduce((a, b) => living(b) > living(a) ? b : a);
    if (living(hi) - living(lo) < 2) break;
    move(hi, pick(hi.players.map((p, i) => i).filter(i => hi.players[i].chips > 0 && (hi !== g || i))), lo);
  }
  return { joined, merged: tables(g).length < before, tables: tables(g).length };
}
// 其他桌同步打完一手；style 由選手編號取得個性
function playOthers(g, style, rng = Math.random) {
  for (const t of g.field.tables) {
    t.hand = g.hand - 1; t.antes = g.antes; t.per = g.per; t.tour = g.tour;
    if (!startHand(t, rng)) continue;
    while (t.phase !== 'done') t.toAct >= 0 ? act(t, ...decide(t, style(t.players[t.toAct].who), rng, Math.min(2, g.level), 50)) : advance(t);
    t.log = []; t.deck = [];
  }
}

root.Poker = { TUNE, position, pressure, level, SEATS, left, reseat, playOthers, RANKS, LEVELS, HANDS_PER_LEVEL, rank, suit, score, handName, bestFive, newGame, startHand, legal, act, advance, pot, inHand, equity, decide, cardText };
})(globalThis);
