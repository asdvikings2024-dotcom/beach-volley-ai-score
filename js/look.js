// ------------------------------------------------------------
//  LOOK: luce dell'arena sui lottatori, profondità (sfondo sfocato), effetto cinema
// ------------------------------------------------------------
const LOOK={cache:{},tint:{}};
// sfondo: in alto sfocato (lontano), vicino al pavimento nitido. Calcolato una volta per arena.
function lookArena(im,key){
  if(!im||!im.width||typeof document==='undefined')return im;
  const c0=LOOK.cache[key];if(c0&&c0.src===im)return c0.c;
  try{
    const w=im.width,h=im.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
    x.filter='blur('+Math.max(1.4,w/900).toFixed(1)+'px) saturate(1.05)';x.drawImage(im,0,0);x.filter='none';
    const s=document.createElement('canvas');s.width=w;s.height=h;const y=s.getContext('2d');y.drawImage(im,0,0);
    y.globalCompositeOperation='destination-in';const g=y.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.6,'rgba(0,0,0,0)');g.addColorStop(.8,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,1)');y.fillStyle=g;y.fillRect(0,0,w,h);
    x.drawImage(s,0,0);
    // colore della luce: media della parte alta dell'arena, più saturo
    const t=document.createElement('canvas');t.width=8;t.height=4;const tx=t.getContext('2d');tx.drawImage(im,0,0,w,h*.6,0,0,8,4);const d=tx.getImageData(0,0,8,4).data;
    let r=0,gg=0,b=0;for(let i=0;i<d.length;i+=4){r+=d[i];gg+=d[i+1];b+=d[i+2]}const n=d.length/4;r/=n;gg/=n;b/=n;
    const lum=(r*.3+gg*.59+b*.11),m=(r+gg+b)/3,sat=1.8;
    const q=128/Math.max(1,m),cl=v=>Math.max(0,Math.min(255,Math.round(128+(v*q-128)*sat)));   // solo il colore, non la luminosità
    LOOK.tint[key]={c:`rgb(${cl(r)},${cl(gg)},${cl(b)})`,dark:lum<95,lum};
    LOOK.cache[key]={src:im,c};return c;
  }catch(e){return im}
}
// effetto cinema e luce dell'arena su tutta la scena (lottatori compresi): una sola passata a tutto schermo
function lookGrade(key){
  const T=LOOK.tint[key||G.arena];if(!T||(typeof APP!=='undefined'&&APP.fx==='off'))return;
  ctx.save();ctx.setTransform(RS,0,0,RS,RS*OX,0);
  ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=T.dark?.34:.26;ctx.fillStyle=T.c;ctx.fillRect(0,0,W,H);
  // luce calda dall'alto e contrasto (bordi scuri)
  ctx.globalCompositeOperation='screen';ctx.globalAlpha=T.dark?.08:.1;
  let g=ctx.createRadialGradient(W*.5,-H*.2,40,W*.5,-H*.2,H*1.1);g.addColorStop(0,T.c);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation='multiply';ctx.globalAlpha=1;
  g=ctx.createRadialGradient(W/2,H*.55,H*.42,W/2,H*.55,H*1.05);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(150,140,155,1)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation='overlay';ctx.globalAlpha=.12;ctx.fillStyle='#808080';ctx.fillRect(0,0,W,H);
  ctx.restore();
}
