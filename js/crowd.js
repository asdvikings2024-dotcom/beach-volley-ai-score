// ------------------------------------------------------------
//  Pubblico a bordo campo: 6 spettatori, ognuno con 2 pose
//  (0-5 fermi, 6-11 che esultano). Esultano ai colpi grossi,
//  alle super e al K.O. Solo estetica.
// ------------------------------------------------------------
const CROWD_R=[[0, 0, 101, 300], [103, 0, 100, 300], [205, 0, 100, 300], [307, 0, 106, 300], [415, 0, 92, 300], [509, 0, 115, 300], [626, 0, 102, 323], [730, 0, 104, 331], [836, 0, 94, 322], [932, 0, 109, 335], [1043, 0, 103, 321], [1148, 0, 117, 329]];
// per ogni arena: y dei piedi sullo schermo, altezza, tinta (luce dell'arena), posizioni x nell'immagine di sfondo
const CROWD_AT={
  marconi: {y:512,h:150,tint:null,           xs:[70,150,255,1070,1170,1290]},
  cascella:{y:538,h:150,tint:null,           xs:[60,160,250,1080,1190,1300]},
  beach:   {y:500,h:140,tint:'rgba(90,40,30,.42)', xs:[130,230,330,1000,1090,1190]},
  cerrano: {y:560,h:160,tint:null,           xs:[60,170,280,1050,1160,1280]},
  moon:    {y:482,h:135,tint:'rgba(20,25,80,.55)', xs:[150,250,350,960,1060,1160]},
  shore:   {y:492,h:135,tint:null,           xs:[230,330,430,880,990,1100]},
  silvi:   {y:492,h:145,tint:'rgba(40,30,70,.40)', xs:[330,430,520,880,980,1080]},
};
const CROWD={hype:0,cv:{},cheer:[0,0,0,0,0,0]};
function crowdImg(arena){
  const src=IMG.fx.crowd,at=CROWD_AT[arena];if(!src||!at)return null;
  if(!at.tint)return src;
  if(CROWD.cv[arena])return CROWD.cv[arena];
  const c=document.createElement('canvas');c.width=src.width;c.height=src.height;const x=c.getContext('2d');
  x.drawImage(src,0,0);x.globalCompositeOperation='source-atop';x.fillStyle=at.tint;x.fillRect(0,0,c.width,c.height);
  return CROWD.cv[arena]=c;
}
function crowdEvent(e){
  if(e.type==='hit'&&(e.counter||e.punish||e.super&&e.last))crowdHype(70);
  else if(e.type==='hit'&&e.heavy&&e.n>=3)crowdHype(35);
  if(e.type==='super')crowdHype(60);
  if(e.type==='ko')crowdHype(200);
  if(e.type==='combo'&&e.n>=5)crowdHype(50);
}
function crowdHype(t){CROWD.hype=Math.max(CROWD.hype,t);for(let i=0;i<6;i++)CROWD.cheer[i]=Math.max(CROWD.cheer[i],t-Math.floor(Math.random()*14))}
function crowdStep(){
  if(CROWD.hype>0)CROWD.hype--;
  for(let i=0;i<6;i++){if(CROWD.cheer[i]>0)CROWD.cheer[i]--;else if(Math.random()<.0012)CROWD.cheer[i]=26+Math.floor(Math.random()*20)}
}
// disegnato sopra lo sfondo, prima dei lottatori; segue lo scorrimento dello sfondo
function drawCrowd(){
  const at=CROWD_AT[G.arena],im=crowdImg(G.arena),bg=IMG.arena[G.arena];if(!at||!im||!bg)return;
  const bh=780,bw=bg.width*bh/bg.height,off=-(G.cam.x/(STAGE_W-W))*(bw-W),sc=bw/1384;
  for(let i=0;i<6;i++){
    const ch=CROWD.cheer[i]>0,r=CROWD_R[ch?i+6:i],k=at.h/300;
    const w=r[2]*k,h=r[3]*k,x=off+at.xs[i]*sc,hop=ch?Math.abs(Math.sin((G.frame+i*7)*.32))*10:Math.sin(G.frame/23+i)*1.2;
    ctx.save();ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(x,at.y+2,w*.42,5,0,0,7);ctx.fill();
    if(i%2)ctx.translate(x*2,0),ctx.scale(-1,1); // metà guardano dall'altra parte
    ctx.drawImage(im,r[0],r[1],r[2],r[3],x-w/2,at.y-h-hop,w,h);ctx.restore();
  }
}

// MEZZANOTTE: niente pubblico da spiaggia
drawCrowd=function(){};
