// 遊戲大廳，以及大老二、日本麻將、台灣麻將的畫面。規則在 bigtwo.js 與 mahjong.js；牌面、頭像和音效由 index.html 提供（window.Table）
(() => {
const $ = id => document.getElementById(id), KEY = 'dog-games-1', B = BigTwo, M = Mahjong, fmt = n => n.toLocaleString('en-US');
const sign = v => `<b class="${v > 0 ? 'up' : v < 0 ? 'down' : ''}">${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt(Math.abs(v))}</b>`;
const GAMES = {
  bigtwo: { name: '大老二', sub: '三人，先出完牌的贏', rounds: [[1, '1 局'], [4, '4 局'], [8, '8 局']], def: 4 },
  jp: { name: '日本麻將', sub: '立直、寶牌、役種', rounds: [[1, '東風戰', '4 局起'], [2, '半莊', '8 局起']], def: 1 },
  tw: { name: '台灣麻將', sub: '十六張，算台數', rounds: [[1, '一圈', '4 局起'], [4, '一將', '16 局起']], def: 1 },
};
let db = {}, cur = '', g = null, timer, sel = [], pickRiichi = false, tip = '', busy = '', shownAt = 0, last = '';
const T = () => window.Table, fast = () => T().opt().fast ? .45 : 1, SND = new Proxy({}, { get: (_, k) => (...a) => T().SND[k](...a) });

// ── 麻將牌面（自行繪製） ──
const RED = '#c4232b', GRN = '#157a43', INK = '#1d2b4f';
const txt = (s, y, size, c, x = 30) => `<text x="${x}" y="${y}" font-size="${size}" fill="${c}" text-anchor="middle" font-weight="900" font-family="'Kaiti TC','Songti TC','Noto Serif TC','PMingLiU',serif">${s}</text>`;
const PIN = { 1: [[30, 40]], 2: [[30, 21], [30, 59]], 3: [[15, 18], [30, 40], [45, 62]], 4: [[18, 22], [42, 22], [18, 58], [42, 58]], 5: [[16, 20], [44, 20], [30, 40], [16, 60], [44, 60]], 6: [[19, 18], [41, 18], [19, 41], [41, 41], [19, 63], [41, 63]], 7: [[13, 14], [30, 21], [47, 28], [19, 46], [41, 46], [19, 65], [41, 65]], 8: [[19, 13], [41, 13], [19, 31], [41, 31], [19, 49], [41, 49], [19, 67], [41, 67]], 9: [[13, 16], [30, 16], [47, 16], [13, 40], [30, 40], [47, 40], [13, 64], [30, 64], [47, 64]] };
const PR = [0, 21, 13, 11, 11, 10, 9.5, 8, 8.2, 8], PC = { 2: [GRN, INK], 3: [INK, RED, GRN], 4: [INK, GRN, GRN, INK], 5: [INK, GRN, RED, GRN, INK], 6: [GRN, GRN, RED, RED, RED, RED], 7: [GRN, GRN, GRN, RED, RED, RED, RED], 9: [INK, INK, INK, RED, RED, RED, GRN, GRN, GRN] };
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * .66}" fill="none" stroke="#fffdf4" stroke-width="${r * .17}"/><circle cx="${x}" cy="${y}" r="${r * .26}" fill="#fffdf4"/>`;
const stick = (x, y, h, c, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-3.6" y="${-h / 2}" width="7.2" height="${h}" rx="3.2" fill="${c}"/><path d="M-3.600 0h7.200" stroke="#fffdf4" stroke-width="1.800"/><path d="M0 ${-h / 2 + 3}v${h / 2 - 5}M0 3v${h / 2 - 5}" stroke="#fffdf4aa" stroke-width="1.200"/></g>`;
const SOU = { 2: [[30, 22, GRN], [30, 58, GRN]], 3: [[30, 22, GRN], [17, 58, GRN], [43, 58, GRN]], 4: [[17, 22, GRN], [43, 22, INK], [17, 58, INK], [43, 58, GRN]], 5: [[14, 22, GRN], [46, 22, INK], [30, 40, RED], [14, 58, INK], [46, 58, GRN]], 6: [[13, 22, GRN], [30, 22, GRN], [47, 22, GRN], [13, 58, INK], [30, 58, INK], [47, 58, INK]], 7: [[30, 15, RED], [13, 40, GRN], [30, 40, INK], [47, 40, GRN], [13, 64, GRN], [30, 64, INK], [47, 64, GRN]], 9: [[13, 16, GRN], [30, 16, RED], [47, 16, INK], [13, 40, GRN], [30, 40, RED], [47, 40, INK], [13, 64, GRN], [30, 64, RED], [47, 64, INK]] };
function face(t, red) {
  if (t >= 34) { const i = t - 34; return txt('春夏秋冬梅蘭竹菊'[i], 58, 40, i < 4 ? RED : GRN) + `<circle cx="14" cy="14" r="8" fill="${i < 4 ? RED : GRN}"/>` + `<text x="14" y="18" font-size="12" text-anchor="middle" fill="#fff" font-weight="700" font-family="Arial">${i % 4 + 1}</text>`; }
  if (t >= 27) return t < 31 ? txt('東南西北'[t - 27], 57, 46, INK) : t === 31 ? `<rect x="11" y="14" width="38" height="52" rx="3" fill="none" stroke="${INK}" stroke-width="4"/><rect x="17" y="20" width="26" height="40" rx="2" fill="none" stroke="${INK}" stroke-width="1.500"/>` : t === 32 ? txt('發', 57, 46, GRN) : txt('中', 57, 46, RED);
  const n = t % 9 + 1, c = k => red ? RED : k;
  if (t < 9) return txt('一二三四五六七八九'[n - 1], 36, 33, c(INK)) + txt('萬', 71, 33, RED);
  if (t < 18) return n === 1 ? `<circle cx="30" cy="40" r="22" fill="${GRN}"/><circle cx="30" cy="40" r="17" fill="none" stroke="#fffdf4" stroke-width="3"/><circle cx="30" cy="40" r="11" fill="${RED}"/><circle cx="30" cy="40" r="4" fill="#fffdf4"/>` : PIN[n].map(([x, y], i) => dot(x, y, PR[n], c(PC[n]?.[i] || INK))).join('');
  if (n === 1) return `<path d="M31 24q14 4 13 20-1 14-14 18-12-3-13-16 0-14 14-22z" fill="${GRN}"/><circle cx="29" cy="19" r="8.500" fill="${RED}"/><circle cx="27" cy="17" r="2" fill="#fff"/><path d="M21 19l-9 3 9 3z" fill="#d59a1e"/><path d="M37 36q14-6 15-20M39 44q14-1 17-11M36 52q12 4 18 0" fill="none" stroke="${INK}" stroke-width="3.500" stroke-linecap="round"/><path d="M25 61v11M34 61v11" stroke="${RED}" stroke-width="3" stroke-linecap="round"/><path d="M23 40q7 9 16 3" fill="none" stroke="#fffdf4" stroke-width="2.500"/>`;
  if (n === 8) return [[11, 22, 0], [49, 22, 0], [23, 22, -28], [37, 22, 28], [11, 58, 0], [49, 58, 0], [23, 58, 28], [37, 58, -28]].map(([x, y, a], i) => stick(x, y, 27, i < 4 ? GRN : INK, a)).join('');
  return SOU[n].map(([x, y, k]) => stick(x, y, n > 6 ? 20 : 29, c(k))).join('');
}
const symbols = () => Array.from({ length: 42 }, (_, t) => `<symbol id="mj${t}" viewBox="0 0 60 80">${face(t)}</symbol>`).join('') + [4, 13, 22].map(t => `<symbol id="mjr${t}" viewBox="0 0 60 80">${face(t, true)}</symbol>`).join('');
const tn = id => id >= 136 ? M.FLOWER[id - 136] : M.tname(id >> 2);
const tile = (id, cls = '', attr = '') => id === null ? `<i class="mt back ${cls}"></i>` : `<i class="mt ${cls}" ${attr}><svg role="img" aria-label="${g?.game === 'jp' && M.isRed(g, id) ? '赤' : ''}${tn(id)}"><use href="#mj${g?.game === 'jp' && M.isRed(g, id) ? 'r' : ''}${id >= 136 ? id - 102 : id >> 2}"/></svg></i>`;

// ── 樣式 ──
const CSS = `
[data-k=bigtwo]{--felt1:#2f6fa8;--felt2:#17456b;--felt3:#0a2338}[data-k=jp]{--felt1:#23877c;--felt2:#0f5750;--felt3:#062b2a}[data-k=tw]{--felt1:#ab4640;--felt2:#722428;--felt3:#380e13}
#hub,#gx{position:fixed;inset:0;z-index:30;overflow:auto;--sl:env(safe-area-inset-left);--sr:env(safe-area-inset-right);--st:env(safe-area-inset-top);--sb:env(safe-area-inset-bottom);--vw:1vw;--vh:1vh}
/* 手機直拿時麻將牌桌轉 90 度；手牌在手機右緣，上滑才不會碰到瀏覽器從左緣返回的手勢 */
#gx.turn{inset:auto;left:0;top:100%;width:100vh;width:100dvh;height:100vw;transform-origin:0 0;transform:rotate(-90deg);--sl:env(safe-area-inset-bottom);--sr:env(safe-area-inset-top);--st:env(safe-area-inset-left);--sb:env(safe-area-inset-right);--vw:1vh;--vh:1vw}
@supports(height:1dvh){#gx.turn{--vw:1dvh}}
#gd.turn{inset:auto;left:50%;top:50%;margin:0;width:min(620px,calc(100vh - 110px));max-width:none;max-height:calc(100vw - 20px);transform:translate(-50%,-50%) rotate(-90deg)}
#gx{background:var(--weave),radial-gradient(ellipse at 50% 36%,var(--felt1),var(--felt2) 55%,var(--felt3) 100%)}
/* 大廳：四張牌桌鋪滿畫面，每張有自己的桌布 */
#hub{background:#0c0b0a}#hub h2{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
#games{min-height:100%;display:grid;grid-template:repeat(4,minmax(132px,1fr))/1fr;gap:7px;padding:7px 0 0}
#games button{position:relative;overflow:hidden;border:0;border-radius:0;padding:14px calc(var(--sr) + 14px) 14px calc(var(--sl) + 24px);display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;text-align:left;background:var(--weave),radial-gradient(ellipse at 78% 45%,var(--felt1),var(--felt2) 62%,var(--felt3) 118%);box-shadow:0 0 0 1px #b08a3f,0 0 0 5px #1c1917,inset 0 0 26px #0007}
#games button:first-child{padding-top:max(14px,env(safe-area-inset-top))}#games button:last-child{padding-bottom:max(14px,env(safe-area-inset-bottom))}
#games button:hover{filter:none}#games button:hover .emb,#games button:active .emb{transform:translateY(-5px)}#games button:focus-visible{outline-offset:-6px;outline-width:3px}
#games strong{display:block;font-size:clamp(29px,8vw,40px);font-weight:900;line-height:1.2;color:#fff;text-shadow:0 2px 0 #0005}#games small{display:block;margin-top:4px;font-size:15px;font-weight:500;color:#ffffffd9;line-height:1.4}
#games small.on{width:max-content;max-width:100%;margin-top:7px;padding:2px 11px;border-radius:99px;background:#f6dc97;color:#2a1e06;font-weight:700}
.emb{display:flex;align-items:center;justify-content:center;transition:transform .16s;--w:clamp(58px,min(17vw,11vh),104px);--tw:clamp(46px,min(13.500vw,8.600vh),84px)}.emb .card,.emb .mt{margin:0 calc(var(--w)*-.06);box-shadow:0 5px 12px #0009}
.emb .mt{box-shadow:0 calc(var(--tw)*.09) 0 #2e8b57,0 calc(var(--tw)*.16) 9px #0009;margin:0 1px}.emb>.a{transform:rotate(-9deg) translateY(3px)}.emb>.b{transform:translateY(-4px)}.emb>.c{transform:rotate(9deg) translateY(3px)}
.emb .chips{height:clamp(34px,5vh,56px);align-self:end;margin:0 -6px 0 5px;filter:drop-shadow(0 3px 3px #0008)}
@media(orientation:landscape){#games{grid-template:minmax(300px,1fr)/repeat(4,1fr);gap:0 7px;padding:0}#games button{padding:16px 10px 20px;grid-template:minmax(0,1fr) auto/1fr;justify-items:center;text-align:center;background:var(--weave),radial-gradient(ellipse at 50% 36%,var(--felt1),var(--felt2) 62%,var(--felt3) 118%)}#games button>span:first-child{grid-row:2}#games small.on{margin-inline:auto}
#games strong{font-size:clamp(24px,3vw,38px)}.emb{--w:clamp(52px,6.200vw,104px);--tw:clamp(44px,5.200vw,84px)}#games button:first-child{padding-left:max(10px,var(--sl))}#games button:last-child{padding-right:max(10px,var(--sr))}}
@media(orientation:landscape) and (max-height:500px){#games{grid-template-rows:minmax(0,1fr)}#hub{overflow:hidden}#games small{font-size:14px}}
.mt{position:relative;display:inline-block;flex:none;width:var(--tw);height:calc(var(--tw)*1.34);border-radius:calc(var(--tw)*.12);background:linear-gradient(#fffdf4,#efe9d6);box-shadow:0 calc(var(--tw)*.07) 0 #2e8b57,0 calc(var(--tw)*.11) 2px #0008;font-style:normal;vertical-align:top}
.mt svg{position:absolute;inset:4% 5%;width:90%;height:92%}.mt.back{background:linear-gradient(#39a269,#1d6b41);box-shadow:0 calc(var(--tw)*.07) 0 #efe9d6,0 calc(var(--tw)*.11) 2px #0008}
.mt.new{outline:2px solid var(--gold);outline-offset:0}.mt.r{transform:rotate(90deg);margin:0 calc(var(--tw)*.18)}.mt.dora::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 2px #e39a1b}
#gl{min-height:100%}.nt{margin:-6px 0 0;text-align:center;font-size:14px;color:#ffffffd0}#gl .emb{--w:clamp(72px,21vmin,130px);--tw:clamp(58px,17vmin,108px)}
#gt{height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;padding:var(--st) var(--sr) 0 var(--sl);user-select:none;-webkit-user-select:none}
#gt header{flex-wrap:nowrap;padding:2px 6px;gap:2px 6px}#gt header span{flex:1;font-size:14px;color:var(--mute);white-space:nowrap;overflow:hidden}#gt header button{min-height:38px;padding:0 8px;font-size:14px;background:none;border:0;color:#d5d7dc}
#gt header [aria-pressed=true]{color:var(--gold)}#gt header .bk{color:var(--gold);font-size:16px}
#gm{position:relative;min-height:0;overflow:hidden}#gh{padding:4px 6px 6px;display:flex;justify-content:center}
#gf::before{content:none}#gf{position:static;width:auto;background:#17181a;padding:6px 8px max(7px,var(--sb));min-height:60px;display:flex;gap:6px;align-items:center;justify-content:center}
#gf button{min-height:46px;padding:0 14px;font-size:17px;white-space:nowrap}#gf .go{background:var(--brass);color:#241a05;border-color:#7d5c1c;box-shadow:inset 0 1px 0 #fff8}#gf .ok{background:var(--go);border-color:#0f3d1e;box-shadow:inset 0 1px 0 #ffffff40}#gf p{margin:0;flex:1;text-align:center;color:var(--mute);font-size:15px;line-height:1.35}#gf p b{color:var(--gold)}
#gf .mt{--tw:21px;margin:0 1px}#gf .grow{flex:1;max-width:210px}
#gt .av{width:var(--av,46px);height:var(--av,46px);border-radius:50%;padding:2px;background:linear-gradient(#e2e4e8,#777a82);flex:none}#gt .av svg{display:block;width:100%;height:100%;border-radius:50%}
.res{position:absolute;inset:0;z-index:9;display:grid;background:#000a;overflow:auto;padding:8px}.res>div{margin:auto;width:min(470px,100%);background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:12px 14px}
.res h3{margin:0 0 6px;font-size:20px;line-height:1.3;color:var(--gold)}.res .ln{display:flex;justify-content:space-between;gap:10px;padding:4px 0;border-top:1px solid var(--line);font-variant-numeric:tabular-nums}.res .ln span:first-child{flex:1}.res p{margin:6px 0;font-size:15px}
.res .hd{display:flex;flex-wrap:wrap;gap:3px 1px;--tw:clamp(19px,5.4vmin,30px);margin:4px 0 8px}.res .hd s{width:6px}.res .tn .hd{--tw:19px;margin:2px 0 4px}.res .tn p{margin:4px 0 0}.res .yk{columns:2;column-gap:18px;margin:0 0 8px;font-size:15px}.res .yk div{display:flex;justify-content:space-between;break-inside:avoid}.res .big{font-size:18px;font-weight:900}
/* 大老二：對手在上，目前最大的一手放在桌子中央 */
.b2{height:100%;display:grid;grid-template:"l r" auto "c c" minmax(0,1fr) "m m" auto/1fr 1fr;padding:12px 10px 6px;gap:8px}
.b2 .st{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto;align-items:center;gap:2px 9px;padding:9px 10px;border-radius:12px;background:#0005;border:2px solid #0000;font-weight:700;line-height:1.3}.b2 .st .av{grid-row:1/3;--av:52px}.b2 .st.on{border-color:var(--gold);background:#0007}
.b2 .st:nth-child(1){grid-area:r}.b2 .st:nth-child(2){grid-area:l}.b2 .nm{font-size:17px;white-space:nowrap}.b2 .nm small{margin-left:6px;font:700 15px var(--num);color:#9ed3f7}.b2 .ct{display:flex;align-items:center;gap:7px;font-size:15px;white-space:nowrap}.b2 .ct.few{color:#ffb4a8}
.fanb{display:flex}.fanb i{width:13px;height:19px;border-radius:2px;background:linear-gradient(135deg,#a33d44,#7c252c);box-shadow:inset 0 0 0 1px #e0a0a4,-1px 0 2px #0008}.fanb i+i{margin-left:-9.500px}
.b2 .ps{display:inline-block;margin-left:auto;padding:0 9px;border-radius:99px;background:#000a;color:#d5d7dc;font-size:14px;line-height:22px}
.b2 .ce{grid-area:c;display:grid;place-content:center;justify-items:center;gap:10px;--w:clamp(46px,min(17vw,15vh),104px)}.b2 .ce p{margin:0;font-size:17px;font-weight:700;color:#ffffffe6}.b2 .ce p b{color:var(--gold)}.b2 .ce>div{display:flex}.b2 .ce .card{box-shadow:0 5px 14px #0009,inset 0 0 0 1px #ffffff30}.b2 .ce .card+.card{margin-left:calc(var(--w)*-.12)}
.b2 .ce .no{width:calc(var(--w)*2.600);height:calc(var(--w)*1.42);border:2px dashed #ffffff40;border-radius:10px}
.b2 .mi{grid-area:m;justify-self:center;display:flex;gap:12px;align-items:center;padding:3px 16px;border-radius:99px;background:#0006;border:2px solid #0000;font-size:16px;font-weight:700;line-height:1.5}.b2 .mi.on{border-color:var(--gold)}.b2 .mi small{font:700 16px var(--num);color:#9ed3f7}
.seen{display:grid;grid-template-columns:auto repeat(13,1fr);gap:3px;margin:0 0 12px;font:700 15px/28px var(--num);text-align:center}.seen span{border-radius:3px;background:var(--ivory);color:#17181c}.seen span.r{color:#b8252f}.seen span.x{background:#0000;color:#6b6e75;text-decoration:line-through}.seen svg{width:17px;height:28px;margin-right:4px;display:block}
#gh{flex-direction:column;align-items:center}#gh .bh{display:flex;--w:min(96px,17vh,calc((100vw - 20px)/(var(--n)*.6 + .4)));padding-top:14px}#gh .bh .card{cursor:pointer;touch-action:none;transition:transform .12s;box-shadow:-2px 1px 5px #0008,inset 0 0 0 1px #ffffff30}#gh .bh .card+.card{margin-left:calc(var(--w)*-.4)}#gh .bh .card.up2{transform:translateY(-12px);box-shadow:0 0 0 2px var(--gold)}#gh .bh .card.up2.fly{transition:none}#gh .bh .card.up2.out{box-shadow:0 0 0 3px #46d07f}
@media(orientation:landscape){.b2{grid-template:"l c r" minmax(0,1fr) "l m r" auto/minmax(170px,1fr) minmax(0,2.200fr) minmax(170px,1fr);padding:8px 10px 4px}.b2 .st{align-self:center}.b2 .ce{--w:clamp(46px,min(9vw,17vh),112px)}}
@media(orientation:portrait) and (max-height:700px){#gt.e #gh{display:none}}
@media(min-width:700px) and (min-height:600px){.b2 .st{padding:14px 16px;gap:4px 14px}.b2 .st .av{--av:76px}.b2 .nm{font-size:22px}.b2 .nm small{font-size:20px}.b2 .ct{font-size:18px;gap:10px}.fanb i{width:19px;height:28px}.fanb i+i{margin-left:-14px}.b2 .ce p{font-size:21px}.b2 .mi{font-size:19px;padding:5px 22px}.b2 .mi small{font-size:19px}
#gt header button,#gt header span{font-size:16px}#gt header .bk{font-size:18px}#gf button{min-height:54px;font-size:19px;padding:0 24px}#gf p{font-size:17px}.res>div{width:min(560px,100%);padding:20px 24px;font-size:18px}.res h3{font-size:25px}.res .ln{padding:8px 0}}
@media(orientation:portrait) and (min-width:700px){#games strong{font-size:54px}#games small{font-size:20px}#games button{padding-left:7vw;padding-right:7vw}.emb{--w:120px;--tw:96px}.emb .chips{height:64px}.b2{padding:16px}.b2 .ce{--w:128px}}
/* 麻將：中央面板，四家牌河朝向各家；所有尺寸以 --u（牌河一張牌的寬）計算 */
.mj{position:absolute;inset:0;--u:20px}.bd{position:absolute;left:50%;top:var(--cy);width:0;height:0;--tw:var(--u)}
.bd::before{content:"";position:absolute;left:calc(var(--u)*-8.72);top:calc(var(--u)*-8.72);width:calc(var(--u)*17.440);height:calc(var(--u)*17.440);border-radius:calc(var(--u)*.7);background:#0000001f;box-shadow:inset 0 0 0 1px #e8c06a59,inset 0 0 calc(var(--u)*1.500) #0005}#gt.m .bd::before{height:calc(var(--u)*16.200);left:calc(var(--u)*-8.9);width:calc(var(--u)*17.800)}
.se{position:absolute;width:0;height:0}.se>*{position:absolute}.rv{left:calc(var(--u)*-3);top:calc(var(--u)*3.18)}.rv>div{display:flex;height:calc(var(--u)*1.32);white-space:nowrap}
.hr2{left:calc(var(--u)*-8.6);width:calc(var(--u)*17.2);top:calc(var(--u)*7.45);display:flex;justify-content:center;align-items:flex-end;gap:calc(var(--u)*.3);--tw:calc(var(--u)*.74)}.hr2>span{display:flex}.hr2 .bk2{--tw:calc(var(--u)*.6)}
.st2{left:calc(var(--u)*-1.6);top:calc(var(--u)*2.68);width:calc(var(--u)*3.2);height:calc(var(--u)*.24);border-radius:9px;background:radial-gradient(circle,#c4232b 0 22%,#0000 24%) center/calc(var(--u)*.5) 100% no-repeat,#fffdf4;box-shadow:0 1px 2px #000}
.cp{position:absolute;left:calc(var(--u)*-3);top:calc(var(--u)*-3);width:calc(var(--u)*6);height:calc(var(--u)*6);border-radius:calc(var(--u)*.4);background:linear-gradient(#24272c,#131518);border:1px solid #ffffff2e;box-shadow:0 2px 8px #0008;box-sizing:border-box}
.cm{position:absolute;inset:0;display:grid;place-content:center;text-align:center;font-size:clamp(13px,calc(var(--u)*.74),25px);line-height:1.3;font-weight:700;color:#fff}.cm b{color:var(--gold);font-weight:900}
.sc{left:calc(var(--u)*-3);width:calc(var(--u)*6);top:calc(var(--u)*1.66);height:calc(var(--u)*.98);display:flex;align-items:center;justify-content:center;gap:4px;font:700 clamp(13px,calc(var(--u)*.72),25px)/1 var(--num);color:var(--blue);white-space:nowrap}
.sc em{font:900 .95em/1.3 system-ui;padding:0 3px;border-radius:3px;background:#0b0c0d;color:#d5d7dc}.sc em.d{background:#a8252f;color:#fff}.se.on .sc{color:var(--gold)}.se.on .tl{left:calc(var(--u)*-2.6);width:calc(var(--u)*5.2);top:calc(var(--u)*2.76);height:calc(var(--u)*.17);border-radius:9px;background:var(--gold);box-shadow:0 0 8px var(--gold)}
.pt{position:absolute;display:flex;align-items:center;justify-content:center;gap:4px;font-size:clamp(12px,calc(var(--u)*.62),20px);line-height:1.25;font-weight:700;white-space:nowrap;--av:clamp(26px,calc(var(--u)*1.55),60px)}.pt>span{display:grid}
.pt small{font-size:clamp(12px,calc(var(--u)*.56),17px);color:#ffd978;white-space:normal}.p0,.p2{flex-direction:column;text-align:center;gap:0;width:calc(var(--u)*2.3);height:calc(var(--u)*3.7);left:calc(var(--u)*-5.75);top:calc(var(--u)*3.45)}.p1,.p3{width:calc(var(--u)*3.7);height:calc(var(--u)*2.3);left:calc(var(--u)*3.45);top:calc(var(--u)*3.45)}.p2{left:calc(var(--u)*3.45);top:calc(var(--u)*-7.15)}.p3{left:calc(var(--u)*-7.15);top:calc(var(--u)*-5.75)}
.cry{position:absolute;width:0;height:0;display:grid;place-items:center;font-size:clamp(34px,calc(var(--u)*2),64px);font-weight:900;color:#ffe08a;text-shadow:0 0 8px #000,0 2px 0 #7a4c08;pointer-events:none;white-space:nowrap}.cry span{animation:cry 1s ease-out both}@keyframes cry{0%{transform:scale(1.5);opacity:0}25%,75%{transform:none;opacity:1}100%{opacity:0}}
.in{position:absolute;left:0;right:0;top:6px;display:flex;align-items:center;justify-content:center;gap:4px 14px;font-size:14px;font-weight:700;line-height:1.3;--tw:20px}.in span{display:flex;align-items:center;gap:2px}.in b{color:var(--gold)}
#gh .mh{display:flex;justify-content:center;gap:1px;--tw:min(48px,calc((100vw - 17px)/var(--n) - 1px));padding-top:8px}#gh .mh .mt{cursor:pointer;transition:transform .1s;touch-action:none}#gh .mh .mt.fly{z-index:3;transition:none}#gh .mh .mt.up2.out{outline:3px solid #46d07f}#gh .mh .mt.up2{transform:translateY(-8px);outline:2px solid var(--gold)}#gh .mh .mt.no{filter:brightness(.55)}#gh .mh .dr{margin-left:9px}
@media(orientation:portrait) and (max-width:699px){
#gh{padding:4px 4px 10px}:where(#gt:not(.m)) #gh .mh{padding-top:14px}:where(#gt:not(.m)) #gh .mh .dr{margin-left:6px}:where(#gt:not(.m)) #gh .mh .mt::before{content:"";position:absolute;inset:-14px 0 -10px}
#gh .lo .mt.up2{z-index:2;transform:translateY(calc(var(--tw)*-1.3)) scale(1.7);transform-origin:50% 100%;outline-width:1px}#gh .lo .mt.up2:first-child{transform-origin:0 100%}#gh .lo .mt.up2:last-child{transform-origin:100% 100%}#gh .lo .mt.up2::before{inset:0 20% -85%}
#gh .bh{--w:min(17vw,12vh);--s:min(calc(var(--w)*.6),calc((100vw - 10px - var(--w))/(var(--n) - 1)))}#gh .bh .card+.card{margin-left:calc(var(--s) - var(--w))}#gh .bh .card i{left:0;width:var(--s);font-size:min(calc(var(--w)*.42),calc(var(--s)*.96))}#gh .bh .card svg:not(.big){--g:min(calc(var(--s)*.72),calc(var(--w)*.3));left:calc((var(--s) - var(--g))/2);width:var(--g);top:32%}#gh .bh .card:not(:last-child) :is(em,.big){display:none}#gh .bh .card.up2{transform:translateY(-14px)}
}
#gt.m{grid-template-rows:minmax(0,1fr) auto;position:relative}#gt.m header{position:absolute;z-index:6;left:var(--sl);right:var(--sr);top:var(--st);background:none;border:0;box-shadow:none;pointer-events:none}#gt.m header button{pointer-events:auto}#gt.m header .bk{order:-2}#gt.m header [data-a=auto]{order:-1}#gt.m header [data-a=quiet]{position:absolute;right:6px;top:100%}@media(min-width:700px) and (min-height:600px){#gt.m #gf p{font-size:min(17px,calc((var(--fw) - 8px)/9.1))}#gt.m header button{padding:0 clamp(4px,calc((var(--fw) - 130px)/2.5),8px)}}
#gt.m .in{right:auto;left:14px;top:48px;flex-direction:column;align-items:flex-start;--tw:clamp(22px,calc(var(--vh)*5.5),34px)}#gt.m #gh{padding-bottom:max(6px,var(--sb))}
#gt.m #gf{position:absolute;z-index:6;right:calc(var(--sr) + 10px);bottom:calc(var(--hh) + 8px);width:var(--fw);min-height:0;padding:0;background:none;flex-wrap:wrap;justify-content:flex-end}#gt.m #gf p{flex:1 1 100%;text-align:right;color:#dbe7dc;text-shadow:0 1px 3px #000}#gt.m.e #gh{display:none}#gt.m.e header button:not(.bk){visibility:hidden}#gt.m.e header{z-index:10}#gt.m.e #gf p{flex:0 1 auto;margin-right:8px}#gt.m.e #gf{position:static;width:auto;background:#17181a;justify-content:center;padding:4px 8px max(6px,var(--sb))}
#gt.m .p0,#gt.m .p1,#gt.m .p3{flex-direction:row;text-align:left;gap:6px;width:max-content;height:auto;--av:clamp(34px,min(calc(var(--u)*1.9),calc(var(--fw)*.46)),72px);justify-content:flex-start}#gt.m .pt small{white-space:nowrap}#gt.m .pt:not(.p2) small{white-space:normal;max-width:calc(var(--fw) - 4px - var(--av))}#gt.m .p1{left:calc(var(--u)*8.9);top:calc(var(--u)*-1.5)}#gt.m .p0,#gt.m .p3{left:auto;right:calc(var(--u)*8.9);flex-direction:row-reverse;text-align:right}#gt.m .p3{top:calc(var(--u)*-1.5)}#gt.m .p0{top:calc(var(--u)*4)}#gt.m .res>div{width:min(520px,100%)}:where(#gt.m) #gh .mh{align-items:flex-end;--tw:min(64px,calc((var(--vw)*100 - 60px)/18.500),calc(var(--vh)*12.500/1.34*1.1))}#gh .my{display:flex;gap:8px;margin-left:14px;--tw:min(48px,calc((var(--vw)*100 - 60px)/23),calc(var(--vh)*9.500/1.34*1.1))}#gh .my span{display:flex}
@media(orientation:landscape) and (max-height:500px){
.b2{grid-template:"l c r" minmax(0,1fr) "m c r" auto/minmax(168px,1fr) minmax(0,2.200fr) minmax(168px,1fr);padding:4px 10px;gap:4px 8px}.b2 .ce{--w:clamp(44px,16.500vh,62px);gap:4px}.b2 .ce p{font-size:16px;line-height:1.35}.b2 .mi{padding:1px 14px;gap:9px}.b2 .st .av{--av:44px}
}
/* 高度不到 500 的橫式 */
#gt.m.s .res .sr{display:grid;grid-template-columns:1fr 1fr;column-gap:22px}:where(#gt.s) .res .ln{padding:2px 0}:where(#gt.s) .res h3{margin:0}:where(#gt.s) .res .hd{margin:2px 0 4px}:where(#gt.s) .res .yk{margin-bottom:4px;columns:3}:where(#gt.s) .res p{margin:3px 0}:where(#gt.s) .res{padding:3px}:where(#gt.s) .res>div{padding:6px 14px}:where(#gt.s) #gh{padding:0 6px 4px}:where(#gt.s) #gf{min-height:54px;padding-top:4px}:where(#gt.s) #gf button{min-height:44px}#gt:where(.s) header button{min-height:34px}:where(#gt.s) #gh .mh{padding-top:9px}
@media(min-width:700px) and (min-height:600px){.in{font-size:17px;--tw:28px}#gt header button,#gt header span{font-size:16px}}
@media(prefers-reduced-motion:reduce){.cry span{animation-duration:.01s;opacity:1}}`;

const RULES = {
  bigtwo: `<p>三個人各拿 17 張牌，剩下一張給拿到梅花 3 的人，先出完的人贏。拿到梅花 3 的人先出，第一手必須包含梅花 3。</p><p><b>大小</b>：2 最大，接著 A、K、Q 到 3。點數相同時比花色：黑桃、紅心、方塊、梅花。</p><p><b>能出的牌型</b>：單張、對子、順子、葫蘆、鐵支（四張加一張）、同花順。三條和同花不能單獨出。</p><p>要跟上一手相同牌型而且更大。鐵支可以壓任何牌型，同花順又比鐵支大。順子以 2 3 4 5 6 最大、A 2 3 4 5 最小；J Q K A 2 不算順子。</p><p>按「過」之後，這一輪不能再出，等其他人都過了才開始新的一輪。輪到你但沒有能出的牌時，會自動跳過。</p><p><b>出牌</b>：點選要出的牌，再按「出牌」，或按住其中一張往上滑。只出單張時，直接把那張往上滑就可以。</p><p><b>計分</b>：剩幾張扣幾分，10 張以上 2 倍，17 張 3 倍；手上每留一張 2 再加倍。輸家扣的分全部給贏家。</p>`,
  jp: `<p>每人 13 張，摸一張打一張，湊成 4 組面子加 1 對雀頭，而且至少要有一個役才能和牌。起始 25,000 點。</p><p><b>立直</b>：沒有吃碰、只差一張就和牌時可以宣告，付 1,000 點，之後不能換牌。</p><p><b>常見的役</b>：立直、門前清自摸、平和、斷么九（沒有一、九和字牌，吃碰也算）、役牌（白發中、場風、自風的刻子）、七對子、對對和、混一色、清一色。</p><p><b>寶牌</b>：指示牌的下一張是寶牌，每張加一翻；紅色的五也各加一翻。寶牌本身不算役。</p><p><b>振聽</b>：自己打過能和的牌，或放過別人打的和牌，就只能自摸。</p><p>這裡的規則：同時有人和牌時只算順位在前的一家；沒有九種九牌、四風連打等途中流局，也沒有流局滿貫和包牌。有人點數變負就結束。</p>`,
  tw: `<p>每人 16 張，摸一張打一張，湊成 5 組面子加 1 對眼就胡牌，沒有起胡台數。摸到花牌會自動補花。剩 16 張牌還沒人胡就流局，莊家連莊。</p><p><b>算錢</b>：底 100，每台 20，起始 5,000。放槍的一家付，自摸三家都付。莊家胡牌或付錢時多 1 台，每連莊一次再多 2 台。</p><p><b>台數</b>：門清 1、自摸 1、門清自摸 3、獨聽 1、正花 1、花槓 2、圈風刻 1、門風刻 1、中發白刻各 1、槓上開花 1、搶槓 1、海底撈月 1、河底撈魚 1、平胡 2、全求人 2、三暗刻 2、碰碰胡 4、混一色 4、小三元 4、四暗刻 5、清一色 8、大三元 8、小四喜 8、五暗刻 8、八仙過海 8、大四喜 16、字一色 16、天胡和地胡 16。</p><p>各地算法不同，這裡的平胡要全部是順子、沒有字牌和花牌、不是自摸也不是獨聽。同時有人胡時只算順位在前的一家；沒有七搶一和嚦咕嚦咕。</p>`,
};

// ── 存檔與大廳 ──
const slot = k => db[k] ||= { cfg: { rounds: GAMES[k].def }, stat: { n: 0, w: 0 }, g: null };
const save = () => { if (cur) slot(cur).g = g; try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };
const active = k => { const x = slot(k).g; return x && x.phase !== 'over' ? x : null; };
const where = x => x.game === 'bigtwo' ? `第 ${x.round} 局，共 ${x.rounds} 局` : `${roundName(x)}${x.honba ? `，${x.game === 'jp' ? `${x.honba} 本場` : `連莊 ${x.honba} 次`}` : ''}`;
const roundName = x => `${M.WIND[x.wind]}${x.game === 'jp' ? '' : '風'}${'一二三四'[(x.dealer - x.first + 4) % 4]}局`;
const cd = l => T().parse(l).map((c, i) => T().cardHTML(c, 'abc'[i])).join(''), mj = l => l.map(([t, r]) => `<i class="mt"><svg><use href="#mj${r ? 'r' : ''}${t}"/></svg></i>`).join('');
const EMB = { poker: () => T().parse('sA hK').map((c, i) => T().cardHTML(c, 'ac'[i])).join('') + T().chips(125), bigtwo: () => cd('d2 h2 s2'), jp: () => mj([[31], [13, 1], [33]]), tw: () => mj([[27], [34], [32]]) };
function hub() {
  clearTimeout(timer); cur = ''; $('gx').hidden = true; $('hub').hidden = false;
  const pk = T().poker(), card = (k, name, sub, on) => `<button data-g="${k}" data-k="${k}"><span><strong>${name}</strong><small class="${on ? 'on' : ''}">${on ? `繼續 ${on}` : sub}</small></span><span class="emb" aria-hidden="true">${EMB[k]()}</span></button>`;
  $('games').innerHTML = card('poker', '德州撲克', '現金桌與錦標賽', pk) + Object.entries(GAMES).map(([k, v]) => { const a = active(k); return card(k, v.name, v.sub, a && where(a)); }).join('');
}
function open(k, play) {
  $('hub').hidden = true;
  if (k === 'poker') { cur = ''; $('gx').hidden = true; return T().home(); }
  cur = k; $('gx').dataset.k = k; g = slot(k).g; $('gx').hidden = false; play && active(k) ? table() : lobby();
}
const seg = (name, list, v) => `<div class="seg">${list.map(([x, a, b]) => `<label><input type="radio" name="g-${name}" value="${x}" ${x === v ? 'checked' : ''}><span>${a}${b ? `<small>${b}</small>` : ''}</span></label>`).join('')}</div>`;
function lobby() {
  clearTimeout(timer); turn(false); const s = slot(cur), G = GAMES[cur], a = active(cur);
  $('gx').innerHTML = `<div id="gl" class="lob"><button class="bkl" data-a="hub">‹ 選遊戲</button><div><div class="hero"><div class="emb" aria-hidden="true">${EMB[cur]()}</div><h2>${G.name}</h2><p>${s.stat.n ? `打完 ${s.stat.n} 場，拿過 ${s.stat.w} 次第一` : G.sub}</p></div>
<div class="acts">${a ? `<button class="main" data-a="cont">繼續牌局<small>${where(a)}</small></button>` : ''}<fieldset><legend>${a ? '新局的' : ''}${cur === 'bigtwo' ? '局數' : '長度'}</legend>${seg('rounds', G.rounds, s.cfg.rounds)}</fieldset>
<button class="${a ? '' : 'main'}" data-a="new">開始新局</button>${a ? '<p class="nt">開始新局會清除目前的牌局</p>' : turned() ? '<p class="nt">牌桌固定橫式，開始後請把手機橫過來</p>' : ''}<button data-a="rule">規則</button></div></div></div>`;
}
function begin() {
  const s = slot(cur); s.cfg.rounds = +document.querySelector('[name=g-rounds]:checked').value;
  g = cur === 'bigtwo' ? B.newGame(s.cfg) : M.newGame({ game: cur, ...s.cfg });
  const ids = [0, 1, 2, 3, 4, 5, 6, 7]; g.who = [0, 1, 2].map(() => ids.splice(Math.floor(Math.random() * ids.length), 1)[0]);
  s.g = g; save(); table();
}
const name = p => p ? T().who(g.who[p - 1]).name : '你', av = p => `<div class="av">${T().face(p ? g.who[p - 1] : -1, 'g' + p)}</div>`;
let auto = false; // 麻將代打：由電腦替你決定，每次進牌桌都從關閉開始
function table() {
  turn(false);
  auto = false; sel = []; tip = ''; pickRiichi = false; last = '';
  $('gx').innerHTML = `<div id="gt"><header><button class="bk" data-a="lobby">‹ 大廳</button><span id="gi"></span>${cur === 'bigtwo' ? '<button data-a="seen">出過的牌</button>' : '<button data-a="auto">代打</button><button data-a="quiet">不吃碰</button>'}<button data-a="fast">快速</button><button data-a="sound">音效</button><button data-a="rule">規則</button></header><main id="gm"></main><div id="gh"></div><footer id="gf"></footer></div>`;
  loop();
}
function over() { if (g.phase === 'over' && !g.counted) { g.counted = true; const s = slot(cur).stat; s.n++; if (g.score[0] === Math.max(...g.score)) s.w++; } }
const loop = () => { clearTimeout(timer); if (!cur || !$('gt')) return; over(); (cur === 'bigtwo' ? loopB : loopM)(); save(); };
const later = (f, ms) => { clearTimeout(timer); const at = g; timer = setTimeout(() => { if (g === at && $('gt') && !$('gx').hidden) f(); }, ms * fast()); };
const flags = () => { const o = T().opt(); for (const [k, v] of [['fast', o.fast], ['sound', o.sound], ['quiet', slot(cur).quiet], ['auto', auto]]) document.querySelector(`#gt [data-a=${k}]`)?.setAttribute('aria-pressed', !!v); };
const rank = () => g.score.map((_, i) => i).sort((a, b) => g.score[b] - g.score[a]);

// ── 大老二 ──
const pc = c => T().cardHTML(((c >> 2) + 1) % 13 * 4 + (c & 3));
const stuck = () => !!g.last && !B.moves(g).length; // 輪到你但沒有能出的牌：自動跳過
function loopB() {
  drawB();
  if (g.phase !== 'play') return;
  if (g.turn === 0) { if (stuck()) later(() => { tip = ''; B.pass(g); SND.check(); loop(); }, 1100); return; }
  later(() => { const m = B.decide(g); if (m) { B.play(g, m.cards); SND.card(); } else { B.pass(g); SND.check(); } if (g.phase !== 'play' && g.result.winner === 0) SND.win(.2); else if (g.turn === 0 && g.phase === 'play' && !stuck()) SND.turn(); loop(); }, 750 + Math.random() * 450);
}
function drawB() {
  flags(); $('gt').className = low(); $('gi').textContent = `第 ${g.round}/${g.rounds} 局`;
  const st = p => { const n = g.hands[p].length; return `<div class="st ${g.phase === 'play' && g.turn === p ? 'on' : ''}">${av(p)}<div class="nm">${name(p)}<small>${fmt(g.score[p])} 分</small></div><div class="ct ${n <= 3 ? 'few' : ''}"><span class="fanb">${'<i></i>'.repeat(n)}</span>${n} 張${g.passed[p] ? '<span class="ps">過</span>' : ''}</div></div>`; };
  $('gm').innerHTML = `<div class="b2">${st(1)}${st(2)}<div class="ce">${g.last ? `<p><b>${name(g.lastBy)}</b>出${B.KIND[g.last.kind]}</p><div>${g.last.cards.map(pc).join('')}</div>` : `<div class="no"></div><p>${name(g.turn)}先出</p>`}</div><div class="mi ${g.phase === 'play' && g.turn === 0 ? 'on' : ''}">你<small>${fmt(g.score[0])} 分</small><span>${g.hands[0].length} 張</span>${g.passed[0] ? '<span class="ps">過</span>' : ''}</div></div>${g.phase === 'play' ? '' : endB()}`;
  const h = g.hands[0];
  $('gh').innerHTML = `<div class="bh" style="--n:${Math.max(8, h.length)}">${h.map(c => pc(c).replace('class="card', `data-c="${c}" role="button" aria-pressed="${sel.includes(c)}" class="${sel.includes(c) ? 'up2 ' : ''}card`)).join('')}</div>`;
  $('gf').innerHTML = footB();
}
function footB() {
  const my = g.phase === 'play' && g.turn === 0, m = B.classify(sel);
  return g.phase !== 'play' ? `<button class="go grow" data-a="next">${g.phase === 'over' ? '再玩一場' : '下一局'}</button>`
    : !my ? `<p>${g.passed[0] ? '你這輪已經過了，' : ''}輪到${name(g.turn)}</p>`
    : stuck() ? '<p>沒有能出的牌，自動跳過</p>'
    : `<p>${tip || (sel.length && !B.legal(g, 0, sel) ? '往上滑也能打出' : !g.last ? (g.first ? '你先出，要包含梅花 3' : '你先出，任何牌型都可以') : `要比${B.KIND[g.last.kind]}大`)}</p><button data-a="pass" ${g.last ? '' : 'disabled'}>過</button><button class="go" data-a="play" ${sel.length ? '' : 'disabled'}>${m && m.n > 1 ? `出${B.KIND[m.kind]}` : '出牌'}</button>`;
}
function endB() {
  const r = g.result, rk = rank();
  return `<div class="res"><div><h3>${name(r.winner)}先出完${g.phase === 'over' ? `，${name(rk[0])}總分第一` : ''}</h3>${(g.phase === 'over' ? rk : [0, 1, 2]).map(p => `<div class="ln"><span>${name(p)}</span><span>${g.hands[p].length ? `剩 ${g.hands[p].length} 張` : '出完'}</span>${sign(r.gain[p])}<span>共 ${fmt(g.score[p])}</span></div>`).join('')}</div></div>`;
}

// ── 麻將 ──
const jp = () => g.game === 'jp', CRY = { chi: '吃', pon: '碰', kan: '槓', riichi: '立直', flower: '補花' };
function loopM() {
  const key = JSON.stringify([g.no, g.ev, g.wall.length, g.phase]), fresh = key !== last; last = key;
  if (fresh) { const a = g.ev?.a; if (a === 'discard' || a === 'riichi') SND.card(); else if (a === 'tsumo' || a === 'ron') g.result.p === 0 ? SND.win(.1) : SND.chip(5); else if (CRY[a]) SND.check(); }
  if (g.phase === 'claim') {
    for (const p of [1, 2, 3]) if (g.claims?.[p] && !g.say[p]) M.answer(g, p, M.decideClaim(g, p));
    if (g.phase === 'claim' && g.claims[0] && !g.claims[0].ron && slot(cur).quiet) M.answer(g, 0, { a: 'pass' });
    if (auto && g.phase === 'claim' && g.claims[0] && !g.say[0]) M.answer(g, 0, M.decideClaim(g, 0));
    if (g.phase !== 'claim' && (CRY[g.ev?.a] && g.ev.a !== 'riichi' || g.result)) return later(loop, fresh ? 420 : 60), drawM(fresh, true);
    if (g.phase === 'claim') {
    shownAt = performance.now(); SND.turn(); return drawM(fresh); } // 沒人要就直接輪下一家，停頓長短不會透露誰能吃碰
  }
  drawM(fresh);
  if (auto && g.phase === 'done') return later(() => ACT.next(), 6000);
  if (g.phase !== 'discard') return;
  const slow = CRY[g.ev?.a] && fresh ? 700 : 0;
  if (g.turn || auto) return later(() => { M.act(g, M.decideSelf(g)); loop(); }, 620 + slow + Math.random() * 260);
  const o = M.selfOptions(g, 0);
  if (g.riichi[0] && !o.tsumo && !o.kans.length) later(() => { M.discard(g, g.drawn); loop(); }, 750);
}
// 麻將在手機上固定橫式：直拿時把牌桌轉 90 度，開著直向鎖定也能橫著玩。平板和電腦視窗維持原本方向
const turned = () => cur !== 'bigtwo' && innerHeight >= innerWidth && Math.min(screen.width, screen.height) < 600 && matchMedia('(pointer:coarse)').matches;
const flat = () => innerWidth > innerHeight || turned();
const low = () => flat() && Math.min(innerWidth, innerHeight) <= 500 ? ' s' : '';
const turn = on => { for (const i of ['gx', 'gd']) $(i).classList.toggle('turn', on); };
const melds = (p, ms = g.melds[p]) => ms.map(m => `<span>${m.tiles.map((id, i) => tile(m.k === 'ankan' && (i === 0 || i === 3) ? null : id, m.got === id ? 'r' : '')).join('')}</span>`).join('');
function seatHTML(p, end) { // 一家的牌河、手牌背面與副露；整塊轉向那一家
  const w = M.seat(g, p), lastD = g.offer?.from === p && (g.phase === 'claim' || g.phase === 'discard' && g.drawn !== null) ? g.offer.id : -1, rv = g.river[p].filter(x => !x.taken), row = l => `<div>${l.map(x => tile(x.id, (x.r ? 'r ' : '') + (x.id === lastD ? 'new' : ''))).join('')}</div>`;
  const on = !end && (g.phase === 'claim' ? g.offer.from : g.turn) === p;
  return `<div class="se ${on ? 'on' : ''}" style="transform:rotate(${p * -90}deg)"><div class="sc"><em class="${w ? '' : 'd'}">${M.WIND[w]}</em>${fmt(g.score[p])}</div>${g.riichi[p] ? '<div class="st2"></div>' : '<div class="tl"></div>'}<div class="rv">${row(rv.slice(0, 6))}${row(rv.slice(6, 12))}${row(rv.slice(12))}</div><div class="hr2">${p ? `<span class="bk2">${tile(null).repeat(g.hands[p].length)}</span>` : ''}${p || !flat() ? melds(p) : ''}</div></div>`;
}
const plate = p => `<div class="pt p${p}">${av(p)}<span>${name(p)}${g.riichi[p] ? '<small>立直</small>' : ''}${g.flowers[p].length ? `<small>花${p && !flat() && g.flowers[p].length > 3 ? ` ${g.flowers[p].length} 張` : g.flowers[p].map(f => M.FLOWER[f - 136]).join('')}</small>` : ''}</span></div>`;
function size() { // 依剩下的空間決定牌的大小
  const m = $('gm'), h = m.clientHeight, w = m.clientWidth, f = flat(), u = f ? Math.min((h - 6) / 15.9, (w - 300) / 17.6) : Math.min((h - 36) / 17.2, (w - 4) / 17.6), gt = $('gt'), mj = m.querySelector('.mj');
  gt.style.setProperty('--hh', $('gh').offsetHeight + 'px'); gt.style.setProperty('--fw', (w - 17.4 * u) / 2 - 16 + 'px');
  mj.style.setProperty('--u', u + 'px'); mj.style.setProperty('--cy', (f ? 8.7 * u + 3 : 34 + (h - 34) / 2) + 'px');
}
function drawM(fresh, wait) {
  if (g.phase === 'over') auto = false;
  flags(); const end = g.phase === 'done' || g.phase === 'over', o = !end && !wait && g.phase === 'discard' && g.turn === 0 ? M.selfOptions(g, 0) : null;
  const dora = g.dora.map(d => M.nextDora(M.T(d)));
  turn(turned()); $('gt').className = (flat() ? 'm' : '') + low() + (end ? ' e' : '');
  const left = Math.max(0, g.wall.length - (jp() ? 0 : 16)), extra = g.honba ? `<div>${jp() ? `${g.honba} 本場` : `連莊 ${g.honba}`}</div>` : '', c = fresh && CRY[g.ev?.a] && g.ev.p !== undefined ? g.ev : null, at = c && [[0, 5], [5, 0], [0, -5], [-5, 0]][c.p];
  $('gm').innerHTML = `<div class="mj"><div class="in">${jp() ? `<span>寶牌指示 ${g.dora.map(d => tile(d)).join('')}</span>${g.sticks ? `<span>立直棒 <b>${g.sticks}</b></span>` : ''}` : `<span>底 <b>${M.STAKE.base}</b></span><span>每台 <b>${M.STAKE.tai}</b></span>`}</div>
<div class="bd"><div class="cp"><div class="cm"><b>${roundName(g)}</b>${extra}<div>剩 ${left} 張</div></div></div>${[0, 1, 2, 3].map(p => seatHTML(p, end) + plate(p)).join('')}${c ? `<div class="cry" style="left:calc(var(--u)*${at[0]});top:calc(var(--u)*${at[1]})"><span>${CRY[c.a]}</span></div>` : ''}</div></div>${end ? endM() : ''}`;
  let h = [...g.hands[0]]; const dr = g.turn === 0 && g.drawn !== null && !end ? g.drawn : null; if (dr !== null) h = h.filter(x => x !== dr); h.sort((a, b) => a - b); if (dr !== null) h.push(dr);
  const okay = o ? (pickRiichi ? o.riichi : o.discard) : null, n = h.length + (h.length % 3 === 1); // 摸牌前後大小不變
  $('gh').innerHTML = `<div class="mh${n > 9 && !flat() ? ' lo' : ''}" style="--n:${Math.max(8, n)}">${h.map(id => tile(id, `${id === dr ? 'dr ' : ''}${sel[0] === id ? 'up2 ' : ''}${okay && !okay.includes(id) ? 'no ' : ''}${dora.includes(id >> 2) ? 'dora' : ''}`, `data-t="${id}" role="button"`)).join('')}${flat() && g.melds[0].length ? `<div class="my">${melds(0)}</div>` : ''}</div>`;
  $('gf').innerHTML = foot(o, end, wait); size();
}
const names = ws => ws.map(M.tname).join('、');
function foot(o, end, wait) {
  if (end) return `${auto ? '<p>自動下一局</p><button data-a="auto">換我打</button>' : ''}<button class="go grow" data-a="next">${g.phase === 'over' ? '再玩一場' : '下一局'}</button>`;
  if (auto) return '<p>電腦代打中</p><button class="go" data-a="auto">換我打</button>';
  if (g.phase === 'claim' && g.claims?.[0] && !g.say[0] && !wait) {
    const c = g.claims[0], ts = l => l.map(id => tile(id)).join('');
    return `${c.ron ? `<button class="go" data-a="ron">${jp() ? '榮和' : '胡'}</button>` : ''}${c.pon ? '<button class="ok" data-a="pon">碰</button>' : ''}${c.kan ? '<button class="ok" data-a="ckan">槓</button>' : ''}${c.chi.map((u, i) => `<button class="ok" data-a="chi" data-i="${i}">吃 ${ts(u)}</button>`).join('')}<button data-a="skip">過</button>`;
  }
  if (!o) { const w = g.waits[0]; return `<p>${w.length && g.turn !== 0 ? `聽 <b>${names(w)}</b>${M.furiten(g, 0) ? '（振聽，只能自摸）' : ''}` : g.phase === 'discard' && g.turn ? `輪到${name(g.turn)}` : ''}</p>`; }
  if (pickRiichi) return `<p>${tip || '選一張打出並立直'}</p>${sel.length ? '<button class="go" data-a="drop">立直</button>' : ''}<button data-a="unriichi">取消</button>`;
  let msg = '點兩下或往上滑打出';
  if (sel.length) { const c = M.count(g.hands[0]); c[sel[0] >> 2]--; const w = M.waits(g, 0, c); msg = w.length ? `打出後聽 <b>${names(w)}</b>` : `打出 ${M.tname(sel[0] >> 2)}`; }
  if (g.riichi[0]) msg = o.tsumo ? '' : '立直中';
  return `${o.tsumo ? '<button class="go" data-a="tsumo">自摸</button>' : ''}${o.riichi.length ? '<button class="go" data-a="riichi">立直</button>' : ''}${o.kans.map((k, i) => `<button class="ok" data-a="kan" data-i="${i}">槓 ${M.tname(k.t)}</button>`).join('')}${msg ? `<p>${msg}</p>` : ''}${g.riichi[0] ? '<button data-a="drop">打出</button>' : sel.length ? '<button class="go" data-a="drop">打出</button>' : ''}`;
}
function endM() {
  const r = g.result, rows = (g.phase === 'over' ? rank() : [0, 1, 2, 3]).map(p => `<div class="ln"><span>${name(p)}</span>${sign(r.gain[p] + (r.p === p ? (r.sticks || 0) * 1000 : 0))}<span>共 ${fmt(g.score[p])}</span></div>`).join(''), fin = g.phase === 'over' ? `，${name(rank()[0])}第一` : '';
  if (r.type === 'draw') return `<div class="res"><div><h3>流局${fin}</h3>${r.ten.length ? `<div class="sr tn">${r.ten.map(p => `<div><p>${name(p)}聽 ${names(g.waits[p])}</p><div class="hd">${g.hands[p].map(id => tile(id)).join('')}</div></div>`).join('')}</div>` : '<p>沒有人聽牌</p>'}<div class="sr">${rows}</div></div></div>`;
  const h = [...g.hands[r.p]]; if (r.type === 'tsumo') h.splice(h.indexOf(r.id), 1); h.sort((a, b) => a - b);
  const what = jp() ? `${r.yakuman ? '' : `${r.han} 翻 ${r.fu} 符　`}${r.limit ? r.limit + '　' : ''}${fmt(r.points)} 點` : `${r.tai} 台　${fmt(r.points)}`;
  return `<div class="res"><div><h3>${name(r.p)}${r.type === 'tsumo' ? '自摸' : jp() ? '榮和' : '胡牌'}${r.type === 'ron' ? `，${name(r.from)}放槍` : ''}${fin}</h3><div class="hd">${h.map(id => tile(id)).join('')}<s></s>${tile(r.id, 'new')}${g.melds[r.p].map(m => '<s></s>' + m.tiles.map(id => tile(id)).join('')).join('')}</div>
<div class="yk">${r.yaku.map(([n, v]) => `<div><span>${n}</span><span>${v} ${jp() ? '翻' : '台'}</span></div>`).join('')}</div>${jp() && g.riichi[r.p] ? `<div class="hd" style="align-items:center">裏寶牌指示<s></s>${g.ura.slice(0, g.dora.length).map(id => tile(id)).join('')}</div>` : ''}<p class="big">${what}${r.note ? `（${r.note}）` : ''}</p><div class="sr">${rows}</div></div></div>`;
}

// ── 操作 ──
function drop(id) {
  const o = M.selfOptions(g, 0); if (!o || !(pickRiichi ? o.riichi : o.discard).includes(id)) return;
  const r = pickRiichi; sel = []; pickRiichi = false; tip = ''; M.discard(g, id, r); loop();
}
const say = a => { if (g.phase !== 'claim' || !g.claims?.[0] || performance.now() - shownAt < 250) return; sel = []; M.answer(g, 0, a); loop(); };
const ACT = {
  hub, lobby: () => { save(); lobby(); }, cont: () => table(), new: begin,
  rule: () => { $('gd').querySelector('h2').textContent = `${GAMES[cur].name}規則`; $('gr').innerHTML = RULES[cur]; $('gd').showModal(); $('gd').scrollTop = 0; },
  seen: () => { // 電腦會記牌，你也看得到
    $('gd').querySelector('h2').textContent = '出過的牌'; const out = new Set(g.seen), N = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
    $('gr').innerHTML = `<p>劃掉的是已經出過的牌，亮的還在三個人手上（包含你的）。</p><div class="seen">${[3, 2, 1, 0].map(q => `<svg viewBox="0 0 24 24" style="color:${q === 1 || q === 2 ? '#ff8d95' : '#f1f2f4'}"><use href="#s${q}"/></svg>${N.map((n, i) => `<span class="${out.has(i * 4 + q) ? 'x' : q === 1 || q === 2 ? 'r' : ''}">${n}</span>`).join('')}`).join('')}</div>`; $('gd').showModal(); $('gd').scrollTop = 0;
  },
  fast: () => { T().toggle('fast'); flags(); }, sound: () => { T().toggle('sound'); flags(); }, quiet: () => { const s = slot(cur); s.quiet = !s.quiet; flags(); save(); if (g.phase === 'claim') loop(); }, auto: () => { auto = !auto && g.phase !== 'over'; sel = []; tip = ''; pickRiichi = false; loop(); },
  next: () => { if (g.phase === 'over') return lobby(); sel = []; g.game === 'bigtwo' ? B.deal(g) : M.nextHand(g); SND.card(); loop(); },
  pass: () => { if (g.phase !== 'play' || g.turn || !g.last) return; sel = []; tip = ''; B.pass(g); SND.check(); loop(); },
  play: () => { const e = B.legal(g, 0, sel); if (e) { tip = e; return drawB(); } B.play(g, sel); sel = []; tip = ''; SND.card(); if (g.phase !== 'play') SND.win(.2); loop(); },
  drop: () => drop(g.riichi[0] ? g.drawn : sel[0]), riichi: () => { pickRiichi = true; const o = M.selfOptions(g, 0); if (!o.riichi.includes(sel[0])) sel = []; drawM(); }, unriichi: () => { pickRiichi = false; sel = []; drawM(); },
  tsumo: () => { if (M.selfOptions(g, 0)?.tsumo) { sel = []; M.tsumo(g); loop(); } }, kan: b => { const k = M.selfOptions(g, 0)?.kans[b.dataset.i]; if (k) { sel = []; M.kan(g, k); loop(); } },
  ron: () => say({ a: 'ron' }), pon: () => say({ a: 'pon' }), ckan: () => say({ a: 'kan' }), chi: b => say({ a: 'chi', use: g.claims?.[0]?.chi[b.dataset.i] }), skip: () => say({ a: 'pass' }),
};
function init() {
  document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${symbols()}</svg><section id="hub" aria-label="遊戲大廳"><h2>選一個遊戲</h2><div id="games"></div></section><section id="gx" hidden></section><dialog id="gd"><h2></h2><div id="gr"></div><button>關閉</button></dialog>`);
  try { db = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { db = {}; }
  $('hub').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) open(b.dataset.g); });
  $('gd').querySelector('button').onclick = () => $('gd').close();
  $('gx').addEventListener('click', e => {
    if (performance.now() - swiped < 350 && e.target.closest('#gh')) return;
    const b = e.target.closest('[data-a]'); if (b) return b.disabled || ACT[b.dataset.a](b);
    const c = e.target.closest('[data-c]'), t = e.target.closest('[data-t]');
    if (c) { const v = +c.dataset.c; sel = sel.includes(v) ? sel.filter(x => x !== v) : [...sel, v]; tip = ''; drawB(); }
    else if (t && !auto && g.phase === 'discard' && g.turn === 0 && !g.riichi[0]) { const id = +t.dataset.t, o = M.selfOptions(g, 0); if (!(pickRiichi ? o.riichi : o.discard).includes(id)) return; if (sel[0] === id) return drop(id); sel = [id]; drawM(); }
  });
}
// 按住一張牌往上滑，放開就打出；滑回來或往旁邊放開就不打。大老二會連同已選的牌一起出
let drag = null, swiped = -1e9;
const canDrop = id => { if (cur === 'bigtwo') return !!g && g.phase === 'play' && g.turn === 0 && !stuck(); if (auto || !g || g.phase !== 'discard' || g.turn !== 0) return false; if (g.riichi[0]) return id === g.drawn; const o = M.selfOptions(g, 0); return (pickRiichi ? o.riichi : o.discard).includes(id); };
const far = (dx, dy) => dy >= 36 && dy > Math.abs(dx);
const move = e => turned() ? [drag.y - e.clientY, drag.x - e.clientX] : [e.clientX - drag.x, drag.y - e.clientY]; // 牌桌上的 [往右, 往上]
function endDrag() { const d = drag; drag = null; if (d?.on) { for (const x of d.all) { x.classList.remove('fly', 'out'); x.style.translate = ''; } swiped = performance.now(); if (cur === 'bigtwo' && d.el.isConnected) drawB(); } return d; }
addEventListener('pointerdown', e => {
  if (drag) return void endDrag(); // 第二根手指碰到就取消
  swiped = -1e9; // 只擋同一次觸碰帶來的點擊，接著馬上點牌要有反應
  const el = e.button ? null : e.target.closest?.('#gh .mh>[data-t],#gh .bh>[data-c]'), id = el && +(el.dataset.t ?? el.dataset.c); if (el && canDrop(id)) drag = { el, id, all: [el], p: e.pointerId, x: e.clientX, y: e.clientY, on: false };
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.p) return;
  const { el, id } = drag, [dx, dy] = move(e); if (!el.isConnected) return void (drag = null);
  if (!drag.on) { if (dy < 8 || dy < Math.abs(dx)) return; drag.on = true;
    if (cur === 'bigtwo') { tip = ''; if (!sel.includes(id)) sel = [...sel, id]; el.classList.add('up2'); drag.all = [...el.parentNode.querySelectorAll('.up2')]; drag.bad = B.legal(g, 0, sel); $('gf').innerHTML = footB(); }
    else { sel = [id]; el.parentNode.querySelectorAll('.up2').forEach(x => x.classList.remove('up2')); el.classList.add('up2'); $('gf').innerHTML = foot(M.selfOptions(g, 0), false, false); }
    drag.all.forEach(x => x.classList.add('fly'));
  }
  for (const x of drag.all) { x.style.translate = `${dx}px ${-Math.max(0, dy)}px`; x.classList.toggle('out', far(dx, dy) && !drag.bad); }
});
addEventListener('pointerup', e => { if (!drag || e.pointerId !== drag.p) return; const v = move(e), live = drag.el.isConnected, d = endDrag(); if (d.on && live && far(...v) && canDrop(d.id)) cur === 'bigtwo' ? ACT.play() : drop(d.id); });
addEventListener('pointercancel', e => { if (drag?.p === e.pointerId) endDrag(); });
addEventListener('resize', () => { if (cur && $('gt') && !$('gx').hidden) cur === 'bigtwo' ? drawB() : drawM(false, g.phase === 'claim' && !g.claims?.[0]); });
window.Games = { init, hub, open, state: () => ({ db, cur, hub: !$('hub').hidden, table: !!$('gt') }), restore: d => { if (d?.db) db = d.db; if (d?.cur) open(d.cur, d.table); else hub(); } };
})();
