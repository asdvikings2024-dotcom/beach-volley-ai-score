// Le 5 prove combo devono essere fattibili per ogni personaggio (input ideali)
const {load}=require('./sim.cjs');const ctx=load(),G=ctx.G;
function setup(ci,dist){G.fighters=[ctx.makeFighter(0,ci,'human'),ctx.makeFighter(1,ci===1?0:1,'dummy')];const [a,b]=G.fighters;
  a.x=900-dist/2;b.x=900+dist/2;a.meter=3000;G.proj=[];G.events=[];G.hitstop=0;G.freeze=0;G.cam.x=260;G.training=false;b.cmd.dir=5;return [a,b]}
let hits=[];
function fr(a,dir,btn){a.cmd.dir=dir;for(const k in a.cmd.press)a.cmd.press[k]=Math.max(0,a.cmd.press[k]-1);if(btn)a.cmd.press[btn]=6;ctx.simStep();
  for(const e of G.events)if(e.type==='hit'&&e.who===0){if(e.n===1)hits=[];hits.push(e)}G.events.length=0}
function waitHit(a,dir){let n=0;while(!(a.contact&&G.hitstop===0)&&n<80){fr(a,dir);n++}}
function match(seq){let k=0;for(const h of hits){if(k>=seq.length)break;const m=seq[k];if(m==='SPECIAL'?h.special:m==='SUPER'?h.super:m==='AIR'?h.air:h.key===m)k++}return k}
function special(a,ci,ground){const s=ctx.CHARS[ci].specials;if(s.rising&&!ground){for(const d of [6,2,3])fr(a,d);fr(a,3,'HP')}else if(s.fireball){for(const d of [2,3,6])fr(a,d);fr(a,6,'HP')}else if(s.rush){for(const d of [2,1,4])fr(a,d);fr(a,4,'HK')}else if(s.rising){for(const d of [6,2,3])fr(a,d);fr(a,3,'HP')}else{for(const d of [2,1,4])fr(a,d);fr(a,4,'HP')}}
const out=[];
for(let ci=0;ci<ctx.CHARS.length;ci++){
  const r=[];let a,b;
  // T1
  [a,b]=setup(ci,150);hits=[];fr(a,2,'LK');waitHit(a,2);fr(a,2,'LP');waitHit(a,2);fr(a,5,'HP');for(let i=0;i<40;i++)fr(a,5);r.push(match(['cLK','cLP','HP'])===3);
  // T2
  [a,b]=setup(ci,150);hits=[];fr(a,5,'HP');waitHit(a,5);special(a,ci);for(let i=0;i<90;i++)fr(a,5);r.push(match(['HP','SPECIAL'])===2);
  // T3: salto in avanti, CF in discesa, poi ↓PL, PF
  let ok=false;for(const dist of [260,300,340,380,420]){[a,b]=setup(ci,dist);hits=[];fr(a,9);let n=0;
    while(n++<70){const close=Math.abs(b.x-a.x)<200*a.sz&&a.vy>0;fr(a,9,close&&!a.usedAir.jHK?'HK':null);if(!ctx.airborne(a)&&a.state!=='prejump'&&n>8)break}
    for(let i=0;i<6;i++){fr(a,2,i===0||i===3?'LP':null)}waitHit(a,2);fr(a,5,'HP');for(let i=0;i<40;i++)fr(a,5);
    if(match(['jHK','cLP','HP'])===3){ok=true;break}}
  r.push(ok);
  // T4
  [a,b]=setup(ci,130);hits=[];fr(a,2,'HP');waitHit(a,2);fr(a,8);fr(a,8);for(const k of ['LP','LK','HP','HK']){let m=0;while(m<40){fr(a,5,m%3===0?k:null);m++;if(a.state==='attack'&&a.move&&a.move.key==='j'+k&&a.contact)break}}
  for(let i=0;i<60;i++)fr(a,5);r.push(match(['cHP','AIR','AIR'])===3);
  // T5
  [a,b]=setup(ci,150);hits=[];fr(a,5,'HP');waitHit(a,5);special(a,ci,true);let n=0;while(!(a.contact&&G.hitstop===0&&a.move&&a.move.special)&&n++<60)fr(a,5);
  fr(a,5,'SU');for(let i=0;i<160;i++)fr(a,5);r.push(match(['HP','SPECIAL','SUPER'])===3);
  out.push(ctx.CHARS[ci].id.padEnd(11)+r.map(x=>x?'OK':'NO').join(' '));
}
console.log(out.join('\n'));
