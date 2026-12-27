const M = Mahjong; if (arguments?.[4]) Object.assign(M.TUNE, JSON.parse(arguments[4])); const out = typeof print === 'function' ? print : console.log; let bad = 0; const ok = (n, v, x = '') => { if (!v) { bad++; out('FAIL ' + n + ' ' + x); } };
let sd = +(arguments?.[0] || 1); const mode = arguments?.[1] || 'score', rng = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// 牌面寫法：123m456p789s 東=1z…中=7z；依序取不是赤牌的編號
const types = s => [...s.matchAll(/(\d+)([mpsz])/g)].flatMap(([, d, k]) => [...d].map(x => 'mpsz'.indexOf(k) * 9 + +x - 1));
function mk(game, hand, win, { melds = [], tsumo = false, seat = 1, wind = 0, riichi = 0, dora = '3z', ...x } = {}) {
  const used = {}, id = t => { const o = [3, 2, 1, 0], n = used[t] || 0; used[t] = n + 1; return t * 4 + o[n]; };
  const g = M.newGame({ game, rng }), p = (g.dealer + seat) % 4; g.wind = wind; g.wall = Array(50).fill(0); g.firstGo = [0, 0, 0, 0]; g.flowers = [[], [], [], []];
  const ms = melds.map(([k, s]) => ({ k, tiles: types(s).map(id), from: 0 })), h = types(hand).map(id), w = id(types(win)[0]);
  g.hands[p] = tsumo ? [...h, w] : h; g.melds[p] = ms; g.riichi[p] = riichi; g.dora = types(dora).map(t => t * 4 + 3); g.ura = [108 + 3]; Object.assign(g, x); if (x.fl) g.flowers[p] = x.fl(seat);
  g.waits[p] = M.waits(g, p, M.count(h)); return { g, p, w, tsumo, v: M.value(g, p, w, tsumo) };
}
const names = v => v ? v.yaku.map(y => y[0]).join(' ') : '無役';
function jp(label, hand, win, o, han, fu, has) { const { v } = mk('jp', hand, win, o); ok(label, han === null ? !v : v && v.han === han && (fu == null || v.fu === fu) && (!has || has.split(' ').every(h => names(v).includes(h))), v ? `${v.han}翻${v.fu}符 ${names(v)}` : '無役'); }
function tw(label, hand, win, o, tai, has) { const { v } = mk('tw', hand, win, o); ok(label, v && v.tai === tai && (!has || has.split(' ').every(h => names(v).includes(h))), v ? `${v.tai}台 ${names(v)}` : 'null'); }
if (mode === 'score') {
  jp('平和榮和', '123m456p789s23m55p', '4m', {}, 1, 30, '平和'); jp('平和自摸', '123m456p789s23m55p', '4m', { tsumo: true }, 2, 20, '平和 門前清自摸和');
  jp('嵌張無役', '123m456p789s24m55p', '3m', {}, null); jp('立直嵌張40符', '123m456p789s24m55p', '3m', { riichi: 1 }, 1, 40);
  jp('斷么副露', '234m55p678s34p', '5p', { melds: [['chi', '345s']] }, 1, 30, '斷么九'); jp('副露無役', '123m55p678s34p', '5p', { melds: [['chi', '345s']] }, null);
  jp('七對子', '1133m5577p2299s3z', '3z', {}, 2, 25, '七對子'); jp('二盃口勝七對', '112233m445566p7s', '7s', {}, 3, 40, '二盃口');
  jp('一盃口', '112233m456p78s99p', '9s', {}, 2, 30, '一盃口 平和'); jp('三色', '123m123p12s789m55p', '3s', {}, 2, 40, '三色同順'); jp('一氣', '123456789m23p55s', '4p', {}, 3, 30, '一氣通貫 平和');
  jp('三色副露', '123p12s789m55p', '3s', { melds: [['chi', '123m']] }, 1, 30, '三色同順'); jp('純全帶', '123m789m123p78s11s', '9s', {}, 4, 30, '純全帶么九 平和'); jp('混全帶', '123m789m123p78s11z', '9s', { seat: 1 }, 2, 40, '混全帶么九');
  jp('對對三暗', '222m444p666s88m9p9p', '8m', {}, 4, 50, '對對和 三暗刻'); jp('四暗刻自摸', '222m444p666s88m99p', '8m', { tsumo: true }, 13, null, '四暗刻'); jp('四暗刻單騎', '222m444p666s888m9p', '9p', {}, 13, null, '四暗刻單騎');
  jp('混一色', '123456m789m11z77z', '7z', {}, 6, 40, '混一色 役牌 一氣通貫'); jp('清一色', '1112345678999m', '5m', {}, 13, null, '九蓮寶燈'); jp('清一色副露', '2345678m99m11m', '1m', { melds: [['chi', '234m']], hand: 0 }, null);
  jp('清一色副露2', '45678m99m234m', '3m', { melds: [['pon', '111m']] }, 5, null, '清一色'); jp('國士', '19m19p19s1234567z', '1m', {}, 13, null, '國士無雙'); jp('大三元', '555666z77z123m99p', '7z', {}, 13, null, '大三元'); jp('小三元', '555666z7z123m456p', '7z', {}, 4, null, '小三元 役牌');
  jp('字一色七對', '1122334455667z', '7z', {}, 13, null, '字一色'); jp('綠一色', '223344s666s88s66z', '6z', {}, 13, null, '綠一色'); jp('清老頭', '111m999m111p99p99s', '9s', {}, 13, null, '清老頭'); jp('小四喜', '111222333z4z789m', '4z', {}, 13, null, '小四喜'); jp('大四喜', '111222333z44z99m', '4z', {}, 13, null, '大四喜');
  jp('連風刻', '123m456p789s11z55p', '1z', { seat: 0 }, 2, 40, '場風 自風'); jp('暗槓符', '123m456p23m55p', '4m', { melds: [['ankan', '1111z']], seat: 1 }, 1, 70, '場風'); jp('三色同刻', '222m222p22s789m55p', '2s', {}, 2, 40, '三色同刻');
  jp('寶牌', '123m456p789s23m55p', '4m', { dora: '4p' }, 4, 30, '平和 寶牌'); jp('寶牌不算役', '123m456p789s24m55p', '3m', { dora: '4p' }, null);
  // 點數：莊家與閒家、本場
  for (const [seat, tsumo, h, w, honba, want] of [[1, false, '123m456p789s23m55p', '4m', 0, [1000]], [0, false, '123m456p789s23m55p', '4m', 0, [1500]], [1, true, '123m456p789s23m55p', '4m', 0, [700, 400, 400]], [0, true, '123m456p789s23m55p', '4m', 1, [800, 800, 800]], [1, false, '123456789m23p55s', '4p', 2, [4500]], [1, true, '222m444p666s88m99p', '8m', 0, [16000, 8000, 8000]]]) {
    const { g, p, w: id } = mk('jp', h, w, { seat, tsumo, honba }); g.turn = p; g.drawn = id; const s = [...g.score]; if (tsumo) M.tsumo(g); else { const from = (p + 1) % 4; g.offer = { id, from, rob: false }; g.claims = { [p]: {} }; g.say = {}; g.phase = 'claim'; M.answer(g, p, { a: 'ron' }); }
    const lose = g.result.gain.filter(v => v < 0).map(v => -v).sort((a, b) => b - a); ok(`點數 ${seat} ${tsumo} ${w}`, lose.join() === want.join(), lose.join()); }
  tw('平胡門清', '123m456p789s123p23m55p', '4m', {}, 3, '平胡 門清'); tw('門清自摸', '123m456p789s123p23m55p', '4m', { tsumo: true }, 3, '門清自摸'); tw('獨聽', '123m456p789s123p24m55p', '3m', {}, 2, '獨聽 門清'); tw('有花無平胡', '123m456p789s123p23m55p', '4m', { fl: () => [138] }, 1, '門清');
  tw('正花', '123m456p789s123p23m55p', '4m', { fl: () => [137] }, 2, '正花 夏'); tw('花槓', '123m456p789s123p23m55p', '4m', { fl: () => [136, 137, 138, 139] }, 3, '花槓');
  tw('碰碰胡', '222m44p88s', '4p', { melds: [['pon', '333s'], ['pon', '666p'], ['pon', '777m']] }, 4, '碰碰胡'); tw('全求人', '5p', '5p', { melds: [['chi', '123m'], ['chi', '456m'], ['chi', '123p'], ['chi', '789s'], ['pon', '222s']] }, 2, '全求人');
  tw('混一色', '123456789m111z22z33z'.replace('111z22z33z', '111z3z'), '3z', { melds: [['pon', '444z']] }, 6, '混一色 圈風'); tw('清一色門清', '111222345678m9999m'.replace('9999m', '99m78m'), '6m', {}, 9, '清一色 門清'); tw('大三元', '555666z77z123m99p456s', '7z', {}, 9, '大三元 門清'); tw('小三元', '555666z7z123m456p789s', '7z', {}, 6, '小三元 獨聽'); tw('大四喜', '111222333z44z99m123p', '4z', {}, 19, '大四喜 三暗刻');
  tw('字一色', '111222333z444z555z6z', '6z', {}, 43, '字一色 大四喜 五暗刻 白刻');
  { const { g, p, w } = mk('tw', '123m456p789s123p23m55p', '4m', { seat: 0, honba: 2, tsumo: true }); g.turn = p; g.drawn = w; M.tsumo(g); ok('連莊拉莊', g.result.gain[p] === 3 * (100 + 20 * (3 + 5)), g.result.gain); }
  { const { g, p, w } = mk('tw', '123m456p789s123p23m55p', '4m', { seat: 1, tsumo: true }); g.turn = p; g.drawn = w; M.tsumo(g); ok('閒家自摸莊多付', g.result.gain[p] === 100 * 3 + 20 * (3 + 3 + 4), g.result.gain); }
  // 振聽
  { const { g, p } = mk('jp', '123m456p789s23m55p', '4m', {}); g.discs[p] = [0]; ok('捨牌振聽', M.furiten(g, p) && !M.claimOptions(g, p, 15, (p + 1) % 4)?.ron); g.discs[p] = []; ok('無振聽可榮', !!M.claimOptions(g, p, 15, (p + 1) % 4)?.ron); }
  out(bad ? `計分失敗 ${bad}` : '計分全部通過');
} else {
  // 整場對局：牌不多不少、分數守恆、每個動作都合法；mode 為遊戲代號
  const N = +(arguments[2] || 40), st = { hands: 0 }, pts = {}, yk = {}; let mx = 0, peek = 0, pt = 0;
  for (let i = 0; i < N; i++) {
    const pair = [[2, 1], [1, 0]][arguments[3] ? 0 : i % 2], lv = [0, 1, 2, 3].map(p => p === (i >> 1) % 4 ? pair[0] : pair[1]), g = M.newGame({ game: mode, rounds: 1, rng }), total = mode === 'jp' ? 136 : 144;
    for (let k = 0; k < 20000 && g.phase !== 'over'; k++) {
      const all = [...g.hands.flat(), ...g.melds.flatMap(m => m.flatMap(x => x.tiles)), ...g.river.flatMap(r => r.filter(x => !x.taken).map(x => x.id)), ...g.flowers.flat(), ...g.wall, ...(g.dead || []), ...(g.inds || []), ...g.ura];
      if (new Set(all).size !== all.length || all.length < total - 4 || all.length > total) { ok('牌數', false, all.length); break; }
      ok('分數守恆', g.score.reduce((a, b) => a + b) + g.sticks * 1000 === (mode === 'jp' ? 100000 : 20000), g.score);
      for (let p = 0; p < 4; p++) { const n = g.hands[p].length + 3 * g.melds[p].length, w = mode === 'jp' ? 13 : 16; if (n !== w && !(n === w + 1)) { ok('手牌數', false, n); } }
      const t = Date.now();
      if (g.phase === 'done') { st.hands++; st[g.result.type] = (st[g.result.type] || 0) + 1; for (const y of g.result.yaku || []) yk[y[0].split(' ')[0]] = (yk[y[0].split(' ')[0]] || 0) + 1; M.nextHand(g, rng); }
      else if (g.phase === 'claim') { for (const p of Object.keys(g.claims)) if (g.claims?.[p] && !g.say[p]) M.answer(g, +p, M.decideClaim(g, +p, rng, lv[p])); }
      else {
        const p = g.turn, o = M.selfOptions(g), d = M.decideSelf(g, rng, lv[p]);
        if (d.a === 'discard') { ok('可打', o.discard.includes(d.id)); if (d.riichi) ok('可立直', o.riichi.includes(d.id)); }
        if (k % 9 === 0) { const a = JSON.parse(JSON.stringify(g)), pool = [...a.wall, ...[1, 2, 3].flatMap(j => a.hands[(p + j) % 4])].reverse(); for (let j = 1; j < 4; j++) a.hands[(p + j) % 4] = pool.splice(0, a.hands[(p + j) % 4].length); a.wall = pool; a.waits = a.waits.map((w, q) => q === p ? w : []); pt++; peek += JSON.stringify(M.decideSelf(a, () => .5, 2)) === JSON.stringify(M.decideSelf(g, () => .5, 2)); }
        M.act(g, d);
      }
      mx = Math.max(mx, Date.now() - t);
    }
    ok('打完', g.phase === 'over'); (pts[['高手 vs 普通', '普通 vs 新手'][arguments[3] ? 0 : i % 2]] ||= []).push(g.score[lv.indexOf(pair[0])] - (mode === 'jp' ? 25000 : 5000));
  }
  for (const n in pts) { const a = pts[n], m = a.reduce((x, y) => x + y) / a.length, s = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0)) / a.length; out(`${n} 每場 ${m.toFixed(0)} ± ${s.toFixed(0)}`); }
  ok('沒偷看', peek === pt, `${peek}/${pt}`); out(mode, JSON.stringify(st), JSON.stringify(yk), `沒偷看 ${peek}/${pt} 最久 ${mx}ms`, bad ? '失敗 ' + bad : '通過');
}
