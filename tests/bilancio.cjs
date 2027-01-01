// Bilanciamento: ogni coppia di lottatori si affronta N volte (CPU contro CPU, livello Difficile), da entrambi i lati.
const {load,round}=require('./sim.cjs');
const N=+process.argv[2]||4;const ctx=load();const ids=ctx.CHARS.map(c=>c.id);
const W={},P={},T={},S={};for(const i of ids){W[i]=0;P[i]=0}
let secs=0,n=0;const t0=Date.now();
for(let a=0;a<ids.length;a++)for(let b=0;b<ids.length;b++){if(a===b)continue;
  for(let k=0;k<N;k++){const r=round(ctx,a,b,{diff:'hard'});const w=r.winner===0?ids[a]:ids[b];W[w]++;P[ids[a]]++;P[ids[b]]++;secs+=r.sec;n++;
    T[ids[a]]=(T[ids[a]]||0)+r.stats.throws[0];T[ids[b]]=(T[ids[b]]||0)+r.stats.throws[1]}}
console.log('round',n,'durata media',(secs/n).toFixed(1)+'s','tempo',((Date.now()-t0)/1000).toFixed(0)+'s');
for(const i of ids.sort((x,y)=>W[y]/P[y]-W[x]/P[x]))console.log(i.padEnd(11),(100*W[i]/P[i]).toFixed(0).padStart(3)+'%','prese/round',(T[i]/P[i]).toFixed(1));
