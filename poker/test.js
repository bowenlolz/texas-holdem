// 執行：jsc engine.js pro.js test.js [-- rules|tour4|tour8|tour12|pro|0..14]
const P=globalThis.Poker,out=globalThis.print||console.log;
const A=(x,m)=>{if(!x)throw Error('失敗 '+(m||''))};A.equal=(a,b,m)=>A(a===b,`${m||''} ${a} ≠ ${b}`);A.notEqual=(a,b)=>A(a!==b);A.deepEqual=(a,b)=>A.equal(''+a,''+b);
const only=globalThis.arguments?.[0];
const c=s=>s.split(' ').map(x=>P.RANKS.indexOf(x.slice(1))*4+'cdhs'.indexOf(x[0]));
const S=s=>P.score(c(s)),cat=s=>Math.floor(S(s)/13**5);
[['s10 sJ sQ sK sA d2 c3',8],['hA h2 h3 h4 h5 d9 cK',8],['s9 d9 c9 h9 sA d2 c3',7],['s9 d9 c9 hA sA dA c3',6],['s9 d9 c9 hA sA d2 c2',6],['s2 s9 s4 sK sJ d2 c2',5],['sA d2 c3 h4 s5 d9 cK',4],['s9 d9 c9 hA s4 d2 cJ',3],['s9 d9 cA hA s4 d4 cJ',2],['s9 d9 cA h3 s4 d6 cJ',1],['s9 d7 cA h3 s4 d6 cJ',0]].forEach(([h,k])=>A.equal(cat(h),k,h));
A(S('sA d2 c3 h4 s5')<S('s6 d2 c3 h4 s5')); A.equal(S('s9 d9 cA hA s4 d4 cK'),S('s9 d9 cA hA s3 d3 cK'));
A(S('s9 d9 cA hA sK')>S('s9 d9 cA hA sQ')); A.equal(P.handName(S('s10 sJ sQ sK sA')),'皇家同花順');
let seed=1+(+only||0)*7919;const rng=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/2**32};
for(let i=0;i<3000;i++){const d=[...Array(52).keys()].sort(()=>rng()-.5).slice(0,5+i%3),b=P.bestFive(d);A.equal(b.length,5);A.equal(P.score(b),P.score(d))}
// 指定籌碼與牌：邊池
function rig(ch,cards,board){const g=P.newGame(ch.map((_,i)=>'p'+i),0);g.players.forEach((p,i)=>p.chips=ch[i]);g.button=ch.length-1;P.startHand(g,rng);g.players.forEach((p,i)=>p.cards=c(cards[i]));
 const b=c(board);g.deck=[b[4],0,b[3],0,b[2],b[1],b[0],0];return g}
const run=g=>{while(g.phase!=='done')g.toAct>=0?P.act(g,'raise',1e9):P.advance(g)};
let g=rig([100,300,1000],['sA dA','sK dK','s3 d4'],'c7 h8 c9 h2 cJ');run(g);A.deepEqual(g.players.map(p=>p.chips),[300,400,700]);
g=rig([200,200,200],['sA dK','cA hK','s3 d4'],'c7 h8 c9 h2 cJ');run(g);A.deepEqual(g.players.map(p=>p.chips),[300,300,0]);
// 位置與獎金壓力
{const g=P.newGame(Array(6).fill('x'),2000,rng);g.button=0;g.players.forEach(p=>p.folded=false);A.equal(P.position(g,0),1);A.equal(P.position(g,1),0);g.players[0].folded=true;A.equal(P.position(g,5),1);
 const pr=(left,paid)=>P.pressure({tour:{left,paid,avg:1}});A.equal(pr(5,4),1);A(pr(6,4)<1&&pr(6,4)>0);A.equal(pr(18,4),0);A.equal(pr(3,4),.35);A.equal(pr(2,4),0);A.equal(P.pressure({}),0);A.equal(pr(5,0),0)}
// 前注：付完前注就全下的人只能贏每人 20 的主池；一般牌局不收
A.equal(P.level(32,true).ante,0);A.equal(P.level(33,true).ante,20);A.equal(P.level(33,false).ante,0);
for(const [per,h] of [[4,17],[8,33],[12,49]]){A.equal(P.level(h-1,true,per).bb,100);A.equal(P.level(h,true,per).bb,150);A.equal(P.level(h,true,per).ante,20)}
for(const [ch,want] of [[[20,500,1000],[60,960,500]],[[1000,20,1000],[2000,20,0]]]){const g=P.newGame(['a','b','c'],0);g.players.forEach((p,i)=>p.chips=ch[i]);g.button=2;g.hand=32;g.antes=true;P.startHand(g,rng);
 A.equal(P.pot(g),ch[0]===20?60+75+150:60+150);['sA dA','sK dK','s3 d4'].forEach((x,i)=>g.players[i].cards=c(x));const b=c('c7 h8 c9 h2 cJ');g.deck=[b[4],0,b[3],0,b[2],b[1],b[0],0];run(g);if(ch[0]===20)A.deepEqual(g.players.map(p=>p.chips),want);else A.deepEqual(g.players.map(p=>p.chips),[2020,0,0])}
// 不足額全下不重開加注
g=rig([1000,150,1000],['sA dK','cA hK','s3 d4'],'c7 h8 c9 h2 cJ'); // btn2 -> hand: button=0, sb1,bb2
A.equal(g.toAct,0);P.act(g,'raise',100);P.act(g,'raise',150);A.equal(P.legal(g).min,230);P.act(g,'call');A.equal(g.toAct,0);A.equal(P.legal(g).canRaise,false);P.act(g,'call');P.advance(g);A.equal(g.phase,'flop');
// 單挑：莊家是小盲且翻前先動
g=rig([500,500],['sA dK','cA hK'],'c7 h8 c9 h2 cJ');A.equal(g.toAct,g.button);A.equal(g.players[g.button].last,'小盲');P.act(g,'call');A.notEqual(g.toAct,g.button);P.act(g,'call');P.advance(g);A.notEqual(g.toAct,g.button);
// 職業：快速比牌要和正式判定一致；換掉別人的底牌與牌堆，決策不能變；亂打的牌局也要給出合法動作
if(only===undefined||only==='pro'){const V=h=>{const m=[0,0,0,0];for(const x of h)m[x&3]|=1<<(x>>2);return Pro.val(...m)};
 for(let i=0;i<30000;i++){const d=[];while(d.length<9){const x=rng()*52|0;d.includes(x)||d.push(x)}const a=d.slice(0,7),b=[...d.slice(7),...d.slice(0,5)];A.equal(Math.sign(V(a)-V(b)),Math.sign(P.score(a)-P.score(b)),'比牌')}
 let n=0,mix=0,slow=0;const mk=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/2**32};
 for(let k=0;n<1500;k++){const m=2+k%8,g=P.newGame(Array(m).fill('x'),[4000,2000,600,150][k%4],rng);g.players.forEach(p=>p.chips=Math.ceil(p.chips*(.3+rng())/5)*5);if(k%3===0){g.hand=40;g.antes=true;g.tour={left:5,paid:4,avg:1500}}
  for(let h=0;h<3&&P.startHand(g,rng);h++)while(g.phase!=='done'){if(g.toAct<0){P.advance(g);continue}const i=g.toAct,L=P.legal(g);if(rng()<.4){P.act(g,...(rng()<.1?['fold']:rng()<.6?['call']:['raise',L.min+rng()*rng()*(L.max-L.min)]));continue}
   const s=rng()*1e9|0,js=JSON.stringify(g),t0=Date.now(),a=P.decide(g,{tight:.5,aggr:.5},mk(s),3);slow=Math.max(slow,Date.now()-t0);A.equal(JSON.stringify(g),js,'決策改動了牌局');n++;
   A(['fold','call','raise'].includes(a[0])&&(a[0]!=='raise'||L.canRaise&&Number.isFinite(a[1])&&a[1]>=L.min&&a[1]<=L.max),'不合法 '+a);A(a[0]!=='fold'||L.toCall,'不用跟注卻棄牌');
   const q=JSON.parse(js),pool=[...q.deck,...q.players.flatMap((p,j)=>j===i?[]:p.cards)].sort(()=>rng()-.5);q.players.forEach((p,j)=>{if(j!==i&&p.cards.length)p.cards=[pool.pop(),pool.pop()]});q.deck=pool;A.equal(''+P.decide(q,{tight:.5,aggr:.5},mk(s),3),''+a,'偷看牌');P.act(g,...a)}}
 out('職業決策',n,'次，合法且沒有偷看牌，最慢 ms',slow)}
// 隨機亂打與電腦對戰：籌碼守恆
const st=[{tight:.5,aggr:.5,bluff:.2},{tight:.1,aggr:.35,bluff:.2},{tight:.3,aggr:.95,bluff:.35},{tight:.95,aggr:.5,bluff:.05},{tight:.45,aggr:.65,bluff:.8},{tight:.6,aggr:.4,bluff:.15,trap:.8}];
function sim(games,ai,n=5){const Z=()=>Array(n).fill(0),names='abcdef'.slice(0,n).split('');let hands=0,sd=0;const v=Z(),dealt=Z(),w=Z();for(let k=0;k<games;k++){const g=P.newGame(names,2000,rng);while(P.startHand(g,rng)){hands++;let turns=0;const vp=new Set;g.players.forEach((p,i)=>p.out||dealt[i]++);
 while(g.phase!=='done'){A(++turns<600);if(g.toAct>=0){const i=g.toAct,ph=g.phase,L=P.legal(g);const a=ai?P.decide(g,st[i],rng):rng()<.15?['fold']:rng()<.7?['call']:['raise',L.min+rng()*rng()*(L.max-L.min)];if(ph=='preflop'&&(a[0]=='raise'||a[0]=='call'&&L.toCall))vp.add(i);P.act(g,...a)}else P.advance(g);
 A.equal(g.players.reduce((s,p)=>s+p.chips+p.total,0),2000*n);A(g.players.every(p=>p.chips>=0&&Number.isInteger(p.chips)))}
 vp.forEach(i=>v[i]++);sd+=g.showdown;if(hands>1e6)throw 1}w[g.players.findIndex(p=>p.chips)]++}
 out(n+' 人',ai?'AI':'random','hands',hands,'per game',(hands/games).toFixed(1),'showdown',(sd/hands).toFixed(2),ai?'VPIP '+v.map((x,i)=>(x/dealt[i]).toFixed(2))+' wins '+w:'')}
if(only===undefined||only==='rules'){sim(1500,false);sim(1500,false,6);sim(40,true);sim(40,true,6)}// 強度：座位輪替、同個性，兩種強度各半，看誰贏光籌碼
function duel(a,b,n,games){let w=0;for(let k=0;k<games;k++){const g=P.newGame(Array(n).fill('x'),2000,rng),lv=g.players.map((_,i)=>(i+k)%2?a:b),per=g.players.map((_,i)=>st[1+((i>>1)+k)%5]);
 while(P.startHand(g,rng))while(g.phase!=='done')g.toAct>=0?P.act(g,...P.decide(g,per[g.toAct],rng,lv[g.toAct])):P.advance(g);
 w+=lv[g.players.findIndex(p=>p.chips)]===a}out(`強度 ${a} 對 ${b}，${n} 人桌勝率 ${(w/games*100).toFixed(0)}%`);return w/games}
// 參數 0–8 只跑一組對戰，參數 rules 只跑規則，不帶參數全跑
// 錦標賽：全電腦打到剩一人，核對總籌碼、每桌人數與名單不重複
for(const per of only===undefined?[4,8,12]:/^tour/.test(only)?[+only.slice(4)||8]:[])for(const [size,games] of [[9,12],[18,8],[45,4],[90,2]]){let H=0,ms=0,seats=0,big=0;for(let k=0;k<games;k++){const mk=o=>{const t=P.newGame(Array(9).fill('x'),2000,rng);t.players.forEach((p,i)=>p.who=o+i);return t};
 const g=mk(0);g.level=1;g.antes=true;g.per=per;g.field={size,tables:[...Array(size/9-1).keys()].map(i=>mk(9*i+9))};const sty=w=>st[1+w%5];
 for(;;){const hero=g.players[0].who,ha=g.players[0].chips>0;if(P.left(g)<2)break;const r=P.reseat(g,rng);const ts=[g,...g.field.tables],n=ts.map(t=>t.players.filter(p=>p.chips>0).length);
  A(!ha||g.players[0].who===hero,'玩家被換桌');A(Math.max(...n)-Math.min(...n)<2&&ts.length===Math.ceil(P.left(g)/9),'桌次不平均');const ids=ts.flatMap(t=>t.players.filter(p=>p.chips>0).map(p=>p.who));A.equal(new Set(ids).size,ids.length,'重複選手');
  seats+=r.joined.length;g.tour={left:P.left(g),paid:{9:3,18:4,45:7,90:12}[size],avg:size*2000/P.left(g)};A(P.startHand(g,rng),'開不了牌');const t0=Date.now();P.playOthers(g,sty,rng);const d=Date.now()-t0;ms+=d;big=Math.max(big,d);while(g.phase!=='done')g.toAct>=0?P.act(g,...P.decide(g,sty(g.players[g.toAct].who),rng,1,50)):P.advance(g);
  H++;A.equal([g,...g.field.tables].reduce((s,t)=>s+t.players.reduce((a,p)=>a+p.chips,0),0),size*2000,'籌碼不守恆');A(H<4000)}}
 out(`每 ${per} 手升盲`,size+' 人賽','每場手數',(H/games).toFixed(0),'補位',(seats/games).toFixed(1),'別桌每手 ms 平均/最大',(ms/H).toFixed(0),big)}
const DUELS=[...[2,4,6].flatMap(n=>[[1,0],[2,1],[2,0]].map(d=>[...d,n])),...[2,6].flatMap(n=>[0,1,2].map(b=>[3,b,n]))]; // 9–14 是職業，運氣大、場數少，只看有沒有贏過一半
DUELS.forEach(([a,b,n],i)=>{if(only===undefined||+only===i)A(duel(a,b,n,a===3?n===2?260:110:n===2?800:n===4?500:400)>(a===3?.46:.53),'強度差異不足')});
out('ok')