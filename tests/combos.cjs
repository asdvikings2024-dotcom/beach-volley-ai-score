// Verifica le combo con input reali (direzioni + tasti), contro un manichino fermo.
const {load}=require('./sim.cjs');
const ctx=load(),G=ctx.G;
function setup(ci,dummyDir=5,dist=150){
  G.fighters=[ctx.makeFighter(0,ci,'human'),ctx.makeFighter(1,1,'dummy')];
  const [a,b]=G.fighters;a.x=900-dist/2;b.x=900+dist/2;a.meter=3000;
  G.proj=[];G.events=[];G.hitstop=0;G.freeze=0;G.cam.x=260;G.training=false;
  b.cmd.dir=dummyDir;return [a,b];
}
function frame(a,b,dir,btn){a.cmd.dir=dir;for(const k in a.cmd.press)a.cmd.press[k]=Math.max(0,a.cmd.press[k]-1);if(btn)a.cmd.press[btn]=6;ctx.simStep()}
function wait(a,b,n,dir=5){for(let i=0;i<n;i++)frame(a,b,dir)}
function waitFree(a,b,dir=5){let n=0;while(G.hitstop>0||G.freeze>0){frame(a,b,dir);if(++n>200)break}}
// premi il tasto appena l'attacco precedente ha colpito (timing ideale)
function link(a,b,dir,btn){let n=0;while(!(a.contact&&G.hitstop===0)&&n<60){frame(a,b,dir);n++}frame(a,b,dir,btn)}
function motionFrames(a,b,seq,btn){for(const d of seq)frame(a,b,d);frame(a,b,seq[seq.length-1],btn)}
const results=[];
function check(name,cond,info){results.push([cond?'OK ':'NO ',name,info]);}

// 1) catena terra: ↓CL, ↓PL, PF, mezzaluna+PF
for(let ci=0;ci<ctx.CHARS.length;ci++){
  let [a,b]=setup(ci);
  frame(a,b,2,'LK');link(a,b,2,'LP');link(a,b,5,'HP');
  let n=0;while(!(a.contact&&G.hitstop===0)&&n<60){frame(a,b,5);n++}
  const sp=ctx.CHARS[ci].specials;
  if(sp.rising)motionFrames(a,b,[6,2,3],'HP'); else if(sp.fireball)motionFrames(a,b,[2,3,6],'HP'); else if(sp.rush)motionFrames(a,b,[2,1,4],'HK'); else motionFrames(a,b,[6,2,3],'HP');
  wait(a,b,90);
  check(`${ctx.CHARS[ci].id}: ↓CL ↓PL PF → speciale`,b.comboDmg>=150, `colpi ${b.combo} danni ${b.comboDmg} stato ${b.state}`);
}
// 2) launcher + super salto + combo aerea
for(const ci of [0,3]){
  let [a,b]=setup(ci,5,130);
  frame(a,b,2,'HP');
  let n=0;while(!(a.contact&&G.hitstop===0)&&n<60){frame(a,b,2);n++}
  frame(a,b,8);frame(a,b,8);
  let hits=[];for(const k of ['LP','LK','HP','HK']){let m=0;while(m<40){frame(a,b,5,m%3===0?k:null);m++;if(a.state==='attack'&&a.move&&a.move.key==='j'+k&&a.contact){hits.push(k);break}}}
  wait(a,b,120);
  check(`${ctx.CHARS[ci].id}: launcher + combo aerea`,hits.length>=3,`aerei a segno: ${hits.join(' ')} · combo ${b.comboDmg} danni`);
}
// 3) anti-aereo dragon (→↓↘+P) contro un salto
{ let [a,b]=setup(0,5,300); b.control='dummy';ctx.tryAction(b,a,'jump7'); // il manichino salta verso di noi
  // salta in avanti: jump7 è indietro rispetto a b, usa 9
  [a,b]=setup(0,5,330);ctx.tryAction(b,a,'jump9'); wait(a,b,14); motionFrames(a,b,[6,2,3],'HP'); wait(a,b,20);
  check('dragon anti-aereo',b.state==='launched'||b.state==='knockdown',`stato manichino ${b.state}`);}
// 4) presa
{ let [a,b]=setup(0,5,100); frame(a,b,6,'HP'); wait(a,b,40); check('presa → a terra',b.state==='knockdown'||b.state==='launched'||b.hp<b.c.hp,`stato ${b.state} hp ${b.hp}`);}
// 5) super con doppia mezzaluna
for(let ci=0;ci<ctx.CHARS.length;ci++){ let [a,b]=setup(ci,5,200); motionFrames(a,b,[2,3,6,2,3,6],'LP'); wait(a,b,200); check(`${ctx.CHARS[ci].id}: super ↓↘→↓↘→+P`,b.comboDmg>=150,`danni ${b.comboDmg} colpi ${b.combo}`)}
// 6) parate: in piedi para il pugno forte; in piedi NON para il calcio basso; accovacciato para il basso
{ let [a,b]=setup(0,4,150); frame(a,b,5,'HP');wait(a,b,12,5); check('parata in piedi vs PF',b.state==='blockstun'||b.hp===b.c.hp,`stato ${b.state}`);}
{ let [a,b]=setup(0,4,150); frame(a,b,2,'LK');wait(a,b,10,2); check('in piedi non para il basso',b.hp<b.c.hp,`hp ${b.hp}`);}
{ let [a,b]=setup(0,1,150); frame(a,b,2,'HK');wait(a,b,14,2); check('accovacciato para la spazzata',b.hp===b.c.hp,`stato ${b.state} hp ${b.hp}`);}
// 7) i corpi non si compenetrano
{ let [a,b]=setup(3,5,300); for(let i=0;i<120;i++)frame(a,b,6); const d=Math.abs(a.x-b.x); check('niente compenetrazione camminando',d>=(a.sz+b.sz)*40-1,`distanza ${d.toFixed(0)}`);}
// 9) contrattacco di Iron Hand
{ let [a,b]=setup(0,5,150); G.fighters=[ctx.makeFighter(0,4,'human'),ctx.makeFighter(1,0,'dummy')]; [a,b]=G.fighters; a.x=825;b.x=975;
  motionFrames(a,b,[2,1,4],'HP'); ctx.tryAction(b,a,'HP'); wait(a,b,60); check('contrattacco Iron Hand',b.hp<b.c.hp&&a.hp===a.c.hp,`hp IH ${a.hp} avversario ${b.hp}`);}
// 10) EX: mezzaluna + due pugni insieme
{ let [a,b]=setup(0,5,400); a.meter=1000; for(const d of [2,3,6])frame(a,b,d); a.cmd.press.LP=6;frame(a,b,6,'HP');
  const ex=a.move&&a.move.ex; wait(a,b,100); check('EX: palla doppia, costa mezza barra',ex&&a.meter<=700&&b.c.hp-b.hp>60,`ex ${!!ex} barra ${a.meter} danni ${b.c.hp-b.hp}`);}
// 11) liberarsi dalla presa con PL+CL
{ let [a,b]=setup(0,5,100); b.control='human'; frame(a,b,6,'HP'); let n=0;while(b.state!=='thrown'&&n<10){frame(a,b,5);n++} b.cmd.press.LP=6;b.cmd.press.LK=6; wait(a,b,30);
  check('liberarsi dalla presa',b.hp===b.c.hp,`hp ${b.hp}`);}
// 12) rialzata rapida
{ let [a,b]=setup(0,5,150); b.control='human'; frame(a,b,2,'HK'); let n=0;while(b.state!=='knockdown'&&n<80){frame(a,b,5);n++}
  b.cmd.press.LP=6; let k=0;while(b.state==='knockdown'&&k<80){frame(a,b,5);k++}
  check('rialzata rapida',k<=22,`a terra per ${k} frame (normale 36)`);}
// 13) presa con PL+CL
{ let [a,b]=setup(0,5,100); a.cmd.press.LP=6; frame(a,b,5,'LK'); wait(a,b,40); check('presa con PL+CL',b.hp<b.c.hp&&a.state!=='attack',`hp ${b.hp}`);}
// 8) proiettile parato toglie poco (chip)
{ let [a,b]=setup(0,4,500); motionFrames(a,b,[2,3,6],'HP'); wait(a,b,90,5); check('palla parata: danno ridotto',b.hp<b.c.hp&&b.c.hp-b.hp<20,`danno ${b.c.hp-b.hp}`);}
for(const r of results)console.log(r.join('  '));
console.log(results.filter(r=>r[0]==='OK ').length+'/'+results.length+' verifiche superate');
