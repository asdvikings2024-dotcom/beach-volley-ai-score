// Simulatore senza grafica: carica data/engine/ai e gioca match interi.
const fs=require('fs'),vm=require('vm'),path=require('path');
function load(){
  const ctx={console,Math,Object,JSON,Array,String,Number,Boolean,Infinity,isNaN};vm.createContext(ctx);
  const src=['data.js','engine.js','ai.js'].map(f=>fs.readFileSync(path.join(__dirname,'../js',f),'utf8')).join('\n');
  vm.runInContext(src+'\n;this.G=G;this.makeFighter=makeFighter;this.simStep=simStep;this.aiThink=aiThink;this.tryAction=tryAction;this.driveUse=driveUse;this.bounds=bounds;this.CHARS=CHARS;this.relDir=relDir;this.airborne=airborne;this.POSE=POSE;',ctx,{filename:'game'});
  return ctx;
}
function round(ctx,c1,c2,opt={}){
  const G=ctx.G;
  G.fighters=[ctx.makeFighter(0,c1,opt.p1||'cpu'),ctx.makeFighter(1,c2,'cpu')];
  G.proj=[];G.sparks=[];G.texts=[];G.events=[];G.hitstop=0;G.freeze=0;G.cam.x=(1800-1280)/2;G.training=false;G.difficulty=opt.diff||'normal';
  let frames=0,ko=null,stats={hits:[0,0],supers:[0,0],specials:[0,0],maxCombo:[0,0],throws:[0,0],aa:[0,0],blocks:[0,0]};
  const [a,b]=G.fighters;
  while(frames<99*60*1.4&&!ko){
    for(const f of G.fighters){
      const o=f===a?b:a;
      if(f.control==='cpu'){ if(G.hitstop===0&&G.freeze===0) ctx.aiThink(f,o) }
      else if(f.control==='masher'){ // giocatore che preme a caso
        f.cmd.action=null; if(frames%9===0){f.cmd.dir=[5,6,6,4,2,3,5,6][Math.random()*8|0]; const k=['LP','HP','LK','HK','LP','HK'][Math.random()*6|0]; f.cmd.press={[k]:6}} else for(const k in f.cmd.press)f.cmd.press[k]=Math.max(0,f.cmd.press[k]-1);
        f.control='human';
      } else if(f.control==='idle'){f.cmd.dir=5}
    }
    const wasMasher=G.fighters.map(f=>f.control==='human');
    ctx.simStep();
    G.fighters.forEach((f,i)=>{if(wasMasher[i]&&opt.p1==='masher'&&i===0)f.control='masher'});
    for(const e of G.events){
      if(e.type==='ko')ko=e.winner;
      if(e.type==='combo')stats.maxCombo[e.who]=Math.max(stats.maxCombo[e.who],e.n);
      if(e.type==='super')stats.supers[e.f.side]++;
    }
    for(const f of G.fighters){ if(f.state==='attack'&&f.t===1){ if(f.move.special)stats.specials[f.side]++; } if(f.state==='blockstun'&&f.t===1)stats.blocks[f.side]++; if(f.state==='throwing'&&f.t===1)stats.throws[f.side]++ }
    G.events.length=0;frames++;
    if(G.frame%60===0&&G.hitstop===0)G.timer--;
  }
  return {frames,sec:frames/60,winner:ko?ko.side:(a.hp/a.c.hp>b.hp/b.c.hp?0:1),hp:[a.hp,b.hp].map(Math.round),ko:!!ko,stats};
}
module.exports={load,round};
if(require.main===module){
  const ctx=load();const names=ctx.CHARS.map(c=>c.id);
  const mode=process.argv[2]||'cpu';
  for(const diff of (process.argv[3]||'easy,normal,hard').split(',')){
    const res=[];
    const N=ctx.CHARS.length;for(let i=0;i<N;i++)for(let j=0;j<N;j++){ for(let r=0;r<(mode==='cpu'?1:1);r++) res.push({i,j,...round(ctx,i,j,{diff,p1:mode==='cpu'?'cpu':mode})}) }
    const avg=res.reduce((s,r)=>s+r.sec,0)/res.length, kos=res.filter(r=>r.ko).length;
    const p1w=res.filter(r=>r.winner===0).length;
    const mc=Math.max(...res.map(r=>r.stats.maxCombo[0]),...res.map(r=>r.stats.maxCombo[1]));
    const sp=res.reduce((s,r)=>s+r.stats.specials[0]+r.stats.specials[1],0)/res.length;
    const su=res.reduce((s,r)=>s+r.stats.supers[0]+r.stats.supers[1],0)/res.length;
    const bl=res.reduce((s,r)=>s+r.stats.blocks[0]+r.stats.blocks[1],0)/res.length;
    console.log(`${mode.padEnd(6)} ${diff.padEnd(6)} round medio ${avg.toFixed(1)}s  KO ${kos}/${res.length}  vince G1 ${p1w}/${res.length}  combo max ${mc}  speciali/round ${sp.toFixed(1)}  super/round ${su.toFixed(2)} parate/round ${bl.toFixed(1)}`);
  }
  // vittorie per personaggio (CPU vs CPU normale)
  if(mode==='cpu'){const N=ctx.CHARS.length,w=Array(N).fill(0),n=Array(N).fill(0);for(let k=0;k<(+process.argv[4]||3);k++)for(let i=0;i<N;i++)for(let j=0;j<N;j++){if(i===j)continue;const r=round(ctx,i,j,{diff:'normal'});n[i]++;n[j]++;w[r.winner===0?i:j]++}
    console.log('vittorie % (CPU vs CPU):',names.map((x,i)=>x+' '+Math.round(w[i]/n[i]*100)).join('  '))}
}
