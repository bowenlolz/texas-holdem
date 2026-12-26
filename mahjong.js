// 日本麻將與台灣麻將。狀態是純資料，可直接存檔。
// 牌種 0–8 萬、9–17 筒、18–26 索、27–30 東南西北、31 白、32 發、33 中；每張牌編號 0–135，牌種是 id>>2；136–143 是花牌（春夏秋冬梅蘭竹菊）
(root => {
const T = id => id >> 2, RED = [16, 52, 88], isRed = (g, id) => g.game === 'jp' && RED.includes(id);
const WIND = ['東', '南', '西', '北'], DRAGON = ['白', '發', '中'], FLOWER = '春夏秋冬梅蘭竹菊', NUM = '一二三四五六七八九';
const tname = t => t < 27 ? NUM[t % 9] + '萬筒索'[t / 9 | 0] : t < 31 ? WIND[t - 27] : DRAGON[t - 31];
const honor = t => t >= 27, edge = t => t >= 27 || t % 9 === 0 || t % 9 === 8;
const asc = (a, b) => a - b, sum = a => a.reduce((x, y) => x + y, 0);
const count = ids => { const c = Array(34).fill(0); for (const id of ids) c[T(id)]++; return c; };
const NEED = g => g.game === 'jp' ? 4 : 5; // 需要幾組面子
const shuffle = (a, rng) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ── 向聽數：每種花色先算出「幾組面子、有沒有雀頭」時最多的搭子數，再合併 ──
const memo = new Map();
function suitTable(c, o) {
  let key = 0; for (let i = 0; i < 9; i++) key = key * 5 + c[o + i];
  let best = memo.get(key); if (best) return best;
  best = Array(12).fill(-1); const a = c.slice(o, o + 9);
  (function go(i, m, p, t) {
    while (i < 9 && !a[i]) i++;
    if (i === 9) { if (t > best[m * 2 + p]) best[m * 2 + p] = t; return; }
    if (a[i] >= 3) { a[i] -= 3; go(i, m + 1, p, t); a[i] += 3; }
    if (i < 7 && a[i + 1] && a[i + 2]) { a[i]--; a[i + 1]--; a[i + 2]--; go(i, m + 1, p, t); a[i]++; a[i + 1]++; a[i + 2]++; }
    if (a[i] >= 2) { a[i] -= 2; if (!p) go(i, m, 1, t); go(i, m, p, t + 1); a[i] += 2; }
    if (i < 8 && a[i + 1]) { a[i]--; a[i + 1]--; go(i, m, p, t + 1); a[i]++; a[i + 1]++; }
    if (i < 7 && a[i + 2]) { a[i]--; a[i + 2]--; go(i, m, p, t + 1); a[i]++; a[i + 2]++; }
    const k = a[i]; a[i] = 0; go(i + 1, m, p, t); a[i] = k;
  })(0, 0, 0, 0);
  if (memo.size > 60000) memo.clear();
  memo.set(key, best); return best;
}
function shanten(c, need, special) { // -1 是和牌、0 是聽牌；要等的牌四張全在自己手上不算聽牌
  const s = steps(c, need, special);
  if (s || !c.includes(4) || sum(c) % 3 !== 1) return s;
  for (let t = 0; t < 34; t++) if (c[t] < 4) { c[t]++; const w = steps(c, need, special) === -1; c[t]--; if (w) return 0; }
  return 1;
}
function steps(c, need, special) {
  let dp = Array(12).fill(-1); dp[0] = 0;
  const join = tb => { const n = Array(12).fill(-1); for (let x = 0; x < 12; x++) if (dp[x] >= 0) for (let y = 0; y < 12; y++) if (tb[y] >= 0) { const m = Math.min(5, (x >> 1) + (y >> 1)), p = (x & 1) + (y & 1); if (p < 2) n[m * 2 + p] = Math.max(n[m * 2 + p], dp[x] + tb[y]); } dp = n; };
  join(suitTable(c, 0)); join(suitTable(c, 9)); join(suitTable(c, 18));
  let hm = 0, hp = 0; for (let i = 27; i < 34; i++) { if (c[i] >= 3) hm++; else if (c[i] === 2) hp++; }
  const h = Array(12).fill(-1); h[Math.min(5, hm) * 2] = hp; if (hp) h[Math.min(5, hm) * 2 + 1] = hp - 1; else if (hm) h[(Math.min(5, hm) - 1) * 2 + 1] = 0;
  join(h);
  let s = 99;
  for (let x = 0; x < 12; x++) if (dp[x] >= 0) { const m = Math.min(need, x >> 1), t = Math.min(dp[x], need - m); s = Math.min(s, 2 * (need - m) - t - (x & 1)); }
  if (special) {
    let pr = 0, kinds = 0, ek = 0, ep = 0; for (let i = 0; i < 34; i++) if (c[i]) { kinds++; if (c[i] > 1) pr++; if (edge(i)) { ek++; if (c[i] > 1) ep = 1; } }
    s = Math.min(s, 6 - pr + Math.max(0, 7 - kinds), 13 - ek - ep);
  }
  return s;
}
const TUNE = { def: 1, look: 1, slip: .12, call: .5 };
const special = (g, p) => g.game === 'jp' && !g.melds[p].length;
const sh = (g, p, c) => shanten(c, NEED(g) - g.melds[p].length, special(g, p));
function waits(g, p, c = count(g.hands[p])) {
  if (sh(g, p, c) !== 0) return [];
  const w = [], out = count(g.melds[p].flatMap(m => m.tiles)); // 吃碰出去的也算自己用掉的
  for (let t = 0; t < 34; t++) if (c[t] + out[t] < 4) { c[t]++; if (sh(g, p, c) === -1) w.push(t); c[t]--; }
  return w;
}
// 和牌拆解：列出所有「面子＋雀頭」的組法
function forms(c, need) {
  const out = [], a = [...c];
  for (let pr = 0; pr < 34; pr++) if (a[pr] >= 2) {
    a[pr] -= 2;
    (function go(i, sets) {
      while (i < 34 && !a[i]) i++;
      if (i === 34) { if (sets.length === need) out.push({ pair: pr, sets: [...sets] }); return; }
      if (sets.length === need) return;
      if (a[i] >= 3) { a[i] -= 3; go(i, [...sets, { run: false, t: i }]); a[i] += 3; }
      if (i < 27 && i % 9 < 7 && a[i + 1] && a[i + 2]) { a[i]--; a[i + 1]--; a[i + 2]--; go(i, [...sets, { run: true, t: i }]); a[i]++; a[i + 1]++; a[i + 2]++; }
    })(0, []);
    a[pr] += 2;
  }
  return out;
}
const seat = (g, p) => (p - g.dealer + 4) % 4;
const closed = (g, p) => g.melds[p].every(m => m.k === 'ankan');
const meldSet = m => ({ run: m.k === 'chi', t: Math.min(...m.tiles.map(T)), open: m.k !== 'ankan', kan: m.tiles.length === 4 });

// ── 日麻計分 ──
const nextDora = t => t < 27 ? (t / 9 | 0) * 9 + (t % 9 + 1) % 9 : t < 31 ? 27 + (t - 26) % 4 : 31 + (t - 30) % 3;
function yakuJP(g, p, tile, tsumo, ctx = {}) {
  const hand = tsumo ? g.hands[p] : [...g.hands[p], tile], c = count(hand), wt = T(tile), men = closed(g, p), ms = g.melds[p].map(meldSet);
  const allIds = [...hand, ...g.melds[p].flatMap(m => m.tiles)], all = count(allIds), rw = 27 + g.wind, sw = 27 + seat(g, p);
  const base = [], ym = [];
  if (g.riichi[p]) base.push(g.riichi[p] === 2 ? ['雙立直', 2] : ['立直', 1]);
  if (g.ipp[p]) base.push(['一發', 1]);
  if (men && tsumo) base.push(['門前清自摸和', 1]);
  if (ctx.rob) base.push(['搶槓', 1]);
  if (tsumo && g.rinshan) base.push(['嶺上開花', 1]);
  else if (!g.wall.length && !ctx.rob) base.push([tsumo ? '海底撈月' : '河底撈魚', 1]);
  if (g.firstGo[p] && tsumo) ym.push([p === g.dealer ? '天和' : '地和', 1]);
  const used = all.map((n, t) => n ? t : -1).filter(t => t >= 0), suits = new Set(used.filter(t => t < 27).map(t => t / 9 | 0)), hon = used.some(honor);
  if (used.every(t => !edge(t))) base.push(['斷么九', 1]);
  if (!suits.size) ym.push(['字一色', 1]);
  if (used.every(t => [19, 20, 21, 23, 25, 32].includes(t))) ym.push(['綠一色', 1]);
  const flush = suits.size === 1 ? (hon ? ['混一色', men ? 3 : 2] : ['清一色', men ? 6 : 5]) : null;
  const results = [];
  const finish = (ys, fu, yms) => {
    if (yms.length) { results.push({ yakuman: sum(yms.map(y => y[1])), yaku: yms, han: 13 * sum(yms.map(y => y[1])), fu }); return; }
    if (!ys.length) return;
    const dora = sum(g.dora.map(d => all[nextDora(T(d))])), red = allIds.filter(i => RED.includes(i)).length, ura = g.riichi[p] ? sum(g.ura.slice(0, g.dora.length).map(d => all[nextDora(T(d))])) : 0;
    const y = [...ys]; if (dora) y.push(['寶牌', dora]); if (red) y.push(['赤寶牌', red]); if (ura) y.push(['裏寶牌', ura]);
    results.push({ yakuman: 0, yaku: y, han: sum(y.map(v => v[1])), fu });
  };
  if (!ms.length) {
    if (used.length === 13 && used.every(edge)) { finish([], 30, [...ym, [c[wt] === 2 ? '國士無雙十三面' : '國士無雙', 1]]); }
    if (used.length === 7 && used.every(t => c[t] === 2)) {
      const y = [...base, ['七對子', 2]]; if (flush) y.push(flush); if (used.every(edge)) y.push(['混老頭', 2]);
      finish(y, 25, ym);
    }
  }
  for (const f of forms(c, 4 - ms.length)) {
    // 和的那張牌可能屬於不同面子，各算一次取最高
    const spots = [f.pair === wt ? -1 : -2, ...f.sets.map((s, i) => (s.run ? wt >= s.t && wt <= s.t + 2 && wt < 27 : s.t === wt) ? i : -2)].filter(x => x > -2);
    for (const at of new Set(spots)) {
      const sets = [...f.sets.map((s, i) => ({ ...s, open: false, kan: false, ron: !tsumo && i === at && !s.run })), ...ms];
      const runs = sets.filter(s => s.run), trips = sets.filter(s => !s.run), conc = trips.filter(s => !s.open && !s.ron), y = [...base], yy = [...ym];
      const ws = f.sets[at], two = at >= 0 && ws.run && (wt === ws.t && ws.t % 9 !== 6 || wt === ws.t + 2 && ws.t % 9 !== 0), val = t => (t >= 31 ? 1 : 0) + (t === rw ? 1 : 0) + (t === sw ? 1 : 0);
      const pinfu = men && runs.length === 4 && two && !val(f.pair);
      if (pinfu) y.push(['平和', 1]);
      for (const s of trips) if (s.t >= 31) y.push([`役牌 ${tname(s.t)}`, 1]);
      if (trips.some(s => s.t === rw)) y.push([`場風 ${tname(rw)}`, 1]); if (trips.some(s => s.t === sw)) y.push([`自風 ${tname(sw)}`, 1]);
      if (men) { const seen = {}; for (const s of runs) seen[s.t] = (seen[s.t] || 0) + 1; const n = sum(Object.values(seen).map(v => v >> 1)); if (n === 2) y.push(['二盃口', 3]); else if (n) y.push(['一盃口', 1]); }
      const hasRun = t => runs.some(s => s.t === t), hasTrip = t => trips.some(s => s.t === t);
      for (let i = 0; i < 7; i++) if (hasRun(i) && hasRun(i + 9) && hasRun(i + 18)) { y.push(['三色同順', men ? 2 : 1]); break; }
      for (let i = 0; i < 9; i++) if (hasTrip(i) && hasTrip(i + 9) && hasTrip(i + 18)) y.push(['三色同刻', 2]);
      for (const o of [0, 9, 18]) if (hasRun(o) && hasRun(o + 3) && hasRun(o + 6)) y.push(['一氣通貫', men ? 2 : 1]);
      const ends = sets.every(s => s.run ? s.t % 9 === 0 || s.t % 9 === 6 : edge(s.t)) && edge(f.pair);
      if (ends && runs.length) y.push(hon ? ['混全帶么九', men ? 2 : 1] : ['純全帶么九', men ? 3 : 2]);
      if (ends && !runs.length) { if (!hon) yy.push(['清老頭', 1]); else if (suits.size) y.push(['混老頭', 2]); }
      if (!runs.length) y.push(['對對和', 2]);
      if (conc.length === 4) yy.push([at === -1 ? '四暗刻單騎' : '四暗刻', 1]); else if (conc.length === 3) y.push(['三暗刻', 2]);
      const kans = sets.filter(s => s.kan).length; if (kans === 4) yy.push(['四槓子', 1]); else if (kans === 3) y.push(['三槓子', 2]);
      const dr = trips.filter(s => s.t >= 31).length, wd = trips.filter(s => s.t >= 27 && s.t < 31).length;
      if (dr === 3) yy.push(['大三元', 1]); else if (dr === 2 && f.pair >= 31) y.push(['小三元', 2]);
      if (wd === 4) yy.push(['大四喜', 1]); else if (wd === 3 && f.pair >= 27 && f.pair < 31) yy.push(['小四喜', 1]);
      if (flush) y.push(flush);
      if (men && !ms.length && suits.size === 1 && !hon) { const o = [...suits][0] * 9; if ([3, 1, 1, 1, 1, 1, 1, 1, 3].every((n, i) => c[o + i] >= n)) yy.push(['九蓮寶燈', 1]); }
      let fu = 20;
      if (pinfu) fu = tsumo ? 20 : 30;
      else {
        if (men && !tsumo) fu += 10; if (tsumo) fu += 2;
        for (const s of trips) fu += (s.open || s.ron ? 2 : 4) * (edge(s.t) ? 2 : 1) * (s.kan ? 4 : 1);
        fu += val(f.pair) * 2; if (!two && (at === -1 || ws.run)) fu += 2;
        if (fu === 20) fu = 30; fu = Math.ceil(fu / 10) * 10;
      }
      finish(y, fu, yy);
    }
  }
  const pts = r => r.yakuman ? 8000 * r.yakuman : r.han >= 13 ? 8000 : r.han >= 11 ? 6000 : r.han >= 8 ? 4000 : r.han >= 6 ? 3000 : r.han >= 5 ? 2000 : Math.min(2000, r.fu * 2 ** (2 + r.han));
  let best = null; for (const r of results) { r.base = pts(r); if (!best || r.base > best.base || r.base === best.base && r.han > best.han) best = r; }
  if (best) best.limit = best.yakuman > 1 ? `${best.yakuman} 倍役滿` : best.yakuman ? '役滿' : best.han >= 13 ? '累計役滿' : best.base === 6000 ? '三倍滿' : best.base === 4000 ? '倍滿' : best.base === 3000 ? '跳滿' : best.base === 2000 ? '滿貫' : '';
  return best;
}

// ── 台麻計分 ──
const STAKE = { base: 100, tai: 20 };
function yakuTW(g, p, tile, tsumo, ctx = {}) {
  const hand = tsumo ? g.hands[p] : [...g.hands[p], tile], c = count(hand), wt = T(tile), men = closed(g, p), ms = g.melds[p].map(meldSet), all = count([...hand, ...g.melds[p].flatMap(m => m.tiles)]);
  const base = [], s0 = seat(g, p), rw = 27 + g.wind, sw = 27 + s0, fl = g.flowers[p].map(f => f - 136);
  if (men && tsumo) base.push(['門清自摸', 3]); else if (men) base.push(['門清', 1]); else if (tsumo) base.push(['自摸', 1]);
  if (fl.length === 8) base.push(['八仙過海', 8]); else for (const o of [0, 4]) { const own = fl.filter(f => f >= o && f < o + 4); if (own.length === 4) base.push(['花槓', 2]); else if (own.includes(o + s0)) base.push([`正花 ${FLOWER[o + s0]}`, 1]); }
  if (ctx.rob) base.push(['搶槓', 1]);
  if (tsumo && g.rinshan) base.push(['槓上開花', 1]); else if (g.wall.length <= 16 && !ctx.rob) base.push([tsumo ? '海底撈月' : '河底撈魚', 1]);
  if (g.firstGo[p] && tsumo) base.push([p === g.dealer ? '天胡' : '地胡', 16]);
  const used = all.map((n, t) => n ? t : -1).filter(t => t >= 0), suits = new Set(used.filter(t => t < 27).map(t => t / 9 | 0)), hon = used.some(honor);
  if (!suits.size) base.push(['字一色', 16]); else if (suits.size === 1) base.push(hon ? ['混一色', 4] : ['清一色', 8]);
  const c0 = [...c]; c0[wt]--; const ws = waits(g, p, c0), call = !tsumo && hand.length === 2 && ms.every(m => m.open);
  if (call) base.push(['全求人', 2]); else if (ws.length === 1) base.push(['獨聽', 1]);
  let best = null;
  for (const f of forms(c, 5 - ms.length)) {
    const tripRon = !tsumo && f.sets.some(s => !s.run && s.t === wt) && !f.sets.some(s => s.run && wt < 27 && wt >= s.t && wt <= s.t + 2) && f.pair !== wt;
    const sets = [...f.sets.map(s => ({ ...s, open: false, ron: tripRon && !s.run && s.t === wt })), ...ms], trips = sets.filter(s => !s.run), conc = trips.filter(s => !s.open && !s.ron).length, y = [...base];
    if (!trips.length && !hon && !fl.length && !tsumo && ws.length > 1) y.push(['平胡', 2]);
    if (trips.length === 5 && suits.size) y.push(['碰碰胡', 4]);
    if (conc === 5) y.push(['五暗刻', 8]); else if (conc === 4) y.push(['四暗刻', 5]); else if (conc === 3) y.push(['三暗刻', 2]);
    const dr = trips.filter(s => s.t >= 31), wd = trips.filter(s => s.t >= 27 && s.t < 31);
    if (dr.length === 3) y.push(['大三元', 8]); else if (dr.length === 2 && f.pair >= 31) y.push(['小三元', 4]); else for (const s of dr) y.push([`${tname(s.t)}刻`, 1]);
    if (wd.length === 4) y.push(['大四喜', 16]); else if (wd.length === 3 && f.pair >= 27 && f.pair < 31) y.push(['小四喜', 8]);
    else for (const s of wd) { if (s.t === rw) y.push([`圈風 ${tname(rw)}`, 1]); if (s.t === sw) y.push([`門風 ${tname(sw)}`, 1]); }
    const tai = sum(y.map(v => v[1])); if (!best || tai > best.tai) best = { yaku: y, tai };
  }
  return best;
}
const value = (g, ...a) => (g.game === 'jp' ? yakuJP : yakuTW)(g, ...a);

// ── 牌局流程 ──
function newGame({ game = 'jp', rounds = 1, level = 2, rng = Math.random } = {}) {
  const s = game === 'jp' ? 25000 : 5000, g = { game, rounds, level, wind: 0, dealer: Math.floor(rng() * 4), honba: 0, sticks: 0, score: [s, s, s, s], no: 0 };
  g.first = g.dealer; deal(g, rng); return g;
}
function deal(g, rng = Math.random) {
  const jp = g.game === 'jp', w = shuffle([...Array(jp ? 136 : 144).keys()], rng);
  g.no++; g.dora = []; g.ura = []; g.dead = [];
  if (jp) { const d = w.splice(-14); g.dead = d.slice(0, 4); g.inds = d.slice(4, 9); g.ura = d.slice(9, 14); g.dora = [g.inds[0]]; }
  g.wall = w; g.hands = [[], [], [], []]; g.melds = [[], [], [], []]; g.river = [[], [], [], []]; g.flowers = [[], [], [], []]; g.discs = [[], [], [], []];
  g.riichi = [0, 0, 0, 0]; g.ipp = [false, false, false, false]; g.temp = [false, false, false, false]; g.firstGo = [true, true, true, true]; g.safe = [[], [], [], []];
  g.waits = [[], [], [], []]; g.result = null; g.claims = null; g.forbid = []; g.rinshan = false; g.ev = { a: 'deal' };
  for (let k = 0; k < 4; k++) g.hands[k] = w.splice(0, jp ? 13 : 16);
  if (!jp) for (let k = 0; k < 4; k++) { const p = (g.dealer + k) % 4; for (let i = 0; i < g.hands[p].length; i++) while (g.hands[p][i] >= 136) { g.flowers[p].push(g.hands[p][i]); g.hands[p][i] = g.wall.pop(); } }
  g.hands.forEach(h => h.sort(asc)); for (let p = 0; p < 4; p++) g.waits[p] = waits(g, p);
  g.turn = g.dealer; draw(g);
}
const floor = g => g.game === 'jp' ? 0 : 16; // 台麻留 16 張不摸
function draw(g, tail) {
  const p = g.turn;
  if (!tail && g.wall.length <= floor(g)) return drawn(g);
  let id;
  if (!tail) id = g.wall.shift(); else if (g.game === 'jp') { id = g.dead.pop(); g.wall.pop(); } else id = g.wall.pop();
  while (id >= 136) { g.flowers[p].push(id); g.ev = { a: 'flower', p }; if (g.wall.length <= floor(g)) return drawn(g); id = g.wall.pop(); }
  g.rinshan = !!tail; g.drawn = id; g.hands[p].push(id); g.phase = 'discard'; g.forbid = [];
}
const threatKan = g => sum(g.melds.map(ms => ms.filter(m => m.tiles.length === 4).length)) < 4;
// 輪到自己時能做的事
function selfOptions(g, p = g.turn) {
  if (g.phase !== 'discard' || g.turn !== p) return null;
  const h = g.hands[p], c = count(h), jp = g.game === 'jp', o = { tsumo: null, riichi: [], kans: [], discard: g.riichi[p] ? [g.drawn] : h.filter(id => !g.forbid.includes(T(id))) };
  if (!o.discard.length) o.discard = [...h];
  if (g.drawn === null) return o;
  if (sh(g, p, c) === -1) o.tsumo = value(g, p, g.drawn, true);
  const room = g.wall.length > floor(g) && (!jp || threatKan(g));
  if (room) for (let t = 0; t < 34; t++) {
    if (c[t] === 4) {
      if (g.riichi[p]) { if (T(g.drawn) !== t) continue; const a = [...c]; a[t] = 0; const ms = g.melds[p]; g.melds[p] = [...ms, { k: 'ankan', tiles: [t * 4, t * 4 + 1, t * 4 + 2, t * 4 + 3] }]; const w = waits(g, p, a); g.melds[p] = ms; if (w.join() !== g.waits[p].join()) continue; }
      o.kans.push({ k: 'ankan', t });
    } else if (c[t] && g.melds[p].some(m => m.k === 'pon' && T(m.tiles[0]) === t)) o.kans.push({ k: 'add', t });
  }
  if (jp && !g.riichi[p] && closed(g, p) && g.score[p] >= 1000 && g.wall.length >= 4 && sh(g, p, c) <= 0)
    for (const id of h) { c[T(id)]--; if (waits(g, p, c).length) o.riichi.push(id); c[T(id)]++; }
  return o;
}
const furiten = (g, p) => g.game === 'jp' && (g.temp[p] || g.waits[p].some(t => g.discs[p].includes(t)));
function claimOptions(g, p, id, from, rob) {
  const t = T(id), h = g.hands[p], c = count(h), o = { ron: null, pon: null, kan: null, chi: [] };
  if (g.waits[p].includes(t) && !furiten(g, p)) o.ron = value(g, p, id, false, { rob });
  if (!rob && !g.riichi[p] && g.wall.length > floor(g)) {
    const pick = (t, n) => h.filter(x => T(x) === t).slice(-n);
    if (c[t] >= 2) o.pon = pick(t, 2);
    if (c[t] >= 3 && (g.game === 'tw' || threatKan(g))) o.kan = pick(t, 3);
    if ((from + 1) % 4 === p && t < 27) for (const [a, b] of [[-2, -1], [-1, 1], [1, 2]]) { const x = t + a, y = t + b; if (x >= 0 && y < 27 && (x / 9 | 0) === (t / 9 | 0) && (y / 9 | 0) === (t / 9 | 0) && c[x] && c[y]) o.chi.push([pick(x, 1)[0], pick(y, 1)[0]]); }
  }
  return o.ron || o.pon || o.kan || o.chi.length ? o : null;
}
const breakGo = g => { g.ipp = [false, false, false, false]; g.firstGo = [false, false, false, false]; };
function openClaims(g, id, from, rob) {
  g.claims = {}; g.say = {}; g.offer = { id, from, rob: !!rob };
  for (let k = 1; k < 4; k++) { const p = (from + k) % 4, o = claimOptions(g, p, id, from, rob); if (o) g.claims[p] = o; }
  if (Object.keys(g.claims).length) g.phase = 'claim'; else resolve(g);
}
function discard(g, id, riichi) {
  const p = g.turn, h = g.hands[p], tsumogiri = id === g.drawn;
  h.splice(h.indexOf(id), 1); h.sort(asc); g.drawn = null; g.forbid = []; g.rinshan = false;
  if (!g.riichi[p]) g.temp[p] = false;
  g.ipp[p] = false;
  if (riichi) { g.riichi[p] = g.firstGo[p] ? 2 : 1; g.pend = p; g.ipp[p] = true; }
  g.firstGo[p] = false;
  g.river[p].push({ id, r: !!riichi, g: tsumogiri }); g.discs[p].push(T(id));
  for (let q = 0; q < 4; q++) if (q !== p && g.riichi[q]) g.safe[q].push(T(id)); // 立直後別人打過的牌對他安全
  g.waits[p] = waits(g, p); g.ev = { a: riichi ? 'riichi' : 'discard', p };
  openClaims(g, id, p);
}
function answer(g, p, say) {
  if (g.phase !== 'claim' || !g.claims[p] || g.say[p]) return;
  g.say[p] = say; if (Object.keys(g.claims).every(q => g.say[q])) resolve(g);
}
function resolve(g) {
  const { id, from, rob } = g.offer, t = T(id), order = [1, 2, 3].map(k => (from + k) % 4), who = a => order.find(p => g.say?.[p]?.a === a);
  const ron = who('ron');
  if (ron !== undefined) { if (g.pend === from) { g.riichi[from] = 0; g.ipp[from] = false; } g.pend = null; return win(g, ron, from, id, rob); }
  for (const p of order) if (g.waits[p].includes(t)) g.temp[p] = true; // 放過和牌：到自己打牌前不能榮和，立直後則整局不能
  if (g.pend != null) { g.score[g.pend] -= 1000; g.sticks++; g.pend = null; }
  g.claims = null;
  if (rob) { breakGo(g); flip(g); g.turn = from; return draw(g, true); } // 沒人搶槓才翻新寶牌
  const kan = who('kan'), pon = who('pon'), chi = who('chi'), p = kan ?? pon ?? chi;
  if (p === undefined) { g.turn = (from + 1) % 4; return draw(g); }
  const a = g.say[p].a, use = a === 'chi' ? g.say[p].use : g.claims?.[p]?.[a] || g.hands[p].filter(x => T(x) === t).slice(-(a === 'kan' ? 3 : 2));
  g.hands[p] = g.hands[p].filter(x => !use.includes(x)); g.river[from].at(-1).taken = true; breakGo(g);
  g.melds[p].push({ k: a, tiles: [...use, id].sort(asc), got: id, from }); g.turn = p; g.ev = { a, p }; g.drawn = null;
  if (a === 'kan') { flip(g); return draw(g, true); }
  g.phase = 'discard'; g.forbid = [];
  if (g.game === 'jp') { g.forbid = [t]; if (a === 'chi') { const [x, y] = use.map(T).sort(asc); if (t < x && t % 9 < 6 && y === x + 1) g.forbid.push(t + 3); if (t > y && t % 9 > 2 && y === x + 1) g.forbid.push(t - 3); } }
}
function flip(g) { if (g.game === 'jp' && g.dora.length < 5) g.dora.push(g.inds[g.dora.length]); }
function kan(g, k) {
  const p = g.turn; g.drawn = null; g.ev = { a: 'kan', p }; g.rinshan = false;
  if (k.k === 'ankan') {
    g.hands[p] = g.hands[p].filter(x => T(x) !== k.t).sort(asc); g.melds[p].push({ k: 'ankan', tiles: [0, 1, 2, 3].map(i => k.t * 4 + i), from: p });
    breakGo(g); flip(g); return draw(g, true);
  }
  const id = g.hands[p].find(x => T(x) === k.t), m = g.melds[p].find(m => m.k === 'pon' && T(m.tiles[0]) === k.t);
  g.hands[p] = g.hands[p].filter(x => x !== id).sort(asc); m.k = 'add'; m.tiles.push(id); g.waits[p] = waits(g, p);
  openClaims(g, id, p, true);
}
const up = n => Math.ceil(n / 100) * 100;
function win(g, p, from, id, rob) {
  const tsumo = from === p, v = value(g, p, id, tsumo, { rob }), gain = [0, 0, 0, 0], pay = (q, n) => { gain[q] -= n; gain[p] += n; };
  if (g.game === 'jp') {
    if (!tsumo) pay(from, up(v.base * (p === g.dealer ? 6 : 4)) + 300 * g.honba);
    else for (let q = 0; q < 4; q++) if (q !== p) pay(q, up(v.base * (p === g.dealer || q === g.dealer ? 2 : 1)) + 100 * g.honba);
    v.points = gain[p] - 300 * g.honba;
  } else {
    const bonus = 1 + 2 * g.honba, each = q => STAKE.base + STAKE.tai * (v.tai + (p === g.dealer || q === g.dealer ? bonus : 0));
    if (tsumo) { for (let q = 0; q < 4; q++) if (q !== p) pay(q, each(q)); } else pay(from, each(from));
    if (p === g.dealer || !tsumo && from === g.dealer) { v.yaku = [...v.yaku, [g.honba ? `莊家連${g.honba}拉${g.honba}` : '莊家', bonus]]; v.tai += bonus; } else if (tsumo) v.note = `莊家多付 ${bonus} 台`;
    v.points = gain[p];
  }
  g.score = g.score.map((s, i) => s + gain[i]); const sticks = g.sticks; g.score[p] += sticks * 1000; g.sticks = 0;
  g.result = { type: tsumo ? 'tsumo' : 'ron', p, from, id, gain, sticks, ...v }; g.ev = { a: tsumo ? 'tsumo' : 'ron', p }; done(g, p === g.dealer);
}
function drawn(g) { // 流局
  const gain = [0, 0, 0, 0], ten = [0, 1, 2, 3].filter(p => g.waits[p].length);
  if (g.game === 'jp' && ten.length && ten.length < 4) for (let p = 0; p < 4; p++) gain[p] = ten.includes(p) ? 3000 / ten.length : -3000 / (4 - ten.length);
  g.score = g.score.map((s, i) => s + gain[i]); g.result = { type: 'draw', ten, gain }; g.ev = { a: 'draw' }; done(g, g.game === 'tw' || ten.includes(g.dealer));
}
function done(g, stay) {
  g.claims = null; g.stay = stay; g.phase = 'done';
  const last = g.wind === g.rounds - 1 && (g.dealer + 1) % 4 === g.first, top = g.score.indexOf(Math.max(...g.score));
  if (g.game === 'jp' && g.score.some(s => s < 0) || last && !stay || g.game === 'jp' && last && stay && g.result.type !== 'draw' && top === g.dealer) { if (g.sticks) { g.score[top] += g.sticks * 1000; g.sticks = 0; } g.phase = 'over'; }
}
function nextHand(g, rng = Math.random) {
  if (g.phase !== 'done') return;
  if (g.stay) g.honba++;
  else { g.honba = g.game === 'jp' && g.result.type === 'draw' ? g.honba + 1 : 0; g.dealer = (g.dealer + 1) % 4; if (g.dealer === g.first) g.wind++; }
  deal(g, rng);
}
const tsumo = g => win(g, g.turn, g.turn, g.drawn);

// ── 電腦：只看自己的手牌、場上的牌與寶牌指示牌 ──
function unseen(g, p, level = 2) {
  const left = Array(34).fill(4); for (const id of g.hands[p]) left[T(id)]--;
  if (level < 2) return left; // 只有高手會數場上已經出現的牌
  for (const ms of g.melds) for (const m of ms) for (const id of m.tiles) left[T(id)]--;
  for (const r of g.river) for (const x of r) if (!x.taken) left[T(x.id)]--;
  for (const id of g.dora) left[T(id)]--;
  return left;
}
const live = (g, p, c, left, s = sh(g, p, c)) => { let n = 0; for (let t = 0; t < 34; t++) if (left[t] > 0 && c[t] < 4 && (c[t] || t < 27 && ((t % 9 && c[t - 1]) || (t % 9 < 8 && c[t + 1]) || (t % 9 > 1 && c[t - 2]) || (t % 9 < 7 && c[t + 2])) || s < 3 || t >= 27)) { c[t]++; if (sh(g, p, c) < s) n += left[t]; c[t]--; } return n; };
const yakuhai = (g, p, t) => t >= 31 || t === 27 + g.wind || t === 27 + seat(g, p);
// 日麻副露後靠什麼役和牌
function route(g, p, c, extra) {
  const ms = [...g.melds[p].map(m => ({ k: m.k, ts: m.tiles.map(T) })), ...(extra ? [extra] : [])], ts = ms.flatMap(m => m.ts);
  if (ms.some(m => m.k !== 'chi' && yakuhai(g, p, m.ts[0])) || c.some((n, t) => n >= 3 && yakuhai(g, p, t))) return 'yakuhai';
  const su = new Set(ts.filter(t => t < 27).map(t => t / 9 | 0));
  let off = 0; for (let t = 0; t < 34; t++) if (edge(t)) off += c[t];
  if (ts.every(t => !edge(t)) && off <= 3) return 'tanyao';
  if (su.size <= 1) for (const s of su.size ? su : [0, 1, 2]) { let n = 0; for (let t = 0; t < 27; t++) if ((t / 9 | 0) !== s) n += c[t]; if (n <= 3) return 'flush' + s; }
  if (ms.every(m => m.k !== 'chi') && c.filter(n => n >= 2).length + ms.length >= 5) return 'toitoi';
  return '';
}
function threats(g, p) { // 需要提防的對手與程度
  if (g.game === 'tw' && !TUNE.def) return [];
  const o = []; for (let q = 0; q < 4; q++) if (q !== p) { const n = g.melds[q].filter(m => m.k !== 'ankan').length; if (g.riichi[q]) o.push([q, 1]); else if (g.game === 'jp' ? n >= 3 : n >= 4) o.push([q, .6]); } return o;
}
function danger(g, q, t, left) {
  if (g.discs[q].includes(t) && g.game === 'jp' || g.safe[q].includes(t)) return 0;
  if (g.game === 'tw' && g.discs[q].slice(-3).includes(t)) return 1;
  if (t >= 27) return [.3, 1, 3.5, 6, 6][Math.max(0, left[t])];
  const n = t % 9, d = g.discs[q], suji = (n < 3 || d.includes(t - 3)) && (n > 5 || d.includes(t + 3)) && g.game === 'jp';
  if (suji) return n === 0 || n === 8 ? 1 : 3;
  return [6, 8, 9.5, 11, 12, 11, 9.5, 8, 6][n];
}
function bestDiscard(g, p, level, rng, ids) {
  const h = g.hands[p], c = count(h), left = unseen(g, p, level), open = !closed(g, p), rt = g.game === 'jp' && open ? route(g, p, c) : '', dora = g.dora.map(d => nextDora(T(d))), th = level > 1 ? threats(g, p) : [];
  const seen = new Set(), list = [];
  for (const id of [...ids].sort((a, b) => isRed(g, a) - isRed(g, b))) {
    const t = T(id); if (seen.has(t)) continue; seen.add(t);
    c[t]--; const s = sh(g, p, c), u = live(g, p, c, left, s); c[t]++;
    let v = -s * 100 + u;
    if (g.game === 'jp') { v -= dora.includes(t) * 5 + isRed(g, id) * 4; if (c[t] === 2 && yakuhai(g, p, t)) v -= 4; if (rt === 'tanyao' && edge(t)) v += 90; if (rt.startsWith('flush') && t < 27 && (t / 9 | 0) !== +rt[5]) v += 90; }
    if (c[t] === 1 && t >= 27) v += yakuhai(g, p, t) ? 1 : 2; else if (c[t] === 1 && edge(t)) v += 1;
    const dg = sum(th.map(([q, w]) => danger(g, q, t, left) * w));
    list.push({ id, t, s, u, v, dg });
  }
  if (level > 1) { // 高手多看一步：進張後能聽到幾張
    const lo = Math.min(...list.map(x => x.s));
    if (lo === 1 && TUNE.look) for (const x of list.filter(x => x.s === 1).sort((a, b) => b.u - a.u).slice(0, 5)) {
      c[x.t]--; let tot = 0;
      for (let t = 0; t < 34; t++) if (left[t] > 0 && c[t] < 4) { c[t]++; if (sh(g, p, c) === 0) { let w = 0; for (let d = 0; d < 34; d++) if (c[d] && d !== t) { c[d]--; if (sh(g, p, c) === 0) w = Math.max(w, live(g, p, c, left, 0)); c[d]++; } tot += left[t] * w; } c[t]--; }
      c[x.t]++; x.v += tot / 8 - x.u * .5;
    }
  }
  if (level === 0 && rng() < .3) { const l = list.filter(x => x.s <= Math.min(...list.map(y => y.s)) + 1); return l[Math.floor(rng() * l.length)]; }
  list.sort((a, b) => b.v - a.v);
  if (level === 1 && list[1] && list[1].s === list[0].s && rng() < TUNE.slip) return list[1]; // 普通偶爾選到次好的牌
  if (th.length) {
    const s = list[0].s, late = g.wall.length - floor(g) < 24, rich = g.game === 'jp' ? sum(dora.map(t => c[t])) + h.filter(x => isRed(g, x)).length : 0;
    const w = s <= 0 ? .8 : s === 1 ? (rich >= 2 ? 2.5 : late ? 12 : 6) : 60; // 離聽牌越遠越該棄和
    list.sort((a, b) => b.v - b.dg * w - (a.v - a.dg * w));
  }
  return list[0];
}
function decideSelf(g, rng = Math.random, level = g.level) {
  const p = g.turn, o = selfOptions(g, p);
  if (o.tsumo) return { a: 'tsumo' };
  const c = count(g.hands[p]), s = sh(g, p, c), th = level > 1 ? threats(g, p) : [];
  if (level > 0 && !(th.length && !g.riichi[p])) for (const k of o.kans) {
    const a = [...c]; k.k === 'ankan' ? a[k.t] = 0 : a[k.t]--;
    const ms = g.melds[p]; if (k.k === 'ankan') g.melds[p] = [...ms, { k: 'ankan', tiles: [] }]; const after = sh(g, p, a); g.melds[p] = ms;
    if (g.riichi[p] || after <= s) return { a: 'kan', k };
  }
  if (g.riichi[p]) return { a: 'discard', id: g.drawn };
  const b = bestDiscard(g, p, level, rng, o.discard);
  if (o.riichi.length && b.s === 0) {
    const l = o.riichi.filter(id => T(id) === b.t); if (l.length && b.u >= (level ? 2 : 1) && (level < 2 || !th.length || b.u >= 4)) return { a: 'discard', id: b.id, riichi: true };
  }
  return { a: 'discard', id: b.id };
}
function decideClaim(g, p, rng = Math.random, level = g.level) {
  const o = g.claims[p], id = g.offer.id, t = T(id), pass = { a: 'pass' };
  if (o.ron) return { a: 'ron' };
  if (!o.pon && !o.chi.length || level === 0 && rng() < .5) return pass;
  const jp = g.game === 'jp', c = count(g.hands[p]), s = sh(g, p, c); if (level > 1 && threats(g, p).length && s > 1) return pass;
  const left = unseen(g, p, level), now = live(g, p, c, left, s); let best = pass, bv = s * -100 + (jp && closed(g, p) ? 45 : 0) + now * TUNE.call;
  const test = (a, use) => {
    const ts = [...use.map(T), t]; if (jp && !route(g, p, use.reduce((x, u) => (x[T(u)]--, x), [...c]), { k: a, ts })) return;
    const hs = g.hands[p], ms = g.melds[p]; g.hands[p] = hs.filter(x => !use.includes(x)); g.melds[p] = [...ms, { k: a, tiles: [...use, id], from: 0 }];
    if (a === 'kan') { const k = count(g.hands[p]), v = -100 * sh(g, p, k) + 20; if (v > bv) { bv = v; best = { a }; } }
    else { const b = bestDiscard(g, p, Math.min(1, level) && level, () => 1, g.hands[p]); let v = -100 * b.s + b.u * .5; if (jp && a === 'pon' && yakuhai(g, p, t)) v += 60; if (v > bv) { bv = v; best = { a, use }; } }
    g.hands[p] = hs; g.melds[p] = ms;
  };
  if (o.pon) test('pon', o.pon); if (o.kan && !jp) test('kan', o.kan); for (const u of o.chi) test('chi', u);
  return best;
}
function act(g, d) { d.a === 'tsumo' ? tsumo(g) : d.a === 'kan' ? kan(g, d.k) : discard(g, d.id, d.riichi); }
root.Mahjong = { TUNE, T, WIND, FLOWER, STAKE, tname, isRed, nextDora, count, shanten, sh, waits, forms, seat, closed, value, newGame, deal, nextHand, selfOptions, claimOptions, discard, answer, kan, tsumo, act, furiten, unseen, live, bestDiscard, decideSelf, decideClaim };
})(globalThis);
