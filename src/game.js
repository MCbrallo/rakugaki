
'use strict';
const W=1280,H=720,GROUND=636;
// El MUNDO de combate es más ancho que la ventana (W). La cámara panea sobre él.
const WORLD=1760,WDX=(WORLD-W)/2;  // WDX centra la pintura de fondo dentro del mundo
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
// dispositivo tactil: se necesita MUY pronto (fit()/uiFit() se llaman antes que el resto)
const coarse=(window.matchMedia&&matchMedia('(pointer:coarse)').matches)||('ontouchstart'in window);
const PAPER='#EDE6D6',INK='#1A1714',RED='#B33A2B',WATER='rgba(26,23,20,.5)',GREEN='rgba(26,23,20,.7)',WOODC='rgba(26,23,20,.85)',GOLD='#D9A441';
const BRUSHF='"Yuji Syuku",serif',SANSF='"Zen Kaku Gothic New",sans-serif';
const THEME={ink:{paperBg:'#DCD3BD',paper:'#EDE6D6',paperHi:'#F6F1E4',ink:'#1A1714',inkSoft:'rgba(26,23,20,.6)',inkFaint:'rgba(26,23,20,.2)',warmGray:'#8A8378',wet:'rgba(26,23,20,.95)',dry:'rgba(26,23,20,.82)',soakRate:.011},seal:{red:'#B33A2B',deep:'#8E2318'},gold:{leaf:'#D9A441',deep:'#A9761E'},elem:{fire:{ink:'#9E2B1C',core:'#B33A2B',wash:'rgba(179,58,43,.28)',seal:'#B33A2B',kanji:'火'},water:{ink:'#2B4C7E',core:'#3E63A0',wash:'rgba(43,76,126,.28)',seal:'#2B4C7E',kanji:'水'},wind:{ink:'#33594B',core:'#3E6B5A',wash:'rgba(62,107,90,.26)',seal:'#3E6B5A',kanji:'風'},earth:{ink:'#6A4E2A',core:'#7A5B32',wash:'rgba(122,91,50,.30)',seal:'#7A5B32',kanji:'土'}},cb:{protan:{fire:'#0072B2',water:'#56B4E9',wind:'#E69F00',earth:'#CC79A7'},deuteran:{fire:'#0072B2',water:'#56B4E9',wind:'#E69F00',earth:'#CC79A7'},tritan:{fire:'#D55E00',water:'#009E73',wind:'#CC79A7',earth:'#F0E442'}},type:{brush:'"Yuji Syuku",serif',sans:'"Zen Kaku Gothic New",sans-serif',size:{display:214,title:54,heading:42,kanjiL:38,menuItem:46,kanjiM:28,bodyBrush:20,label:13,caption:11,micro:9},tracking:{title:22,gloss:4.5,ui:0.4}},space:{unit:8,frameInset:19,cornerTick:16,pagePadX:60,cardGap:20,rowH:70},motion:{ease:{out:p=>1-Math.pow(1-p,3),back:p=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(p-1,3)+c1*Math.pow(p-1,2)},ink:p=>p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2},dur:{instant:.08,quick:.12,pop:.30,reveal:.45,slash:.28,ring:.55,slip:1.2,ceremony:4.1},lerp:10},a11y:{minText:4.5,hcVeil:.34,kanjiAlwaysWithColor:true}};
let SS=1;
let SSCAP=1.45;const VIS={x:0,y:0,w:W,h:H};
// CSSSC = px CSS por unidad de juego. Permite dimensionar el pad tactil en px REALES
// (un boton de 46 unidades mide 60 px en un movil y 48 en otro: eso es lo que se corregia).
let CSSSC=1;
// margenes seguros del dispositivo (notch / barra de gestos) en unidades de juego
const SAFE={t:0,r:0,b:0,l:0};
function readSafe(){
 let pr=document.getElementById('safeprobe');
 if(!pr){pr=document.createElement('div');pr.id='safeprobe';
  pr.style.cssText='position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;visibility:hidden;'+
   'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
  document.body.appendChild(pr);}
 const cs=getComputedStyle(pr),u=CSSSC||1;
 SAFE.t=(parseFloat(cs.paddingTop)||0)/u;SAFE.r=(parseFloat(cs.paddingRight)||0)/u;
 SAFE.b=(parseFloat(cs.paddingBottom)||0)/u;SAFE.l=(parseFloat(cs.paddingLeft)||0)/u;
}
// bordes del area jugable teniendo en cuenta notch y barra de gestos
const pL=m=>VIS.x+SAFE.l+m,pR=m=>VIS.x+VIS.w-SAFE.r-m,pT=m=>VIS.y+SAFE.t+m,pB=m=>VIS.y+VIS.h-SAFE.b-m;
// convierte px CSS a unidades de juego (para que un boton mida lo mismo en cualquier movil)
const px2u=v=>v/(CSSSC||1);const sL=m=>VIS.x+m,sR=m=>VIS.x+VIS.w-m,sT=m=>VIS.y+m,sB=m=>VIS.y+VIS.h-m;
let DRS=1;                       // factor de resolucion dinamica (1 = maximo)
let drsAcc=0,drsFrames=0,drsHoldT=0;
const DRS_STEPS=[1,0.86,0.74,0.64];
function drsTick(dt,frameMs){
 if(!coarse||scene!=='fight'){drsAcc=0;drsFrames=0;return;}
 drsHoldT=Math.max(0,drsHoldT-dt);
 drsAcc+=frameMs;drsFrames++;
 if(drsFrames<45)return;
 const avg=drsAcc/drsFrames;drsAcc=0;drsFrames=0;
 if(drsHoldT>0)return;
 let i=DRS_STEPS.indexOf(DRS);if(i<0)i=0;
 if(avg>21.5&&i<DRS_STEPS.length-1){DRS=DRS_STEPS[i+1];drsHoldT=1.6;fit();}       // va justo: baja
 else if(avg<12.5&&i>0){DRS=DRS_STEPS[i-1];drsHoldT=3.2;fit();}                    // sobra: recupera
}
function fit(){const sC=Math.max(innerWidth/W,innerHeight/H);CSSSC=sC;const dpr=Math.min(2,window.devicePixelRatio||1);
 const cap=coarse?Math.min(SSCAP,1.30)*DRS:SSCAP;   // en movil se parte de un techo mas bajo
 SS=Math.max(coarse?0.62:1,Math.min(cap,sC*dpr));cv.width=Math.round(W*SS);cv.height=Math.round(H*SS);cv.style.width=W*sC+'px';cv.style.height=H*sC+'px';cv.style.margin='0';cv.style.right='auto';cv.style.bottom='auto';cv.style.left=((innerWidth-W*sC)/2)+'px';cv.style.top=((innerHeight-H*sC)/2)+'px';const vw2=Math.min(W,innerWidth/sC),vh2=Math.min(H,innerHeight/sC);VIS.x=(W-vw2)/2;VIS.y=(H-vh2)/2;VIS.w=vw2;VIS.h=vh2;try{readSafe()}catch(_){ }if(typeof uiFit==='function')uiFit();}
addEventListener('resize',fit);document.addEventListener('visibilitychange',()=>manageVideos());fit();
const R=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const dist=(a,b,c,d)=>Math.hypot(c-a,d-b);
let seedN=1;function srand(s){seedN=s}function srnd(){seedN=(seedN*16807)%2147483647;return (seedN-1)/2147483646}
const eoc=p=>1-Math.pow(1-p,3);
const easeOB=p=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(p-1,3)+c1*Math.pow(p-1,2)};

// ---------- audio ----------
let AC=null,master,NB=null;
function noiseBuf(){const b=AC.createBuffer(1,AC.sampleRate*.5,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b}
function audio(){if(AC)return;AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=SET.volume;master.connect(AC.destination);
 NB=NB||noiseBuf();const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=420;const g=AC.createGain();g.gain.value=.026;const lfo=AC.createOscillator();lfo.frequency.value=.13;const lg=AC.createGain();lg.gain.value=.016;lfo.connect(lg);lg.connect(g.gain);s.connect(fl);fl.connect(g);g.connect(master);s.start();lfo.start();}
function playNoise(dur,f0,f1,vol,type='bandpass'){if(!AC)return;const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f0,AC.currentTime);fl.frequency.exponentialRampToValueAtTime(Math.max(40,f1),AC.currentTime+dur);const g=AC.createGain();g.gain.setValueAtTime(vol,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+dur);s.connect(fl);fl.connect(g);g.connect(master);s.start();s.stop(AC.currentTime+dur)}
function playTone(f0,f1,dur,vol,type='sine'){if(!AC)return;const o=AC.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,AC.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),AC.currentTime+dur);const g=AC.createGain();g.gain.setValueAtTime(vol,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+dur);o.connect(g);g.connect(master);o.start();o.stop(AC.currentTime+dur)}
const sfx={
 brush(){playNoise(.09,900,2400,.045,'highpass')},
 whoosh(){playNoise(.22,600,2200,.16)},
 fire(){playNoise(.4,300,900,.2);playTone(180,60,.35,.12,'sawtooth')},
 water(){playNoise(.45,1400,500,.22)},
 thunder(){playNoise(.6,3000,120,.4,'lowpass');playTone(70,32,.55,.3,'triangle')},
 pillar(){playNoise(.3,200,70,.3,'lowpass');playTone(90,45,.3,.25,'square')},
 shield(){playTone(660,880,.25,.12);playTone(990,1320,.3,.06)},
 stamp(){playNoise(.08,250,90,.35,'lowpass');playTone(120,60,.09,.3,'square')},
 hit(){playNoise(.12,500,150,.3,'lowpass');playTone(160,70,.12,.2,'square')},
 wood(){playNoise(.12,700,250,.2,'lowpass');playTone(220,140,.1,.12,'square')},
 fail(){playTone(220,140,.18,.12,'triangle')},
 crackle(){playNoise(.15,1800,900,.07)},
 koto(){playTone(392,388,.9,.06,'triangle');playTone(784,778,.5,.02,'sine')}
};

// ---------- wet-ink daubs ----------
function mkDaub(r2,g2,b2){const d=document.createElement('canvas');d.width=64;d.height=64;const g=d.getContext('2d');const rg=g.createRadialGradient(32,32,3,32,32,30);rg.addColorStop(0,`rgba(${r2},${g2},${b2},.5)`);rg.addColorStop(.55,`rgba(${r2},${g2},${b2},.2)`);rg.addColorStop(1,`rgba(${r2},${g2},${b2},0)`);g.fillStyle=rg;g.beginPath();g.arc(32,32,30,0,7);g.fill();return d}
const daubInk=mkDaub(26,23,20),daubRed=mkDaub(179,58,43),daubWater=mkDaub(70,64,56),daubWood=mkDaub(26,23,20);
function inkLine(c,pts,w,daub){daub=daub||daubInk;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];const d=Math.hypot(b.x-a.x,b.y-a.y);const steps=Math.max(1,Math.ceil(d/(w*.32)));for(let s=0;s<=steps;s++){const px=a.x+(b.x-a.x)*s/steps,py=a.y+(b.y-a.y)*s/steps;c.drawImage(daub,px-w,py-w,w*2,w*2)}}}

// ---------- brush outline (solid core) ----------
function strokeOutline(raw,size,taperS,taperE){
 if(!raw||raw.length<2)return null;
 const pts=[];let sx=raw[0].x,sy=raw[0].y,total=0;pts.push({x:sx,y:sy,d:0,run:0});
 for(let i=1;i<raw.length;i++){sx+=(raw[i].x-sx)*.5;sy+=(raw[i].y-sy)*.5;const d=Math.hypot(sx-pts[pts.length-1].x,sy-pts[pts.length-1].y);if(d<1.2)continue;total+=d;pts.push({x:sx,y:sy,d,run:total})}
 if(pts.length<2||total<4)return null;
 let pr=.7;for(const p of pts){const tgt=clamp(1.15-p.d/26,.16,1.2);pr+=(tgt-pr)*.32;p.p=pr}
 const L=[],Rr=[];
 for(let i=0;i<pts.length;i++){
  const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
  let dx=b.x-a.x,dy=b.y-a.y;const ln=Math.hypot(dx,dy)||1;dx/=ln;dy/=ln;
  let w=size*.5*pts[i].p;
  if(taperS>0)w*=Math.min(1,Math.pow(pts[i].run/taperS,.6));
  if(taperE>0)w*=Math.min(1,Math.pow(Math.max(0,total-pts[i].run)/taperE,.5));
  w=Math.max(w,.6);
  L.push({x:pts[i].x-dy*w,y:pts[i].y+dx*w});Rr.push({x:pts[i].x+dy*w,y:pts[i].y-dx*w});
 }
 Rr.reverse();return L.concat(Rr);
}
function drawOutline(c,poly,color){if(!poly)return;c.fillStyle=color;c.beginPath();c.moveTo(poly[0].x,poly[0].y);for(let i=1;i<poly.length;i++){const m=poly[i-1],n=poly[i];c.quadraticCurveTo(m.x,m.y,(m.x+n.x)/2,(m.y+n.y)/2)}c.closePath();c.fill()}
function resample(pts,n){const L=[];let tot=0;for(let i=1;i<pts.length;i++){tot+=dist(pts[i-1].x,pts[i-1].y,pts[i].x,pts[i].y);L.push(tot)}if(tot<1)return null;const out=[pts[0]];for(let k=1;k<n;k++){const target=tot*k/(n-1);let i=0;while(i<L.length&&L[i]<target)i++;const prev=i?L[i-1]:0,seg=(L[i]-prev)||1,f=(target-prev)/seg;const a=pts[i],b=pts[i+1]||pts[i];out.push({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f})}return out}
function drawBrush(c,pts,w2,color,tE){
 let len=0;for(let i=1;i<pts.length;i++)len+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);
 const dense=resample(pts,Math.max(8,Math.ceil(len/7)))||pts;
 const o=strokeOutline(dense,w2,8,tE===undefined?16:tE);if(o)drawOutline(c,o,color)}
function partialPts(pts,frac){
 if(frac>=1)return pts;
 let len=0;const segs=[0];for(let i=1;i<pts.length;i++){len+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);segs.push(len)}
 const target=len*frac;const out=[pts[0]];
 for(let i=1;i<pts.length;i++){if(segs[i]<=target){out.push(pts[i])}else{const f=(target-segs[i-1])/((segs[i]-segs[i-1])||1);out.push({x:pts[i-1].x+(pts[i].x-pts[i-1].x)*f,y:pts[i-1].y+(pts[i].y-pts[i-1].y)*f});break}}
 return out;
}

// ---------- watercolor scenery ----------
function washPoly(g,pts,baseA,tint){
 tint=tint||'42,39,36';
 const passes=[[7,baseA*.3],[3,baseA*.5],[0,baseA]];
 for(const [bl,a] of passes){
  g.save();if(bl)g.filter='blur('+bl+'px)';g.globalAlpha=a;g.fillStyle='rgb('+tint+')';
  g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();g.restore();
 }
}
function washTrees(g,x,y,s,n,a){srand(x*7+y);for(let i=0;i<n;i++){const px=x+(srnd()-.5)*s*2,py=y-srnd()*s*.7;const r=s*(.16+srnd()*.22);g.save();g.globalAlpha=a*(.5+srnd()*.5);g.drawImage(daubInk,px-r,py-r,r*2,r*2);g.drawImage(daubInk,px-r*.7,py-r*1.1,r*1.4,r*1.4);g.restore()}}
function drips(g,x,y,n,len,a){srand(x*3+y);for(let i=0;i<n;i++){const px=x+srnd()*90-45;g.save();g.globalAlpha=a*(.3+srnd()*.7);g.strokeStyle='rgba(26,23,20,.5)';g.lineWidth=1+srnd()*2.4;g.beginPath();g.moveTo(px,y);g.lineTo(px+srnd()*4-2,y+len*(.3+srnd()*.7));g.stroke();g.restore()}}
function waterfall(g,x,y,h2,w2){g.save();for(let i=0;i<7;i++){const px=x+(i/7-.5)*w2;g.strokeStyle='rgba(120,130,135,'+(0.1+Math.abs(Math.sin(i*3.1))*.12)+')';g.lineWidth=2+ (i%3);g.beginPath();g.moveTo(px,y);g.quadraticCurveTo(px+3,y+h2*.5,px-2,y+h2);g.stroke()}
 g.filter='blur(3px)';g.fillStyle='rgba(237,230,214,.5)';g.fillRect(x-w2*.6,y,w2*1.2,h2);g.restore()}
function pagoda(g,x,y,s){
 g.save();g.fillStyle='rgba(26,23,20,.88)';g.strokeStyle='rgba(26,23,20,.88)';g.lineWidth=s*.05;
 for(let lv=0;lv<3;lv++){const w2=s*(1-.22*lv),yy=y-lv*s*.34;
  g.beginPath();g.moveTo(x-w2*.62,yy);g.quadraticCurveTo(x,yy-s*.1,x+w2*.62,yy);g.lineTo(x+w2*.42,yy-s*.16);g.lineTo(x-w2*.42,yy-s*.16);g.closePath();g.fill();
  g.fillRect(x-w2*.3,yy-s*.34,w2*.6,s*.19);
 }
 g.beginPath();g.moveTo(x,y-3*s*.34-s*.02);g.lineTo(x,y-3*s*.34-s*.2);g.stroke();
 g.restore();
}
function sunDisc(g,x,y,r){
 g.save();
 g.globalAlpha=.24;g.fillStyle=RED;g.beginPath();g.arc(x+2,y+1,r*1.12,0,7);g.fill();
 g.globalAlpha=.85;g.beginPath();g.arc(x,y,r,0,7);g.fill();
 g.globalAlpha=.3;g.strokeStyle=RED;g.lineWidth=r*.16;g.beginPath();g.arc(x-1,y+1,r*.7,.6,5.2);g.stroke();
 g.restore();
}
function paperBase(g){
 g.fillStyle=PAPER;g.fillRect(0,0,W,H);
 srand(7);g.fillStyle='rgba(120,105,80,.045)';for(let i=0;i<2200;i++)g.fillRect(srnd()*W,srnd()*H,1.3,1.3);
 g.strokeStyle='rgba(120,105,80,.04)';for(let i=0;i<50;i++){const fy=srnd()*H,fx=srnd()*W,fl=40+srnd()*160;g.lineWidth=.8;g.beginPath();g.moveTo(fx,fy);g.lineTo(fx+fl,fy+srnd()*3-1.5);g.stroke()}
 const v=g.createRadialGradient(W/2,H/2,H*.42,W/2,H/2,H*.95);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(120,100,70,.1)');g.fillStyle=v;g.fillRect(0,0,W,H);
}

// ---------- arena scene (pre-rendered) ----------
const ARENAS=[
 // valley: escenario de vídeo con niebla; plataformas estáticas repartidas a lo ancho
 {id:'valley', vid:'arena-loop.mp4', img:null,               ambient:'mist',   plats:[{x:120,y:512,w:250},{x:510,y:432,w:190},{x:780,y:352,w:220},{x:1060,y:432,w:190},{x:1390,y:512,w:250}]},
 // bamboo: tema viento; 3 plataformas centrales FLOTANTES (mv) que suben y bajan
 {id:'bamboo', vid:null, img:'arena-bamboo.jpg',             ambient:'leaves', plats:[{x:160,y:508,w:220},{x:520,y:396,w:160,mv:{amp:32,spd:0.9,ph:0}},{x:780,y:296,w:200,mv:{amp:24,spd:0.7,ph:2.1}},{x:1080,y:396,w:160,mv:{amp:32,spd:0.9,ph:3.3}},{x:1380,y:508,w:220}]},
 // volcano: 3 repisas rocosas gruesas y bajas
 {id:'volcano',vid:null, img:'arena-volcano.jpg',            ambient:'embers', scrim:0.4, plats:[{x:260,y:520,w:300},{x:780,y:422,w:260},{x:1200,y:520,w:300}]},
 // sky: arena de VACÍO (void) sobre un mar de nubes; islas separadas por huecos, caer = muerte
 {id:'dojo',   vid:null, img:null, ambient:null, flat:true, plats:[]},
 {id:'sky',    vid:null, img:'arena-sky.jpg', ambient:'mist', void:true, scrim:0.12, plats:[{x:230,y:524,w:260},{x:540,y:440,w:120,mv:{amp:28,spd:0.9,ph:1.0}},{x:750,y:364,w:260},{x:1100,y:440,w:120,mv:{amp:28,spd:0.9,ph:4.2}},{x:1270,y:524,w:260}]},
];
let curArena=0;
// ---------- TUTORIAL interactivo ----------
let TUT={on:false};
const TUT_TOUCH=coarse;
const TUT_STEPS=[
 {k:'歩',key:'move',  t:TUT_TOUCH?'tut_move_t':'tut_move',  chips:TUT_TOUCH?['@joy_lr']:['A','D']},
 {k:'跳',key:'jump',  t:TUT_TOUCH?'tut_jump_t':'tut_jump',  chips:TUT_TOUCH?['@joy_up']:['SPACE']},
 {k:'疾',key:'dash',  t:TUT_TOUCH?'tut_dash_t':'tut_dash',  chips:TUT_TOUCH?['@pad_dash']:['A/D ×2']},
 {k:'打',key:'strike',t:TUT_TOUCH?'tut_strike_t':'tut_strike',chips:TUT_TOUCH?['@pad_strike']:['@lclick']},
 {k:'風',key:'form',form:'wind',  gest:'wind',  t:'tut_f_wind',  chips:TUT_TOUCH?['@screen_draw']:['@rclick']},
 {k:'火',key:'form',form:'fire',  gest:'fire',  t:'tut_f_fire',  chips:TUT_TOUCH?['@screen_draw']:['@rclick']},
 {k:'水',key:'form',form:'water', gest:'water', t:'tut_f_water', chips:TUT_TOUCH?['@screen_draw']:['@rclick']},
 {k:'雷',key:'form',form:'bolt',  gest:'bolt',  t:'tut_f_bolt',  chips:TUT_TOUCH?['@screen_draw']:['@rclick']},
 {k:'土',key:'form',form:'pillar',gest:'pillar',t:'tut_f_pillar',chips:TUT_TOUCH?['@screen_draw']:['@rclick']},
 {k:'円',key:'form',form:'shield',gest:'shield',t:'tut_f_shield',chips:TUT_TOUCH?['@screen_draw']:['@rclick']},
 {k:'技',key:'tech',  t:TUT_TOUCH?'tut_tech_t':'tut_tech',  chips:TUT_TOUCH?['@brush_draw']:['@lhold']},
 {k:'弾',key:'parry', t:TUT_TOUCH?'tut_parry_t':'tut_parry', chips:TUT_TOUCH?['@pad_parry_key']:['E']},
]
let PLATS=ARENAS[0].plats;
const arenaImgs={};ARENAS.forEach(A=>{if(A.img){const im=new Image();im.src='art/'+A.img;arenaImgs[A.id]=im;}});
function resolveArena(){const s=SET.arena||'random';if(s==='random')return (Math.random()*ARENAS.length)|0;const i=ARENAS.findIndex(A=>A.id===s);return i<0?0:i;}
function setArena(i){curArena=((i%ARENAS.length)+ARENAS.length)%ARENAS.length;PLATS=ARENAS[curArena].plats;buildSceneFg();}
let arenaClock=0;
function platY(p){return p.mv?p.y+Math.sin(arenaClock*p.mv.spd+(p.mv.ph||0))*p.mv.amp:p.y;}
function arenaVoid(){return !!(ARENAS[curArena]&&ARENAS[curArena].void);}
function groundUnderX(x){if(!arenaVoid())return true;for(const p of PLATS){if(x>p.x-8&&x<p.x+p.w+8)return true;}return false;}
// En arenas de vacío, corrige la dirección de la IA para que no salga de las islas:
// si hay isla justo delante avanza; si hay una cerca salta hacia ella; si no, se queda.
function aiSafeDir(ai,dir){
 if(!arenaVoid()||!dir)return dir;
 // suelo justo delante (paso corto) -> caminar seguro
 if(groundUnderX(ai.x+dir*26))return dir;
 // hueco delante: si hay una isla dentro del alcance de salto, salta hacia ella
 if(ai.grounded){for(let d=64;d<=214;d+=18){if(groundUnderX(ai.x+dir*d)){ai.wantJump=true;return dir;}}}
 return 0; // borde sin isla alcanzable -> quedarse
}
const sceneC=document.createElement('canvas');sceneC.width=W;sceneC.height=H;
const REFS={};
const REFFILES={fuji:'ref-fuji',sun:'ref-sun',pagodaHill:'ref-pagodaHill',treeIsle:'ref-treeIsle',cliffsFall:'ref-cliffsFall',pagodaMist:'ref-pagodaMist',bigCliffs:'ref-bigCliffs',landA:'j-landA',landB:'j-landB',landC:'j-landC',jsun:'j-sun',enso:'j-enso',stroke:'j-stroke',stroke2:'j-stroke2',sakura:'j-sakura',underline:'underline-stroke'};
Object.entries(REFFILES).forEach(([n,f])=>{const im=new Image();im.src='art/'+f+'.png';im.onload=()=>{menuBgC=null;menuBgS=null;buildScene()};REFS[n]=im});
// ---------- fondo animado del menu: UN solo video en bucle (sin crossfade -> sin parpadeo) ----------
function mkBgVid(){const v=document.createElement('video');v.src='art/bg-loop.mp4';v.muted=true;v.loop=true;v.playsInline=true;v.autoplay=true;v.preload='auto';v.addEventListener('canplay',()=>v.play().catch(()=>{}));return v;}
const bgA=mkBgVid();
let bgEverReady=false;
function bgReady(){const r=bgA.readyState>=2&&bgA.videoWidth>0;if(r)bgEverReady=true;return r;}
// cache del ultimo fotograma presentado: evita el parpadeo (el video dejaba ver el fondo 1 frame al reiniciar el bucle).
// requestVideoFrameCallback solo dispara cuando hay un fotograma REAL, asi que el cache nunca guarda un hueco en blanco.
function cachedVideo(v,sc){sc=sc||1;
 const c=document.createElement('canvas');c.width=Math.round(W*sc);c.height=Math.round(H*sc);const cx=c.getContext('2d');let has=false;
 const paint=()=>{if(v.videoWidth){cx.drawImage(v,0,0,c.width,c.height);has=true;}};
 const live=('requestVideoFrameCallback' in HTMLVideoElement.prototype);
 if(live){const step=()=>{paint();try{v.requestVideoFrameCallback(step)}catch(_){}};try{v.requestVideoFrameCallback(step)}catch(_){}}
 return {canvas:c,paint,ready:()=>has,live:live};
}
const bgCache=cachedVideo(bgA);
const samVid=document.createElement('video');samVid.src='art/samurai-loop.mp4';samVid.muted=true;samVid.loop=true;samVid.playsInline=true;samVid.autoplay=true;samVid.preload='auto';samVid.addEventListener('canplay',()=>samVid.play().catch(()=>{}));samVid.addEventListener('ended',()=>{try{samVid.currentTime=0;samVid.play().catch(()=>{})}catch(_){}});
const samCache=cachedVideo(samVid,.5);
function samReady(){return samVid.readyState>=2&&samVid.videoWidth>0;}
function vidPlay(v,on){if(!v)return;if(on){if(v.paused)v.play().catch(()=>{});}else if(!v.paused){try{v.pause()}catch(_){}}}
function manageVideos(){if(scene!==lastAnnScene){lastAnnScene=scene;announce(L('scn_'+scene)||'');}const wantCap=(scene==='fight'||scene==='versus')?1.7:1.45;if(wantCap!==SSCAP){SSCAP=wantCap;fit();}const hid=document.hidden;const rmv=SET.reduceMotion;vidPlay(samVid,!hid&&!rmv&&scene==='menu');vidPlay(bgA,!hid&&!rmv&&(scene==='menu'||scene==='forms'));vidPlay(arenaVid,!hid&&!rmv&&!!ARENAS[curArena].vid&&(scene==='fight'||scene==='versus'));}
function drawMenuVideo(alpha){
 if(!bgReady()&&!bgCache.ready())return false;
 ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(bgCache.ready()?bgCache.canvas:bgA,0,0,W,H);ctx.restore();
 return true;
}
// ---------- animacion procedural de tinta de las Formas (mejorada) ----------
const refOK=n=>REFS[n]&&REFS[n].complete&&REFS[n].naturalWidth>0;
const CH={
 mack:{base:1,feet:307,cx:240,dir:'img/samuraiMack/',spr:{},act:{attack1:4,attack2:3},anims:{idle:['Idle.png',8],run:['Run.png',8],jump:['Jump.png',2],fall:['Fall.png',2],attack1:['Attack1.png',6],attack2:['Attack2.png',6],takeHit:['Take Hit.png',4],death:['Death.png',6]}},
 kenji:{base:-1,feet:317,cx:240,dir:'img/kenji/',spr:{},act:{attack1:2,attack2:2},anims:{idle:['Idle.png',4],run:['Run.png',8],jump:['Jump.png',2],fall:['Fall.png',2],attack1:['Attack1.png',4],attack2:['Attack2.png',4],takeHit:['Take hit.png',3],death:['Death.png',7]}},
 heroknight:{base:1,feet:258,cx:216,dir:'img/heroknight/',spr:{},act:{attack1:4,attack2:4},anims:{idle:['Idle.png',11],run:['Run.png',8],jump:['Jump.png',3],fall:['Fall.png',3],attack1:['Attack1.png',7],attack2:['Attack2.png',7],takeHit:['Take Hit.png',4],death:['Death.png',11]}},
 wizard:{base:1,feet:286,cx:308,dir:'img/wizard/',spr:{},act:{attack1:5,attack2:5},anims:{idle:['Idle.png',6],run:['Run.png',8],jump:['Jump.png',2],fall:['Fall.png',2],attack1:['Attack1.png',8],attack2:['Attack2.png',8],takeHit:['Take Hit.png',4],death:['Death.png',7]}}
};
// calibrado de cada hoja de sprites (px de origen): centro del cuerpo, linea de pies y altura util.
// Sin esto drawSprite/drawCharPreview lanzaban ReferenceError y mataban el bucle rAF.
const PREVIEW={mack:{cx:94.5,fy:122,h:52},kenji:{cx:102.5,fy:128,h:56},heroknight:{cx:96.5,fy:114,h:51},wizard:{cx:110.5,fy:141,h:86}};
let SPRLOADED=0;
for(const k in CH){const ch=CH[k];for(const n in ch.anims){const [file,fr]=ch.anims[n];const im=new Image();im.src=ch.dir+encodeURIComponent(file);im.onload=()=>SPRLOADED++;ch.spr[n]={img:im,frames:fr}}}
// ---------- efectos de hechizo (pixel FX · Foozle CC0) ----------
const INKFX_DUR={wind:.4,portal:.55,geyser:.65,water:.5,earthspike:.55,explosion:.45,rocks:.5,tornado:.6,fireball:.5,moltenspear:.6,flame:.5};
let fxAnim=[];
function spawnFX(name,x,y,o){o=o||{};fxAnim.push({name:name,x:x,y:y,t:0,scale:o.scale||3.2,rot:o.rot||0,flip:!!o.flip,fps:o.fps||18,vx:o.vx||0,vy:o.vy||0,grav:o.grav||0,anchor:o.anchor||'c'});}
function elemProjFX(e){return e==='fire'?'fireball':e==='water'?'water':e==='earth'?'rocks':'wind';}
function elemPillarFX(e){return e==='water'?'geyser':e==='earth'?'earthspike':e==='fire'?'moltenspear':'tornado';}
function spritesOK(){return SPRLOADED>=16}
function setAnim(f,name,ch){
 const cur=f.anim;if(cur.name===name)return;
 if(cur.name==='death')return;
 const curA=ch.spr[cur.name];
 if((cur.name==='attack1'||cur.name==='attack2'||cur.name==='takeHit')&&cur.frame<curA.frames-1&&name!=='death')return;
 cur.name=name;cur.frame=0;cur.acc=0;
}
function advance(f,ch,dtMs){
 const a=f.anim,A=ch.spr[a.name];a.acc=(a.acc||0)+dtMs;
 while(a.acc>=83){a.acc-=83;
  if(a.frame<A.frames-1)a.frame++;
  else if(a.name==='idle'||a.name==='run'||a.name==='jump'||a.name==='fall')a.frame=0;
 }
}
function refDraw(g,n,x,y,h2,a){const im=REFS[n];const w2=im.naturalWidth/im.naturalHeight*h2;g.save();g.globalCompositeOperation='multiply';g.globalAlpha=a;g.drawImage(im,x,y,w2,h2);g.restore();return w2}
function buildScene(){
 sceneC.width=W*2;sceneC.height=H*2;const g=sceneC.getContext('2d');g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,W,H);
 paperBase(g);
 if(refOK('jsun')){const im=REFS.jsun;const hh=72,ww=im.naturalWidth/im.naturalHeight*hh;g.save();g.globalAlpha=.88;g.drawImage(im,1186-ww/2,106-hh/2,ww,hh);g.restore()}
 else sunDisc(g,1186,106,30);
 // real paintings from the reference sheet
 if(refOK('landC')){
  const im=REFS.landC;
  const bc=document.createElement('canvas');bc.width=W*2;bc.height=H*2;const b2=bc.getContext('2d');b2.setTransform(2,0,0,2,0,0);
  b2.drawImage(im,im.naturalWidth*.09,im.naturalHeight*.08,im.naturalWidth*.91,im.naturalHeight*.8,-40,110,W+80,440);
  b2.globalCompositeOperation='destination-out';
  let mg=b2.createLinearGradient(0,110,0,290);mg.addColorStop(0,'rgba(0,0,0,1)');mg.addColorStop(.4,'rgba(0,0,0,.95)');mg.addColorStop(.75,'rgba(0,0,0,.5)');mg.addColorStop(1,'rgba(0,0,0,0)');
  b2.fillStyle=mg;b2.fillRect(0,100,W,192);
  b2.filter='blur(18px)';srand(43);
  for(let i=0;i<6;i++){const mx=i*(W/5)+srnd()*90-45,my=155+srnd()*70;b2.fillStyle='rgba(0,0,0,.7)';b2.beginPath();b2.ellipse(mx,my,140+srnd()*80,26+srnd()*16,0,0,7);b2.fill()}
  mg=b2.createLinearGradient(0,448,0,552);mg.addColorStop(0,'rgba(0,0,0,0)');mg.addColorStop(1,'rgba(0,0,0,1)');
  b2.filter='none';b2.fillStyle=mg;b2.fillRect(0,448,W,110);
  b2.filter='blur(10px)';b2.fillStyle='rgba(0,0,0,1)';b2.beginPath();b2.ellipse(560,375,50,70,0,0,7);b2.fill();b2.filter='none';
  b2.globalCompositeOperation='source-over';
  g.save();g.globalCompositeOperation='multiply';g.globalAlpha=.34;g.drawImage(bc,0,0,W,H);g.restore();
 }
 else if(refOK('fuji')){refDraw(g,'fuji',-14,106,232,.5)}
 else{washPoly(g,[[ -30,336],[60,180],[128,236],[190,150],[262,300],[300,336],[-30,336]],.16);waterfall(g,150,210,120,26);washTrees(g,90,196,52,7,.3);pagoda(g,236,236,34);drips(g,120,330,8,40,.2)}
 if(!refOK('landC')&&refOK('bigCliffs')){const im=REFS.bigCliffs;const hh=316,ww=im.naturalWidth/im.naturalHeight*hh;refDraw(g,'bigCliffs',W-ww+18,GROUND-hh+12,hh,.6)}
 else{washPoly(g,[[1040,336],[1090,220],[1140,264],[1196,208],[1260,320],[1290,336],[1040,336]],.13);washTrees(g,1170,232,44,6,.26);drips(g,1140,330,6,34,.16)}
 if(!refOK('landC')&&refOK('pagodaHill')){refDraw(g,'pagodaHill',556,204,150,.32)}
 // mist band
 g.save();g.filter='blur(9px)';g.fillStyle='rgba(237,230,214,.85)';g.fillRect(-20,300,W+40,70);g.restore();
 // ground: ONE confident stroke (ma)
 g.save();g.filter='blur(7px)';g.fillStyle='rgba(26,23,20,.06)';g.fillRect(-20,GROUND+4,W+40,H-GROUND+24);g.restore();
 srand(3);
 const gpts=[];for(let gx=-24;gx<=W+24;gx+=52)gpts.push({x:gx,y:GROUND+5+(srnd()-.5)*3});
 drawBrush(g,gpts,15,'rgba(26,23,20,.9)',60);
 g.save();g.globalAlpha=.3;drawBrush(g,gpts.map(p2=>({x:p2.x+6,y:p2.y+9})),6,'rgba(26,23,20,.45)',40);g.restore();
 // platforms: short floating strokes, kasure at the tips
 for(const p of PLATS){
  srand(p.x);
  const pp=[];for(let gx=p.x-6;gx<=p.x+p.w+6;gx+=34)pp.push({x:gx,y:p.y+3+(srnd()-.5)*3});
  drawBrush(g,pp,12,'rgba(26,23,20,.85)',26);
  g.save();g.filter='blur(5px)';g.globalAlpha=.1;g.fillStyle='#1A1714';g.fillRect(p.x+10,p.y+14,p.w-16,8);g.restore();
 }
 // corner seal
 g.save();g.translate(W-40,H-38);g.rotate(-.06);g.fillStyle=RED;g.globalAlpha=.85;g.fillRect(-13,-13,26,26);g.fillStyle=PAPER;g.font='15px '+BRUSHF;g.textAlign='center';g.textBaseline='middle';g.fillText('落',0,1);g.restore();
}
buildScene();
// --- arena animada: capa de primer plano (suelo + plataformas) para dibujar sobre el video de fondo ---
const sceneFgC=document.createElement('canvas');sceneFgC.width=W;sceneFgC.height=H;
function plotPlat(c,p,py){
 srand(p.x);
 const pp=[];for(let gx=p.x-6;gx<=p.x+p.w+6;gx+=34)pp.push({x:gx,y:py+3+(srnd()-.5)*3});
 c.save();c.filter='blur(6px)';drawBrush(c,pp,22,'rgba(243,236,221,.6)',26);c.restore();
 c.save();c.filter='blur(5px)';c.globalAlpha=.2;c.fillStyle='#140f0c';c.fillRect(p.x+10,py+16,p.w-16,9);c.restore();
 drawBrush(c,pp,12,'rgba(18,15,12,.96)',26);
 c.save();c.globalAlpha=.55;drawBrush(c,pp.map(o=>({x:o.x,y:o.y-4})),3,'rgba(243,236,221,.7)',20);c.restore();
}
// Pre-renderiza el sprite de una plataforma UNA vez (el blur es caro por frame).
// Solo cambia su Y, así que basta con blitear el sprite cacheado en platY.
function platSprite(p){
 if(p._spr)return p._spr;
 const pad=44,H0=110,BASE=55,c=document.createElement('canvas');c.width=p.w+pad*2;c.height=H0;
 const g=c.getContext('2d');g.translate(pad-p.x,BASE-40);plotPlat(g,p,40);
 p._spr=c;return c;
}
function drawMovingPlats(){const pad=44,BASE=55;for(const p of PLATS){if(p.mv)ctx.drawImage(platSprite(p),p.x-pad,platY(p)-BASE);}}
function buildSceneFg(){
 sceneFgC.width=WORLD*2;sceneFgC.height=H*2;const g=sceneFgC.getContext('2d');g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,WORLD,H);
 // niebla baja para fundir el video con el suelo del juego
 if(!(ARENAS[curArena]&&ARENAS[curArena].void)){g.save();g.filter='blur(13px)';g.fillStyle=(ARENAS[curArena]&&ARENAS[curArena].id!=='valley')?'rgba(237,230,214,.14)':'rgba(237,230,214,.5)';g.fillRect(-20,GROUND-104,WORLD+40,128);g.restore();
 // suelo: un trazo firme
 g.save();g.filter='blur(7px)';g.fillStyle='rgba(26,23,20,.06)';g.fillRect(-20,GROUND+4,WORLD+40,H-GROUND+24);g.restore();
 srand(3);
 const gpts=[];for(let gx=-24;gx<=WORLD+24;gx+=52)gpts.push({x:gx,y:GROUND+5+(srnd()-.5)*3});
 drawBrush(g,gpts,15,'rgba(26,23,20,.9)',60);
 g.save();g.globalAlpha=.3;drawBrush(g,gpts.map(p2=>({x:p2.x+6,y:p2.y+9})),6,'rgba(26,23,20,.45)',40);g.restore();}
 for(const p of PLATS){if(p.mv)continue;plotPlat(g,p,p.y);}
 const _A=ARENAS[curArena]||{};
 if(_A.id==='volcano'){const gg=g.createLinearGradient(0,GROUND-170,0,H);gg.addColorStop(0,'rgba(150,40,20,0)');gg.addColorStop(1,'rgba(150,40,20,.15)');g.fillStyle=gg;g.fillRect(-20,GROUND-170,WORLD+40,H-GROUND+170);g.fillStyle='rgba(18,9,7,.10)';g.fillRect(-20,-4,WORLD+40,110);}
 else if(_A.id==='bamboo'){const gg=g.createLinearGradient(0,0,0,240);gg.addColorStop(0,'rgba(66,104,80,.10)');gg.addColorStop(1,'rgba(66,104,80,0)');g.fillStyle=gg;g.fillRect(-20,0,WORLD+40,240);}
}
buildSceneFg();
const arenaVid=document.createElement('video');arenaVid.src='art/arena-loop.mp4';arenaVid.muted=true;arenaVid.loop=true;arenaVid.playsInline=true;arenaVid.autoplay=true;arenaVid.preload='auto';arenaVid.addEventListener('canplay',()=>arenaVid.play().catch(()=>{}));
const arenaCache=cachedVideo(arenaVid);
function arenaReady(){return (arenaVid.readyState>=2&&arenaVid.videoWidth>0)||arenaCache.ready();}
function arenaBg(){const A=ARENAS[curArena];if(A.img){const im=arenaImgs[A.id];return(im&&im.complete&&im.naturalWidth>0)?im:null;}return arenaReady()?(arenaCache.ready()?arenaCache.canvas:arenaVid):null;}
let ambientP=[],ambientAcc=0,ambLast=0;
function stepAmbient(dt){const A=ARENAS[curArena];if(!A.ambient||A.ambient==='mist'){if(ambientP.length)ambientP.length=0;return;}
 ambientAcc-=dt;
 while(ambientAcc<=0){ambientAcc+=(A.ambient==='embers'?0.05:0.11);
  if(A.ambient==='leaves')ambientP.push({k:'leaf',x:R(0,WORLD),y:R(-20,H*0.3),vx:R(-8,-34),vy:R(18,42),rot:R(0,6.3),vr:R(-1.3,1.3),sw:R(0,6.3),life:R(6,10),t:0,sz:R(4.5,8.5)});
  else ambientP.push({k:'ember',x:R(0,WORLD),y:GROUND+R(-6,26),vx:R(-16,16),vy:R(-42,-74),life:R(1.3,2.6),t:0,sz:R(1.4,3.0)});}
 for(const q of ambientP){q.t+=dt;if(q.k==='leaf'){q.sw+=dt*2.2;q.x+=(q.vx+Math.sin(q.sw)*24)*dt;q.y+=q.vy*dt;q.rot+=q.vr*dt;}else{q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy-=7*dt;}}
 ambientP=ambientP.filter(q=>q.t<q.life&&q.y<H+30);
 if(ambientP.length>150)ambientP.splice(0,ambientP.length-150);}
let _emberSpr=null;
function emberSprite(){if(_emberSpr)return _emberSpr;const s=32,c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d');const gr=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);gr.addColorStop(0,'rgba(255,186,96,.95)');gr.addColorStop(1,'rgba(226,88,40,0)');g.fillStyle=gr;g.fillRect(0,0,s,s);_emberSpr=c;return c;}
function drawAmbient(){const A=ARENAS[curArena];if(!A.ambient||A.ambient==='mist'||SET.reduceMotion)return;const now=performance.now();const dt=ambLast?Math.min((now-ambLast)/1000,0.05):0.016;ambLast=now;stepAmbient(dt);
 for(const q of ambientP){const a=clamp(Math.min(q.t/.5,(q.life-q.t)/.8),0,1);
  if(q.k==='leaf'){ctx.save();ctx.globalAlpha=a*.42;ctx.translate(q.x,q.y);ctx.rotate(q.rot);ctx.fillStyle='rgba(86,120,94,1)';ctx.beginPath();ctx.ellipse(0,0,q.sz,q.sz*.4,0,0,7);ctx.fill();ctx.restore();}
  else{const R=q.sz*3.2;ctx.save();ctx.globalAlpha=a*.7;ctx.drawImage(emberSprite(),q.x-R,q.y-R,R*2,R*2);ctx.restore();}}}
// deposited ink layer
const inkC=document.createElement('canvas');inkC.width=WORLD;inkC.height=H;const ictx=inkC.getContext('2d');
const scarC=document.createElement('canvas');scarC.width=WORLD;scarC.height=H;const sctx=scarC.getContext('2d');
function scarScorch(x,y,r){for(let i=0;i<26;i++){const a=Math.random()*6.3,rr=r*(.4+Math.random()*.8);sctx.save();sctx.globalAlpha=.14+Math.random()*.2;sctx.fillStyle=Math.random()<.25?'#5a4632':'#2e2823';sctx.beginPath();sctx.arc(x+Math.cos(a)*rr,y+Math.sin(a)*rr*.45,1+Math.random()*2.6,0,7);sctx.fill();sctx.restore()}sctx.save();sctx.globalAlpha=.1;sctx.drawImage(daubInk,x-r,y-r*.5,r*2,r);sctx.restore()}
function scarWet(x,y,r){sctx.save();sctx.globalAlpha=.07;sctx.drawImage(daubInk,x-r,y-r,r*2,r*2);sctx.globalAlpha=.12;sctx.strokeStyle='rgba(26,23,20,.5)';sctx.lineWidth=1.5;sctx.beginPath();sctx.arc(x,y,r*.8,0,7);sctx.stroke();sctx.restore()}
function scarBolt(x){sctx.save();sctx.globalAlpha=.16;for(let i=0;i<3;i++){sctx.strokeStyle='rgba(26,23,20,.7)';sctx.lineWidth=2-i*.5;sctx.beginPath();sctx.moveTo(x+R(-4,4),GROUND-2);sctx.lineTo(x+R(-10,10),GROUND-R(20,54));sctx.stroke()}sctx.restore()}
function stampInk(a,b,btn){
 const v=dist(a.x,a.y,b.x,b.y);
 const daub=btn===2?daubWood:daubInk;
 const w=clamp(12-v*.15,1.6,12);
 const steps=Math.max(1,Math.ceil(v/4));
 for(let i=1;i<=steps;i++){
  if(v>26&&Math.random()<.35)continue;
  const px=a.x+(b.x-a.x)*i/steps+R(-.8,.8),py=a.y+(b.y-a.y)*i/steps+R(-.8,.8);
  ictx.drawImage(daub,px-w*1.6,py-w*1.6,w*3.2,w*3.2);
 }
 if(Math.random()<.12){const ang=Math.atan2(b.y-a.y,b.x-a.x)+(Math.random()<.5?1.7:-1.7);const dd=w*2+R(2,9);ictx.drawImage(daub,b.x+Math.cos(ang)*dd-2,b.y+Math.sin(ang)*dd-2,4,4)}
}

// ---------- $1 recognizer ----------
const SQ=250;
function centroidP(p){let x=0,y=0;for(const q of p){x+=q.x;y+=q.y}return{x:x/p.length,y:y/p.length}}
function rotP(p,a){const c=centroidP(p),co=Math.cos(a),si=Math.sin(a);return p.map(q=>({x:(q.x-c.x)*co-(q.y-c.y)*si+c.x,y:(q.x-c.x)*si+(q.y-c.y)*co+c.y}))}
function indAngle(p){const c=centroidP(p);return Math.atan2(c.y-p[0].y,c.x-p[0].x)}
function scaleP(p){let mx=1e9,my=1e9,Mx=-1e9,My=-1e9;p.forEach(q=>{mx=Math.min(mx,q.x);my=Math.min(my,q.y);Mx=Math.max(Mx,q.x);My=Math.max(My,q.y)});const w=(Mx-mx)||1,h=(My-my)||1;return p.map(q=>({x:(q.x-mx)/w*SQ,y:(q.y-my)/h*SQ}))}
function transP(p){const c=centroidP(p);return p.map(q=>({x:q.x-c.x,y:q.y-c.y}))}
function norm1(raw){let p=resample(raw,64);if(!p)return null;p=rotP(p,-indAngle(p));p=scaleP(p);return transP(p)}
function pathD(a,b){let d=0;for(let i=0;i<a.length;i++)d+=Math.hypot(a[i].x-b[i].x,a[i].y-b[i].y);return d/a.length}
function bestAngleD(p,t){const PHI=.5*(-1+Math.sqrt(5));let a=-Math.PI/4,b=Math.PI/4;let x1=PHI*a+(1-PHI)*b,f1=pathD(rotP(p,x1),t),x2=(1-PHI)*a+PHI*b,f2=pathD(rotP(p,x2),t);while(Math.abs(b-a)>.04){if(f1<f2){b=x2;x2=x1;f2=f1;x1=PHI*a+(1-PHI)*b;f1=pathD(rotP(p,x1),t)}else{a=x1;x1=x2;f1=f2;x2=(1-PHI)*a+PHI*b;f2=pathD(rotP(p,x2),t)}}return Math.min(f1,f2)}
const TPL=[];
function addTpl(name,pts){const n=norm1(pts);if(n)TPL.push({name,pts:n})}
function genCircle(cw){const a=[];for(let i=0;i<=48;i++){const t=-Math.PI/2+(cw?1:-1)*i/48*2*Math.PI;a.push({x:Math.cos(t)*100,y:Math.sin(t)*100})}return a}
function genSpiral(cw){const a=[];for(let i=0;i<=64;i++){const t=(cw?1:-1)*i/64*2*Math.PI*2.6;const r=15+85*i/64;a.push({x:Math.cos(t)*r,y:Math.sin(t)*r})}return a}
function genTri(cw){const P=[[0,-100],[95,70],[-95,70],[0,-100]];const V=cw?P:P.slice().reverse();const a=[];for(let s=0;s<3;s++){const A=V[s],B=V[s+1];for(let i=0;i<16;i++)a.push({x:A[0]+(B[0]-A[0])*i/16,y:A[1]+(B[1]-A[1])*i/16})}return a}
function genZig(n,flip){const a=[];for(let s=0;s<n;s++){const x0=s*(200/n)-100,x1=(s+1)*(200/n)-100,y0=s%2?60:-60,y1=s%2?-60:60;for(let i=0;i<10;i++)a.push({x:(x0+(x1-x0)*i/10)*(flip?-1:1),y:y0+(y1-y0)*i/10})}return a}
addTpl('shield',genCircle(true));addTpl('shield',genCircle(false));
addTpl('water',genSpiral(true));addTpl('water',genSpiral(false));
addTpl('pillar',genTri(true));addTpl('pillar',genTri(false));
addTpl('fire',genZig(4,false));addTpl('fire',genZig(4,true));addTpl('fire',genZig(3,false));addTpl('fire',genZig(3,true));
// --- reconocedor por caracteristicas discriminativas (curvatura neta/vueltas, esquinas, oscilacion perp, cierre) ---
function smoothP(P,w){const n=P.length,h=(w-1)>>1,out=[];for(let i=0;i<n;i++){let sx=0,sy=0,c=0;for(let j=-h;j<=h;j++){const k=i+j;if(k>=0&&k<n){sx+=P[k].x;sy+=P[k].y;c++}}out.push({x:sx/c,y:sy/c})}return out}
function gfeats(raw){
 const P=resample(raw,48);if(!P)return null;const S=smoothP(P,5);
 const st=3,th=[];for(let i=st;i<S.length;i++)th.push(Math.atan2(S[i].y-S[i-st].y,S[i].x-S[i-st].x));
 let net=0,abs=0;const dth=[];
 for(let i=1;i<th.length;i++){let d=th[i]-th[i-1];while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;dth.push(d);net+=d;abs+=Math.abs(d)}
 let corners=0,inC=false;for(const d of dth){if(Math.abs(d)>0.45){if(!inC){corners++;inC=true}}else inC=false}
 let minx=1e9,miny=1e9,maxx=-1e9,maxy=-1e9;P.forEach(q=>{minx=Math.min(minx,q.x);miny=Math.min(miny,q.y);maxx=Math.max(maxx,q.x);maxy=Math.max(maxy,q.y)});
 const cx=(minx+maxx)/2,cy=(miny+maxy)/2;
 let path=0;for(let i=1;i<S.length;i++)path+=dist(S[i-1].x,S[i-1].y,S[i].x,S[i].y);
 const c0=S[0],c1=S[S.length-1],chx=c1.x-c0.x,chy=c1.y-c0.y,chL=Math.hypot(chx,chy)||1,ux=chx/chL,uy=chy/chL,vx=-uy,vy=ux;
 let pmin=1e9,pmax=-1e9,amin=1e9,amax=-1e9;const per=[];
 for(const q of S){const a=(q.x-c0.x)*ux+(q.y-c0.y)*uy,pp=(q.x-c0.x)*vx+(q.y-c0.y)*vy;per.push(pp);if(pp<pmin)pmin=pp;if(pp>pmax)pmax=pp;if(a<amin)amin=a;if(a>amax)amax=a}
 const perpSpan=pmax-pmin,alongSpan=(amax-amin)||1;
 let osc=0,ext=per[0],dir=0;const amp=Math.max(perpSpan*0.42,8);
 for(let i=1;i<per.length;i++){const v=per[i];if(dir>=0){if(v>=ext)ext=v;else if(ext-v>amp){osc++;dir=-1;ext=v}}else{if(v<=ext)ext=v;else if(v-ext>amp){osc++;dir=1;ext=v}}}
 return{net,abs,corners,osc,perpRatio:perpSpan/alongSpan,straight:chL/path,closure:dist(c0.x,c0.y,c1.x,c1.y)/(Math.hypot(maxx-minx,maxy-miny)||1),cx,cy,dir:Math.atan2(chy,chx),vertical:Math.abs(chy)>=1.3*Math.abs(chx)};
}
function gtypeScore(cand,name){let best=1e9;for(const tt of TPL)if(tt.name===name){const d=bestAngleD(cand,tt.pts);if(d<best)best=d}if(best===1e9)return .72;return clamp(1-best/(0.5*Math.sqrt(2*SQ*SQ)),0,1)}
function classify(raw){
 if(raw.length<3)return null;
 let tot=0;for(let i=1;i<raw.length;i++)tot+=dist(raw[i-1].x,raw[i-1].y,raw[i].x,raw[i].y);
 if(tot<60)return null;
 const f=gfeats(raw);if(!f)return null;
 const loops=Math.abs(f.net)/(Math.PI*2);let type;
 if(loops>=1.25)type='water';
 else if(loops>=0.62)type=(f.corners>=2&&f.corners<=4&&f.closure<0.65)?'pillar':'shield';
 else if(f.osc>=2&&f.perpRatio>0.26)type='fire';
 else if(loops>=0.45&&f.perpRatio<0.55)type='shield';
 else type=f.vertical?'bolt':'wind';
 let score;
 if(type==='wind'||type==='bolt')score=clamp((f.straight-0.62)/0.34,0,1);  // recta más exigente
 else{const c=norm1(raw);score=c?gtypeScore(c,type):.72}
 if(score<(0.42-((netActive()?1.0:SET.tolerance)-1)*0.24))return null;  // online: tolerancia fija 1.0 para ambos (igualdad); local: ajuste personal
 if(type==='bolt')return{type:'bolt',x:f.cx,cy:f.cy,score};
 if(type==='wind')return{type:'wind',dir:f.dir,score};
 if(type==='water')return{type:'water',cx:f.cx,cy:f.cy,score};
 if(type==='pillar')return{type:'pillar',x:f.cx,cy:f.cy,score};
 if(type==='shield')return{type:'shield',score};
 return{type:'fire',dir:f.dir,score};
}

// ---------- game state ----------
let scene='menu',MODE='duel';
// ---------- ajustes / accesibilidad (Fase 3) ----------
const SET={tut1:false,lang:'en',reduceFlashes:false,reduceMotion:false,volume:0.5,tolerance:1.0,shake:true,highContrast:false,cbMode:'none',gestureHints:true,aiDiff:'normal',arena:'random'};
let LANG='es';
const TR={
 ht_sub:{es:'aprende a jugar de un vistazo',en:'learn to play at a glance'},kc_lclick:{es:'CLIC IZQ',en:'LEFT-CLICK'},kc_rclick:{es:'CLIC DER',en:'RIGHT-CLICK'},tut_f_wind:{es:'Traza una LÍNEA',en:'Draw a LINE'},tut_f_fire:{es:'Traza un ZIGZAG',en:'Draw a ZIGZAG'},tut_f_water:{es:'Traza una ESPIRAL',en:'Draw a SPIRAL'},tut_f_bolt:{es:'Traza una VERTICAL',en:'Draw a VERTICAL'},tut_f_pillar:{es:'Traza un TRIÁNGULO',en:'Draw a TRIANGLE'},tut_f_shield:{es:'Traza un CÍRCULO',en:'Draw a CIRCLE'},tut_tech:{es:'Mantén CLIC IZQUIERDO y arrastra: técnica',en:'Hold LEFT-CLICK and drag: a technique'},tut_wrong:{es:'casi · copia el trazo del papel',en:'close · copy the stroke shown'},tut_skip:{es:'ENTER saltar',en:'ENTER skip'},kc_lhold:{es:'MANTÉN CLIC IZQ',en:'HOLD L-CLICK'},tut_move:{es:'Muévete con A y D',en:'Move with A and D'},tut_jump:{es:'Salta con ESPACIO',en:'Jump with SPACE'},tut_dash:{es:'Doble toque A o D para esquivar',en:'Double-tap A or D to dash'},tut_strike:{es:'Acércate y golpea el poste',en:'Approach and strike the post'},tut_cast:{es:'Mantén clic derecho y traza una línea',en:'Hold right-click and draw a line'},tut_parry:{es:'Pulsa E para defender',en:'Press E to guard'},tut_done_t:{es:'ENTRENAMIENTO COMPLETO',en:'TRAINING COMPLETE'},tut_done_d:{es:'Ya dominas lo básico. ¡A luchar!',en:'You have the basics. Time to fight!'},tut_exit:{es:'ESC salir · ENTER duelo',en:'ESC exit · ENTER duel'},g_obj_t:{es:'El objetivo',en:'The goal'},g_obj_d:{es:'Agota la tinta (la vida) de tu rival. Gana 2 de 3 rondas.',en:'Drain your rival ink (health). Win 2 of 3 rounds.'},g_controls:{es:'CONTROLES',en:'CONTROLS'},g_casth:{es:'DIBUJAR = CONJURAR',en:'DRAW TO CAST'},g_gestures:{es:'LOS SEIS TRAZOS',en:'THE SIX STROKES'},g_masters:{es:'LOS CUATRO MAESTROS',en:'THE FOUR MASTERS'},g_strike:{es:'Golpe cuerpo a cuerpo',en:'Melee strike'},g_tech:{es:'Manten y arrastra: tecnica',en:'Hold and drag: a technique'},g_draw:{es:'Manten y dibuja: hechizo',en:'Hold and draw: a spell'},g_move:{es:'Moverse',en:'Move'},g_jump:{es:'Saltar',en:'Jump'},g_dash:{es:'Dash (doble toque)',en:'Dash (double tap)'},g_drop:{es:'Bajar de plataforma',en:'Drop through'},g_parry:{es:'Parry al recibir',en:'Parry an incoming hit'},kc_dbl:{es:'A/D ×2',en:'A/D ×2'},g_step1:{es:'Manten el CLIC DERECHO',en:'Hold RIGHT-CLICK'},g_step2:{es:'Traza una de las seis formas',en:'Trace one of the six shapes'},g_step3:{es:'El hechizo sale hacia el rival',en:'The spell flies at your rival'},g_sh_line:{es:'linea',en:'line'},g_sh_zig:{es:'zigzag',en:'zigzag'},g_sh_spi:{es:'espiral',en:'spiral'},g_sh_ver:{es:'vertical',en:'vertical'},g_sh_tri:{es:'triangulo',en:'triangle'},g_sh_cir:{es:'circulo',en:'circle'},nm_wind:{es:'TAJO DE VIENTO',en:'WIND SLASH'},nm_fire:{es:'BOLA DE FUEGO',en:'FIREBALL'},nm_water:{es:'CHORRO DE AGUA',en:'WATER JET'},nm_bolt:{es:'RAYO CELESTE',en:'SKY BOLT'},nm_pillar:{es:'PILAR DE TIERRA',en:'EARTH PILLAR'},nm_shield:{es:'VELO ESCUDO',en:'VEIL SHIELD'},ef_wind:{es:'corte que empuja',en:'slash that pushes'},ef_fire:{es:'proyectil que quema',en:'bolt that burns'},ef_water:{es:'chorro que apaga fuego',en:'jet that douses fire'},ef_bolt:{es:'rayo donde lo trazas',en:'strike where you draw'},ef_pillar:{es:'se alza y lanza',en:'rises and launches'},ef_shield:{es:'velo que bloquea un golpe',en:'veil blocks one hit'},tr_fire:{es:'Quema · dash de fuego',en:'Burn · fire dash'},tr_water:{es:'Ralentiza · clon senuelo',en:'Slow · decoy clone'},tr_wind:{es:'Plataformas · doble salto · rafaga',en:'Platforms · double jump · updraft'},tr_earth:{es:'Armadura · terremoto · pisoton',en:'Armor · quake · slam'},
 subtitle:{es:'UN DUELO DE TINTA',en:'A DUEL OF INK'},
 m_duel:{es:'DUELO',en:'DUEL'},m_practice:{es:'PRÁCTICA',en:'PRACTICE'},m_forms:{es:'FORMAS',en:'FORMS'},m_howto:{es:'CÓMO JUGAR',en:'HOW TO PLAY'},m_settings:{es:'AJUSTES',en:'SETTINGS'},
 ht_back:{es:'clic para volver',en:'click to go back'},
 ht_cast:{es:'Mantén CLIC DERECHO y arrastra para dibujar un hechizo',en:'Hold RIGHT-CLICK and drag to draw a spell'},
 ht_cast_d:{es:'Se dirige solo al rival · las 6 formas están en 型 FORMAS',en:'It auto-aims at your rival · the 6 forms live in 型 FORMS'},
 ht_strike:{es:'CLIC IZQUIERDO = golpe cuerpo a cuerpo',en:'LEFT-CLICK = melee strike'},
 ht_strike_d:{es:'Mantén S y golpea para una estocada hacia abajo',en:'Hold S and strike for a downward thrust'},
 ht_dash:{es:'Doble A/D o Shift = dash con i-frames',en:'Double A/D or Shift = dash with brief i-frames'},
 ht_dash_d:{es:'1 dash aéreo · el viento tiene 2 y doble salto',en:'1 air dash · wind gets 2 and a double jump'},
 ht_parry:{es:'E = parry · bloquea justo a tiempo',en:'E = parry · block with the right timing'},
 ht_parry_d:{es:'Aturde al rival y recupera tinta',en:'Staggers your rival and restores ink'},
 ht_wood:{es:'Arrastra con CLIC IZQ = pincel de terreno de tu elemento',en:'Hold LEFT-CLICK and drag = your element’s terrain brush'},
 ht_wood_d:{es:'viento: plataformas · fuego: embestida · agua: corriente · tierra: muros · gasta mucha tinta',en:'wind: platforms · fire: flame dash · water: current · earth: walls · costs lots of ink'},
 ht_move:{es:'A/D moverse · Espacio saltar · S bajar',en:'A/D move · Space jump · S drop'},
 ht_basic:{es:'Ataque básico',en:'Basic attack'},ht_basic_d:{es:'Q (o 射 en móvil): golpe elemental rápido y barato, apuntado al rival',en:'Q (or 射 on mobile): quick, cheap elemental hit aimed at the foe'},
 ht_move_d:{es:'S en el aire = caída rápida · en móvil usa los botones',en:'S in the air = fast-fall · on mobile use the buttons'},
 ht_win:{es:'Baja la vida del rival para ganar la ronda',en:'Drain your rival’s health to win the round'},
 ht_win_d:{es:'Cuando se acaba el tiempo llega la muerte súbita',en:'When time runs out, sudden death begins'},
 ht_tip:{es:'Consejo: si fallas las formas, sube la Tolerancia de trazo en 調整',en:'Tip: if forms miss, raise Stroke tolerance in 調整'},
 rotate_title:{es:'Gira el dispositivo',en:'Rotate your device'},
 rotate_sub:{es:'Este duelo se juega en horizontal',en:'This duel is played in landscape'},
 sel_gloss:{es:'ELIGE PERSONAJE',en:'CHOOSE FIGHTER'},
 sel_hint:{es:'toca un personaje para combatir · Esc para volver',en:'tap a fighter to begin · Esc to go back'},
sel_hint_t:{es:'toca un maestro para combatir',en:'tap a master to begin'},
sel_practice_t:{es:'PRÁCTICA · sin reloj, tinta infinita',en:'PRACTICE · no timer, endless ink'},
win_keys_t:{es:'firma con el dedo · toca un botón para seguir',en:'sign with your finger · tap a button to continue'},
pause_keys_t:{es:'toca CONTINUAR para seguir',en:'tap RESUME to continue'},
 sel_practice:{es:'PRÁCTICA · pulsa C en combate para cambiar de personaje',en:'PRACTICE · press C in battle to switch fighter'},
 sel_soon:{es:'kit por elemento y ulti · en construcción',en:'element kit and ultimate · work in progress'},
 el_fire:{es:'FUEGO',en:'FIRE'},el_water:{es:'AGUA',en:'WATER'},el_wind:{es:'VIENTO',en:'WIND'},el_earth:{es:'TIERRA',en:'EARTH'},
 you:{es:'TÚ',en:'YOU'},cpu:{es:'CPU',en:'CPU'},dummy:{es:'MANIQUÍ',en:'DUMMY'},round:{es:'RONDA',en:'ROUND'},
 six_forms:{es:'LAS SEIS FORMAS',en:'THE SIX FORMS'},
 forms_hint:{es:'pasa el ratón por encima y la tinta dibuja el gesto · clic para volver',en:'hover a card and the ink draws the gesture · click to go back'},forms_hint_t:{es:'toca una carta y la tinta dibuja el gesto',en:'tap a card and the ink draws the gesture'},vs_skip_t:{es:'Toca para omitir',en:'Tap to skip'},ht_cast_t:{es:'Dibuja en la pantalla con el dedo (modo 墨) = hechizo',en:'Draw on screen with your finger (墨 mode) = spell'},pad_move:{es:'mover',en:'move'},pad_actions:{es:'acciones',en:'actions'},pad_jump:{es:'salto',en:'jump'},pad_drop:{es:'bajar',en:'drop'},pad_melee:{es:'golpe',en:'strike'},pad_brush:{es:'pincel',en:'brush'},pad_ink:{es:'tinta',en:'ink'},pad_dash:{es:'dash',en:'dash'},pad_parry:{es:'parry',en:'parry'},pad_basic:{es:'tiro',en:'shot'},pad_exit:{es:'salir',en:'exit'},pad_exit2:{es:'¿seguro?',en:'sure?'},
 ctrl:{es:'clic izq = golpe · clic dcho = hechizo · S+izq = estocada · doble A/D = dash · E = parry',en:'left = strike · right = spell · S+left = thrust · double A/D = dash · E = parry'},
 name_wind:{es:'TAJO DE VIENTO',en:'WIND SLASH'},name_fire:{es:'BOLA DE FUEGO',en:'FIREBALL'},name_water:{es:'CHORRO DE AGUA',en:'WATER JET'},name_bolt:{es:'RAYO CELESTE',en:'SKY BOLT'},name_pillar:{es:'PILAR DE TIERRA',en:'EARTH PILLAR'},name_shield:{es:'ESCUDO VELO',en:'VEIL SHIELD'},
 name_bfire:{es:'AGUJA ÍGNEA',en:'SEARING DART'},name_bwater:{es:'ABANICO DE AGUA',en:'WATER FAN'},name_bwind:{es:'PALMA DE RÁFAGA',en:'GALE PALM'},name_earthwall:{es:'ONDA SÍSMICA',en:'STONE SURGE'},
 elem_wind:{es:'VIENTO',en:'WIND'},elem_fire:{es:'FUEGO',en:'FIRE'},elem_water:{es:'AGUA',en:'WATER'},elem_bolt:{es:'RAYO',en:'BOLT'},elem_pillar:{es:'PILAR',en:'PILLAR'},elem_shield:{es:'ESCUDO',en:'SHIELD'},
 gest_line:{es:'línea',en:'line'},gest_zigzag:{es:'zigzag',en:'zigzag'},gest_spiral:{es:'espiral',en:'spiral'},gest_vertical:{es:'vertical',en:'vertical'},gest_triangle:{es:'triángulo',en:'triangle'},gest_circle:{es:'círculo',en:'circle'},
 desc_wind:{es:'tajo que empuja',en:'slash that pushes'},desc_fire:{es:'proyectil ardiente · prende la madera',en:'burning bolt · ignites wood'},desc_water:{es:'chorro · apaga el fuego',en:'jet · douses fire'},desc_bolt:{es:'cae donde lo dibujas',en:'sky strike where drawn'},desc_pillar:{es:'la tierra sube · impulsa',en:'earth rises · launches'},desc_shield:{es:'velo que bloquea un golpe',en:'veil blocks one hit'},
 set_gloss:{es:'AJUSTES',en:'SETTINGS'},set_hint:{es:'toca una fila para cambiar · se guarda solo',en:'tap a row to change · saves automatically'},
 set_lang:{es:'Idioma',en:'Language'},set_lang_h:{es:'Idioma de la interfaz',en:'Interface language'},
 set_flash:{es:'Reducir destellos',en:'Reduce flashes'},set_flash_h:{es:'Quita la inversión del rayo y atenúa los fogonazos',en:'Removes the bolt inversion and dims flashes'},
 set_motion:{es:'Reducir movimiento',en:'Reduce motion'},set_motion_h:{es:'Sin sacudida ni zoom de cámara',en:'No camera shake or zoom'},
 set_vol:{es:'Volumen',en:'Volume'},set_vol_h:{es:'Volumen general',en:'Master volume'},
 set_tol:{es:'Tolerancia de trazo',en:'Stroke tolerance'},set_tol_h:{es:'Cuánto perdona el reconocedor',en:'How forgiving recognition is'},
 tol_strict:{es:'Estricto',en:'Strict'},tol_normal:{es:'Normal',en:'Normal'},tol_lenient:{es:'Tolerante',en:'Lenient'},
 set_hints:{es:'Leyenda de combate',en:'Combat legend'},set_hints_h:{es:'Muestra la leyenda de formas abajo',en:'Shows the form legend at the bottom'},
 set_shake:{es:'Sacudida de cámara',en:'Camera shake'},set_shake_h:{es:'Vibración al golpear',en:'Screen shake on hits'},
 set_hc:{es:'Alto contraste',en:'High contrast'},set_hc_h:{es:'Atenúa el fondo para que resalte la acción',en:'Mutes the background so the action pops'},
 set_cb:{es:'Daltonismo',en:'Colorblind'},set_cb_h:{es:'Recolorea los indicadores de elemento',en:'Recolors the element indicators'},
 set_aidiff:{es:'Dificultad de la IA',en:'AI difficulty'},set_aidiff_h:{es:'Rival de práctica y duelo',en:'Practice and duel opponent'},ai_easy:{es:'Fácil',en:'Easy'},ai_normal:{es:'Normal',en:'Normal'},ai_hard:{es:'Difícil',en:'Hard'},sub_ringout:{es:'¡fuera del borde!',en:'ring out!'},ar_sky:{es:'Islas flotantes',en:'Floating isles'},sel_stage:{es:'ARENA',en:'STAGE'},vs_rounds:{es:'Rondas',en:'Rounds'},win_defeat:{es:'La victoria fue de tu rival',en:'Your rival claimed victory'},win_keys_lose:{es:'Intro revancha · Esc menú',en:'Enter rematch · Esc menu'},vs_dmg:{es:'Daño',en:'Damage'},vs_hits:{es:'Golpes',en:'Hits'},vs_time:{es:'Tiempo',en:'Time'},set_arena:{es:'Arena',en:'Stage'},set_arena_h:{es:'Escenario del combate',en:'Battle stage'},ar_random:{es:'Aleatoria',en:'Random'},ar_valley:{es:'Valle brumoso',en:'Misty valley'},ar_bamboo:{es:'Bosque de bambú',en:'Bamboo grove'},ar_volcano:{es:'Cumbre volcánica',en:'Volcanic peak'},cb_none:{es:'Ninguno',en:'None'},cb_protan:{es:'Protanopia',en:'Protanopia'},cb_deuteran:{es:'Deuteranopia',en:'Deuteranopia'},cb_tritan:{es:'Tritanopia',en:'Tritanopia'},
 cr_gloss:{es:'CRÉDITOS',en:'CREDITS'},cr_back:{es:'clic para volver',en:'click to go back'},cr_sub:{es:'Las personas y el trabajo libre tras el duelo',en:'The people and open work behind the duel'},cr_thanks:{es:'Gracias a los artistas de código abierto',en:'Thanks to the open source artists'},cr_made:{es:'Creado por',en:'Made by'},
 cr_dev:{es:'Diseño y desarrollo',en:'Design & development'},cr_chars:{es:'Personajes',en:'Characters'},cr_fx:{es:'Efectos',en:'Effects'},cr_bg:{es:'Fondos',en:'Backgrounds'},cr_font:{es:'Tipografías',en:'Typefaces'},
 cr_lic:{es:'Gracias a los artistas de código abierto · haz clic en un crédito para abrir su página',en:'Thanks to the open source artists · click a credit to open their page'},
 yes:{es:'SÍ',en:'YES'},no:{es:'NO',en:'NO'},back:{es:'volver',en:'back'},
 win_sign:{es:'Firma la obra: dibuja sobre el papel.',en:'Sign the work: draw on the paper.'},win_sign_here:{es:'firma aquí',en:'sign here'},win_rival_signs:{es:'El ganador firma la obra',en:'The winner signs the work'},win_await_sign:{es:'esperando la firma…',en:'awaiting the signature…'},win_keys:{es:'Enter revancha · Esc menú · Retroceso borra la firma',en:'Enter rematch · Esc menu · Backspace clears signature'},win_rematch:{es:'revancha',en:'rematch'},win_menu:{es:'menú',en:'menu'},pause_gloss:{es:'EN PAUSA',en:'PAUSED'},pause_keys:{es:'Esc continuar',en:'Esc resume'},pause_resume:{es:'Continuar',en:'Resume'},pause_restart:{es:'Reiniciar',en:'Restart'},pause_menu:{es:'Menú',en:'Menu'},vs_gloss:{es:'que el mejor trazo decida',en:'let the truer stroke decide'},vs_prepare:{es:'PREPÁRATE',en:'PREPARE'},vs_skip:{es:'Omitir · Esc volver',en:'Skip · Esc back'},win_select:{es:'elegir',en:'change'},m_online:{es:'ONLINE',en:'ONLINE'},net_title:{es:'DUELO ONLINE POR ENLACE',en:'ONLINE DUEL BY LINK'},net_making:{es:'Creando sala…',en:'Creating room…'},net_wait:{es:'Comparte el enlace con tu rival',en:'Share the link with your rival'},net_conn:{es:'Conectando con la sala…',en:'Connecting to the room…'},net_go:{es:'¡Rival conectado!',en:'Rival connected!'},net_copy:{es:'COPIAR ENLACE',en:'COPY LINK'},net_copied:{es:'Enlace copiado',en:'Link copied'},net_share:{es:'Comparte el enlace. Cuando tu rival aparezca, pulsa empezar',en:'Share the link. When your rival appears, press start'},net_your_name:{es:'Tu nombre',en:'Your name'},net_anon:{es:'Jugador',en:'Player'},net_room:{es:'SALA',en:'ROOM'},net_start:{es:'EMPEZAR',en:'START'},net_waiting_join:{es:'Esperando a que se una tu rival',en:'Waiting for your rival to join'},net_sel_pick:{es:'elige tu luchador · tu rival elige a la vez',en:'choose your fighter · your rival is choosing too'},net_sel_wait:{es:'esperando a que tu rival elija…',en:'waiting for your rival to choose…'},net_sel_ready:{es:'los dos listos · empieza el duelo',en:'both ready · the duel begins'},net_you:{es:'TÚ',en:'YOU'},ht_moveall:{es:'A/D moverse · Espacio saltar · Shift o doble A/D = dash',en:'A/D move · Space jump · Shift or double-tap A/D to dash'},ht_moveall_d:{es:'S = bajar / caída rápida · el dash tiene i-frames y CORTA la recuperación de tus ataques · el viento tiene 2 dashes aéreos y doble salto',en:'S = drop / fast-fall · dash has i-frames and CANCELS your attack recovery · wind gets 2 air dashes and a double jump'},ht_flow:{es:'Varía tus ataques para llenar el 勢 Fluir',en:'Vary your attacks to fill 勢 Flow'},ht_flow_d:{es:'Al máximo golpeas más fuerte, te recuperas antes y ganas tinta más rápido durante unos segundos',en:'At full Flow you briefly hit harder, recover faster and regain ink quicker'},ht_flow_in:{es:'sin botón · solo encadena distinto',en:'no button · just keep it varied'},net_picked:{es:'tu rival ya ha elegido',en:'your rival has chosen'},net_err:{es:'Error de conexión · reintenta',en:'Connection error · retry'},net_reconn:{es:'Reconectando…',en:'Reconnecting…'},net_lost:{es:'Conexión perdida',en:'Connection lost'},net_rival:{es:'RIVAL',en:'RIVAL'},net_retry:{es:'REINTENTAR',en:'RETRY'},net_role_host:{es:'ERES EL ANFITRIÓN',en:'YOU ARE THE HOST'},net_role_guest:{es:'TE UNES COMO RETADOR',en:'YOU JOIN AS CHALLENGER'},net_pause_note:{es:'el duelo continúa mientras pausas',en:'the duel continues while you pause'},net_peer_paused:{es:'tu rival está en pausa · el duelo continúa',en:'your rival is pausing · the duel continues'},net_wait_host:{es:'esperando al anfitrión…',en:'waiting for the host…'},
net_rival_left:{es:'Tu rival ha salido de la sala',en:'Your rival left the room'},
net_joining:{es:'Buscando al anfitrión…',en:'Looking for the host…'},
net_empty:{es:'No hay nadie en esta sala',en:'Nobody is in this room'},
net_empty_h:{es:'El enlace puede ser antiguo, o el anfitrión cerró la partida. Pídele uno nuevo.',
             en:'The link may be old, or the host closed the game. Ask for a new one.'},
net_full:{es:'La sala ya está completa',en:'That room is already full'},
net_ver:{es:'Versiones distintas · recarga la página para actualizar',en:'Different versions · reload the page to update'},
mn_duel_d:{es:'Combate contra la máquina',en:'Fight the computer'},
mn_online_d:{es:'Juega con un amigo por enlace',en:'Play a friend by link'},
mn_practice_d:{es:'Entrenamiento libre, sin reloj',en:'Free training, no timer'},
mn_howto_d:{es:'Controles, gestos y maestros',en:'Controls, gestures and masters'},
mn_settings_d:{es:'Idioma, sonido y accesibilidad',en:'Language, sound and accessibility'},
mn_tagline:{es:'UN DUELO DE TINTA',en:'A DUEL OF INK'},
fs_on:{es:'Pantalla completa',en:'Fullscreen'},fs_off:{es:'Salir de pantalla completa',en:'Exit fullscreen'},
rotate_fs:{es:'PANTALLA COMPLETA',en:'GO FULLSCREEN'},
net_rival_change:{es:'Tu rival quiere cambiar de luchador',en:'Your rival wants to change fighter'},
net_change_sent:{es:'Volviendo a la selección…',en:'Back to selection…'},
net_arena_set:{es:'Tu rival ha cambiado la arena',en:'Your rival changed the stage'},
net_stay:{es:'sigues conectado con tu rival',en:'still connected to your rival'},
win_change:{es:'CAMBIAR',en:'CHANGE'},win_leave:{es:'SALIR',en:'LEAVE'},
scn_menu:{es:'Menú principal',en:'Main menu'},scn_select:{es:'Elige luchador',en:'Choose your fighter'},scn_versus:{es:'Presentación del duelo',en:'Duel presentation'},scn_fight:{es:'Combate',en:'Fight'},scn_victory:{es:'Fin del duelo',en:'Duel over'},scn_lobby:{es:'Sala online',en:'Online room'},scn_forms:{es:'Galería de formas',en:'Forms gallery'},scn_howto:{es:'Cómo jugar',en:'How to play'},scn_credits:{es:'Créditos',en:'Credits'},scn_settings:{es:'Ajustes',en:'Settings'},ht_draw:{es:'DIBUJA UN HECHIZO',en:'DRAW A SPELL'},set_sec_display:{es:'PANTALLA',en:'DISPLAY'},set_sec_audio:{es:'SONIDO',en:'AUDIO'},set_sec_access:{es:'ACCESIBILIDAD',en:'ACCESSIBILITY'},set_sec_game:{es:'JUEGO',en:'GAMEPLAY'},win_you:{es:'HAS GANADO',en:'YOU WIN'},win_rival2:{es:'GANA EL RIVAL',en:'RIVAL WINS'},win_wins_fmt:{es:'GANA %N',en:'%N WINS'},sub_round:{es:'%N SE LLEVA EL ASALTO %R',en:'%N TAKES ROUND %R'},sub_norec:{es:'trazo no reconocido',en:'stroke not recognized'},gname_wind:{es:'GOLPE VELOZ',en:'SWIFT STRIKE'},gname_water:{es:'TÉCNICA DE ESCUELA',en:'SCHOOL ART'},gname_bolt:{es:'CAÍDA DEL CIELO',en:'SKY ART'},gname_pillar:{es:'ALZAMIENTO',en:'RISING ART'},gname_fire:{es:'PROYECTIL PESADO',en:'HEAVY BOLT'},gdesc_per:{es:'una técnica por escuela',en:'one art per school'},tut1:{es:'Mantén el BOTÓN DERECHO y dibuja una LÍNEA',en:'Hold RIGHT-CLICK and draw a LINE'},tut1_t:{es:'Dibuja una LÍNEA en la pantalla',en:'Draw a LINE on the screen'},tut2:{es:'Ahora una ESPIRAL',en:'Now a SPIRAL'},tut2_t:{es:'Ahora una ESPIRAL',en:'Now a SPIRAL'},tut3:{es:'CLIC IZQUIERDO corto = golpe cuerpo a cuerpo. ¡Golpéale!',en:'Short LEFT-CLICK = melee strike. Land a hit!'},tut3_t:{es:'Toca 打 para golpear',en:'Tap 打 to strike'},pause_select:{es:'Cambiar luchador',en:'Change fighter'},sub_mode2_wind:{es:'tablones \u00b7 un uso',en:'planks \u00b7 one use'},sub_mode2_fire:{es:'estela de fuego',en:'fire dash'},sub_mode2_water:{es:'corriente',en:'current'},sub_mode2_earth:{es:'muros y rampas',en:'walls & ramps'},mode2_cd:{es:'aún cargando',en:'still charging'},mode2_far:{es:'traza más largo',en:'draw a longer path'},ult_charging:{es:'ulti cargando',en:'ultimate charging'},ult_ready:{es:'ULTI · R',en:'ULT · R'},ult_wind:{es:'CORTE CELESTE',en:'SKY COURT'},ult_fire:{es:'EMBESTIDA ÍGNEA',en:'INFERNO RUSH'},ult_water:{es:'GRAN MAREA',en:'TIDAL SURGE'},ult_earth:{es:'BALUARTE',en:'BASTION'},sub_mode2_ground:{es:'traza cerca del suelo',en:'draw near the ground'},vs_loading:{es:'Cargando combate',en:'Preparing battle'},
 school_genkai:{es:'Escuela de la Corriente Serena',en:'School of the Calm Current'},school_kureha:{es:'Escuela de la Brasa',en:'School of the Ember'},school_hayate:{es:'Escuela del Viento Veloz',en:'School of the Swift Wind'},school_iwao:{es:'Escuela de la Roca',en:'School of the Standing Stone'},
 sub_element:{es:'ELEMENTO',en:'ELEMENT'},sub_parry:{es:'PARRY',en:'PARRY'},sub_wood:{es:'MADERA',en:'WOOD'},sub_ink:{es:'TINTA',en:'INK'},sub_noink:{es:'SIN TINTA',en:'NO INK'},pct_form:{es:'% FORMA',en:'% FORM'},
 sub_tooclose_fighter:{es:'DEMASIADO CERCA DE UN LUCHADOR',en:'TOO CLOSE TO A FIGHTER'},sub_tooclose:{es:'DEMASIADO CERCA',en:'TOO CLOSE'},sub_sudden:{es:'MUERTE SÚBITA',en:'SUDDEN DEATH'},sub_reset:{es:'REINICIO',en:'RESET'},sub_draw:{es:'EMPATE · REPETIR RONDA',en:'DRAW · REPLAY ROUND'},
 ar_short_random:{es:'Azar',en:'Random'},ar_short_valley:{es:'Valle',en:'Valley'},
 ar_short_bamboo:{es:'Bamb\u00fa',en:'Bamboo'},ar_short_volcano:{es:'Volc\u00e1n',en:'Volcano'},ar_short_sky:{es:'Islas',en:'Isles'},
};
function L(k){const tr=TR[k];return tr?(tr[LANG]||tr.en):k;}

let setHits=[],setBack=null;
const SETROWS=[
 {key:'aiDiff',sec:'set_sec_game',labelK:'set_aidiff',type:'choice',hintK:'set_aidiff_h',choices:[['easy','ai_easy'],['normal','ai_normal'],['hard','ai_hard']]},
 {key:'arena',sec:'set_sec_game',labelK:'set_arena',type:'choice',hintK:'set_arena_h',choices:[['random','ar_random'],['valley','ar_valley'],['bamboo','ar_bamboo'],['volcano','ar_volcano'],['sky','ar_sky']]},
 {key:'lang',sec:'set_sec_display',labelK:'set_lang',type:'choice',hintK:'set_lang_h',choices:[['es','Español'],['en','English']]},
 {key:'highContrast',sec:'set_sec_display',labelK:'set_hc',type:'toggle',hintK:'set_hc_h'},
 {key:'cbMode',sec:'set_sec_display',labelK:'set_cb',type:'choice',hintK:'set_cb_h',choices:[['none','cb_none'],['protan','cb_protan'],['deuteran','cb_deuteran'],['tritan','cb_tritan']]},
 {key:'volume',sec:'set_sec_audio',labelK:'set_vol',type:'level',hintK:'set_vol_h',steps:[0,0.25,0.5,0.75,1]},
 {key:'reduceFlashes',sec:'set_sec_access',labelK:'set_flash',type:'toggle',hintK:'set_flash_h'},
 {key:'reduceMotion',sec:'set_sec_access',labelK:'set_motion',type:'toggle',hintK:'set_motion_h'},
 {key:'tolerance',sec:'set_sec_access',labelK:'set_tol',type:'choice',hintK:'set_tol_h',choices:[[0.8,'tol_strict'],[1.0,'tol_normal'],[1.3,'tol_lenient']]},
 {key:'shake',sec:'set_sec_game',labelK:'set_shake',type:'toggle',hintK:'set_shake_h'},
];
function applySet(){LANG=(SET.lang==='en'?'en':'es');if(AC&&master)master.gain.value=SET.volume;}
// ---------- musica (pistas mp3 · bus propio, por debajo de los SFX) ----------
const MUSIC_DIR='art/music/',FIGHT_POOL=['battle','battle2','battle3'];
const musicEl={};let musicOn=false,curMusicName=null,curMusic=null,introMusicDone=false,fightPick=null;
function musicGain(){return clamp(SET.volume,0,1)*0.62;}
// pistas opcionales: poner a true al entregar el mp3 correspondiente en art/music/
const MUSIC_OPT={derrota:false,espera:false,dojo:false};
// stingers: one-shots st-<n>.mp3 · activar en STINGS_HAVE al entregar cada archivo
const STINGS_HAVE={asalto:false,ippon:false,victoria:false,derrota:false,parry:false,comienza:false,rival:false};
const stingEl={};let stingDuck=0;
function sting(n){if(!STINGS_HAVE[n])return;try{let a=stingEl[n];if(!a){a=new Audio(MUSIC_DIR+'st-'+n+'.mp3');stingEl[n]=a;}a.volume=Math.min(1,clamp(SET.volume,0,1)*.9);a.currentTime=0;a.play().catch(()=>{});stingDuck=1.4;}catch(_){}}
function getTrack(name){let a=musicEl[name];if(!a){a=new Audio(MUSIC_DIR+name+'.mp3');a.preload='auto';a.volume=0;a._tv=0;a.loop=(name!=='cruce'&&name!=='nacimiento');if(name==='nacimiento')a.addEventListener('ended',()=>{introMusicDone=true;});musicEl[name]=a;}return a;}
function startMusic(){if(musicOn)return;musicOn=true;const want=musicTarget();if(want!=='nacimiento')introMusicDone=true;const nx=getTrack(want);curMusic=nx;curMusicName=want;nx._tv=musicGain();try{nx.currentTime=0;const pr=nx.play();if(pr&&pr.catch)pr.catch(()=>{});}catch(_){}}
function musicTarget(){
 if(scene==='fight'){if(sudden)return 'subita';if(MODE==='practice'&&MUSIC_OPT.dojo)return 'dojo';if(!fightPick)fightPick=FIGHT_POOL[(Math.random()*FIGHT_POOL.length)|0];return fightPick;}
 fightPick=null;
 if(scene==='select')return 'seleccion';
 if(scene==='versus')return 'cruce';
 if(scene==='lobby')return MUSIC_OPT.espera?'espera':'seleccion';
 if(scene==='victory')return (MUSIC_OPT.derrota&&winner&&fighters.length&&winner!==myF())?'derrota':'firma';
 if(scene==='credits')return 'creditos';
 if(scene==='howto')return 'tutorial';
 return introMusicDone?'pergamino':'nacimiento';   // menu / formas / ajustes
}
function musicTick(dt){
 if(!musicOn)return;
 const want=musicTarget();
 if(want!==curMusicName){
  if(want!=='nacimiento')introMusicDone=true;
  const nx=getTrack(want);
  if(curMusic&&curMusic!==nx)curMusic._tv=0;
  nx._tv=musicGain();
  try{if(nx.paused){nx.currentTime=0;nx.play().catch(()=>{});}}catch(_){}
  curMusic=nx;curMusicName=want;
 }
 stingDuck=Math.max(0,stingDuck-dt);
 if(curMusic){curMusic._tv=musicGain()*(paused?0.42:1)*(stingDuck>0?.5:1);if(curMusic._tv>0&&curMusic.paused){try{curMusic.play().catch(()=>{})}catch(_){}}}
 for(const k in musicEl){const el=musicEl[k];const d=el._tv-el.volume;el.volume=Math.abs(d)<0.012?el._tv:el.volume+d*Math.min(1,dt*3.4);if(el._tv===0&&el.volume<0.02&&!el.paused)el.pause();}
}
function loadSet(){try{const raw=localStorage.getItem('rakugaki_set2');if(raw===null){try{if(matchMedia('(prefers-reduced-motion: reduce)').matches){SET.reduceMotion=true;SET.reduceFlashes=true;}}catch(_){}}const o=JSON.parse(raw||'{}');for(const k in SET){if(!(k in o))continue;const v=o[k];if(typeof v!==typeof SET[k])continue;SET[k]=(typeof v==='number')?(Number.isFinite(v)?Math.max(0,Math.min(2,v)):SET[k]):v;}}catch(e){}}
function saveSet(){try{localStorage.setItem('rakugaki_set2',JSON.stringify(SET));}catch(e){}applySet();}
function cycleSet(r){
 if(r.type==='toggle')SET[r.key]=!SET[r.key];
 else if(r.type==='level'){const i=r.steps.indexOf(SET[r.key]);SET[r.key]=r.steps[(i+1)%r.steps.length];}
 else if(r.type==='choice'){const i=r.choices.findIndex(c=>c[0]===SET[r.key]||Math.abs(c[0]-SET[r.key])<0.01);SET[r.key]=r.choices[((i<0?0:i)+1)%r.choices.length][0];}
 saveSet();playTone(520,720,.06,.04);
}
loadSet();LANG=(SET.lang==='en'?'en':'es');
let keys={},mouse={x:0,y:0,down:false,btn:0};
let strokePts=[],strokeBtn=0,brushTick=0,dashTap={};
let sig=[],sigCur=null,sigPid=null,paused=false,vicHits=[];
let fighters=[],projs=[],pillars=[],bolts=[],cones=[],planks=[],parts=[],slips=[],echoes=[],rings=[],barriers=[],aiTele=null,airPlats=[],flameZones=[],clones=[],quakes=[],erupts=[],inkfx=[],mistZones=[],currents=[];
const ELEMS=['fire','water','wind','earth'],ELEMK={fire:'火',water:'水',wind:'風',earth:'土'};let elemIdx=0;
const CBPAL=THEME.cb;
function cbCol(f){if(SET.cbMode==='none'||!f)return (f&&f.col)||INK;const m=CBPAL[SET.cbMode];return (m&&m[f.elem])||(f.col)||INK;}
let timeLeft=99,sudden=false,freezeT=0,punchT=0,flashA=0,shakeT=0,shakeDir=1,wins=[0,0],round=1,matchClock=0;
let winner=null,victoryT=0,menuT=0,hoverBtn=false,sigBox=null;
const pressBuf={};
let roundIntroT=0,roundBanner=null,tutStep=-1,tutT=0;
const cam={x:W/2,y:H*.62,z:1};
function scr2w(pt){return {x:(pt.x-W/2)/cam.z+cam.x,y:(pt.y-H*.62)/cam.z+cam.y,t:pt.t};}
let versusT=0,pendMode='duel',pendPC=0,pendAC=1,versusRed=false,versusStamped=false,versusStart=0,versusHitSfx=false,versusClashSfx=false,versusStampSfx=false,versusShook=false,versusSkippable=false,versusEnding=false,versusEndAt=0;
const vFrac=new Image();vFrac.src='art/versus-fracture.png';const vSplash=new Image();vSplash.src='art/versus-splash.png';
const ROSTER=[
 {id:'fire', elem:'fire', kanji:'紅葉', seal:'火', name:'KUREHA', school:'school_kureha', spr:'kenji', col:RED,       tint:'grayscale(.5) sepia(.6) hue-rotate(-28deg) saturate(2.4) brightness(.72) contrast(1.4)'},
 {id:'water',elem:'water',kanji:'玄海', seal:'水', name:'GENKAI', school:'school_genkai', spr:'mack',  col:'#2B4C7E', tint:'grayscale(.5) sepia(.6) hue-rotate(168deg) saturate(1.9) brightness(.7) contrast(1.4)'},
 {id:'wind', elem:'wind', kanji:'疾風', seal:'風', name:'HAYATE', school:'school_hayate', spr:'wizard',  col:'#3E6B5A', tint:'grayscale(.5) sepia(.55) hue-rotate(74deg) saturate(1.5) brightness(.78) contrast(1.38)'},
 {id:'earth',elem:'earth',kanji:'巌', seal:'土', name:'IWAO',   school:'school_iwao',   spr:'heroknight', col:'#7A5B32', tint:'grayscale(.5) sepia(.75) hue-rotate(-8deg) saturate(1.8) brightness(.72) contrast(1.4)'},
];
const RCHAR=Object.fromEntries(ROSTER.map(c=>[c.id,c]));
let pChar=0,aChar=1,selMode='duel';
function mkFighter(x,char,ai){return{char,elem:char.elem,name:char.name,kanji:char.kanji,school:char.school,col:char.col,x,y:GROUND,vx:0,vy:0,kvx:0,dashT:0,dashDir:1,jumps:0,airDashN:0,jumpBufT:0,jprev:false,fastFall:false,hp:100,mana:100,dmgOut:0,hits:0,face:ai?-1:1,grounded:true,coyote:0,ai,shield:0,burn:0,dmgFlash:0,walk:0,dead:false,dissolve:0,hitT:0,anim:{name:'idle',frame:0,acc:0,lastT:0},curAtk:'attack1',pending:null,pendT:0,dropT:0,castCd:0,decideT:0,moveDir:0,wantJump:false,ghosts:[],ghostT:0,sq:0,pose:0,lastHitT:0,headLag:0,sash:[],stepPh:0,hpShown:100,inkFlash:0,inkShake:0}}
function startFight(mode,pc,ac){MODE=mode||'duel';wins=[0,0];round=1;roundBanner=null;cam.x=W/2;cam.x=WORLD/2;cam.y=H*.62;cam.z=1;roundIntroT=netActive()?0:1.5;tutStep=(!SET.tut1&&!netActive()&&MODE==='practice')?0:-1;tutT=0;if(tutStep===0)roundIntroT=0;
 if(pc!==undefined)pChar=pc; if(ac!==undefined)aChar=ac; else if(pc!==undefined){do{aChar=(Math.random()*ROSTER.length)|0}while(aChar===pChar&&ROSTER.length>1);}
 fighters=[mkFighter(WORLD/2-460,ROSTER[pChar],false),mkFighter(WORLD/2+460,ROSTER[aChar],true)];
 if(arenaVoid()){for(const f of fighters){let best=1e9;for(const p of PLATS){if(f.x>p.x-6&&f.x<p.x+p.w+6&&p.y<best)best=p.y;}if(best<1e9){f.y=best;f.grounded=true;}}}
 elemIdx=Math.max(0,ELEMS.indexOf(ROSTER[pChar].elem));
 for(const f of fighters){f.fireDash=null;}
 projs=[];pillars=[];bolts=[];cones=[];planks=[];parts=[];slips=[];echoes=[];rings=[];barriers=[];aiTele=null;airPlats=[];fxAnim=[];flameZones=[];clones=[];quakes=[];erupts=[];inkfx=[];mistZones=[];sig=[];sigCur=null;sigPid=null;paused=false;
 ictx.clearRect(0,0,WORLD,H);sctx.clearRect(0,0,WORLD,H);
 timeLeft=99;sudden=false;winner=null;freezeT=0;punchT=0;flashA=0;
 scene='fight';
}
function roundReset(){const m=MODE,w0=wins,r0=round;startFight(m);wins=w0;round=r0;}

// ---------- ONLINE 1v1 (PeerJS DataChannel, host autoritativo) ----------
// Tres puertas de entrada al MISMO relay (misma Durable Object: da igual por cual entre cada
// jugador, se encuentran en la misma sala). Hay redes corporativas que bloquean por DNS dominios
// de hosting gratuito enteros (la de la ESA bloquea *.workers.dev), asi que se prueban todas.
const RELAYS=[
 'wss://relay.mcebral.com/room/',                    // dominio propio: el que menos se filtra
 'wss://rakugaki-relay-pages.pages.dev/room/',       // respaldo
 'wss://rakugaki-relay.mcbrallo.workers.dev/room/'   // original
];
const RELAY=RELAYS[0];
const NET={mode:null,ws:null,cands:[],candDead:0,relay:'',room:null,link:'',status:'',reconnecting:false,reconnStart:0,retry:null,helloT:null,remoteKeys:{},q:[],inAcc:0,snapAcc:0,myChar:0,remChar:1,myPick:null,remPick:null,sentWin:false,toastT:0,toastMsg:'',myName:'',peerName:'',peerHere:false};
try{NET.myName=(localStorage.getItem('rakugaki_name')||'').slice(0,16)}catch(_){}
const BUILD='2026-08-09b';   // sello de version: si los dos no coinciden, hay que recargar
function netVerCheck(v){if(v&&v!==BUILD&&!NET.verWarned){NET.verWarned=true;netToast(L('net_ver'));}}
function netActive(){return NET.mode==='host'||NET.mode==='guest'}
function myF(){return (netActive()&&NET.mode==='guest')?fighters[1]:fighters[0]}
function netStatus(s){NET.status=s}
function netToast(s){NET.toastMsg=s;NET.toastT=3;announce(s)}
// codigo de sala corto (sin caracteres ambiguos) y su enlace
function netRoomCode(){const a='abcdefghijkmnpqrstuvwxyz23456789';let s='';for(let i=0;i<6;i++)s+=a[(Math.random()*a.length)|0];return s;}
function netLink(){const base=(location.origin&&location.origin!=='null')?(location.origin+location.pathname):location.href.split('?')[0];return base+'?room='+NET.room;}
// abre (o reabre) el WebSocket al relay para la sala actual
function netDropCands(keep){
 (NET.cands||[]).forEach(function(c){if(c!==keep){try{c.onopen=c.onmessage=c.onclose=c.onerror=null;c.close()}catch(_){ }}});
 NET.cands=[];
}
// Sondeo de alcance: se abre un WebSocket a una sala DESECHABLE en cada relay y gana el
// primero que responde. No se sondea la sala real: al cerrar los sobrantes el relay
// avisaria de la salida y tumbaria la conexion buena del rival.
// El resultado se recuerda durante la sesion, asi que solo se paga una vez.
function netPickRelay(cb){
 if(NET.relay){cb(NET.relay);return;}
 var settled=false,dead=0,socks=[];
 function finish(base){if(settled)return;settled=true;
  socks.forEach(function(o){try{o.onopen=o.onclose=o.onerror=null;o.close()}catch(_){ }});
  if(base)NET.relay=base;
  cb(base||RELAYS[0]);}
 RELAYS.forEach(function(base,i){
  var ws;
  try{ws=new WebSocket(base+'probe'+i+Math.random().toString(36).slice(2,9));}catch(e){dead++;return;}
  socks.push(ws);
  ws.onopen=function(){finish(base);};
  ws.onclose=ws.onerror=function(){if(!settled&&++dead>=socks.length)finish(null);};
 });
 if(!socks.length){finish(null);return;}
 setTimeout(function(){finish(null);},6500);   // ninguna respondio: se intenta igual con la primera
}
function netOpenWS(){
 netDropCands(null);
 netPickRelay(function(base){
  if(!NET.mode||!NET.room)return;                 // se salio del online mientras se sondeaba
  var ws;
  try{ws=new WebSocket(base+NET.room);}catch(e){netStatus(L('net_err'));return;}
  NET.ws=ws;NET.relay=base;
  ws.onopen=function(){
   if(NET.ws!==ws){try{ws.close()}catch(_){ }return;}
   NET.lastRx=performance.now();NET.lastHb=0;
   if(NET.reconnecting){NET.reconnecting=false;netStatus(L('net_go'));netToast(L('net_go'));return;}
   if(NET.mode==='host'){netStatus(L('net_wait'));}
   else{netStatus(L('net_joining'));netGuestHello();}
   try{uiRefreshLobby()}catch(_){ }
  };
  ws.onmessage=function(e){if(NET.ws!==ws)return;var m;try{m=JSON.parse(e.data)}catch(_){return}NET.lastRx=performance.now();netOnMsg(m);};
  ws.onclose=function(){if(NET.ws===ws)netTryReconnect();};
  ws.onerror=function(){};
 });
}
// el relay no avisa "alguien entro": el guest reenvia hello hasta recibir sel del host
function netGuestHello(){
 if(NET.helloT){clearInterval(NET.helloT);NET.helloT=null;}
 NET.noHost=false;NET.helloN=0;
 netSend({t:'hello',name:NET.myName,v:BUILD});
 NET.helloT=setInterval(function(){
  if(NET.mode==='guest'&&scene==='lobby'&&!NET.peerHere&&NET.ws&&NET.ws.readyState===1){
   netSend({t:'hello',name:NET.myName,v:BUILD});
   // nadie contesta: el enlace es viejo o el anfitrion cerro. Decirlo en vez de girar para siempre.
   if(++NET.helloN>=8&&!NET.noHost){NET.noHost=true;netStatus(L('net_empty'));try{uiRefreshLobby()}catch(_){ }}
  } else{clearInterval(NET.helloT);NET.helloT=null;}
 },700);
}
function netHostStart(){NET.mode='host';NET.room=netRoomCode();NET.retry={mode:'host',room:NET.room};NET.link=netLink();netStatus(L('net_making'));netOpenWS();scene='lobby';}
function netJoinStart(){NET.mode='guest';NET.retry={mode:'guest',room:NET.room};netStatus(L('net_conn'));netOpenWS();scene='lobby';}
function netTryReconnect(){
 if(!NET.mode||scene==='menu'||scene==='lobby'){netDrop();return;}
 if(NET.reconnecting)return;
 if(!(NET.retry&&NET.retry.room)){netDrop();return;}
 NET.reconnecting=true;NET.reconnStart=performance.now();netToast(L('net_reconn'));
 try{if(NET.ws){NET.ws.onclose=null;NET.ws.close();}}catch(_){ }NET.ws=null;
 var attempt=function(){
  if(!NET.reconnecting)return;
  if(NET.ws&&NET.ws.readyState===1){NET.reconnecting=false;return;}
  if(performance.now()-NET.reconnStart>7000){NET.reconnecting=false;netDrop();return;}
  netToast(L('net_reconn'));netOpenWS();
  setTimeout(attempt,1500);
 };
 setTimeout(attempt,500);
}
function netSend(o){try{if(NET.ws&&NET.ws.readyState===1)NET.ws.send(JSON.stringify(o))}catch(_){ }}
function netClose(){if(NET.helloT){try{clearInterval(NET.helloT)}catch(_){ }NET.helloT=null;}try{netDropCands(null)}catch(_){ }try{if(NET.ws){NET.ws.onclose=null;NET.ws.close();}}catch(_){ }NET.mode=null;NET.ws=null;NET.room=null;NET.q=[];NET.remoteKeys={};NET.myPick=null;NET.remPick=null;NET.reconnecting=false;NET.gotMsg=false;NET.peerHere=false;NET.noHost=false;NET.helloN=0;NET.peerName='';NET.link='';NET.status='';try{history.replaceState(null,'',location.pathname)}catch(_){ }}
function netRetry(){var r=NET.retry;netClose();NET.noHost=false;NET.helloN=0;if(!r||!r.room)return;NET.retry=r;NET.room=r.room;NET.mode=r.mode;NET.link=netLink();netStatus(r.mode==='host'?L('net_making'):L('net_conn'));netOpenWS();scene='lobby';}
// --- seleccion compartida: los dos jugadores eligen ya conectados ---
function netToSelect(){if(NET.helloT){clearInterval(NET.helloT);NET.helloT=null;}NET.myPick=null;NET.remPick=null;NET.rematchPend=false;selMode='online';
 if(scene!=='select')inkWipe('ink',()=>{scene='select';paused=false;});
 setTimeout(function(){try{uiNetRefresh();uiSyncArena()}catch(_){}},0);}
// Cualquiera de los dos puede pedir volver a la seleccion de luchador/arena.
// La conexion SE MANTIENE: nadie es expulsado de la sala.
function netGoSelectShared(){if(!netActive())return;netSend({t:'toselect'});netToSelect();}
// Salida deliberada de la sala (el rival ve "se ha ido", no "conexion perdida").
function netLeave(){if(netActive()){netSend({t:'bye'});netClose();}}
function netHostBegin(){if(NET.mode!=='host'||!NET.peerHere)return;netSend({t:'begin'});netToSelect();}
function netPickChar(i){
 if(!netActive()||NET.myPick!==null)return;          // tu eleccion queda sellada
 NET.myPick=i|0;NET.myChar=i|0;playTone(660,880,.09,.06);
 netSend({t:'pick',i:NET.myPick});uiNetRefresh();netTryStart();}
function netTryStart(){
 if(!netActive()||NET.myPick===null||NET.remPick===null)return;
 uiNetRefresh();
 if(NET.mode!=='host')return;                        // el anfitrion es quien arranca
 const hc=NET.myPick|0,gc=NET.remPick|0;NET.myChar=hc;NET.remChar=gc;
 setArena(resolveArena());netSend({t:'start',hc:hc,gc:gc,ar:curArena});beginVersus('online',hc,gc);}
function netDrop(msgKey){if(!netActive())return;netClose();netToast(L(msgKey||'net_lost'));if(scene!=='menu')inkWipe('wash',()=>{scene='menu';skipIntro();paused=false;})}
function requestRematch(){if(netActive()){if(NET.mode==='host'){beginVersus('online',pChar,aChar);netSend({t:'rematch'})}else{NET.rematchPend=true;netSend({t:'rematch'})}}else beginVersus(MODE,pChar,aChar)}
// --- acciones compartidas por raton, tactil y teclado (una sola verdad) ---
function victoryAction(act){
 if(act==='rematch'){requestRematch();return}
 if(act==='select'){
  if(netActive()){netGoSelectShared();return}   // ONLINE: los dos vuelven a elegir, la sala NO se cierra
  inkWipe('ink',function(){selMode=(MODE==='practice'?'practice':'duel');selFocus=pChar;scene='select';});return}
 netLeave();inkWipe('ink',function(){scene='menu';skipIntro();});
}
function pauseAction(id){
 if(id==='fs'){fsToggle();return}
 if(id==='resume'){paused=false;if(netActive())netSend({t:'pz',on:false});return}
 if(id==='restart'){if(netActive())return;inkWipe('ink',function(){paused=false;startFight(MODE,pChar,aChar);});return}
 if(id==='select'){if(netActive()){paused=false;netSend({t:'pz',on:false});netGoSelectShared();return}
  inkWipe('ink',function(){paused=false;selMode=(MODE==='practice'?'practice':'duel');selFocus=pChar;scene='select';});return}
 netLeave();inkWipe('ink',function(){paused=false;scene='menu';skipIntro();});
}
function pick(o,ks){const r={};for(const k of ks)r[k]=o[k];return r}
function makeSnap(){const [pl,ai]=fighters;const F=f=>[Math.round(f.x),Math.round(f.y),Math.round(f.vx),Math.round(f.vy),Math.round(f.hp*10)/10,Math.round(f.mana),f.face,f.grounded?1:0,Math.round((f.burn||0)*10)/10,Math.round((f.slow||0)*10)/10,f.dead?1:0,Math.round((f.hitT||0)*100)/100,f.shield?1:0];
 return {t:'snap',ac:arenaClock,f:[F(pl),F(ai)],
  pr:projs.map(q=>{const o=pick(q,['x','y','vx','vy','type','elem','fx','r','rot','dmg','life','age','seed']);o.o=q.owner===pl?0:1;return o}),
  bo:bolts.map(b=>({x:b.x,t:b.t,strike:b.strike,o:b.owner===pl?0:1})),
  ba:barriers.map(b=>pick(b,['x','w','h','hMax','hp'])),
  pi:pillars.map(q=>pick(q,['x','w','h','hMax','life','seed'])),
  fz:flameZones.map(z=>({x:z.x,w:z.w,t:z.t,o:z.owner===pl?0:1})),
  mz:mistZones.map(z=>({x:z.x,w:z.w,t:z.t,seed:z.seed,o:z.owner===pl?0:1})),
  pk:planks.map(k=>pick(k,['x1','y1','x2','y2','hp','seed','stepped','burn'])),
  ap:airPlats.map(a=>pick(a,['x','y','w','hp','t','seed'])),
  tl:Math.round(timeLeft*10)/10,w0:wins[0],w1:wins[1],rd:round,su:sudden?1:0,
  win:winner?(winner===pl?0:1):-1,sc:scene}}
function netApplySnap(m){if(scene!=='fight'&&scene!=='victory')return;if(m.ac!==undefined)arenaClock=m.ac;const [pl,ai]=fighters;
 const AP=(f,s,mine)=>{const bl=mine?.35:.6;if(Math.abs(f.x-s[0])>90)f.x=s[0];else f.x+=(s[0]-f.x)*bl;if(Math.abs(f.y-s[1])>70)f.y=s[1];else f.y+=(s[1]-f.y)*bl;
  f.vx=s[2];f.vy=s[3];f.hp=s[4];f.mana=s[5];f.face=s[6];f.grounded=!!s[7];f.burn=s[8];f.slow=s[9];f.hitT=s[11];f.shield=s[12]?1:0;
  if(s[10]&&!f.dead){f.dead=true;f.dissolve=f.dissolve||0}if(!s[10]){if(f.dead){f.anim={name:'idle',frame:0,acc:0,lastT:0};f.pose=0;f.pending=null;f.curAtk='attack1'}f.dead=false;f.dissolve=0}};
 AP(pl,m.f[0],false);AP(ai,m.f[1],true);
 projs=m.pr.map(o=>{const prev=projs.find(pp=>pp.seed!==undefined&&pp.seed===o.seed);const q=Object.assign(prev||{trail:[],fxs:3},o);q.owner=o.o?ai:pl;return q});
 bolts=m.bo.map(b=>({x:b.x,t:b.t,strike:b.strike,owner:b.o?ai:pl}));
 barriers=m.ba.map(b=>Object.assign({},b));
 pillars=m.pi.map(q=>Object.assign({rise:false},q));
 flameZones=m.fz.map(z=>({x:z.x,w:z.w,t:z.t,owner:z.o?ai:pl}));
 mistZones=m.mz.map(z=>({x:z.x,w:z.w,t:z.t,seed:z.seed,owner:z.o?ai:pl}));
 planks=m.pk.map(k=>Object.assign({burn:0,charT:0,crumbleT:.3},k));
 airPlats=m.ap.map(a=>Object.assign({},a));
 timeLeft=m.tl;wins[0]=m.w0;wins[1]=m.w1;round=m.rd;sudden=!!m.su;
 if(m.win>=0)winner=fighters[m.win];
 if(m.sc==='victory'&&scene==='fight'){scene='victory';victoryT=0;sfx.stamp();sting(winner===myF()?'victoria':'derrota')}}
function netRemoteAction(a){const f=NET.mode==='host'?fighters[1]:fighters[0];if(!f||f.dead)return;
 if(a.a==='dash')doDash(f,a.d||1);else if(a.a==='parry')doParry(f);else if(a.a==='basic')basicAttack(f);else if(a.a==='melee')meleeStrike(f,!!a.d);
 else if(a.a==='cast'&&a.g){if(NET.mode==='guest'||f.mana>=(COST[a.g.type]||0))cast(f,a.g,null)}
 else if(a.a==='m2'&&a.p)mode2Stroke(a.p,f)}
function packK(){const k=keys;return{L:!!(k.KeyA||k.ArrowLeft)||touchDir<0,R:!!(k.KeyD||k.ArrowRight)||touchDir>0,J:!!(k.Space||k.KeyW||k.ArrowUp||touchJumpHeld||touchJumpAssistT>0),S:!!(k.KeyS||k.ArrowDown||touchDropHeld)}}
function netTick(dt){NET.toastT=Math.max(0,NET.toastT-dt);if(!netActive()||!NET.ws||NET.ws.readyState!==1)return;
 const nowH=performance.now();
 if(nowH-(NET.lastHb||0)>2000){NET.lastHb=nowH;netSend({t:'hb'})}
 if(NET.gotMsg&&NET.lastRx&&nowH-NET.lastRx>9000){netTryReconnect();return}
 if(scene==='fight'){NET.inAcc+=dt;if(NET.inAcc>=1/30){NET.inAcc=0;const a=NET.q.splice(0);netSend({t:'in',k:packK(),a:a.length?a:undefined})}}
 if(NET.mode==='host'&&(scene==='fight'||scene==='victory')){NET.snapAcc+=dt;if(NET.snapAcc>=.05){NET.snapAcc=0;netSend(makeSnap())}}}
function netOnMsg(m){if(!m||!m.t)return;NET.lastRx=performance.now();NET.gotMsg=true;if(m.t==='hb')return;
 if(m.t==='hello'&&NET.mode==='host'){
   // ya hay duelo en marcha con otro rival: al tercero se le dice claramente que la sala esta llena
   if(NET.peerHere&&scene!=='lobby'&&(m.name||'')!==NET.peerName){netSend({t:'full'});return}
   NET.peerName=(m.name||'').slice(0,16);NET.peerHere=true;NET.noHost=false;
   netSend({t:'welcome',name:NET.myName,v:BUILD});netVerCheck(m.v);uiRefreshLobby()}
 else if(m.t==='welcome'&&NET.mode==='guest'){NET.peerName=(m.name||'').slice(0,16);NET.peerHere=true;NET.noHost=false;
   netStatus(L('net_go'));netVerCheck(m.v);
   if(NET.helloT){clearInterval(NET.helloT);NET.helloT=null}uiRefreshLobby()}
 else if(m.t==='full'&&NET.mode==='guest'&&!NET.peerHere){netDrop('net_full')}
 else if(m.t==='begin'&&NET.mode==='guest'){netToSelect()}
 else if(m.t==='toselect'){if(scene!=='select')netToast(L('net_rival_change'));netToSelect()}
 else if(m.t==='arena'){if(m.a){SET.arena=m.a;saveSet();try{uiSyncArena()}catch(_){}if(scene==='select')netToast(L('net_arena_set'))}}
 else if(m.t==='name'){NET.peerName=(m.name||'').slice(0,16);uiRefreshLobby()}
 else if(m.t==='pick'){NET.remPick=m.i|0;uiNetRefresh();announce(L('net_picked'));netTryStart()}
 else if(m.t==='start'&&NET.mode==='guest'){NET.myChar=m.gc|0;NET.remChar=m.hc|0;if(m.ar!==undefined)setArena(m.ar|0);beginVersus('online',m.hc|0,m.gc|0)}
 else if(m.t==='in'){NET.remoteKeys=m.k||{};if(m.a)for(const a of m.a)netRemoteAction(a)}
 else if(m.t==='snap'&&NET.mode==='guest'){netApplySnap(m)}
 // "volver a seleccion" gana siempre sobre "revancha": si se cruzan, los dos acaban en el mismo sitio
 else if(m.t==='rematch'){if(scene==='select'||scene==='versus')return;if(NET.mode==='host'){beginVersus('online',pChar,aChar);netSend({t:'rematch'})}else beginVersus('online',pChar,aChar)}
 else if(m.t==='pz'){NET.peerPaused=!!m.on}
 else if(m.t==='sigdn'){sigCur=[{x:m.x,y:m.y}]} else if(m.t==='sigmv'){if(sigCur)sigCur.push({x:m.x,y:m.y})} else if(m.t==='sigup'){if(sigCur&&sigCur.length>1)sig.push(sigCur);sigCur=null} else if(m.t==='bye'){netDrop('net_rival_left')}}
addEventListener('beforeunload',()=>{if(netActive())netSend({t:'bye'})});
setInterval(()=>{if(netActive()&&NET.mode==='host'&&document.hidden&&scene==='fight'&&!paused){update(.05);netTick(.05);}},50);
function copyLink(){const s=NET.link;if(!s)return;try{navigator.clipboard.writeText(s).then(()=>netToast(L('net_copied')))}catch(_){try{const ta=document.createElement('textarea');ta.value=s;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();netToast(L('net_copied'))}catch(__){netToast(s)}}}
let lobbyHits=[];
// ===== tema tinta nocturna (paleta del zip) para pantallas de canvas =====
const NAVY_PAPER='#ece5d3',NAVY_HI='#f3ecda',NAVY_MUTE='#8f8873',NAVY_GOLD='#d8b26e',NAVY_GOLDD='#c89c56';
function darkBg(wmChar,t2){
 // fondo radial navy + viñeta cálida + marca de agua kanji
 let g=ctx.createRadialGradient(W*.5,H*.16,40,W*.5,H*.16,W*.85);
 g.addColorStop(0,'#1d212b');g.addColorStop(.62,'#12141c');g.addColorStop(1,'#0b0d13');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.save();ctx.globalAlpha=.05;
 g=ctx.createRadialGradient(W*.76,H*.12,10,W*.76,H*.12,420);g.addColorStop(0,'rgba(228,220,200,1)');g.addColorStop(1,'rgba(228,220,200,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 g=ctx.createRadialGradient(W*.12,H*.86,10,W*.12,H*.86,360);g.addColorStop(0,'rgba(228,220,200,1)');g.addColorStop(1,'rgba(228,220,200,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.restore();
 // marca de agua kanji gigante
 ctx.save();ctx.globalAlpha=.038;ctx.fillStyle=NAVY_HI;ctx.font='440px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(wmChar,VIS.x+VIS.w*.72,VIS.y+VIS.h*.56);ctx.restore();
 // motas doradas que respiran
 ctx.save();const br=.5+.4*Math.sin((t2||0)/1400);
 const mot=[[.14,.2],[.34,.12],[.66,.86],[.86,.24],[.2,.8],[.58,.16]];
 for(const m of mot){ctx.globalAlpha=br*.5;ctx.fillStyle=NAVY_GOLD;ctx.beginPath();ctx.arc(VIS.x+VIS.w*m[0],VIS.y+VIS.h*m[1],1.6,0,7);ctx.fill();}
 ctx.restore();
 // texto vertical en el borde derecho
 ctx.save();ctx.globalAlpha=.4;ctx.fillStyle=NAVY_GOLD;ctx.font='17px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';
 const vs='墨の決闘 — 夜の巻';let vy=VIS.y+VIS.h*.5-vs.length*10;for(const ch of vs){ctx.fillText(ch,sR(30),vy);vy+=20;}
 ctx.restore();
}
function darkHeader(kanji,latinKey,subKey){
 ctx.save();ctx.textAlign='left';ctx.textBaseline='alphabetic';
 ctx.fillStyle=NAVY_HI;ctx.font='64px '+BRUSHF;ctx.fillText(kanji,sL(54),sT(96));
 const kw=ctx.measureText(kanji).width;
 // regla degradada oro bajo el kanji
 const rg=ctx.createLinearGradient(sL(56),0,sL(56)+150,0);rg.addColorStop(0,NAVY_GOLDD);rg.addColorStop(1,'rgba(200,156,86,0)');
 ctx.fillStyle=rg;ctx.fillRect(sL(56),sT(108),150,2);
 // titulo latino + subtitulo
 ctx.fillStyle=NAVY_GOLDD;ctx.font='18px '+SANSF;try{ctx.letterSpacing='6px'}catch(e){}ctx.fillText(L(latinKey),sL(70)+kw,sT(78));try{ctx.letterSpacing='0px'}catch(e){}
 if(subKey){ctx.fillStyle=NAVY_MUTE;ctx.font='300 12px '+SANSF;try{ctx.letterSpacing='2px'}catch(e){}ctx.fillText(L(subKey),sL(72)+kw,sT(98));try{ctx.letterSpacing='0px'}catch(e){}}
 ctx.restore();
}
function darkBack(){
 const bw=118,bh=42,bx=sR(bw+38),by=sT(30);panelBack={x:bx,y:by,w:bw,h:bh};
 const hov=mouse.x>bx&&mouse.x<bx+bw&&mouse.y>by&&mouse.y<by+bh;
 ctx.save();
 ctx.fillStyle=hov?'rgba(216,178,110,.16)':'rgba(216,178,110,.05)';pillPath(bx,by,bw,bh,bh/2);ctx.fill();
 ctx.strokeStyle=hov?NAVY_GOLD:'rgba(200,156,86,.55)';ctx.lineWidth=1.4;pillPath(bx,by,bw,bh,bh/2);ctx.stroke();
 ctx.fillStyle=NAVY_GOLD;ctx.font='21px '+BRUSHF;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText('戻',bx+18,by+bh/2+1);
 ctx.font='13px '+SANSF;try{ctx.letterSpacing='3px'}catch(e){}ctx.fillText(L('back'),bx+48,by+bh/2+1);try{ctx.letterSpacing='0px'}catch(e){}
 ctx.restore();if(hov)cv.style.cursor='pointer';
}
// pastilla oscura reutilizable (botones de accion). Devuelve true si hover.
function darkPill(x,y,w,h,label,kanji){
 const hov=mouse.x>x&&mouse.x<x+w&&mouse.y>y&&mouse.y<y+h;
 ctx.save();
 ctx.fillStyle=hov?'rgba(216,178,110,.2)':'rgba(240,232,212,.05)';pillPath(x,y,w,h,h/2);ctx.fill();
 ctx.strokeStyle=hov?NAVY_GOLD:'rgba(200,156,86,.5)';ctx.lineWidth=hov?1.8:1.3;pillPath(x,y,w,h,h/2);ctx.stroke();
 ctx.textAlign='center';ctx.textBaseline='middle';
 if(kanji){ctx.fillStyle=NAVY_GOLD;ctx.font='19px '+BRUSHF;ctx.fillText(kanji,x+26,y+h/2+1);}
 ctx.fillStyle=hov?NAVY_HI:NAVY_PAPER;ctx.font='15px '+SANSF;try{ctx.letterSpacing='2px'}catch(e){}ctx.fillText(label,x+w/2+(kanji?10:0),y+h/2+1);try{ctx.letterSpacing='0px'}catch(e){}
 ctx.restore();if(hov)cv.style.cursor='pointer';return hov;
}
function renderLobby(t2){
 cv.style.cursor='default';lobbyHits=[];
 darkBg('網',t2);
 darkHeader('網','net_title','net_share');
 darkBack();
 ctx.textAlign='center';
 // rol
 ctx.fillStyle=NAVY_GOLDD;ctx.font='700 12px '+SANSF;try{ctx.letterSpacing='3px'}catch(e){}ctx.fillText(NET.mode==='host'?L('net_role_host'):L('net_role_guest'),W/2,H/2-118);try{ctx.letterSpacing='0px'}catch(e){}
 // estado
 ctx.fillStyle=NAVY_HI;ctx.font='19px '+SANSF;ctx.fillText(NET.status||'',W/2,H/2-84);
 if(NET.mode==='host'&&NET.link){
  const bw=Math.min(760,VIS.w-140),bx=W/2-bw/2,by=H/2-52;
  ctx.save();ctx.fillStyle='rgba(240,232,212,.05)';ctx.strokeStyle='rgba(200,156,86,.4)';ctx.lineWidth=1.2;roundRectP(bx,by,bw,52,8);ctx.fill();ctx.stroke();ctx.restore();
  ctx.fillStyle='rgba(236,229,211,.85)';ctx.font='13px '+SANSF;
  let link=NET.link;if(ctx.measureText(link).width>bw-30)link=link.slice(0,64)+'…';
  ctx.fillText(link,W/2,by+31);
  const cw=214,cx2=W/2-cw/2,cy2=H/2+26;
  if(darkPill(cx2,cy2,cw,46,L('net_copy'),'写'))cv.style.cursor='pointer';
  lobbyHits.push({x:cx2,y:cy2,w:cw,h:46,id:'copy'});
  ctx.fillStyle=NAVY_MUTE;ctx.font='300 12px '+SANSF;try{ctx.letterSpacing='1px'}catch(e){}ctx.fillText(L('net_share'),W/2,cy2+80);try{ctx.letterSpacing='0px'}catch(e){}
 }
 if(NET.status===L('net_err')){const rw=200,rx=W/2-rw/2,ry=H/2+26;
  if(darkPill(rx,ry,rw,46,L('net_retry'),'再'))cv.style.cursor='pointer';
  lobbyHits.push({x:rx,y:ry,w:rw,h:46,id:'retry'});}
 else if(!(NET.mode==='host'&&NET.link)){
  // pulso de espera
  const bt=Math.sin(t2/320)*.5+.5;ctx.save();ctx.globalAlpha=.35+bt*.4;ctx.fillStyle=NAVY_GOLD;ctx.beginPath();ctx.arc(W/2,H/2+30,4.5,0,7);ctx.fill();ctx.restore();
 }
 // pie
 ctx.save();ctx.textAlign='center';ctx.globalAlpha=.5;ctx.fillStyle=NAVY_MUTE;ctx.font='300 12px '+SANSF;try{ctx.letterSpacing='3px'}catch(e){}ctx.fillText('墨 網 · ONLINE',W/2,sB(30));try{ctx.letterSpacing='0px'}catch(e){}ctx.restore();
}
function beginVersus(mode,pc,ac){if(mode==='online'&&!netActive()){NET.myChar=pc|0;pChar=pc|0;if(NET.room)netJoinStart();else netHostStart();return;}MODE=mode||'duel';NET.sentWin=false;NET.rematchPend=false;NET.peerPaused=false;if(pc!==undefined)pChar=pc;if(ac!==undefined)aChar=ac;else if(pc!==undefined){do{aChar=(Math.random()*ROSTER.length)|0}while(aChar===pChar&&ROSTER.length>1);}pendMode=MODE;pendPC=pChar;pendAC=aChar;versusRed=(scene==='victory');versusStart=performance.now();versusHitSfx=false;versusClashSfx=false;versusStampSfx=false;versusShook=false;versusSkippable=false;versusEnding=false;versusEndAt=0;versusT=0;matchClock=0;if(MODE!=='online')setArena(resolveArena());scene='versus';}
function skipVersus(){if(versusSkippable){const now=performance.now(),j=2700*(SET.reduceMotion?0.55:1);if(now-versusStart<j)versusStart=now-j;}}
function versusAmbient(elem,col,cx,footY,inten,tt,seed){
 if(inten<=0||SET.reduceMotion)return;
 ctx.save();srand(seed);const n=elem==='wind'?7:10;
 for(let i=0;i<n;i++){const r0=srnd(),r1=srnd(),r2=srnd();
  if(elem==='fire'){const life=(tt*(.5+r0*.5)+r1)%1,y=footY-life*270,x=cx+(r2-.5)*150+Math.sin(life*6+i)*10;ctx.globalAlpha=inten*(1-life)*.5;ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,1.2+r0*2,0,7);ctx.fill();}
  else if(elem==='water'){const life=(tt*(.6+r0*.5)+r1)%1,x=cx+(r2-.5)*160,y=footY-200+life*210;ctx.globalAlpha=inten*(1-Math.abs(life-.5)*2)*.45;ctx.strokeStyle=col;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+5+r0*6);ctx.stroke();}
  else if(elem==='wind'){const life=(tt*.4+r1)%1,x=cx-130+life*260+(r2-.5)*40,y=footY-130-r0*170;ctx.globalAlpha=inten*Math.sin(life*3.14159)*.4;ctx.strokeStyle=col;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(x-16,y);ctx.quadraticCurveTo(x,y-9,x+16,y);ctx.stroke();}
  else{const life=(tt*(.3+r0*.3)+r1)%1,y=footY-life*170,x=cx+(r2-.5)*170;ctx.globalAlpha=inten*(1-life)*.4;ctx.fillStyle=col;ctx.fillRect(x,y,1.4+r0*2.2,1.4+r0*2.2);}}
 ctx.restore();
}
function renderVersus(t){
 const now=t,ttReal=(now-versusStart)/1000,rm=SET.reduceMotion,rf=SET.reduceFlashes;
 if(ttReal>0.4)versusSkippable=true;
 const vt=ttReal/(rm?0.55:1),READY=spritesOK()&&arenaReady();
 cv.style.cursor='default';
 const pc=ROSTER[pChar],ac=ROSTER[aChar],footY=Math.min(H*0.9,sB(30)),leftX=VIS.x+VIS.w*0.28,rightX=VIS.x+VIS.w*0.72;
 {const _bg=arenaBg();if(_bg)ctx.drawImage(_bg,0,0,W,H);else ctx.drawImage(sceneC,0,0,W,H);}
 ctx.save();ctx.globalAlpha=.86;ctx.fillStyle='#12141c';ctx.fillRect(0,0,W,H);ctx.globalAlpha=.55;let __vg=ctx.createRadialGradient(W/2,H*.4,50,W/2,H*.4,W*.72);__vg.addColorStop(0,'rgba(29,33,43,.7)');__vg.addColorStop(1,'rgba(11,13,19,.7)');ctx.fillStyle=__vg;ctx.fillRect(0,0,W,H);ctx.restore();
 if(versusRed){ctx.save();const rg=ctx.createRadialGradient(W/2,H/2,60,W/2,H/2,W*.62);rg.addColorStop(0,'rgba(179,58,43,0)');rg.addColorStop(1,'rgba(179,58,43,.22)');ctx.fillStyle=rg;ctx.fillRect(0,0,W,H);ctx.restore();}
 const terrP=clamp((vt-0.25)/0.55,0,1);
 if(terrP>0){ctx.save();ctx.globalAlpha=terrP*.13;let g=ctx.createLinearGradient(0,0,W*.42,0);g.addColorStop(0,pc.col);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W*.5,H);g=ctx.createLinearGradient(W,0,W*.58,0);g.addColorStop(0,ac.col);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(W*.5,0,W*.5,H);ctx.restore();}
 const kanP=clamp((vt-0.4)/0.5,0,1);
 if(kanP>0&&!rm){for(const sd of [0,1]){const sx=sd?W*.76:W*.24;ctx.save();srand(sd*13+7);ctx.globalAlpha=kanP*.05;ctx.fillStyle=NAVY_HI;ctx.textAlign='center';ctx.textBaseline='middle';for(const fm of FORMS){const kx=sx+(srnd()-.5)*280,ky=110+srnd()*470,ks=40+srnd()*70;ctx.font=ks+'px '+BRUSHF;ctx.fillText(fm.kanji,kx,ky);}ctx.restore();}}
 const fracP=clamp((vt-0.25)/0.5,0,1);
 if(fracP>0&&vFrac.complete&&vFrac.naturalWidth){ctx.save();ctx.beginPath();ctx.rect(0,0,W,fracP*H);ctx.clip();ctx.globalAlpha=rm?.5:.72;try{ctx.filter='invert(1)';}catch(e){}ctx.globalCompositeOperation='screen';ctx.drawImage(vFrac,0,0,W,H);ctx.restore();}
 const revP=rm?clamp((vt-0.2)/0.4,0,1):clamp((vt-0.6)/0.6,0,1);
 for(const S of [[leftX,pc,1],[rightX,ac,-1]]){const x=S[0],ch=S[1],fd=S[2];if(revP>0){ctx.save();ctx.globalAlpha=revP*.28;ctx.fillStyle='rgba(20,23,30,.9)';ctx.beginPath();ctx.ellipse(x,footY-4,86,15,0,0,7);ctx.fill();ctx.globalAlpha=revP*.8;ctx.strokeStyle='rgba(200,156,86,.55)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-60,footY+7);ctx.lineTo(x+60,footY+7);ctx.stroke();ctx.restore();ctx.save();ctx.globalAlpha=revP;drawCharPreview(ch,x,footY,400,fd);ctx.restore();}}
 const ambP=clamp((vt-0.7)/0.5,0,1);
 versusAmbient(pc.elem,pc.col,leftX,footY,ambP,ttReal,3);
 versusAmbient(ac.elem,ac.col,rightX,footY,ambP,ttReal,17);
 const nameP=clamp((vt-0.75)/0.4,0,1);
 if(nameP>0){for(const S of [[sL(80),pc,1],[sR(80),ac,-1]]){const x=S[0],ch=S[1],dir=S[2];ctx.save();ctx.globalAlpha=nameP;
  const cw2=134,chh=196,cx2=dir>0?x:x-cw2,cy2=sB(258),ec=cbCol({elem:ch.elem,col:ch.col});
  // placa: gradiente sutil + sombra que la eleva (sin caja plana)
  ctx.save();ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=26;ctx.shadowOffsetY=9;
  const _pg=ctx.createLinearGradient(0,cy2,0,cy2+chh);_pg.addColorStop(0,'rgba(25,28,37,.95)');_pg.addColorStop(1,'rgba(13,15,21,.8)');
  ctx.fillStyle=_pg;roundRectP(cx2,cy2,cw2,chh,11);ctx.fill();ctx.restore();
  // marco dorado fino interior (doble filo elegante)
  ctx.strokeStyle='rgba(200,156,86,.5)';ctx.lineWidth=1;roundRectP(cx2+4,cy2+4,cw2-8,chh-8,8);ctx.stroke();
  // acento de elemento: filo vertical en el borde interior
  ctx.fillStyle=ec;ctx.globalAlpha=nameP*.9;ctx.fillRect(dir>0?cx2+cw2-6:cx2+3,cy2+18,3,chh-36);ctx.globalAlpha=nameP;
  // sello del elemento
  sealChip(ctx,cx2+cw2/2,cy2+52,37,ch.seal,ec,dir*-.04);
  // kanji del nombre (vertical, pincel)
  ctx.fillStyle=NAVY_HI;ctx.font='30px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';
  const kj=ch.kanji;for(let ki=0;ki<kj.length;ki++)ctx.fillText(kj[ki],cx2+cw2/2,cy2+98+ki*30);
  // divisor dorado + romaji
  ctx.strokeStyle='rgba(200,156,86,.28)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx2+26,cy2+chh-46);ctx.lineTo(cx2+cw2-26,cy2+chh-46);ctx.stroke();
  ctx.font='700 12px '+SANSF;ctx.fillStyle=NAVY_PAPER;try{ctx.letterSpacing='3px'}catch(e){}ctx.fillText(ch.name,cx2+cw2/2,cy2+chh-28);try{ctx.letterSpacing='0px'}catch(e){}
  ctx.font='9px '+SANSF;ctx.fillStyle=ec;try{ctx.letterSpacing='2px'}catch(e){}ctx.fillText(L('el_'+ch.elem),cx2+cw2/2,cy2+chh-13);try{ctx.letterSpacing='0px'}catch(e){}
  ctx.restore();}}
 const clashP=clamp((vt-1.15)/0.65,0,1);
 if(clashP>0){
  if(clashP<1&&!rm){ctx.save();ctx.globalAlpha=(1-clashP)*.6;ctx.lineCap='round';ctx.strokeStyle=pc.col;ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(W*.22,H/2-20);ctx.lineTo(W*.5-(1-clashP)*W*.14,H/2-20);ctx.stroke();ctx.strokeStyle=ac.col;ctx.beginPath();ctx.moveTo(W*.78,H/2-20);ctx.lineTo(W*.5+(1-clashP)*W*.14,H/2-20);ctx.stroke();ctx.restore();}
  if(vt>=1.55){
   if(!versusClashSfx){versusClashSfx=true;playTone(210,52,.4,.09,'sawtooth');playNoise(.1,180,900,.05);}
   if(!versusShook&&!rm){versusShook=true;shakeT=Math.max(shakeT,rf?.1:.2);}
   const bp=clamp((vt-1.55)/0.25,0,1);
   if(bp<1){ctx.save();ctx.globalAlpha=(1-bp)*(rf?.5:.8);ctx.fillStyle=rf?'#141210':'#f4efe2';ctx.fillRect(0,0,W,H);ctx.restore();}
   if(vSplash.complete&&vSplash.naturalWidth){const ss=.5+bp*1.2;ctx.save();ctx.translate(W/2,H/2-20);ctx.globalAlpha=clamp(1.2-bp,0,1)*.9;try{ctx.filter='invert(1)';}catch(e){}ctx.globalCompositeOperation='screen';const sw=460*ss;ctx.drawImage(vSplash,-sw/2,-sw/2,sw,sw);ctx.restore();}
  }
  const st=clamp((vt-1.6)/0.28,0,1);
  if(st>0){ctx.save();ctx.translate(W/2,H/2-20);const ps=1.8-st*.8;ctx.scale(ps,ps);ctx.globalAlpha=st;const rgh=ctx.createRadialGradient(0,-4,0,0,-4,155);rgh.addColorStop(0,'rgba(244,239,226,.52)');rgh.addColorStop(.7,'rgba(244,239,226,.28)');rgh.addColorStop(1,'rgba(244,239,226,0)');ctx.fillStyle=rgh;ctx.beginPath();ctx.arc(0,-4,155,0,7);ctx.fill();ctx.fillStyle=NAVY_HI;ctx.font='170px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=18;ctx.shadowOffsetY=4;ctx.fillText('対',0,4);ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.restore();if(!versusStampSfx&&st>.3){versusStampSfx=true;sfx.stamp();}
   {const va=clamp((vt-1.85)/0.3,0,1);if(va>0){ctx.save();ctx.globalAlpha=va;ctx.translate(W/2,H/2+96);ctx.rotate(-.05);
    ctx.fillStyle='rgba(26,23,20,.2)';ctx.fillRect(-40+2,-19+3,80,38);
    ctx.fillStyle=RED;ctx.fillRect(-40,-19,80,38);
    ctx.strokeStyle='rgba(237,230,214,.6)';ctx.lineWidth=1.4;ctx.strokeRect(-36.5,-15.5,73,31);
    ctx.fillStyle=PAPER;ctx.font='900 21px '+SANSF;ctx.textAlign='center';ctx.textBaseline='middle';try{ctx.letterSpacing='5px'}catch(e){}ctx.fillText('VS',3,1);try{ctx.letterSpacing='0px'}catch(e){}
    ctx.restore();}}}
 }
 if(!versusHitSfx){versusHitSfx=true;playTone(115,42,.55,.11,'sine');playNoise(.12,80,420,.045);}
 const enterP=clamp(vt/0.35,0,1);
 if(enterP<1){ctx.save();ctx.globalAlpha=(1-enterP);ctx.fillStyle='#141210';ctx.fillRect(0,0,W,H);ctx.restore();}
 const prepP=clamp((vt-1.9)/0.4,0,1);
 if(prepP>0){ctx.save();ctx.globalAlpha=prepP*.85;ctx.fillStyle=NAVY_HI;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='16px '+SANSF;try{ctx.letterSpacing='4px'}catch(e){}ctx.fillText(L('vs_prepare'),W/2,sB(62));try{ctx.letterSpacing='0px'}catch(e){}ctx.globalAlpha=prepP*.5;ctx.fillStyle=NAVY_MUTE;ctx.font='11px '+SANSF;ctx.fillText((MODE==='practice'?L('m_practice'):L('m_duel'))+(READY?'':'  ·  '+L('vs_loading')),W/2,sB(40));ctx.restore();}
 if(versusSkippable){ctx.save();ctx.globalAlpha=coarse?.6:.4;ctx.fillStyle='rgba(216,178,110,.7)';ctx.font=(coarse?Math.max(11,px2u(12)):10)+'px '+SANSF;ctx.textAlign='right';ctx.textBaseline='alphabetic';ctx.fillText(L(showPad?'vs_skip_t':'vs_skip'),sR(24),sT(30));ctx.restore();}
 if(vt>=2.6&&!READY){ctx.save();ctx.globalAlpha=.3+.2*Math.sin(now/180);ctx.fillStyle=RED;ctx.beginPath();ctx.arc(W/2,sB(92),4,0,7);ctx.fill();ctx.restore();}
 if(vt>=2.6&&(READY||ttReal>7)&&!versusEnding){versusEnding=true;versusEndAt=ttReal;inkWipe('ink',()=>startFight(pendMode,pendPC,pendAC));}
 // red de seguridad: si por lo que sea la transicion no llego a ejecutarse, entra al combate igual
 if(versusEnding&&scene==='versus'&&ttReal-versusEndAt>2.2){versusEnding=false;versusEndAt=ttReal;startFight(pendMode,pendPC,pendAC);}
}
// ---------- menu state ----------
const T_MTN=.15,T_SUN=.7,T_K=1.0,T_KDUR=.5,T_KSTEP=.32,T_LAT=2.3,T_SLASH=2.7,T_SEAL=3.05,T_ITEMS=3.3,M_TOTAL=4.1;
let menuSealed=false,itemLand=[false,false,false,false,false,false],mParts=[],pets=[],mTrail=[],mLast={x:0,y:0},inkLoad=1,sealRingT=99,kanjiC=null,fontsOK=false,menuBgC=null,lastMenuT=0,kotoT=8,birdT=16,itemHA=[0,0,0,0,0,0],itemHov=[false,false,false,false,false,false],hoverIdx=-1,menuFocus=-1,selFocus=-1,setFocus=-1,pauseFocus=-1;
function skipIntro(){menuT=M_TOTAL;menuSealed=true;itemLand=[true,true,true,true,true,true]}
function blobClip(g,cx2,cy2,r,seed){g.beginPath();for(let a=0;a<=12;a++){const th=a/12*2*Math.PI;const rr=r*(1+.13*Math.sin(th*3+seed)+.09*Math.sin(th*5+seed*2));const px=cx2+Math.cos(th)*rr,py=cy2+Math.sin(th)*rr;a?g.lineTo(px,py):g.moveTo(px,py)}g.closePath();g.clip()}
function bakeKanji(){const chars=['落','書','き'];kanjiC=chars.map((ch,i)=>{const c=document.createElement('canvas');c.width=512;c.height=580;const g=c.getContext('2d');g.setTransform(2,0,0,2,0,0);
 srand(51+i);
 // soft wash under-layer
 g.save();g.filter='blur(6px)';g.globalAlpha=.35;g.font='214px '+BRUSHF;g.textAlign='center';g.textBaseline='middle';g.fillStyle=INK;g.translate(128,147);g.rotate((srnd()-.5)*.09);g.fillText(ch,0,2);g.restore();
 g.save();g.translate(128,147);g.rotate((srnd()-.5)*.09);
 g.font='214px '+BRUSHF;g.textAlign='center';g.textBaseline='middle';
 g.fillStyle=INK;g.fillText(ch,0,0);
 g.restore();
 for(let k=0;k<12;k++){const a=srnd()*6.3,rr=62+srnd()*76;const px=128+Math.cos(a)*rr,py=147+Math.sin(a)*rr;g.globalAlpha=.3+srnd()*.5;g.fillStyle=srnd()<.14?RED:INK;g.beginPath();g.arc(px,py,.7+srnd()*2.2,0,7);g.fill()}
 g.globalAlpha=1;g.globalCompositeOperation='destination-out';
 for(let k2=0;k2<420;k2++){g.globalAlpha=.2+srnd()*.4;g.fillRect(srnd()*256,srnd()*290,1+srnd()*1.8,1+srnd()*1.6)}
 g.globalCompositeOperation='source-over';g.globalAlpha=1;return c})}
function buildMenuBg(){
 menuBgC=document.createElement('canvas');menuBgC.width=W*2;menuBgC.height=H*2;const g=menuBgC.getContext('2d');g.setTransform(2,0,0,2,0,0);
 paperBase(g);
 let tg=g.createLinearGradient(0,0,0,150);tg.addColorStop(0,'rgba(214,198,168,.26)');tg.addColorStop(1,'rgba(214,198,168,0)');g.fillStyle=tg;g.fillRect(0,0,W,150);
 // real paintings from the reference sheet (composition like the original)
 if(refOK('landC')){
  const im=REFS.landC;
  const dw=W+60,dh=dw*((im.naturalHeight*.48)/(im.naturalWidth*.91)),bt=H+22-dh;
  const bc=document.createElement('canvas');bc.width=W*2;bc.height=H*2;const b2=bc.getContext('2d');b2.setTransform(2,0,0,2,0,0);
  b2.drawImage(im,im.naturalWidth*.09,im.naturalHeight*.52,im.naturalWidth*.91,im.naturalHeight*.48,-30,bt,dw,dh);
  b2.globalCompositeOperation='destination-out';
  let mg=b2.createLinearGradient(0,bt,0,bt+205);mg.addColorStop(0,'rgba(0,0,0,1)');mg.addColorStop(.4,'rgba(0,0,0,.96)');mg.addColorStop(.75,'rgba(0,0,0,.5)');mg.addColorStop(1,'rgba(0,0,0,0)');
  b2.fillStyle=mg;b2.fillRect(0,bt-10,W,217);
  b2.filter='blur(20px)';srand(41);
  for(let i=0;i<9;i++){const mx=i*(W/8)+srnd()*70-35,my=bt+12+srnd()*22;b2.fillStyle='rgba(0,0,0,.85)';b2.beginPath();b2.ellipse(mx,my,120+srnd()*70,24+srnd()*12,0,0,7);b2.fill()}
  for(let i=0;i<7;i++){const mx=i*(W/6)+srnd()*90-45,my=bt+60+srnd()*90;b2.fillStyle='rgba(0,0,0,.75)';b2.beginPath();b2.ellipse(mx,my,150+srnd()*90,30+srnd()*18,0,0,7);b2.fill()}
  b2.filter='none';b2.globalCompositeOperation='source-over';
  g.save();g.globalCompositeOperation='multiply';g.globalAlpha=.92;g.drawImage(bc,0,0,W,H);g.restore();
  if(refOK('sakura')){const sk=REFS.sakura;const hh=150,ww=sk.naturalWidth/sk.naturalHeight*hh;g.save();g.globalAlpha=.95;g.drawImage(sk,W-ww+34,-8,ww,hh);g.restore()}
 }else if(refOK('cliffsFall')){
  const w2=refDraw(g,'cliffsFall',-24,H-448,448,.94);
  if(refOK('pagodaMist'))refDraw(g,'pagodaMist',w2-96,H-318,318,.88);
 }else{
  washPoly(g,[[-40,700],[-20,470],[70,300],[150,420],[210,330],[270,480],[330,560],[360,700]],.2);
  washPoly(g,[[40,700],[110,480],[190,560],[260,610],[300,700]],.28);
  waterfall(g,150,400,220,40);
  washTrees(g,90,320,70,9,.34);
  washTrees(g,240,500,60,7,.3);
  pagoda(g,152,392,34);
  drips(g,140,660,10,50,.22);
  washPoly(g,[[1050,700],[1120,430],[1200,530],[1270,470],[1310,700]],.1);
  washTrees(g,1200,470,54,5,.16);
 }
 // mist
 g.save();g.filter='blur(11px)';g.fillStyle='rgba(237,230,214,.9)';g.fillRect(-20,540,520,80);g.restore();
 // collector frame
 g.strokeStyle='rgba(26,23,20,.22)';g.lineWidth=1;g.strokeRect(18.5,18.5,W-37,H-37);
 g.strokeStyle='rgba(26,23,20,.5)';g.lineWidth=2;g.lineCap='butt';
 [[20,20,1,1],[W-20,20,-1,1],[20,H-20,1,-1],[W-20,H-20,-1,-1]].forEach(([cx2,cy2,dx,dy])=>{g.beginPath();g.moveTo(cx2+dx*16,cy2);g.lineTo(cx2,cy2);g.lineTo(cx2,cy2+dy*16);g.stroke()});
 // margin annotation column
 g.save();g.fillStyle='rgba(179,58,43,.75)';g.beginPath();g.arc(42,180,2.6,0,7);g.fill();
 g.fillStyle='rgba(26,23,20,.42)';g.font='13px '+BRUSHF;g.textAlign='center';g.textBaseline='middle';
 const mk='墨の決闘';for(let i=0;i<mk.length;i++)g.fillText(mk[i],42,206+i*23);
 g.restore();

}
const LATIN='RAKUGAKI';

// ---------- input ----------
addEventListener('keydown',e=>{
 audio();startMusic();keys[e.code]=true;
 if(wipe)return;
 if(scene==='fight'&&!paused&&!e.repeat&&myF()&&!myF().dead){const MF=myF();if(e.code==='KeyE'){if((MF.parryCd||0)>0)pressBuf.KeyE=performance.now();else doParry(MF);}if(e.code==='ShiftLeft'&&!e.repeat)doDash(MF,MF.face>=0?1:-1);if(e.code==='KeyA'||e.code==='KeyD'){const nowD=performance.now();if(nowD-(dashTap[e.code]||0)<270)doDash(MF,e.code==='KeyA'?-1:1);dashTap[e.code]=nowD;}}
 if(scene==='fight'&&MODE==='practice'&&e.code==='KeyC'){inkWipe('ink',()=>{selMode='practice';scene='select';});}
 if(e.code==='Escape'){if(scene==='fight'&&TUT.on){tutExit();}else if(scene==='fight'){paused=!paused;if(netActive())netSend({t:'pz',on:paused});}else if(scene==='versus'){if(netActive())skipVersus();else inkWipe('ink',()=>{scene='select';});}else if(scene==='lobby'){netClose();inkWipe('wash',()=>{scene='menu';skipIntro();});}else if(scene!=='menu'){netLeave();inkWipe('wash',()=>{scene='menu';skipIntro();});}}
 if(scene==='menu'){if(menuT<M_TOTAL){if(e.code==='Enter'||e.code==='Space')skipIntro();}else if(e.code==='ArrowDown'||e.code==='ArrowRight'){menuFocus=(menuFocus<0?0:(menuFocus+1)%6);playTone(520,720,.06,.04);}else if(e.code==='ArrowUp'||e.code==='ArrowLeft'){menuFocus=(menuFocus<0?5:(menuFocus+5)%6);playTone(520,720,.06,.04);}else if(e.code==='Enter'||e.code==='Space')menuActivate(menuFocus<0?0:menuFocus);}
 if(scene==='settings'&&!uiCur){if(e.code==='ArrowDown'){setFocus=(setFocus+1)%SETROWS.length;playTone(520,720,.06,.04);}else if(e.code==='ArrowUp'){setFocus=(setFocus<=0?SETROWS.length-1:setFocus-1);playTone(520,720,.06,.04);}else if((e.code==='Enter'||e.code==='Space'||e.code==='ArrowRight')&&setFocus>=0){cycleSet(SETROWS[setFocus]);announce(L(SETROWS[setFocus].labelK));}}
 if(scene==='lobby'&&(e.code==='KeyC'||e.code==='Enter')){copyLink();}
 if(scene==='select'&&!uiCur){if(e.code==='ArrowRight'||e.code==='ArrowDown'){selFocus=(selFocus+1)%ROSTER.length;playTone(520,720,.06,.04);}else if(e.code==='ArrowLeft'||e.code==='ArrowUp'){selFocus=(selFocus<=0?ROSTER.length-1:selFocus-1);playTone(520,720,.06,.04);}else if(e.code==='Enter'||e.code==='Space'){beginVersus(selMode,selFocus<0?0:selFocus);}}
 if(scene==='fight'&&TUT.on&&e.code==='Enter'){if(TUT.done){TUT={on:false};beginVersus('duel',pChar,undefined);}else{tutSkip();}return;}
 if(scene==='victory'&&(e.code==='Enter'||e.code==='KeyR'))requestRematch();
 if(scene==='versus'&&(e.code==='Enter'||e.code==='Space'||e.code==='KeyR'))skipVersus();
 if(scene==='fight'&&paused&&!e.repeat){
  const _pn=Math.max(1,pauseHits.length);
  if(e.code==='ArrowDown'){pauseFocus=(pauseFocus+1)%_pn;playTone(520,720,.06,.04);}
  else if(e.code==='ArrowUp'){pauseFocus=(pauseFocus<=0?_pn-1:pauseFocus-1);playTone(520,720,.06,.04);}
  else if(e.code==='KeyR'){pauseAction('restart');}
  else if(e.code==='Enter'&&pauseFocus>=0&&pauseHits[pauseFocus]){pauseAction(pauseHits[pauseFocus].id);}
 }
 if(scene==='fight'&&paused&&e.code==='KeyM'){pauseAction('menu');}
 if(scene==='victory'&&(e.code==='Backspace'||e.code==='Delete')){sig=[];sigCur=null;e.preventDefault();}
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;resetTouchStick();padPtr.clear();});
addEventListener('visibilitychange',()=>{if(document.hidden){for(const k in keys)keys[k]=false;resetTouchStick();padPtr.clear();}});
addEventListener('keyup',e=>{keys[e.code]=false;if((e.code==='Space'||e.code==='KeyW'||e.code==='ArrowUp')&&scene==='fight'&&myF()&&!myF().dead&&myF().vy<-260)myF().vy=-260;});
function mpos(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
cv.addEventListener('contextmenu',e=>e.preventDefault());

// ---------- unified pointer input (mouse · touch · pen) ----------
// (coarse se declara arriba del todo: fit() lo necesita antes de llegar aqui)
let showPad=coarse,drawMode='spell';   // touch left-draw routes to: 'spell' | 'wood'
let touchDir=0,touchJumpHeld=false,touchDropHeld=false,touchJumpAssistT=0;
const TOUCH_JUMP_MIN_HOLD=.28,GROUND_JUMP_SPEED=900;
let drawPid=null;                      // pointerId currently painting a stroke
const padPtr=new Map();                // pointerId -> held control id
const touchStick={pid:null,dx:0,dy:0,dir:0,jump:false,drop:false,sector:-1};
// One eight-way digital stick on the left, combat actions on the right. The center stays clear for drawing.
// Sizes are specified in physical CSS pixels, so targets remain usable across phone densities.
function padGeom(){
 const big=px2u(68)/2, mid=px2u(58)/2, sml=px2u(48)/2, joy=px2u(124)/2, gap=px2u(10);
 // Keep the thumb docks just inside the safe area so they cover less of the fighters.
 const bx=px2u(18), by=px2u(16);
 return {big:big,mid:mid,sml:sml,joy:joy,gap:gap,bx:bx,by:by};
}
function padButtons(){
 const G=padGeom(),b=G.big,m=G.mid,s=G.sml,j=G.joy,g=G.gap;
 const lx=pL(G.bx+j), rx=pR(G.bx+b), yb=pB(G.by+b), jy=pB(G.by+j), top=yb-(b+m+g*1.15);
 const armed=padExitArm&&performance.now()-padExitArm<2500;
 return[
  {id:'stick',x:lx,y:jy,r:j,g:'動',s:'pad_joystick',group:'move',kind:'joystick'},
  // Right thumb: strike is primary, dash/parry share the upper guard row, and ink/technique mode stays inward.
  {id:'melee',x:rx,                 y:yb, r:b, g:'打', s:'pad_melee', group:'act', kind:'attack'},
  {id:'mode', x:rx-(b*2+g),         y:yb, r:s, g:drawMode==='wood'?MODE2K[(myF()&&myF().elem)||'wind']:'墨', s:drawMode==='wood'?'pad_brush':'pad_ink', group:'act', kind:'mode'},
  {id:'dash', x:rx,                 y:top, r:m, g:'迅', s:'pad_dash', group:'act', kind:'dash'},
  {id:'parry',x:rx-(b*2+g),         y:top, r:m, g:'弾', s:'pad_parry', group:'act', kind:'guard'},
  {id:'menu', x:pR(px2u(26)+s*.72), y:pT(px2u(150)), r:px2u(46)/2,
   g:armed?'出':'戻', s:armed?'pad_exit2':'pad_exit', group:'menu', kind:'menu'},
 ]
}
function padHit(p){
 let best=null,bestD=Infinity;
 for(const b of padButtons()){const d=dist(p.x,p.y,b.x,b.y),hit=b.r+(b.kind==='joystick'?px2u(12):(b.kind==='utility'||b.kind==='mode'?8:11));if(d<=hit&&d<bestD){best=b;bestD=d;}}
 return best;
}let wipe=null,padExitArm=0,lastFsScene=null;
// Una transicion NUNCA puede perderse: si se pedia otra mientras habia un barrido en curso,
// el callback se descartaba en silencio y la escena se quedaba colgada (VS eterno en online).
function inkWipe(mode,fn){
 if(wipe){
  if(wipe.fired){try{if(fn)fn()}catch(_){ }}                       // el barrido ya cambio de escena: aplica ya
  else{const prev=wipe.fn;wipe.fn=function(){try{if(prev)prev()}catch(_){ }if(fn)fn();};}  // encadena
  return;
 }
 wipe={t:0,mode:mode||'wash',fn:fn,fired:false,seed:(Math.floor(performance.now())%9973)|0};}
function inkEdge(x,dir){
 const w=48,gx0=dir>0?x-w:x+w,gx1=dir>0?x+6:x-6,g=ctx.createLinearGradient(gx0,0,gx1,0);
 g.addColorStop(0,'rgba(26,23,20,1)');g.addColorStop(1,'rgba(26,23,20,0)');
 ctx.fillStyle=g;ctx.fillRect(Math.min(gx0,gx1),0,w+8,H);
 ctx.fillStyle=INK;const _sd=seedN;srand((wipe&&wipe.seed)||1);
 for(let i=0;i<7;i++){const yy=srnd()*H,len=24+srnd()*80,hh=16+srnd()*46;ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(x+dir*len,yy+hh*.5);ctx.lineTo(x,yy+hh);ctx.closePath();ctx.fill();}
 seedN=_sd;
}
function renderWipe(dt){
 if(!wipe)return;
 wipe.t+=dt/0.5;
 if(wipe.t>=0.5&&!wipe.fired){wipe.fired=true;try{if(wipe.fn)wipe.fn()}catch(_){wipe=null;return}}
 const p=Math.min(1,wipe.t),mode=SET.reduceMotion?'wash':wipe.mode;
 ctx.save();ctx.setTransform(SS,0,0,SS,0,0);
 if(mode==='wash'){
  const a=p<0.5?(p/0.5):(1-(p-0.5)/0.5);
  ctx.globalAlpha=Math.min(1,a*1.06);ctx.fillStyle=PAPER;ctx.fillRect(0,0,W,H);
 }else{
  ctx.fillStyle=INK;
  if(p<0.5){const edge=W*(p/0.5);ctx.fillRect(0,0,edge,H);inkEdge(edge,1);}
  else{const edge=W*((p-0.5)/0.5);ctx.fillRect(edge,0,W-edge,H);inkEdge(edge,-1);}
 }
 ctx.restore();
 if(wipe.t>=1)wipe=null;
}
function menuActivate(i){if(i===0)inkWipe('ink',()=>{selMode='duel';scene='select';});else if(i===1)inkWipe('ink',()=>{selMode='online';netHostStart();});else if(i===2)inkWipe('ink',()=>{selMode='practice';scene='select';});else if(i===3)inkWipe('ink',()=>{beginTutorial();});else if(i===4)inkWipe('wash',()=>{scene='settings';});}
function menuItemY(i){return sT(122)+i*74;}
function menuHit(p){for(let i=0;i<5;i++){const bx=Math.min(1020,sR(260)),by=menuItemY(i);if(p.x>bx-30&&p.x<bx+190&&p.y>by-30&&p.y<by+44)return i}return -1}
function cycleElem(){elemIdx=(elemIdx+1)%4;const el=ELEMS[elemIdx];slips.push({x:fighters[0].x+44,y:fighters[0].y-196,t:.9,txt:ELEMK[el],sub:L('sub_element'),col:INK});playTone(430,640,.08,.05)}
function refreshTouchHeld(){
 touchDir=touchStick.pid===null?0:touchStick.dir;
 touchJumpHeld=touchStick.pid!==null&&touchStick.jump;
 touchDropHeld=touchStick.pid!==null&&touchStick.drop;
}
function resetTouchStick(pid){
 if(pid!==undefined&&touchStick.pid!==pid)return;
 touchStick.pid=null;touchStick.dx=0;touchStick.dy=0;touchStick.dir=0;touchStick.jump=false;touchStick.drop=false;touchStick.sector=-1;
 refreshTouchHeld();
}
function updateTouchStick(p,b){
 const dx=p.x-b.x,dy=p.y-b.y,mag=Math.hypot(dx,dy),travel=b.r*.46;
 const scale=mag>travel?travel/mag:1;
 let dir=0,jump=false,drop=false,sector=-1;
 if(mag>=b.r*.19){
  sector=(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8;
  const axes=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]][sector];
  dir=axes[0];jump=axes[1]<0;drop=axes[1]>0;
 }
 const jumpStarted=jump&&!touchStick.jump;
 touchStick.dx=dx*scale;touchStick.dy=dy*scale;touchStick.dir=dir;touchStick.jump=jump;touchStick.drop=drop;touchStick.sector=sector;
 if(jumpStarted)touchJumpAssistT=Math.max(touchJumpAssistT,TOUCH_JUMP_MIN_HOLD);
 refreshTouchHeld();
}
function drawTouchStick(b,base,fightersOnScreen){
 const active=touchStick.pid!==null,sector=touchStick.sector;
 let near=0;for(const q of fightersOnScreen){const d=Math.hypot(q.x-b.x,Math.max(0,q.y-90-b.y));if(d<b.r+110)near=Math.max(near,1-d/(b.r+110));}
 const alpha=(active?.94:base*.9)*(1-near*.42);
 ctx.save();ctx.globalAlpha=alpha;ctx.shadowColor='rgba(0,0,0,.34)';ctx.shadowBlur=18;ctx.shadowOffsetY=7;
 ctx.fillStyle='rgba(237,230,214,.33)';ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.fill();ctx.shadowColor='transparent';
 ctx.strokeStyle=active?'rgba(179,58,43,.96)':'rgba(26,23,20,.72)';ctx.lineWidth=active?2.8:1.7;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.stroke();
 ctx.strokeStyle='rgba(26,23,20,.24)';ctx.lineWidth=1.1;ctx.beginPath();ctx.arc(b.x,b.y,b.r*.70,0,7);ctx.stroke();
 if(sector>=0){const a=sector*Math.PI/4;ctx.fillStyle='rgba(179,58,43,.14)';ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.arc(b.x,b.y,b.r*.88,a-Math.PI/8,a+Math.PI/8);ctx.closePath();ctx.fill();}
 for(let i=0;i<8;i++){const a=i*Math.PI/4,ro=b.r*.84,ri=b.r*(i%2? .76:.70);ctx.strokeStyle=i===sector?'rgba(179,58,43,.95)':'rgba(26,23,20,.34)';ctx.lineWidth=i===sector?2.8:1.25;ctx.beginPath();ctx.moveTo(b.x+Math.cos(a)*ri,b.y+Math.sin(a)*ri);ctx.lineTo(b.x+Math.cos(a)*ro,b.y+Math.sin(a)*ro);ctx.stroke();}
 ctx.fillStyle='rgba(26,23,20,.70)';ctx.font=Math.max(10,b.r*.20)+'px '+SANSF;ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText('‹',b.x-b.r*.72,b.y);ctx.fillText('›',b.x+b.r*.72,b.y);ctx.font=Math.max(10,b.r*.18)+'px '+BRUSHF;ctx.fillText('跳',b.x,b.y-b.r*.72);ctx.fillText('下',b.x,b.y+b.r*.72);
 const kx=b.x+(active?touchStick.dx:0),ky=b.y+(active?touchStick.dy:0),kr=b.r*.31;
 ctx.shadowColor='rgba(0,0,0,.38)';ctx.shadowBlur=12;ctx.shadowOffsetY=5;ctx.fillStyle=active?'rgba(245,237,218,.92)':'rgba(237,230,214,.76)';ctx.beginPath();ctx.arc(kx,ky,kr,0,7);ctx.fill();ctx.shadowColor='transparent';
 ctx.strokeStyle=active?'#b33a2b':'rgba(26,23,20,.75)';ctx.lineWidth=active?2.6:1.5;ctx.beginPath();ctx.arc(kx,ky,kr,0,7);ctx.stroke();
 ctx.fillStyle=active?'#b33a2b':INK;ctx.font=(kr*.88)+'px '+BRUSHF;ctx.fillText('動',kx,ky+1);ctx.restore();
}
function drawPad(){
 if(!showPad||scene!=='fight')return;
 const buttons=padButtons(),held=[...padPtr.values()];
 // Fade the docks while drawing, but keep enough contrast to find an emergency defence button.
 const drawing=drawPid!==null&&strokePts.length>2,base=drawing?.26:.58,lab=Math.max(9,px2u(10));
 const fightersOnScreen=[];
 for(const f of fighters)fightersOnScreen.push({x:(f.x-cam.x)*cam.z+W/2,y:(f.y-cam.y)*cam.z+H*.62});
 // A quiet connector makes each thumb dock readable as a unit without covering the drawing field.
 for(const group of ['move','act']){
  const dock=buttons.filter(b=>b.group===group),xs=dock.map(b=>b.x),cx=(Math.min(...xs)+Math.max(...xs))/2,top=Math.min(...dock.map(b=>b.y-b.r));
  ctx.save();ctx.globalAlpha=base*.42;ctx.strokeStyle=group==='act'?'rgba(179,58,43,.65)':'rgba(237,230,214,.52)';ctx.lineWidth=1.5;
  if(dock.length>1){ctx.beginPath();for(let i=0;i<dock.length;i++){const b=dock[i];if(i)ctx.lineTo(b.x,b.y);else ctx.moveTo(b.x,b.y);}ctx.stroke();}
  ctx.fillStyle=group==='act'?'rgba(237,194,181,.84)':'rgba(237,230,214,.82)';ctx.font=Math.max(8,px2u(9))+'px '+SANSF;ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillText(L(group==='act'?'pad_actions':'pad_move').toUpperCase(),cx,top-Math.max(10,px2u(12)));ctx.restore();
 }
 for(const b of buttons){
  if(b.kind==='joystick'){drawTouchStick(b,base,fightersOnScreen);continue;}
  const on=held.includes(b.id),armed=b.id==='menu'&&padExitArm&&performance.now()-padExitArm<2500;
  let near=0;for(const q of fightersOnScreen){const d=Math.hypot(q.x-b.x,Math.max(0,q.y-90-b.y));if(d<b.r+96)near=Math.max(near,1-d/(b.r+96));}
  const isPrimary=b.kind==='jump'||b.kind==='attack',isGuard=b.kind==='guard',isMode=b.kind==='mode';
  const accent=armed?RED:(isPrimary?'#b33a2b':isGuard?'#58798c':isMode?'#8b6d3c':'#1a1714');
  ctx.save();ctx.globalAlpha=on?.97:base*(1-near*.48);
  ctx.fillStyle=isPrimary?'rgba(237,230,214,.76)':(isGuard?'rgba(220,231,230,.64)':'rgba(237,230,214,.54)');ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.fill();
  if(isPrimary||on){ctx.fillStyle=isPrimary?'rgba(179,58,43,.13)':'rgba(179,58,43,.10)';ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.fill();}
  ctx.strokeStyle=on?RED:accent;ctx.globalAlpha*=on?1:.82;ctx.lineWidth=on?3.2:(isPrimary?2.5:1.6);ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.stroke();
  ctx.globalAlpha=on?.98:base*(1-near*.48);ctx.fillStyle=armed?RED:(isMode&&drawMode==='wood'?'#6a5638':INK);ctx.font=(b.r*(b.s?.73:.88))+'px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(b.g,b.x,b.y-(b.s?b.r*.16:0)+2);
  if(b.s){ctx.font=lab+'px '+SANSF;ctx.fillStyle=armed?RED:accent;ctx.fillText(L(b.s).toUpperCase(),b.x,b.y+b.r-lab*1.08);}
  ctx.restore();
 }
}
cv.addEventListener('pointerdown',e=>{
 audio();startMusic();bgA.play().catch(()=>{});samVid.play().catch(()=>{});const p=mpos(e);Object.assign(mouse,p);mouse.down=true;mouse.btn=e.button;
 if(e.pointerType==='touch'||e.pointerType==='pen')showPad=true;
 try{cv.setPointerCapture(e.pointerId)}catch(_){}
 if(wipe){mouse.down=false;return}
 if(scene==='menu'){if(menuT<M_TOTAL){skipIntro();return}if(p.x>sL(104)&&p.x<sL(330)&&p.y>sB(46)&&p.y<sB(14)){inkWipe('wash',()=>{scene='credits';});return}if(Math.abs(p.x-W/2)<92&&p.y>sB(32)&&p.y<sB(10)){try{window.open('https://mcebral.com','_blank','noopener')}catch(_){}return}const i=menuHit(p);if(i>=0)menuActivate(i);return}
 if(scene==='forms'){if(panelBack&&p.x>panelBack.x&&p.x<panelBack.x+panelBack.w&&p.y>panelBack.y&&p.y<panelBack.y+panelBack.h){inkWipe('wash',()=>{scene='menu';skipIntro();});return}
  if(coarse){const i=formCardHit(p);if(i>=0){if(formHover>=0&&formHover!==i&&FORMS[formHover])stopForm(FORMS[formHover].id);formHover=i;if(FORMS[i]){stopForm(FORMS[i].id);playForm(FORMS[i].id);}return}}
  inkWipe('wash',()=>{scene='menu';skipIntro();});return}
 if(scene==='credits'){for(const h of credHits){if(h.url&&p.x>h.x&&p.x<h.x+h.w&&p.y>h.y&&p.y<h.y+h.h){try{window.open(h.url,'_blank','noopener')}catch(_){}return}}if(panelBack&&p.x>panelBack.x&&p.x<panelBack.x+panelBack.w&&p.y>panelBack.y&&p.y<panelBack.y+panelBack.h)inkWipe('wash',()=>{scene='menu';skipIntro();});return}
 if(scene==='howto'){if(panelBack&&p.x>panelBack.x&&p.x<panelBack.x+panelBack.w&&p.y>panelBack.y&&p.y<panelBack.y+panelBack.h)inkWipe('wash',()=>{scene='menu';skipIntro();});return}
 if(scene==='versus'){skipVersus();return}
 if(scene==='lobby'){if(panelBack&&p.x>panelBack.x&&p.x<panelBack.x+panelBack.w&&p.y>panelBack.y&&p.y<panelBack.y+panelBack.h){netClose();inkWipe('wash',()=>{scene='menu';skipIntro();});return}for(const b2 of lobbyHits){if(p.x>b2.x&&p.x<b2.x+b2.w&&p.y>b2.y&&p.y<b2.y+b2.h){if(b2.id==='copy')copyLink();else if(b2.id==='retry')netRetry();return}}return}
 if(scene==='select'){if(panelBack&&p.x>panelBack.x&&p.x<panelBack.x+panelBack.w&&p.y>panelBack.y&&p.y<panelBack.y+panelBack.h){inkWipe('wash',()=>{scene='menu';skipIntro();});return}for(const r of selHits){if(p.x>r.x&&p.x<r.x+r.w&&p.y>r.y&&p.y<r.y+r.h){beginVersus(selMode,r.idx);return;}}return;}
 if(scene==='settings'){if(panelBack&&p.x>panelBack.x&&p.x<panelBack.x+panelBack.w&&p.y>panelBack.y&&p.y<panelBack.y+panelBack.h){inkWipe('wash',()=>{scene='menu';skipIntro();});return}if(setBack&&p.x>setBack.x&&p.x<setBack.x+setBack.w&&p.y>setBack.y&&p.y<setBack.y+setBack.h){inkWipe('wash',()=>{scene='menu';skipIntro();});return}for(const rr of setHits){if(p.x>rr.x&&p.x<rr.x+rr.w&&p.y>rr.y&&p.y<rr.y+rr.h){cycleSet(rr.row);return}}return}
 if(scene==='victory'){for(const b of vicHits){if(p.x>b.x&&p.x<b.x+b.w&&p.y>b.y&&p.y<b.y+b.h){victoryAction(b.act);return}}if(winner===myF()&&sigBox&&p.x>sigBox.x&&p.x<sigBox.x+sigBox.w&&p.y>sigBox.y&&p.y<sigBox.y+sigBox.h){sigPid=e.pointerId;const q=sigN(p);sigCur=[q];if(netActive())netSend({t:'sigdn',x:q.x,y:q.y});}return}
 if(scene==='fight'){
  if(TUT.on&&TUT.done){TUT={on:false};beginVersus('duel',pChar,undefined);return}
  if(paused){for(const b of pauseHits){if(p.x>b.x&&p.x<b.x+b.w&&p.y>b.y&&p.y<b.y+b.h){pauseAction(b.id);return}}return}
  if(showPad){const b=padHit(p);if(b){
   if(b.id==='stick'){if(touchStick.pid!==null&&touchStick.pid!==e.pointerId)return;touchStick.pid=e.pointerId;padPtr.set(e.pointerId,b.id);updateTouchStick(p,b);return}
   if(b.id==='menu'){const nowE=performance.now();if(!padExitArm||nowE-padExitArm>2500){padExitArm=nowE;try{playTone(420,320,.08,.05)}catch(_){}return}padExitArm=0;paused=true;if(netActive()){netSend({t:'bye'});netClose();}inkWipe('ink',()=>{scene='menu';skipIntro();});return}
   const MF=myF();if(b.id==='melee'){if(MF&&!MF.dead)meleeStrike(MF);return}if(b.id==='dash'){if(MF&&!MF.dead)doDash(MF,MF.face>=0?1:-1);return}if(b.id==='parry'){if(MF&&!MF.dead)doParry(MF);return}
   if(b.id==='mode'){drawMode=drawMode==='wood'?'spell':'wood';const MF2=myF();if(MF2)slips.push({x:MF2.x,y:MF2.y-150,t:.8,txt:drawMode==='wood'?MODE2K[(myF()&&myF().elem)||'wind']:'墨',sub:drawMode==='wood'?L('sub_mode2_'+((myF()&&myF().elem)||'wind')):L('sub_ink'),col:INK});return}
  }}
  if(drawPid===null){drawPid=e.pointerId;const wood=(e.pointerType==='mouse'?e.button===0:(showPad&&drawMode==='wood'));strokeBtn=wood?2:0;const pw=scr2w(p);strokePts=[{x:pw.x,y:pw.y,t:performance.now()}];}
 }
});
cv.addEventListener('pointermove',e=>{const p=mpos(e);Object.assign(mouse,p);if(scene==='menu')menuFocus=-1;
 if(padPtr.get(e.pointerId)==='stick'&&touchStick.pid===e.pointerId){const b=padButtons().find(q=>q.id==='stick');if(b)updateTouchStick(p,b);return}
 if(e.pointerId===drawPid&&scene==='fight'&&strokePts.length){const cg=e.getCoalescedEvents&&e.getCoalescedEvents();const evs=(cg&&cg.length)?cg:[e];for(const ce of evs){const q=scr2w(mpos(ce));const l=strokePts[strokePts.length-1];if(dist(l.x,l.y,q.x,q.y)>2.5){stampInk(l,q,strokeBtn);strokePts.push({x:q.x,y:q.y,t:ce.timeStamp||performance.now()});if(strokePts.length>256)strokePts.shift();if(++brushTick%3===0)sfx.brush();}}}
 if(e.pointerId===sigPid&&scene==='victory'&&sigCur){const q=sigN(p),l=sigCur[sigCur.length-1];
  if(Math.hypot(q.x-l.x,q.y-l.y)>0.006){sigCur.push(q);if(netActive())netSend({t:'sigmv',x:q.x,y:q.y});}}
});
function endPointer(e){
 if(padPtr.has(e.pointerId)){const id=padPtr.get(e.pointerId);padPtr.delete(e.pointerId);if(id==='stick')resetTouchStick(e.pointerId);else refreshTouchHeld();if(!padPtr.size&&drawPid===null)mouse.down=false;return}
 if(e.pointerId===sigPid){sigPid=null;if(sigCur&&sigCur.length>1)sig.push(sigCur);sigCur=null;if(netActive())netSend({t:'sigup'});return}
 if(e.pointerId===drawPid){
  drawPid=null;mouse.down=false;
  if(scene==='fight'&&strokePts.length){
   let len=0;for(let i=1;i<strokePts.length;i++)len+=dist(strokePts[i-1].x,strokePts[i-1].y,strokePts[i].x,strokePts[i].y);
   const enoughShape=strokePts.length>=6&&len>=(strokeBtn===2?28:60);if(!enoughShape){if(strokeBtn===2)meleeStrike(myF());}else finishStroke(strokePts,strokeBtn);
   strokePts=[];
  }
 }
}
cv.addEventListener('pointerup',endPointer);
cv.addEventListener('pointercancel',endPointer);
function basicAttack(f){
 if(!f||f.dead||scene!=='fight'||roundIntroT>0||f.pending||(f.basicCd||0)>0)return;
 if(tutStep===2&&f===fighters[0]){tutStep=3;tutT=0;}
 const el=f.elem,oy=f.y-64,d=aimDir(f,f.x,oy);
 let g;
 if(el==='fire')g={type:'bfire',dir:d};
 else if(el==='water')g={type:'bwater',dir:d};
 else if(el==='wind')g={type:'bwind',dir:d};
 else{const tg=fighters[0]===f?fighters[1]:fighters[0];const wx=tg&&!tg.dead?clamp((f.x+tg.x)/2,f.x-220,f.x+220):f.x+f.face*130;g={type:'earthwall',x:wx,y:GROUND-150};}
 if(f.mana>=(COST[g.type]||0))f.basicCd=.34;cast(f,g,null);
}

// identidad por elemento: melee (clic izq) y cast usan cada uno SU animacion y su tinta
const MELEE_K={
 fire:{cd:.26,cdD:.38,reach:120,dmg:11,dmgD:17,kb:380,kbD:240,burn:.6},
 water:{cd:.3,cdD:.42,reach:128,dmg:12,dmgD:19,kb:420,kbD:260,slow:.5},
 wind:{cd:.24,cdD:.34,reach:126,dmg:10,dmgD:16,kb:520,kbD:300},
 earth:{cd:.36,cdD:.48,reach:142,dmg:14,dmgD:20,kb:560,kbD:320,armor:.18}};
const MELEE_ANIM={fire:'attack1',water:'attack2',wind:'attack1',earth:'attack2'};
const CAST_ANIM={fire:'attack2',water:'attack1',wind:'attack2',earth:'attack1'};
function meleeInk(f,ox,oy,ex,ey,down){
 const e=f.elem;
 inkfx.push({kind:'mslash',elem:e,ox:ox,oy:oy,ex:ex,ey:ey,face:f.face,t:0,seed:((f.x*7)|0)});
 if(e==='fire'){for(let i=0;i<4;i++)parts.push({x:ex+R(-8,8),y:ey+R(-8,8),vx:f.face*R(60,180),vy:R(-120,-30),life:R(.2,.4),r:R(1.4,2.6),col:Math.random()<.5?RED:'#8E2318',grav:-40});}
 else if(e==='water'){for(let i=0;i<4;i++)parts.push({x:ex+R(-6,6),y:ey+R(-10,4),vx:R(-40,90)*f.face,vy:R(-60,40),life:R(.25,.45),r:R(1.4,2.6),col:'rgba(43,76,126,.7)',grav:300});}
 else if(e==='earth'){for(let i=0;i<5;i++)parts.push({x:ex+R(-10,10),y:ey+R(-4,10),vx:R(-90,90),vy:R(-140,-40),life:R(.25,.5),r:R(1.6,3.4),col:Math.random()<.4?'#6a5638':'rgba(26,23,20,.6)',grav:520});shakeT=Math.max(shakeT,.1);}
}
function castInk(f){
 const e=f.elem,ox=f.x+f.face*22,oy=f.y-66;
 if(e==='fire'){inkGather(ox,oy,RED);}
 else if(e==='water'){for(let i=0;i<8;i++){const a=i/8*6.28;parts.push({x:ox+Math.cos(a)*26,y:oy+Math.sin(a)*26,vx:-Math.cos(a)*R(60,140),vy:-Math.sin(a)*R(60,140),life:R(.15,.3),r:R(1.6,3),col:'rgba(43,76,126,.75)',grav:0});}}
 else if(e==='wind'){for(let i=0;i<3;i++)parts.push({x:ox-f.face*R(20,60),y:oy+R(-18,18),vx:f.face*R(220,380),vy:R(-30,30),life:R(.14,.26),r:R(1.2,2.2),col:'rgba(26,23,20,.55)',grav:0});}
 else{for(let i=0;i<7;i++)parts.push({x:f.x+R(-20,20),y:f.y-4,vx:R(-60,60),vy:R(-160,-60),life:R(.25,.45),r:R(1.8,3.6),col:Math.random()<.4?'#6a5638':'rgba(26,23,20,.55)',grav:560});shakeT=Math.max(shakeT,.08);}
}
function meleeStrike(f,downOpt){
 if(!f||f.dead||scene!=='fight'||roundIntroT>0||(f.hitT||0)>.15||(f.meleeCd||0)>0)return;
 const down=(downOpt!==undefined)?!!downOpt:!!(keys.KeyS||keys.ArrowDown||touchDropHeld);
 if(down&&f.elem==='earth')f.slamPending=true; // pisotón sísmico al aterrizar
 if(tutStep===2&&f===fighters[0]){tutStep=3;tutT=0;}
 const MK=MELEE_K[f.elem]||MELEE_K.fire;
 f.meleeCd=down?MK.cdD:MK.cd;f.pose=.42;f.curAtk=MELEE_ANIM[f.elem]||'attack1';f.kvx=(f.kvx||0)+f.face*140;
 if(MK.armor)f.inv=Math.max(f.inv||0,MK.armor);
 const reach=down?MK.reach+22:MK.reach,ox=f.x+f.face*36,oy=f.y-(down?46:64);
 if(down&&!f.grounded)f.vy=Math.max(f.vy,780);
 const ex=ox+f.face*reach,ey=oy+(down?70:6);
 const o=strokeOutline([{x:ox,y:oy-(down?8:26)},{x:ex,y:ey}],down?16:13,18,26);
 if(o)echoes.push({poly:o,t:.26,col:down?'rgba(179,58,43,.85)':'rgba(26,23,20,.85)'});
 muzzle(ox,oy,Math.atan2(ey-oy,ex-ox),down?RED:'rgba(26,23,20,.7)');
 meleeInk(f,ox,oy,ex,ey,down);
 try{sfx.whoosh()}catch(_){}
 const tg=fighters[0]===f?fighters[1]:fighters[0];
 if(tg&&!tg.dead){const dxf=(tg.x-f.x)*f.face,dyv=tg.y-f.y;
  if(dxf>-24&&dxf<reach&&(down?(dyv>-30&&dyv<150):(Math.abs(dyv)<96))){damage(tg,down?MK.dmgD:MK.dmg,f,'melee');launch(tg,down?-220:-330);tg.kvx=(tg.kvx||0)+f.face*(down?MK.kbD:MK.kb);
   if(MK.burn&&tg.hp>0)tg.burn=Math.max(tg.burn||0,MK.burn);
   if(MK.slow&&tg.hp>0)tg.slow=Math.max(tg.slow||0,MK.slow);}}
 for(const c of clones){if(c._dead||c.owner===f)continue;const dxf=(c.x-f.x)*f.face;if(dxf>-24&&dxf<reach&&Math.abs(c.y-f.y)<110){killClone(c);}}
}

function doDash(f,dir){
 if(!f||f.dead||roundIntroT>0||(f.hitT||0)>.15||(f.dashCd||0)>0||(f.dashT||0)>0)return;
 if(!f.grounded){const maxAir=f.elem==='wind'?2:1;if((f.airDashN||0)>=maxAir)return;f.airDashN=(f.airDashN||0)+1;}
 f.dashT=.16;f.dashDir=dir;f.face=dir;f.inv=f.elem==='earth'?.28:.18;f.dashCd=.38;f.sq=-.14;f.ghostT=0;
 if((f.meleeCd||0)>0||(f.basicCd||0)>0){f.meleeCd=0;f.basicCd=0;f.pose=0;}  // dash-cancel: corta la recuperación y premia el encadenado
 
 if(f.elem==='water'){f.slow=0;f.burn=0;}
 if(f.elem==='fire'&&f.grounded){const lo=Math.min(f.x,f.x+dir*150);if(flameZones.length>=3)flameZones.shift();flameZones.push({x:lo,w:150,t:1.0,owner:f});}
 for(let i=0;i<10;i++)parts.push({x:f.x-dir*R(0,30),y:f.y-R(6,60),vx:-dir*R(60,220),vy:R(-40,40),life:R(.2,.4),r:R(1.4,3),col:'rgba(26,23,20,.5)',grav:60});
 try{playNoise(.12,700,1600,.05)}catch(_){}
}
function doParry(f){
 if(!f||f.dead||roundIntroT>0||(f.hitT||0)>.15||(f.parryCd||0)>0)return;
 f.parryT=.2;f.parryCd=.55;f.pose=.26;
 for(let i=0;i<8;i++)parts.push({x:f.x+f.face*24,y:f.y-64,vx:f.face*R(20,120),vy:R(-60,20),life:R(.15,.3),r:R(1.2,2.2),col:GOLD,grav:80});
 try{playTone(760,900,.1,.04,'triangle')}catch(_){}
}
function parryOk(f,src){
 sting('parry');
 freezeT=Math.max(freezeT,.13);shakeT=Math.max(shakeT,.18);punchT=Math.max(punchT,.16);
 rings.push({x:f.x,y:f.y-64,t:.5,a0:Math.random()*6.3});
 for(let i=0;i<16;i++){const a=Math.random()*6.3;parts.push({x:f.x+f.face*30,y:f.y-64,vx:Math.cos(a)*R(260,460),vy:Math.sin(a)*R(260,460),life:R(.2,.4),r:R(1.6,3),col:i%2?GOLD:RED,grav:120})}
 slips.push({x:f.x,y:f.y-150,t:1,txt:'弾',sub:L('sub_parry'),col:GOLD});
 f.mana=Math.min(100,f.mana+18);
 if(src&&!src.dead){src.hitT=.45;src.pending=null;src.kvx=(src.kvx||0)-(Math.sign(src.x-f.x)||1)*380;}
 try{playTone(1320,1760,.18,.05,'sine')}catch(_){}
}

// ---------- casting ----------
// ---------- registro de hechizos: FUENTE UNICA DE VERDAD ----------
// Anadir un hechizo dibujado = una entrada aqui con form:true. De ella se
// derivan coste, kanji, nombre, glifo del HUD, leyenda y galeria de Formas.
// (El comportamiento va en executeSpell; el reconocimiento del gesto en classify/TPL.)
const SPELLS=[
 {id:'wind',  form:true,  kanji:'風', name:'WIND SLASH',    cost:12, gesture:'line',     desc:'slash that pushes',           glyph:[[0,6],[24,4]],                                                                         demoPts:[{x:-95,y:26},{x:0,y:2},{x:95,y:-22}]},
 {id:'fire',  form:true,  kanji:'火', name:'FIREBALL',      cost:25, gesture:'zigzag',   desc:'burning bolt · ignites wood', glyph:[[0,10],[7,2],[13,9],[19,1],[24,8]],                                                    demoPts:genZig(4,false).filter((p,i)=>i%3===0)},
 {id:'water', form:true,  kanji:'水', name:'WATER JET',     cost:18, gesture:'spiral',   desc:'jet · douses fire',           glyph:[[12,5],[18,7],[17,12],[10,13],[6,8],[10,3],[16,3],[20,8],[18,14],[9,16],[3,9],[8,1]],   demoPts:genSpiral(true).filter((p,i)=>i%3===0)},
 {id:'bolt',  form:true,  kanji:'雷', name:'SKY BOLT',      cost:26, gesture:'vertical', desc:'sky strike where drawn',      glyph:[[13,0],[11,16]],                                                                       demoPts:[{x:6,y:-95},{x:-2,y:0},{x:4,y:95}]},
 {id:'pillar',form:true,  kanji:'土', name:'EARTH PILLAR',  cost:30, gesture:'triangle', desc:'earth rises · launches',      glyph:[[4,14],[12,2],[20,14],[4,14]],                                                         demoPts:genTri(true).filter((p,i)=>i%2===0)},
 {id:'shield',form:true,  kanji:'円', name:'VEIL SHIELD',   cost:22, gesture:'circle',   desc:'veil blocks one hit',         glyph:[[12,2],[19,5],[21,12],[15,16],[7,15],[3,9],[6,3],[12,2]],                               demoPts:genCircle(true).filter((p,i)=>i%2===0)},
 {id:'bfire',    form:false, kanji:'火', name:'FIRE BOLT',  cost:8},
 {id:'bwater',   form:false, kanji:'水', name:'WATER PUSH', cost:7},
 {id:'bwind',    form:false, kanji:'風', name:'WIND CUT',   cost:6},
 {id:'earthwall',form:false, kanji:'土', name:'INK WALL',   cost:14},
];
const SPELL=Object.fromEntries(SPELLS.map(s=>[s.id,s]));
const FORMS=SPELLS.filter(s=>s.form);
// medios de tinta para la pagina 型: video real (se dibuja al hacer hover) + still (reposo), compuestos en 'multiply' sobre la carta clara
const formVid={},formStill={};
FORMS.forEach(s=>{
 const v=document.createElement('video');v.src='art/form-'+s.id+'.mp4';v.muted=true;v.loop=false;v.playsInline=true;v.preload='auto';try{v.playbackRate=1.7}catch(_){}formVid[s.id]=v;
 const im=new Image();im.src='art/form-'+s.id+'.png';formStill[s.id]=im;
});
let formHover=-1;
function formCardHit(p){const sx=(p.x-VIS.x)/(VIS.w/W),sy=(p.y-VIS.y)/(VIS.h/H);
 const gx0=74,gy0=182,gw=W-148,gh=H-244,gap=26,cols=3,rows=2,cw=(gw-gap*(cols-1))/cols,ch=(gh-gap*(rows-1))/rows;
 for(let i=0;i<FORMS.length;i++){const col=i%cols,row=(i/cols)|0,x=gx0+col*(cw+gap),y=gy0+row*(ch+gap);if(sx>=x&&sx<=x+cw&&sy>=y&&sy<=y+ch)return i;}return -1;}
function playForm(id){const v=formVid[id];if(!v)return;try{v.currentTime=0;v.play().catch(()=>{})}catch(_){}}
function stopForm(id){const v=formVid[id];if(!v)return;try{v.pause();v.currentTime=0}catch(_){}}
function vReady(v){return v&&v.readyState>=2&&v.videoWidth>0;}
function imReady(im){return im&&im.complete&&im.naturalWidth>0;}
const COST=Object.fromEntries(SPELLS.map(s=>[s.id,s.cost]));
const KANJI=Object.fromEntries(SPELLS.map(s=>[s.id,s.kanji]));
const NAME=Object.fromEntries(SPELLS.map(s=>[s.id,s.name]));
// identidad de hechizos: espiral/vertical/triangulo/zigzag cambian por elemento — estas tablas
// son la UNICA fuente de verdad para kanji/nombre/corto/descripcion de cada variante.
const SPELLVAR={
 wind:{fire:{k:'火',es:'LÁTIGO DE FUEGO',en:'FIRE LASH',esD:'chispazo veloz que prende',enD:'a quick searing flick',esS:'LÁTIGO',enS:'LASH'},
       water:{k:'水',es:'LÁTIGO DE AGUA',en:'WATER WHIP',esD:'fusta que empapa',enD:'a soaking whip',esS:'FUSTA',enS:'WHIP'},
       wind:{k:'風',es:'TAJO DE VIENTO',en:'WIND SLASH',esD:'corte que empuja',enD:'a slash that pushes',esS:'TAJO',enS:'SLASH'},
       earth:{k:'礫',es:'GUIJARRO',en:'PEBBLE SHOT',esD:'canto veloz que golpea',enD:'a fast stone jab',esS:'CANTO',enS:'PEBBLE'}},
 water:{fire:{k:'炎',es:'TIERRA ARDIENTE',en:'BURNING GROUND',esD:'prende el suelo ante ti',enD:'sets the ground ahead ablaze',esS:'BRASAS',enS:'EMBERS'},
        water:{k:'分',es:'CLON DE AGUA',en:'WATER CLONE',esD:'señuelo que estalla y apaga',enD:'a decoy that bursts and douses',esS:'CLON',enS:'CLONE'},
        earth:{k:'震',es:'TERREMOTO',en:'EARTHQUAKE',esD:'pinchos que avanzan',enD:'spikes that march forward',esS:'SISMO',enS:'QUAKE'},
        wind:{k:'旋',es:'TORNADO',en:'TORNADO',esD:'columna que eleva',enD:'a column that lifts',esS:'TORNADO',enS:'TORNADO'}},
 bolt:{fire:{k:'槍',es:'LANZA DE MAGMA',en:'MOLTEN SPEAR',esD:'cae donde dibujas',enD:'falls where drawn',esS:'LANZA',enS:'SPEAR'},
       water:{k:'滴',es:'GOTA DEL CIELO',en:'SKY DROP',esD:'cae y empapa',enD:'falls and soaks',esS:'GOTA',enS:'DROP'},
       earth:{k:'棘',es:'PINCHO DE TIERRA',en:'GROUND SPIKE',esD:'la tierra estalla bajo el rival',enD:'earth bursts underfoot',esS:'PINCHO',enS:'SPIKE'},
       wind:{k:'雷',es:'RAYO CELESTE',en:'SKY BOLT',esD:'cae donde lo dibujas',enD:'sky strike where drawn',esS:'RAYO',enS:'BOLT'}},
 pillar:{fire:{k:'噴',es:'ERUPCIÓN',en:'ERUPTION',esD:'columna de fuego que lanza',enD:'a fire column that launches',esS:'ERUPCIÓN',enS:'ERUPT'},
        water:{k:'泉',es:'GÉISER',en:'GEYSER',esD:'chorro que lanza al aire',enD:'a jet that hurls skyward',esS:'GÉISER',enS:'GEYSER'},
        earth:{k:'柱',es:'PILAR DE TIERRA',en:'EARTH PILLAR',esD:'la tierra sube · impulsa',enD:'earth rises · launches',esS:'PILAR',enS:'PILLAR'},
        wind:{k:'台',es:'PELDAÑO DE AIRE',en:'AIR STEP',esD:'plataforma de un uso',enD:'a one-use platform',esS:'PELDAÑO',enS:'STEP'}},
 fire:{fire:{k:'火',es:'BOLA DE FUEGO',en:'FIREBALL',esD:'proyectil ardiente · prende la madera',enD:'burning bolt · ignites wood',esS:'BOLA',enS:'BALL'},
       water:{k:'玉',es:'ORBE DE AGUA',en:'WATER ORB',esD:'orbe que empapa y frena',enD:'an orb that soaks and slows',esS:'ORBE',enS:'ORB'},
       earth:{k:'岩',es:'ROCA',en:'BOULDER',esD:'peñasco que empuja',enD:'a boulder that shoves',esS:'ROCA',enS:'ROCK'},
       wind:{k:'嵐',es:'RÁFAGA',en:'GALE',esD:'vendaval que corta',enD:'a cutting gale',esS:'RÁFAGA',enS:'GALE'}}};
function spellVar(type,elem){const v=SPELLVAR[type];return v?v[elem]:null}
function spellKanji(type,elem){const v=spellVar(type,elem);return v?v.k:KANJI[type]}
function spellName(type,elem){const v=spellVar(type,elem);return v?(LANG==='es'?v.es:v.en):L('name_'+type)}
function spellShort(type,elem){const v=spellVar(type,elem);return v?(LANG==='es'?v.esS:v.enS):L('elem_'+type)}
function spellDescV(type,elem){const v=spellVar(type,elem);return v?(LANG==='es'?v.esD:v.enD):L('desc_'+type)}
const KITLINES={
 fire:{es:['pincel: brasas · dash que incendia','espiral → tierra ardiente'],en:['brush: embers · igniting dash','spiral → burning ground']},
 water:{es:['pincel: niebla · dash que limpia','espiral → clon señuelo'],en:['brush: mist · cleansing dash','spiral → decoy clone']},
 wind:{es:['pincel: tablones · doble salto','espiral → tornado'],en:['brush: planks · double jump','spiral → tornado']},
 earth:{es:['pincel: piedra · dash blindado','espiral → terremoto'],en:['brush: stone · armored dash','spiral → earthquake']}};
const MODE2K={wind:'\u6728',fire:'\u708e',water:'\u9727',earth:'\u5ca9'};
function mode2Stroke(pts,f){
 if(scene==='fight'&&roundIntroT>0)return;
 if(TUT.on&&f===fighters[0])TUT.flags.tech=1;
 const e=f.elem;if(e==='wind')buildPlanks(pts,f);else if(e==='fire')fireDash(pts,f);else if(e==='water')waterCurrent(pts,f);else earthWalls(pts,f);
}
function groundSpans(pts){const sim=rdp(pts,7),spans=[];for(let i=1;i<sim.length;i++){const a=sim[i-1],b=sim[i];const my=(a.y+b.y)/2;if(my<GROUND-110)continue;const lo=Math.max(24,Math.min(a.x,b.x)),hi=Math.min(W-24,Math.max(a.x,b.x));if(hi-lo>=30)spans.push({x:lo,w:hi-lo});}return spans;}
function fireDash(pts,f){
 if((f.fireDashCd||0)>0){slips.push({x:f.x,y:f.y-70,t:.9,txt:'待',sub:L('mode2_cd'),col:'#8a8378'});sfx.fail();return}
 const sim=rdp(pts,9);if(sim.length<2){sfx.fail();return}
 let len=0;for(let i=1;i<sim.length;i++)len+=dist(sim[i-1].x,sim[i-1].y,sim[i].x,sim[i].y);
 if(len<70){slips.push({x:pts[0].x,y:pts[0].y-40,t:1,txt:'禁',sub:L('mode2_far'),col:'#8a8378'});sfx.fail();return}
 const CAP=330;let acc=0;const cut=[sim[0]];   // limita el alcance: nada de teletransporte cruzando la arena
 for(let i=1;i<sim.length;i++){const d=dist(sim[i-1].x,sim[i-1].y,sim[i].x,sim[i].y);if(acc+d>CAP){const u=(CAP-acc)/d;cut.push({x:sim[i-1].x+(sim[i].x-sim[i-1].x)*u,y:sim[i-1].y+(sim[i].y-sim[i-1].y)*u});break;}acc+=d;cut.push(sim[i]);}
 const cost=clamp(Math.min(len,CAP)*0.16,36,64);
 if(f.mana<cost){slips.push({x:f.x,y:f.y-120,t:1.1,txt:'墨切れ',sub:L('sub_noink'),col:'#8a8378'});f.inkShake=.25;sfx.fail();return}
 f.mana-=cost;
 f.fireDash={pts:[{x:f.x,y:Math.min(f.y-30,GROUND)}].concat(cut).map(pp=>({x:clamp(pp.x,70,WORLD-70),y:pp.y})),seg:0,t:0,hit:false};
 f.fireDashCd=1.5;f.inv=Math.max(f.inv||0,.4);f.dashT=0;f.burn=0;
 sfx.fire();
}
function waterCurrent(pts,f){
 const sim=rdp(pts,9);if(sim.length<2){sfx.fail();return}
 let len=0;for(let i=1;i<sim.length;i++)len+=dist(sim[i-1].x,sim[i-1].y,sim[i].x,sim[i].y);
 if(len<80){slips.push({x:pts[0].x,y:pts[0].y-40,t:1,txt:'禁',sub:L('mode2_far'),col:'#8a8378'});sfx.fail();return}
 const cost=clamp(len*0.11,36,60);
 if(f.mana<cost){slips.push({x:f.x,y:f.y-120,t:1.1,txt:'墨切れ',sub:L('sub_noink'),col:'#8a8378'});f.inkShake=.25;sfx.fail();return}
 f.mana-=cost;
 if(currents.length>=1)currents.shift();   // SOLO 1 corriente a la vez
 currents.push({pts:sim,t:2.4,owner:f,seed:(sim[0].x*3)|0});
 scarWet(sim[0].x,GROUND-8,40);sfx.water();
}
function earthWalls(pts,f){
 const sim=rdp(pts,10);
 let minx=1e9,maxx=-1e9,sy=0;for(const q of sim){minx=Math.min(minx,q.x);maxx=Math.max(maxx,q.x);sy+=q.y;}
 sy/=sim.length;                                  // altura media del trazo = alto del muro
 const span=Math.max(maxx-minx,40);
 const cx=clamp((minx+maxx)/2,64,WORLD-64);
 const w=clamp(span,70,240);                       // ancho = anchura del trazo
 const h=clamp(GROUND-sy,60,170);                  // alto = cuánto has subido el trazo
 const cost=clamp(w*0.16,30,52);
 if(f.mana<cost){slips.push({x:f.x,y:f.y-120,t:1.1,txt:'墨切れ',sub:L('sub_noink'),col:'#8a8378'});f.inkShake=.25;sfx.fail();return}
 for(const ft of fighters){if(!ft.dead&&Math.abs(ft.x-cx)<w/2+22){slips.push({x:pts[0].x,y:pts[0].y-40,t:1,txt:'禁',sub:L('sub_tooclose'),col:'#8a8378'});sfx.fail();return}}
 if(barriers.length>=3){const old=barriers.shift();splat(old.x,GROUND-old.h/2,'rgba(26,23,20,.5)');}
 f.mana-=cost;
 barriers.push({x:cx,w:w,h:0,hMax:h,hp:150,life:5,seed:(cx*7)|0});
 shakeT=.16;sfx.pillar();
}
function finishStroke(pts,btn){
 const f=myF();if(!f||f.dead)return;
 if(btn===2){mode2Stroke(pts,f);return}
 const g=classify(pts);
 if(!g){splat(pts[pts.length-1].x,pts[pts.length-1].y,'rgba(26,23,20,.5)');slips.push({x:pts[pts.length-1].x,y:pts[pts.length-1].y-40,t:1,txt:'型',sub:L('sub_norec'),col:'#8a8378'});sfx.fail();return}
 cast(f,g,pts);
}
// direccion de punteria: apunta al rival vivo (mismo criterio que ya usa la IA)
function aimDir(f,ox,oy){
 const tgt=fighters[0]===f?fighters[1]:fighters[0];
 if(!tgt||tgt.dead)return f.face>=0?0:Math.PI;
 return Math.atan2((tgt.y-70)-oy,tgt.x-ox);
}
function cast(f,g,pts){
 if(scene==='fight'&&roundIntroT>0)return;
 const cost=COST[g.type];
 if(f.mana<cost){slips.push({x:f.x,y:f.y-120,t:1.1,txt:'墨切れ',sub:L('sub_noink'),col:'#8a8378'});f.inkShake=.25;sfx.fail();return}
 f.mana-=cost;
 if(TUT.on&&f===fighters[0])TUT.gesture=g.type;
 f.inkFlash=.2;
 if(tutStep>=0&&f===fighters[0]){if(tutStep===0&&g.type==='wind'){tutStep=1;tutT=0;}else if(tutStep===1&&g.type==='water'){tutStep=2;tutT=0;}}// punteria asistida: los hechizos elementales DIBUJADOS se dirigen al rival (antes la direccion salia del trazo = caotica)
 {const oy2=f.y-64,ad=aimDir(f,f.x,oy2);
  if(g.type==='wind'||g.type==='fire')g.dir=ad;
  else if(g.type==='water'){g.cx=f.x+Math.cos(ad)*120;g.cy=oy2+Math.sin(ad)*120;}}
 f.pose=.5;f.vx-=f.face*30;castInk(f);
 if(spritesOK()){f.pending=g;f.pendT=0;f.curAtk=CAST_ANIM[f.elem]||'attack2';
  const isB=g.type==='bfire'||g.type==='bwater'||g.type==='bwind'||g.type==='earthwall';
  f.pendFrame=isB?(f===fighters[0]?2:1):CH[f.char.spr].act[f.curAtk];
  if(g.dir!==undefined){const oy2=f.y-64;echoes.push({poly:strokeOutline([{x:f.x,y:oy2},{x:f.x+Math.cos(g.dir)*26,y:oy2+Math.sin(g.dir)*26}],6,2,10),t:.2,col:'rgba(26,23,20,.65)'})}
 }
 if(pts&&pts.length>2){
  let ecol=g.type==='fire'?RED:(g.type==='wind'?'rgba(26,23,20,.4)':'rgba(26,23,20,.85)');
  const perfect=(g.score||0)>=.86;
  if(perfect){ecol=GOLD;const tip=pts[pts.length-1];for(let i=0;i<12;i++)parts.push({x:tip.x,y:tip.y,vx:R(-140,140),vy:R(-180,-20),life:R(.3,.6),r:R(1.2,2.6),col:GOLD,grav:340});playTone(1046,1568,.35,.05,'sine')}
  echoes.push({poly:strokeOutline(pts,11,26,40),t:perfect?.8:.55,col:ecol});
 }
 slips.push({x:f.x+(f.face>0?46:-46),y:f.y-165,t:1.3,txt:spellKanji(g.type,f.elem),sub:spellName(g.type,f.elem),col:(g.score||0)>=.86?GOLD:(g.type==='fire'?RED:INK)});
 if(MODE==='practice'&&g.score!==undefined)slips.push({x:f.x-(f.face>0?-52:52),y:f.y-214,t:1.5,txt:'型',sub:((g.score*100)|0)+L('pct_form'),col:(g.score||0)>=.86?GOLD:INK});
 if(!f.pending)executeSpell(f,g);
}
function muzzle(x,y,d,col){
 for(let i=0;i<6;i++){const a2=d+R(-.7,.7),sp=R(120,300);parts.push({x:x+Math.cos(d)*18,y:y+Math.sin(d)*18,vx:Math.cos(a2)*sp,vy:Math.sin(a2)*sp,life:R(.15,.3),r:R(1.2,2.4),col,grav:200})}
 punchT=Math.max(punchT,.07);shakeT=Math.max(shakeT,.07);shakeDir=Math.cos(d)>=0?1:-1;
}
function executeSpell(f,g){
 const ox=f.x,oy=f.y-64;
 if(g.type==='wind'){const d=g.dir;projs.push({type:'wind',slash:true,x:ox+Math.cos(d)*26,y:oy+Math.sin(d)*26,vx:Math.cos(d)*720,vy:Math.sin(d)*720,r:15,life:.85,owner:f,rot:d,trail:[],fx:elemProjFX(f.elem),fxs:3,elem:f.elem});f.face=Math.cos(d)<0?-1:1;muzzle(ox,oy,d,'rgba(26,23,20,.7)');sfx.whoosh();}
 else if(g.type==='fire'){const d=g.dir;projs.push({type:'fire',x:ox+Math.cos(d)*26,y:oy+Math.sin(d)*26,vx:Math.cos(d)*520,vy:Math.sin(d)*520,r:14,life:1.6,owner:f,rot:d,trail:[],age:0,fx:elemProjFX(f.elem),fxs:3.2,elem:f.elem});f.face=Math.cos(d)<0?-1:1;muzzle(ox,oy,d,RED);inkGather(ox+Math.cos(d)*26,oy+Math.sin(d)*26,RED);sfx.fire();}
 else if(g.type==='water'){if(f.elem==='fire'){burningGround(f);}else if(f.elem==='water'){waterClone(f);}else if(f.elem==='earth'){earthquake(f);}else if(f.elem==='wind'){windTornado(f);}else{const d=Math.atan2((g.cy??oy)-oy,(g.cx??ox)-ox);cones.push({x:ox,y:oy,dir:d,t:.5,owner:f});f.face=Math.cos(d)<0?-1:1;applyWater(f,ox,oy,d);scarWet(ox+Math.cos(d)*150,GROUND-10,44);for(let i2=0;i2<12;i2++){const a2=d+R(-.5,.5),sp=R(180,430);parts.push({x:ox+Math.cos(d)*20,y:oy+Math.sin(d)*20,vx:Math.cos(a2)*sp,vy:Math.sin(a2)*sp-40,life:R(.25,.5),r:R(1.5,3),col:WATER,grav:500})}sfx.water();}}
 else if(g.type==='bolt'){boltFor(f,g);}
 else if(g.type==='pillar'){structureFor(f,g);}
 else if(g.type==='shield'){f.shield=1;f.shieldT=3.5;if(f.elem==='wind'){f.deflect=1;spawnFX('wind',f.x,f.y-64,{scale:3.4});}else{spawnFX('portal',f.x,f.y-66,{scale:2.6});}sfx.shield();}
 else if(g.type==='bfire'){const d=g.dir;projs.push({type:'fire',dart:true,pierce:1,dmg:9,x:ox+Math.cos(d)*26,y:oy+Math.sin(d)*26,vx:Math.cos(d)*880,vy:Math.sin(d)*880,r:9,life:1.0,owner:f,rot:d,trail:[],fx:elemProjFX(f.elem),fxs:2,elem:f.elem});f.face=Math.cos(d)<0?-1:1;muzzle(ox,oy,d,RED);sfx.fire();}
 else if(g.type==='bwind'){const d=g.dir;applyGale(f,ox,oy,d);inkfx.push({kind:'gale',x:ox,y:oy,aim:d,t:0,seed:(ox*7)|0});f.face=Math.cos(d)<0?-1:1;muzzle(ox,oy,d,'rgba(26,23,20,.6)');sfx.whoosh();}
 else if(g.type==='bwater'){const d=g.dir;cones.push({x:ox,y:oy,dir:d,t:.38,owner:f,rng:180});inkfx.push({kind:'wfan',x:ox,y:oy,aim:d,t:0,seed:(ox*7)|0});f.face=Math.cos(d)<0?-1:1;applyWater(f,ox,oy,d,180,430,6);for(let i2=0;i2<10;i2++){const a2=d+R(-.5,.5),sp=R(160,380);parts.push({x:ox+Math.cos(d)*20,y:oy+Math.sin(d)*20,vx:Math.cos(a2)*sp,vy:Math.sin(a2)*sp-40,life:R(.22,.45),r:R(1.5,3),col:WATER,grav:500})}sfx.water();}
 else if(g.type==='earthwall'){const dir=f.face>=0?1:-1;quakes.push({x:f.x+dir*42,dir:dir,i:0,max:4,cd:0,owner:f,dmg:8,scale:2.6,launch:-430});shakeT=Math.max(shakeT,.22);sfx.pillar();}
}
function splat(x,y,col){for(let i=0;i<10;i++)parts.push({x,y,vx:R(-160,160),vy:R(-220,40),life:R(.3,.7),r:R(1.5,4),col,grav:600})}
// la tinta se REUNE hacia un punto (la bola de fuego se "genera" desde cero)
function inkGather(x,y,col){for(let i=0;i<16;i++){const a=Math.random()*6.3,dd=R(28,66);parts.push({x:x+Math.cos(a)*dd,y:y+Math.sin(a)*dd,vx:-Math.cos(a)*R(150,320),vy:-Math.sin(a)*R(150,320),life:R(.1,.2),r:R(1.4,3),col:col||RED,grav:0})}}
// explosion de tinta al impactar: salpicadura radial + doble onda enso + tinta depositada
function inkExplode(x,y,power){power=power||1;spawnFX('explosion',x,y,{scale:2.6+1.4*power});
 rings.push({x,y,t:.5,a0:Math.random()*6.3});rings.push({x,y,t:.72,a0:Math.random()*6.3});
 for(let i=0;i<Math.round(28*power);i++){const a=Math.random()*6.3,sp=R(120,540)*power;parts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:R(.22,.6),r:R(1.6,5),col:Math.random()<.5?RED:(Math.random()<.5?'#8E2318':'rgba(26,23,20,.75)'),grav:R(200,560)})}
 for(let i=0;i<Math.round(11*power);i++){const a=Math.random()*6.3,dd=R(4,38)*power;ictx.drawImage(Math.random()<.5?daubRed:daubInk,x+Math.cos(a)*dd-11,y+Math.sin(a)*dd-11,22,22)}
 punchT=Math.max(punchT,.16);shakeT=Math.max(shakeT,.22*power);sfx.fire();}
// ============ FUEGO DE TINTA — Ember-Gash + nucleo hueco (sustituye pixel-art) ============
// ADN compartido: pincelada seca en coma, arco de daubInk con "flying white" (papel desnudo)
function emberGash(c,cx,cy,ang,len,w,seed){
 srand(seed|0);
 const dx=Math.cos(ang),dy=Math.sin(ang),nx=-dy,ny=dx,steps=Math.min(16,Math.max(4,Math.round(len/(w*.55))));
 for(let s=0;s<=steps;s++){
  if(srnd()<.34)continue;                                  // ~34% saltado -> blanco volador
  const u=s/steps, curve=Math.sin(u*3.14159)*w*.55*((seed&1)?1:-1);
  const px=cx+dx*len*u+nx*curve, py=cy+dy*len*u+ny*curve, ww=w*(1-u*.55)*(.7+srnd()*.45);
  c.drawImage(daubInk,px-ww+(srnd()-.5)*w*.4,py-ww+(srnd()-.5)*w*.4,ww*2,ww*2);
 }
 const mu=.42+srnd()*.2, mx=cx+dx*len*mu, my=cy+dy*len*mu;   // rasgado de papel nitido cruzando
 c.save();c.globalAlpha=.82;c.fillStyle=PAPER;c.beginPath();c.ellipse(mx,my,len*.16,w*.13,ang,0,7);c.fill();c.restore();
}
// nucleo hueco ardiente: hueco de papel + brasa daubRed + arco rojo pulsante (el UNICO rojo)
function hotCore(c,x,y,r,age){
 c.save();
 c.fillStyle=PAPER;c.globalAlpha=.9;c.beginPath();c.arc(x,y,r*.68,0,7);c.fill();      // hueco de washi desnudo
 c.globalAlpha=1;c.drawImage(daubRed,x-r*.65,y-r*.65,r*1.3,r*1.3);                    // brasa humeda
 const pulse=(SET.reduceFlashes||SET.reduceMotion)?1:1+.18*Math.sin((age||0)*30);
 c.globalAlpha=.95;c.fillStyle=RED;c.beginPath();c.arc(x,y,r*.42*pulse,0,7);c.fill();  // brasa brillante latiendo
 c.restore();
}
// fuego procedural (marco local: ctx ya trasladado a p.x,p.y y rotado p.rot -> +x = avance)
function drawInkFire(c,p){
 const t=performance.now()/1000, seed=(p.seed||(p.seed=(Math.random()*9999)|0));
 if(p.fx==='moltenspear')drawInkSpear(c,p,t,seed); else drawInkFireball(c,p,t,seed);
}
function drawInkFireball(c,p,t,seed){
 const r=(p.r||14), gs=clamp((p.age||1)/.1,0,1), basic=(p.dmg===10), S=basic?.85:1.1;
 srand(seed+(SET.reduceMotion?0:Math.floor(t*22)));
 c.save();c.globalAlpha=gs;
 // cuerpo de llama: lengua de tinta afilada apuntando al avance (+x)
 c.fillStyle='rgba(26,23,20,.92)';
 c.beginPath();
 c.moveTo(r*2.0*S,0);
 c.quadraticCurveTo(r*.1*S,-r*1.2*S,-r*2.6*S,-r*.5*S);
 c.quadraticCurveTo(-r*1.1*S,0,-r*2.9*S,r*.35*S);
 c.quadraticCurveTo(r*.0*S,r*1.1*S,r*2.0*S,0);
 c.closePath();c.fill();
 // lenguas que lamen hacia atras/arriba (dry brush)
 for(let k=0;k<(basic?2:4);k++){const a=3.14159+(srnd()-.5)*1.15, off=(srnd()-.5)*r*1.3;
  emberGash(c,-r*1.1+off,-r*.15+off*.4,a,r*(1.7+srnd()*1.4),r*(.3+srnd()*.22),seed+k*7);}
 // aura caliente al frente
 c.globalAlpha=gs*.5;c.drawImage(daubRed,r*.35-r*1.35,-r*1.15,r*2.7,r*2.3);
 // nucleo molten latiendo
 hotCore(c,r*.8*S,0,r*.98*S,p.age);
 // chispas
 c.globalAlpha=gs;for(let i=0;i<(basic?3:6);i++){const a=3.14159+(srnd()-.5)*1.4,d=r*(1.5+srnd()*2.3);
  c.fillStyle=srnd()<.5?RED:'rgba(26,23,20,.8)';c.beginPath();c.arc(Math.cos(a)*d,Math.sin(a)*d-r*.3,r*.12*(1+srnd()),0,7);c.fill();}
 c.restore();
}
function drawInkSpear(c,p,t,seed){
 const r=(p.r||15), gs=clamp((p.age||1)/.1,0,1);
 srand(seed+(SET.reduceMotion?0:Math.floor(t*24)));
 c.save();c.globalAlpha=gs;
 // estela: corrientes humeantes hacia atras
 for(let k=0;k<3;k++){const wob=SET.reduceMotion?0:Math.sin(t*8+k*2)*r*.4;
  emberGash(c,-r*2.6-k*r*1.7,wob,3.14159,r*1.9,r*.24,seed+40+k);}
 // punta de lanza: rombo afilado de tinta densa
 c.fillStyle='rgba(26,23,20,.95)';
 c.beginPath();c.moveTo(r*3.1,0);c.lineTo(-r*1.3,-r*.9);c.lineTo(-r*2.3,0);c.lineTo(-r*1.3,r*.9);c.closePath();c.fill();
 // filo al rojo
 c.globalAlpha=gs*.9;c.strokeStyle=RED;c.lineWidth=Math.max(1.5,r*.17);c.lineJoin='round';
 c.beginPath();c.moveTo(r*3.1,0);c.lineTo(-r*1.3,-r*.9);c.moveTo(r*3.1,0);c.lineTo(-r*1.3,r*.9);c.stroke();
 // nucleo molten en la base de la punta
 hotCore(c,r*.1,0,r*.82,p.age);
 c.restore();
}
// CAMPO DE FUEGO: fila de lenguas de tinta vivas + heat-wash gris + brasas en la raiz
function drawCurrent(c){
 const gs=clamp(c.t/0.4,0,1),pts=c.pts;if(pts.length<2)return;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 ctx.globalAlpha=gs*.34;ctx.strokeStyle='rgba(43,76,126,.55)';ctx.lineWidth=32;
 ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();
 ctx.globalAlpha=gs*.5;ctx.strokeStyle='rgba(120,170,220,.5)';ctx.lineWidth=15;ctx.stroke();
 // marcas de flujo que corren por el cauce
 let total=0;const seg=[];for(let i=1;i<pts.length;i++){const l=dist(pts[i-1].x,pts[i-1].y,pts[i].x,pts[i].y);seg.push([total,total+l,pts[i-1],pts[i],l]);total+=l;}
 const ph=(performance.now()/430)%1;ctx.globalAlpha=gs*.8;ctx.fillStyle=PAPER;
 for(let k=0;k<6;k++){let dpos=((ph+k/6)%1)*total;for(const s of seg){if(dpos>=s[0]&&dpos<=s[1]){const u=(dpos-s[0])/(s[4]||1),x=s[2].x+(s[3].x-s[2].x)*u,y=s[2].y+(s[3].y-s[2].y)*u;ctx.beginPath();ctx.arc(x,y,3.4,0,7);ctx.fill();break;}}}
 ctx.restore();
}
function drawMistZone(z){const a=clamp(Math.min((3-z.t)/0.3,z.t/0.6),0,1),t=performance.now()/1000,zc=z.x+z.w/2;
 ctx.save();ctx.globalAlpha=a*.34;ctx.drawImage(daubWater,zc-z.w/2,GROUND-58,z.w,66);
 srand(z.seed);const nS=Math.max(3,(z.w/60)|0);
 for(let i=0;i<nS;i++){const x=z.x+srnd()*z.w+Math.sin(t*.9+i*1.7)*14,y=GROUND-12-srnd()*34,rr2=10+srnd()*14;ctx.globalAlpha=a*(.16+srnd()*.14);ctx.drawImage(daubWater,x-rr2,y-rr2,rr2*2,rr2*2);}
 ctx.restore();}
function drawInkFlameField(z){
 if(z.seed==null)z.seed=(z.x*7)|0;
 const decay=clamp(z.t/3.8,0,1), a=clamp(Math.min((3.8-z.t)/0.35,z.t/0.7),0,1), t=performance.now()/1000, zc=z.x+z.w/2;
 const ms=SET.reduceMotion?0:1;
 ctx.save();ctx.globalAlpha=a*.34;ctx.drawImage(daubInk,zc-z.w/2,GROUND-16,z.w,28);ctx.restore();   // moraton de tinta (daub suave, sin blur)
 ctx.save();ctx.globalAlpha=a*(.13+.05*Math.sin(t*4)*ms);                                    // heat-wash gris (daub suave, sin blur)
 const hw=z.w*.5*(1+.08*Math.sin(t*4)*ms);ctx.drawImage(daubWater,zc-hw,GROUND-96,hw*2,104);ctx.restore();
 ctx.save();ctx.globalAlpha=a;let i=0;
 for(let x=z.x+14;x<z.x+z.w-6;x+=27,i++){
  srand((z.seed+i)|0);
  const gut=(srnd()<.14)?.35:1, h=(44+srnd()*30+Math.sin(t*6+i)*12*ms)*decay*gut;              // guttering: algunas colapsan
  const tipx=Math.sin(t*4.5+i*1.7)*10*ms;
  emberGash(ctx,x,GROUND-3,-1.5708+tipx/Math.max(30,h)*.7,h,7+srnd()*3,(z.seed+i)|0);
  if((i&1)===0)ctx.drawImage(daubRed,x-5+(srnd()-.5)*3,GROUND-11,10,10);                        // brasa roja en la raiz (1 de 4)
 }
 ctx.restore();
}
// ERUPCION del pilar de fuego (columna vertical breve)
function spawnFireErupt(x){if(erupts.length>=4)erupts.shift();erupts.push({x:x,t:0});}
function drawFireErupt(e){
 const t=performance.now()/1000, gr=clamp(e.t/.1,0,1)*clamp((.55-e.t)/.22,0,1), H2=(128+44*Math.sin(t*11))*gr;
 if(gr<=0)return;
 ctx.save();ctx.globalAlpha=gr;
 for(let k=-2;k<=2;k++){srand((e.x+k*5)|0);const hh=H2*(.55+srnd()*.5),ang=-1.5708+k*.13;emberGash(ctx,e.x+k*10,GROUND-6,ang,hh,6.5+srnd()*2.5,(e.x*3+k)|0);}
 hotCore(ctx,e.x,GROUND-10,13,e.t);
 ctx.restore();
}
// IMPACTO de fuego: salpicadura de tinta ardiente direccional (reemplaza el sprite explosion)
function inkFireBurst(x,y,power,aim,strong){
 power=power||1; aim=(aim==null?0:aim);
 inkfx.push({kind:'burst',x:x,y:y,power:power,aim:aim,t:0,seed:(x*7)|0});   // rayos+flash se dibujan en render (drawInkFx)
 rings.push({x:x,y:y,t:.6,a0:Math.random()*6.3});                      // UN anillo enso
 for(let i=0;i<Math.round(20*power);i++){const up=i<4,ang=up?(-1.4+R(-.4,.4)):(aim+R(-1.2,1.2)),sp=R(120,520)*power;
  parts.push({x:x,y:y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,life:R(.25,.6),r:R(1.6,4.5),col:Math.random()<.7?(Math.random()<.5?'rgba(26,23,20,.8)':'#8E2318'):RED,grav:up?R(-120,-40):R(200,520)});} // cinders (70/30, 4 flotan)
 scarScorch(x,y,20*power);
 for(let i=0;i<8;i++){const d=R(4,32)*power;ictx.drawImage(Math.random()<.5?daubRed:daubInk,x+Math.cos(aim)*d-9,y+Math.sin(aim)*d-9,18,18);} // deposito direccional persistente
 punchT=Math.max(punchT,.16);shakeT=Math.max(shakeT,.22*power);sfx.fire();
 if(strong){inkfx.push({kind:'himon',x:x,y:y,t:0,seed:(x*13)|0});if(!SET.reduceFlashes)inkfx.push({kind:'bleed',x:x,y:y,t:0});} // pago de golpe fuerte
}
// efectos unicos de fuego (sello 火 + sangre-en-agua)
const WATERB='#2B4C7E',EARTHB='#6a5638';
function drawInkFXEntity(e){
 const u=clamp(e.t/(INKFX_DUR[e.name]||.5),0,1),s=(e.scale||3)/3.2,seed=((e.x*7)|0)+e.name.length;
 if(e.name==='wind'){ctx.save();ctx.globalAlpha=(1-u);srand(seed);ctx.lineCap='round';for(let i=0;i<4;i++){const yy=(srnd()-.5)*34*s,len=(46+srnd()*40)*s*(0.5+u);ctx.strokeStyle='rgba(26,23,20,'+(.7-i*.12)+')';ctx.lineWidth=2.6-i*.4;ctx.beginPath();ctx.moveTo(-len*(0.3+u*.7),yy+8*Math.sin(u*6+i));ctx.quadraticCurveTo(0,yy-6,len,yy);ctx.stroke();}ctx.restore();}
 else if(e.name==='portal'){ctx.save();ctx.globalAlpha=(1-u)*.85;const rr=(30+u*26)*s;ctx.strokeStyle='rgba(43,76,126,.65)';ctx.lineWidth=4*(1-u)+1.5;ctx.beginPath();ctx.arc(0,0,rr,e.t*2,e.t*2+5.6);ctx.stroke();srand(seed);for(let i=0;i<5;i++){const a=srnd()*6.28;ctx.globalAlpha=(1-u)*.5;ctx.drawImage(daubWater,Math.cos(a)*rr-5,Math.sin(a)*rr-5,10,10);}ctx.restore();}
 else if(e.name==='geyser'){const hh=170*s*Math.sin(Math.min(1,u*1.5)*Math.PI*.5),wd=26*s;ctx.save();ctx.globalAlpha=Math.min(1,(1-u)*2);inkLine(ctx,[{x:0,y:0},{x:Math.sin(u*9)*5,y:-hh*.6},{x:0,y:-hh}],wd*.62,daubInk);inkLine(ctx,[{x:0,y:0},{x:Math.sin(u*9)*5,y:-hh*.6},{x:0,y:-hh}],wd*.5,daubWater);srand(seed+((e.t*18)|0));for(let i=0;i<7;i++){const dd=hh*(.85+srnd()*.3);ctx.drawImage(daubWater,wd*2*(srnd()-.5)-4,-dd-4,8+srnd()*6,8+srnd()*6);}ctx.fillStyle=WATERB;ctx.globalAlpha=(1-u)*.85;ctx.beginPath();ctx.arc(0,-hh,8*s,0,7);ctx.fill();ctx.fillStyle=PAPER;ctx.beginPath();ctx.arc(0,-hh,3.5*s,0,7);ctx.fill();ctx.restore();}
 else if(e.name==='water'){ctx.save();srand(seed);for(let i=0;i<11;i++){const a=srnd()*6.28,dd=(12+u*52)*s*(.5+srnd()*.8),sz=9+srnd()*9;ctx.globalAlpha=(1-u)*(.5+srnd()*.4);ctx.drawImage(i%3?daubWater:daubInk,Math.cos(a)*dd-sz/2,Math.sin(a)*dd*.7-sz/2,sz,sz);}ctx.fillStyle=WATERB;ctx.globalAlpha=(1-u)*.7;ctx.beginPath();ctx.arc(0,0,5*s*(1-u*.5),0,7);ctx.fill();ctx.restore();}
 else if(e.name==='earthspike'){const hh=140*s*Math.min(1,u*2.2),wd=34*s;ctx.save();ctx.globalAlpha=Math.min(1,(1-u)*2.6);srand(seed);for(let k=0;k<3;k++){const off=(k-1)*wd*.55,h2=hh*(1-Math.abs(k-1)*.26);for(let i=0;i<7;i++){const yy=-h2*i/7,ww=wd*.55*(1-i/7)+4;ctx.drawImage(daubInk,off-ww+(srnd()-.5)*3,yy-ww,ww*2,ww*2);}}ctx.fillStyle=EARTHB;ctx.globalAlpha=Math.min(1,(1-u)*2.6)*.7;ctx.fillRect(-5*s,-hh*.75,10*s,hh*.3);ctx.fillStyle=PAPER;ctx.globalAlpha=Math.min(1,(1-u)*2.6)*.5;ctx.fillRect(wd*.28,-hh*.55,3*s,hh*.2);ctx.restore();}
 else if(e.name==='explosion'){ctx.save();ctx.globalAlpha=(1-u);srand(seed);for(let i=0;i<7;i++){const a=srnd()*6.28,len=(16+srnd()*30)*s*(1+u*1.5);emberGash(ctx,0,0,a,len,4.5,seed+i*17);}ctx.restore();}
 else{ctx.save();ctx.globalAlpha=(1-u)*.6;ctx.drawImage(daubInk,-12*s,-12*s,24*s,24*s);ctx.restore();}
}
function drawInkWater(c,p){const t=performance.now()/1000,seed=(p.seed||(p.seed=(Math.random()*9999)|0)),r=(p.r||14),gs=clamp((p.age||1)/.1,0,1);
 srand(seed+Math.floor(t*16));c.save();c.globalAlpha=gs;
 // cola de agua (coma) hacia atras
 c.fillStyle='rgba(43,76,126,.5)';c.beginPath();
 c.moveTo(r*1.2,0);c.quadraticCurveTo(-r*1.6,-r*.55,-r*3.4,r*.05);c.quadraticCurveTo(-r*1.6,r*.55,r*1.2,0);c.closePath();c.fill();
 // cuerpo: tinta humeda + esfera de agua translucida
 c.globalAlpha=gs*.85;c.drawImage(daubInk,-r*1.15,-r*1.15,r*2.3,r*2.3);
 c.fillStyle='rgba(43,76,126,.72)';c.beginPath();c.arc(0,0,r*.98,0,7);c.fill();
 c.fillStyle='rgba(120,170,220,.85)';c.globalAlpha=gs*.7;c.beginPath();c.arc(r*.18,r*.12,r*.55,0,7);c.fill();
 // brillo
 c.fillStyle=PAPER;c.globalAlpha=gs*.9;c.beginPath();c.arc(-r*.32,-r*.36,r*.3,0,7);c.fill();
 // gotas de espuma alrededor
 for(let i=0;i<7;i++){const a=srnd()*6.28,d=r*(1.15+srnd()*1.2);c.globalAlpha=gs*.7;
  c.fillStyle=srnd()<.5?'rgba(43,76,126,.7)':PAPER;c.beginPath();c.arc(Math.cos(a)*d,Math.sin(a)*d,r*.13*(1+srnd()),0,7);c.fill();}
 c.restore();}
function drawInkRock(c,p){const t=performance.now()/1000,seed=(p.seed||(p.seed=(Math.random()*9999)|0)),r=(p.r||14),gs=clamp((p.age||1)/.1,0,1);
 srand(seed);c.save();c.globalAlpha=gs;c.rotate(t*1.5*((p.vx||1)>=0?1:-1));
 const frags=4;
 for(let i=0;i<frags;i++){const ang=i/frags*6.28+srnd()*.6,dd=(i===0?0:r*(.5+srnd()*.7)),fx=Math.cos(ang)*dd,fy=Math.sin(ang)*dd,sz=r*(i===0?1.05:.55+srnd()*.5);
  c.save();c.translate(fx,fy);c.rotate(srnd()*6.28);
  // poligono irregular oscuro
  c.fillStyle=i===0?'rgba(26,23,20,.96)':'rgba(44,34,24,.9)';
  c.beginPath();const nv=5;for(let v=0;v<nv;v++){const va=v/nv*6.28,vr=sz*(.55+srnd()*.55);const px=Math.cos(va)*vr,py=Math.sin(va)*vr;if(v)c.lineTo(px,py);else c.moveTo(px,py);}c.closePath();c.fill();
  // faceta clara (arista iluminada)
  c.fillStyle=EARTHB;c.globalAlpha=gs*.75;c.beginPath();c.moveTo(0,-sz*.1);c.lineTo(sz*.55,-sz*.4);c.lineTo(sz*.25,sz*.35);c.closePath();c.fill();
  c.globalAlpha=gs;c.restore();}
 // polvo
 for(let i=0;i<4;i++){const a=srnd()*6.28,d=r*(1.4+srnd()*.8);c.globalAlpha=gs*.4;c.fillStyle='rgba(60,48,34,.7)';c.beginPath();c.arc(Math.cos(a)*d,Math.sin(a)*d,r*.12,0,7);c.fill();}
 c.restore();}
function drawInkWind(c,p){const t=performance.now()/1000,seed=(p.seed||(p.seed=(Math.random()*9999)|0)),r=(p.r||14),gs=clamp((p.age||1)/.1,0,1);
 c.save();c.globalAlpha=gs*.58;c.lineCap='round';c.lineJoin='round';
 // VÓRTICE: gira al avanzar
 if(!SET.reduceMotion)c.rotate((t*9)*((p.vx||1)>=0?1:-1));
 const vanes=4;
 for(let i=0;i<vanes;i++){c.save();c.rotate(i/vanes*6.2832);
  // aspa curva que espiral desde el centro
  c.strokeStyle='rgba(26,23,20,.9)';c.lineWidth=r*.34;
  c.beginPath();c.moveTo(r*.22,0);c.quadraticCurveTo(r*1.0,-r*.55,r*1.85,-r*.12);c.stroke();
  // filo de aire claro
  c.globalAlpha=gs*.6;c.strokeStyle='rgba(242,236,222,.7)';c.lineWidth=r*.1;
  c.beginPath();c.moveTo(r*.22,0);c.quadraticCurveTo(r*1.0,-r*.55,r*1.85,-r*.12);c.stroke();
  c.globalAlpha=gs;c.restore();}
 // ojo central (remolino de aire)
 c.fillStyle=PAPER;c.globalAlpha=gs*.8;c.beginPath();c.arc(0,0,r*.34,0,7);c.fill();
 c.globalAlpha=gs*.5;c.strokeStyle='rgba(26,23,20,.6)';c.lineWidth=1.6;c.beginPath();c.arc(0,0,r*.5,.4,4.2);c.stroke();
 c.restore();}
function inkCloud(x1,y1,x2,y2,alpha,seed,tint){
 srand(seed|0);const dx=x2-x1,dy=y2-y1,len=Math.max(1,Math.hypot(dx,dy)),n=Math.max(4,(len/15)|0);
 ctx.save();
 // cuerpo esponjoso: daubs grandes solapados que cuelgan bajo la linea de pisada
 for(let pass=0;pass<2;pass++){
  for(let i=0;i<=n;i++){const u=i/n,cx=x1+dx*u,cy=y1+dy*u,r=(17+srnd()*15)*(pass?.68:1),down=(pass?r*.55:r*.4);
   ctx.globalAlpha=alpha*(pass?.5:.72)*(.62+srnd()*.38);
   ctx.drawImage(daubInk,cx-r,cy+down-r*.62,r*2,r*1.5);}
 }
 // borde superior transitable (sutil)
 ctx.globalAlpha=alpha*.5;ctx.strokeStyle=tint||'rgba(26,23,20,.55)';ctx.lineCap='round';ctx.lineWidth=2;
 ctx.beginPath();for(let i=0;i<=n;i++){const u=i/n,cx=x1+dx*u,cy=y1+dy*u+(srnd()-.5)*1.5;i?ctx.lineTo(cx,cy):ctx.moveTo(cx,cy);}ctx.stroke();
 // volutas que se despegan por debajo (textura de nube)
 ctx.globalAlpha=alpha*.3;ctx.strokeStyle='rgba(26,23,20,.42)';ctx.lineWidth=1.4;
 for(let k=0;k<4;k++){const u=.1+srnd()*.8,cx=x1+dx*u,cy=y1+dy*u+18;ctx.beginPath();ctx.arc(cx,cy,4+srnd()*5,srnd()*3,srnd()*3+3.6);ctx.stroke();}
 ctx.restore();
}
function drawInkDrop(c,p){
 const r=(p.r||15),gs=clamp((p.age||1)/.1,0,1);c.save();c.globalAlpha=gs;
 c.fillStyle='rgba(26,23,20,.9)';c.beginPath();
 c.moveTo(-r*2.3,0);c.quadraticCurveTo(-r*.3,-r*.78,r*.9,-r*.2);c.quadraticCurveTo(r*1.35,0,r*.9,r*.2);c.quadraticCurveTo(-r*.3,r*.78,-r*2.3,0);c.closePath();c.fill();
 c.fillStyle='#2B4C7E';c.globalAlpha=gs*.9;c.beginPath();c.arc(r*.5,0,r*.42,0,7);c.fill();
 c.fillStyle=PAPER;c.globalAlpha=gs*.7;c.beginPath();c.arc(r*.62,-r*.12,r*.15,0,7);c.fill();
 c.restore();
}
const PROJGLOW={fire:[247,150,78],water:[86,152,214],wind:[150,198,168],earth:[206,166,96]};
function drawProjGlow(c,elem,r,age){
 const col=PROJGLOW[elem]||PROJGLOW.fire,gr=r*3.1,pulse=1+0.12*Math.sin((age||0)*22);
 const g=c.createRadialGradient(0,0,0,0,0,gr*pulse);
 g.addColorStop(0,'rgba('+col[0]+','+col[1]+','+col[2]+',.42)');
 g.addColorStop(.42,'rgba('+col[0]+','+col[1]+','+col[2]+',.14)');
 g.addColorStop(1,'rgba('+col[0]+','+col[1]+','+col[2]+',0)');
 c.save();c.fillStyle=g;c.beginPath();c.arc(0,0,gr*pulse,0,7);c.fill();
 // halo interior tenue de papel (aliento místico)
 c.globalAlpha=.5;c.fillStyle='rgba(245,240,228,.16)';c.beginPath();c.arc(0,0,r*.9,0,7);c.fill();
 c.restore();
}
function drawInkDart(c,p){
 const r=(p.r||9),gs=clamp((p.age||1)/.06,0,1);c.save();c.globalAlpha=gs;c.lineCap='round';c.lineJoin='round';
 // estela cálida difuminada
 c.globalAlpha=gs*.32;c.strokeStyle='rgba(179,58,43,.6)';c.lineWidth=r*.5;c.beginPath();c.moveTo(-r*1.6,0);c.lineTo(-r*5.4,0);c.stroke();
 // cuerpo: pincelada de llama que se afila
 c.globalAlpha=gs;c.fillStyle='rgba(26,23,20,.92)';c.beginPath();
 c.moveTo(r*2.5,0);
 c.quadraticCurveTo(r*.2,-r*.72,-r*2.9,-r*.28);
 c.quadraticCurveTo(-r*1.0,0,-r*2.9,r*.28);
 c.quadraticCurveTo(r*.2,r*.72,r*2.5,0);
 c.closePath();c.fill();
 // corazón al rojo con degradado cálido
 const g=c.createRadialGradient(r*1.0,0,0,r*1.0,0,r*1.75);g.addColorStop(0,'rgba(255,224,170,.95)');g.addColorStop(.45,'rgba(179,58,43,.9)');g.addColorStop(1,'rgba(179,58,43,0)');
 c.globalAlpha=gs;c.fillStyle=g;c.beginPath();c.arc(r*1.0,0,r*1.75,0,7);c.fill();
 // chispa de la punta
 c.fillStyle=PAPER;c.globalAlpha=gs;c.beginPath();c.arc(r*1.95,0,r*.24,0,7);c.fill();
 c.restore();
}
function drawInkSlash(c,p){
 const r=(p.r||15),gs=clamp((p.age||1)/.07,0,1),e=p.elem,seed=(p.seed||(p.seed=(Math.random()*9999)|0));
 srand(seed+((performance.now()/45)|0));c.save();c.globalAlpha=gs;
 if(e==='fire'){ // latigo de fuego: tajo curvo de tinta + lenguas + punta molten
  c.fillStyle='rgba(26,23,20,.92)';
  c.beginPath();c.moveTo(r*1.6,-r*.1);c.quadraticCurveTo(-r*1.0,-r*.9,-r*3.0,-r*.1);
  c.quadraticCurveTo(-r*1.0,-r*.2,r*1.6,r*.2);c.closePath();c.fill();
  for(let k=0;k<3;k++){emberGash(c,-r*1.0-k*r*.6,(srnd()-.5)*r*.8,3.14159+(srnd()-.5)*.8,r*(1.4+srnd()),r*.26,seed+k*5);}
  hotCore(c,r*1.1,-r*.05,r*.7,p.age);
 } else if(e==='water'){ // fusta de agua: latigo en S azul con gotas
  c.strokeStyle='rgba(43,76,126,.88)';c.lineWidth=r*.55;c.lineCap='round';c.lineJoin='round';
  c.beginPath();c.moveTo(-r*3.0,r*.4);c.quadraticCurveTo(-r*1.3,-r*.7,-r*.1,r*.05);c.quadraticCurveTo(r*.9,r*.6,r*1.4,-r*.15);c.stroke();
  c.strokeStyle='rgba(120,170,220,.7)';c.lineWidth=r*.2;c.beginPath();c.moveTo(-r*3.0,r*.4);c.quadraticCurveTo(-r*1.3,-r*.7,-r*.1,r*.05);c.quadraticCurveTo(r*.9,r*.6,r*1.4,-r*.15);c.stroke();
  for(let i=0;i<4;i++){c.globalAlpha=gs*.7;c.fillStyle=srnd()<.5?'rgba(43,76,126,.75)':PAPER;c.beginPath();c.arc(r*(.9+srnd()*1.0),(srnd()-.5)*r*1.3,r*.15,0,7);c.fill();}
 } else if(e==='wind'){ // HOJA DE AIRE: un corte de sable limpio y afilado
  c.lineCap='round';c.lineJoin='round';
  // arco de la hoja (cuerpo de tinta que se afila)
  c.strokeStyle='rgba(26,23,20,.58)';c.lineWidth=r*.52;
  c.beginPath();c.moveTo(-r*3.0,r*.55);c.quadraticCurveTo(r*.5,-r*.95,r*2.0,r*.02);c.stroke();
  // filo interior brillante (aire)
  c.globalAlpha=gs*.65;c.strokeStyle='rgba(242,236,222,.7)';c.lineWidth=r*.15;
  c.beginPath();c.moveTo(-r*2.7,r*.46);c.quadraticCurveTo(r*.4,-r*.78,r*1.75,r*.0);c.stroke();
  // punta afilada
  c.globalAlpha=gs*.7;c.fillStyle='rgba(26,23,20,.6)';c.beginPath();c.moveTo(r*2.0,r*.02);c.lineTo(r*2.9,-r*.22);c.lineTo(r*1.7,r*.32);c.closePath();c.fill();
  // dos estelas finas de aire
  c.globalAlpha=gs*.4;c.strokeStyle='rgba(26,23,20,.6)';c.lineWidth=1.5;
  c.beginPath();c.moveTo(-r*3.4,r*.85);c.lineTo(-r*1.7,r*.62);c.moveTo(-r*3.4,r*.2);c.lineTo(-r*1.7,r*.08);c.stroke();
 } else { // canto de tierra: esquirla afilada lanzada + fragmentos + polvo
  c.rotate(performance.now()/70*((p.vx||1)>=0?1:-1));
  // esquirla principal (poligono afilado)
  c.fillStyle='rgba(26,23,20,.95)';c.beginPath();
  c.moveTo(r*1.5,0);c.lineTo(-r*.6,-r*.9);c.lineTo(-r*1.3,-r*.1);c.lineTo(-r*.5,r*.8);c.closePath();c.fill();
  c.fillStyle='#6a5638';c.globalAlpha=gs*.8;c.beginPath();c.moveTo(r*.2,-r*.1);c.lineTo(r*1.0,-r*.25);c.lineTo(r*.3,r*.35);c.closePath();c.fill();
  // fragmentos secundarios
  c.globalAlpha=gs;for(let i=0;i<3;i++){const a2=srnd()*6.28,dd=r*(1.0+srnd()*.6),sz=r*.3*(.6+srnd());
   c.save();c.translate(Math.cos(a2)*dd,Math.sin(a2)*dd);c.rotate(srnd()*6.28);c.fillStyle='rgba(44,34,24,.9)';
   c.beginPath();c.moveTo(sz,0);c.lineTo(-sz*.6,-sz*.8);c.lineTo(-sz*.8,sz*.5);c.closePath();c.fill();c.restore();}
 }
 c.restore();
}
function drawInkTornado(c,p){const t=performance.now()/1000,seed=(p.seed||(p.seed=(Math.random()*9999)|0)),r=(p.r||28),gs=clamp((p.age||1)/.12,0,1);
 c.save();c.globalAlpha=gs*.9;c.lineCap='round';srand(seed);
 c.drawImage(daubInk,-r*.55,-r*1.9,r*1.1,r*2.6);
 for(let k=0;k<5;k++){const yy=-r*1.8+k*r*.75,ww=r*(.6+k*.3),ph=t*7+k*1.4;c.strokeStyle='rgba(26,23,20,'+(.88-k*.11)+')';c.lineWidth=7-k*.9;c.beginPath();c.ellipse(Math.sin(ph)*5,yy,ww,ww*.32,0,ph%6.28,(ph%6.28)+4.6);c.stroke();}
 for(let i=0;i<4;i++){c.globalAlpha=gs*.35;const a=t*5+i*1.57,dd=r*.9;c.drawImage(daubInk,Math.cos(a)*dd-4,-r*.5+Math.sin(a*1.3)*r*.8-4,8,8);}
 c.restore();}
function drawInkFx(e){
 if(e.kind==='gale'){
  const a=clamp(1-e.t/.42,0,1),grow=e.t/.42;ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.aim);ctx.lineCap='round';
  // 2 crecientes de aire limpios que empujan hacia delante
  for(let k=0;k<2;k++){const cx=12+grow*58,rr=42+grow*44-k*15;ctx.globalAlpha=a*(.72-k*.3);ctx.strokeStyle='rgba(26,23,20,.85)';ctx.lineWidth=6-k*2.2;ctx.beginPath();ctx.arc(cx-rr*.7,0,rr,-0.66,0.66);ctx.stroke();}
  // remolino elegante en el centro
  ctx.globalAlpha=a*.55;ctx.strokeStyle='rgba(26,23,20,.6)';ctx.lineWidth=2.2;
  ctx.beginPath();for(let s=0;s<=16;s++){const th=s/16*3.4,rad=2+th*3.2,x=(12+grow*20)+Math.cos(th)*rad,y=Math.sin(th)*rad;s?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();
  // wisp de aire (papel)
  ctx.globalAlpha=a*.5;ctx.fillStyle=PAPER;ctx.beginPath();ctx.ellipse(12+grow*30,0,18,6,0,0,7);ctx.fill();
  ctx.restore();return;
 }
 if(e.kind==='wfan'){
  const a=clamp(1-e.t/.42,0,1),grow=e.t/.42,R=48+grow*104;ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.aim);ctx.lineCap='round';
  // arco de ola: pincelada azul que se afila
  ctx.globalAlpha=a*.7;ctx.strokeStyle='rgba(43,76,126,.72)';ctx.lineWidth=9*(1-grow*.4);
  ctx.beginPath();ctx.arc(-R*.28,0,R,-0.62,0.62);ctx.stroke();
  // filo interior claro (cresta de espuma)
  ctx.globalAlpha=a*.6;ctx.strokeStyle='rgba(150,196,232,.78)';ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(-R*.28,0,R,-0.5,0.5);ctx.stroke();
  // 3 gotas elegantes en la cresta
  for(let i=0;i<3;i++){const ang=(i-1)*0.38,x=-R*.28+Math.cos(ang)*R,y=Math.sin(ang)*R;ctx.globalAlpha=a*.85;ctx.fillStyle=i===1?PAPER:'rgba(43,76,126,.82)';ctx.beginPath();ctx.arc(x,y,3.2-Math.abs(i-1)*.7,0,7);ctx.fill();}
  ctx.restore();return;
 }
 if(e.kind==='mslash'){
  const prog=clamp(e.t/.24,0,1),a=Math.max(0,1-prog);
  const cx=(e.ox+e.ex)/2,cy=(e.oy+e.ey)/2,ang=Math.atan2(e.ey-e.oy,e.ex-e.ox),len=Math.max(30,Math.hypot(e.ex-e.ox,e.ey-e.oy));
  const COL={fire:[224,96,60],water:[70,130,196],wind:[140,190,160],earth:[120,96,60]}[e.elem]||[120,96,60];
  ctx.save();ctx.translate(cx,cy);ctx.rotate(ang);
  if(e.elem==='earth'){
   ctx.globalAlpha=a;ctx.strokeStyle='rgba(26,23,20,.9)';ctx.lineCap='round';ctx.lineWidth=13*(0.6+a*0.5);
   ctx.beginPath();ctx.moveTo(-len*.5,0);ctx.quadraticCurveTo(0,len*.14,len*.5,0);ctx.stroke();
   ctx.globalAlpha=a*.5;ctx.strokeStyle='rgba('+COL[0]+','+COL[1]+','+COL[2]+',.7)';ctx.lineWidth=3;ctx.stroke();
  }else{
   const R=len*.62,sweep=0.55+prog*0.6,off=-R*.15;
   const g=ctx.createRadialGradient(off,0,R*.35,off,0,R);
   g.addColorStop(0,'rgba('+COL[0]+','+COL[1]+','+COL[2]+',0)');
   g.addColorStop(.78,'rgba('+COL[0]+','+COL[1]+','+COL[2]+',.30)');
   g.addColorStop(1,'rgba('+COL[0]+','+COL[1]+','+COL[2]+',0)');
   ctx.globalAlpha=a;ctx.fillStyle=g;ctx.beginPath();ctx.arc(off,0,R,-sweep,sweep);ctx.arc(off,0,R*.52,sweep,-sweep,true);ctx.closePath();ctx.fill();
   ctx.globalAlpha=a*.8;ctx.strokeStyle='rgba(26,23,20,.5)';ctx.lineWidth=3.2;ctx.lineCap='round';
   ctx.beginPath();ctx.arc(off,0,R*.8,-sweep*.82,sweep*.82);ctx.stroke();
   ctx.globalAlpha=a*.7;ctx.strokeStyle='rgba('+COL[0]+','+COL[1]+','+COL[2]+',.85)';ctx.lineWidth=1.5;
   ctx.beginPath();ctx.arc(off,0,R*.8,-sweep*.7,sweep*.7);ctx.stroke();
   const te=sweep*.72,tx=off+Math.cos(te)*R*.8,ty=Math.sin(te)*R*.8;
   ctx.globalAlpha=a;ctx.fillStyle=e.elem==='fire'?'rgba(255,220,170,.9)':PAPER;ctx.beginPath();ctx.arc(tx,ty,2.6,0,7);ctx.fill();
  }
  ctx.restore();return;
 }
 if(e.kind==='burst'){
  const a=clamp(1-e.t/.22,0,1),nr=6+Math.round(e.power*2);
  ctx.save();ctx.globalAlpha=a;srand(e.seed);
  for(let i=0;i<nr;i++){const ang=(i<nr-2)?e.aim+(srnd()-.5)*1.4:srnd()*6.28,len=(18+srnd()*28)*e.power*(1+e.t*2);emberGash(ctx,e.x,e.y,ang,len,4+e.power*2,(e.seed+i*31)|0);}
  hotCore(ctx,e.x,e.y,Math.max(3,10*e.power*(1-e.t*1.2)),e.t);
  ctx.restore();return;
 }
 if(e.kind==='himon'){
  const dec=clamp((e.t-.15)/.4,0,1), a=clamp(e.t/.05,0,1)*(1-dec);
  ctx.save();ctx.translate(e.x,e.y);srand(e.seed);ctx.rotate((srnd()-.5)*.35);ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.globalAlpha=a*.85;ctx.filter='blur(5px)';ctx.fillStyle=INK;ctx.font='58px '+BRUSHF;ctx.fillText('火',0,0);
  ctx.filter='none';ctx.globalAlpha=a;ctx.fillStyle=INK;ctx.fillText('火',0,0);
  if(!SET.reduceFlashes){ctx.globalAlpha=a*.45;ctx.fillStyle=RED;ctx.font='58px '+BRUSHF;ctx.fillText('火',0,0);}
  ctx.restore();
  if(dec>0&&!paused&&Math.random()<.5)parts.push({x:e.x+R(-22,22),y:e.y+R(-26,20),vx:R(-40,40),vy:R(-70,10),life:R(.3,.6),r:R(1.4,3),col:Math.random()<.25?RED:'#8E2318',grav:-30}); // crackle
 }else{ // sangre-en-agua: la brasa se filtra en el washi
  const r=6+(e.t/.42)*12, a=(1-e.t/.42)*.7;
  ctx.save();ctx.globalAlpha=a;ctx.filter='blur('+(e.t/.42*5).toFixed(1)+'px)';ctx.drawImage(daubRed,e.x-r,e.y-r,r*2,r*2);ctx.restore();
 }
}

// ---------- planks ----------
function rdp(pts,eps){if(pts.length<3)return pts.slice();let dmax=0,idx=0;const a=pts[0],b=pts[pts.length-1];const bl=Math.hypot(b.x-a.x,b.y-a.y)||1;for(let i=1;i<pts.length-1;i++){const p=pts[i];const d=Math.abs((b.y-a.y)*p.x-(b.x-a.x)*p.y+b.x*a.y-b.y*a.x)/bl;if(d>dmax){dmax=d;idx=i}}if(dmax>eps){const l=rdp(pts.slice(0,idx+1),eps),r=rdp(pts.slice(idx),eps);return l.slice(0,-1).concat(r)}return[a,b]}
function buildPlanks(pts,f){
 const sim=rdp(pts,7);let built=0,rejected=false;
 for(let i=1;i<sim.length;i++){
  let a=sim[i-1],b=sim[i];let len=dist(a.x,a.y,b.x,b.y);if(len<12)continue;
  const n=Math.ceil(len/70);
  for(let k=0;k<n;k++){
   const x1=a.x+(b.x-a.x)*k/n,y1=a.y+(b.y-a.y)*k/n,x2=a.x+(b.x-a.x)*(k+1)/n,y2=a.y+(b.y-a.y)*(k+1)/n;
   const mx=(x1+x2)/2,my=(y1+y2)/2;
   if(my>GROUND-8)continue;
   let near=false;for(const ft of fighters){if(!ft.dead&&dist(mx,my,ft.x,ft.y-30)<52)near=true}
   if(near){rejected=true;continue}
   const cost=dist(x1,y1,x2,y2)*.14;
   if(f.mana<cost)continue;
   if(planks.length>=40)continue;
   f.mana-=cost;
   planks.push({x1,y1,x2,y2,hp:42,burn:0,charT:0,life:3,seed:Math.floor(Math.random()*9999)});built++;
  }
 }
 if(built){sfx.wood()}else if(rejected){slips.push({x:pts[0].x,y:pts[0].y-40,t:1,txt:'禁',sub:L('sub_tooclose_fighter'),col:'#8a8378'});sfx.fail()}
}
function igniteNear(x,y,r){for(const p of planks){if(p.burn>0||p.hp<=0)continue;const mx=(p.x1+p.x2)/2,my=(p.y1+p.y2)/2;if(dist(x,y,mx,my)<r){p.burn=3;sfx.crackle()}}}

// ---------- pillars / bolts / water ----------
function spawnBarrier(x,y,f,noRef){
 x=clamp(x,70,WORLD-70);
 const hMax=clamp(GROUND-y,44,170);
 for(const ft of fighters){if(!ft.dead&&Math.abs(ft.x-x)<60){slips.push({x,y:GROUND-70,t:1,txt:'禁',sub:L('sub_tooclose'),col:'#8a8378'});if(!noRef)f.mana=Math.min(100,f.mana+COST.earthwall);sfx.fail();return}}
 if(barriers.length>=4){const old=barriers.shift();splat(old.x,GROUND-old.h/2,'rgba(26,23,20,.5)')}
 barriers.push({x,w:54,h:0,hMax,hp:70});
 shakeT=.15;sfx.pillar();
}
function spawnPillar(x,f){
 pillars.push({x,w:50,h:0,hMax:135,life:6.5,rise:true,seed:Math.floor(Math.random()*9999)});
 // solo lanza a los rivales; el lanzador puede montarse en su propio pilar (ascensor, ver update)
 for(const ft of fighters){if(ft!==f&&Math.abs(ft.x-x)<38&&ft.y>GROUND-30){launch(ft,-880);damage(ft,12,f,'pillar')}}
 // erupcion: polvo y salpicadura de tinta/tierra en la base
 for(let i=0;i<20;i++){parts.push({x:x+R(-24,24),y:GROUND-R(0,10),vx:R(-240,240),vy:-R(120,380),life:R(.3,.7),r:R(1.6,4),col:Math.random()<.35?'rgba(154,123,62,.6)':'rgba(26,23,20,.6)',grav:620})}
 shakeT=.28;sfx.pillar();
}
// gesto de estructura (triangulo) segun el elemento del personaje
function structureFor(f,g){
 const e=f.elem;
 if(e==='wind'){ // AIRE: RÁFAGA ASCENDENTE — crea una plataforma y lanza al rival hacia arriba
  const px=clamp(g.x,70,WORLD-70),py=clamp(g.cy!==undefined?g.cy:GROUND-160,190,GROUND-56);
  airPlats.push({x:px-72,y:py,w:144,t:4,hp:1,seed:(Math.random()*9999)|0});
  spawnFX('wind',px,py,{scale:4.2});
  // updraft: lanza y empuja a los rivales cercanos (feedback claro de que el triángulo hace algo)
  for(const tg of fighters){if(tg!==f&&!tg.dead&&Math.abs(tg.x-px)<130&&tg.y>py-40){launch(tg,-540);tg.kvx=(tg.kvx||0)+Math.sign(tg.x-px||f.face)*170;damage(tg,7,f,'wind');}}
  for(let i=0;i<20;i++)parts.push({x:px+R(-60,60),y:py+R(20,120),vx:R(-40,40),vy:R(-280,-90),life:R(.3,.62),r:R(1,2.6),col:'rgba(26,23,20,.4)',grav:-24});
  sfx.whoosh(); return;
 }
 const px=clamp(g.x,40,WORLD-40);
 if(e==='water'){ // AGUA: geiser que lanza al rival hacia arriba
  spawnFX('geyser',px,GROUND-6,{anchor:'b',scale:5});
  for(const tg of fighters){if(tg!==f&&!tg.dead&&Math.abs(tg.x-px)<72&&tg.y>GROUND-60){launch(tg,-1000);damage(tg,10,f,'water');tg.kvx=(tg.kvx||0)+R(-80,80);}}
  scarWet(px,GROUND-8,42);shakeT=Math.max(shakeT,.22);sfx.water(); return;
 }
 // FUEGO / TIERRA: pilar (erupcion) que se puede pisar
 if(e==='fire'){ // FUEGO: erupcion, NO deja plataforma pisable
  spawnFireErupt(px);
  for(const tg of fighters){if(tg!==f&&!tg.dead&&Math.abs(tg.x-px)<66&&tg.y>GROUND-52){launch(tg,-820);damage(tg,12,f,'fire');tg.burn=Math.max(tg.burn,1.6);}}
  scarScorch(px,GROUND-3,64);igniteNear(px,GROUND,90);shakeT=Math.max(shakeT,.22);sfx.fire(); return;
 }
 spawnPillar(px,f); spawnFX('earthspike',px,GROUND-6,{anchor:'b',scale:4.4});
}
// FUEGO: terreno ardiente que incendia a quien lo pisa (f.burn ya hace DoT)
function burningGround(f){
 const dir=f.face>=0?1:-1,x0=f.x+dir*24,x1=f.x+dir*300,lo=Math.min(x0,x1),hi=Math.max(x0,x1);
 if(flameZones.length>=3)flameZones.shift();flameZones.push({x:lo,w:hi-lo,t:3.8,owner:f});
 inkFireBurst(f.x+dir*44,GROUND-18,1,-1.5708,false);scarScorch(f.x+dir*160,GROUND-3,90);igniteNear(f.x+dir*160,GROUND,150);
 shakeT=Math.max(shakeT,.16);sfx.fire();
}
// AGUA: clon-senuelo que estalla en agua (apaga fuegos, empuja, mini-dano)
function waterClone(f){
 const dir=f.face>=0?1:-1,cx=clamp(f.x-dir*96,80,WORLD-80);
 clones.push({x:cx,y:GROUND,face:f.face,spr:f.char.spr,t:4.6,atkT:0.7,owner:f});
 spawnFX('portal',cx,GROUND-58,{scale:3});spawnFX('water',cx,GROUND-42,{scale:3});sfx.water();
}
function killClone(c){
 spawnFX('water',c.x,c.y-42,{scale:4.0});try{scarWet(c.x,GROUND-8,46)}catch(_){}
 for(let i=0;i<14;i++)parts.push({x:c.x+R(-10,10),y:c.y-42+R(-22,18),vx:R(-140,140),vy:R(-140,40),life:R(.3,.6),r:R(1.6,3.2),col:'rgba(43,76,126,.72)',grav:320});
 try{sfx.shield()}catch(_){}c._dead=true;
}
function cloneBurst(c){
 spawnFX('water',c.x,c.y-42,{scale:4.6});scarWet(c.x,GROUND-8,52);
 for(const tg of fighters){if(tg!==c.owner&&!tg.dead&&Math.abs(tg.x-c.x)<120&&Math.abs(tg.y-(c.y-40))<120){tg.kvx=(tg.kvx||0)+(tg.x<c.x?-1:1)*380;tg.vy=Math.min(tg.vy,-150);damage(tg,8,c.owner,'water');}}
 for(const tg of fighters){if(Math.abs(tg.x-c.x)<130)tg.burn=0;}
 flameZones=flameZones.filter(function(z){return !(z.x<c.x+130&&z.x+z.w>c.x-130);});
 for(const pk of planks){if(Math.abs(((pk.x1+pk.x2)/2)-c.x)<130)pk.burn=0;}
 for(let i=0;i<14;i++)parts.push({x:c.x+R(-30,30),y:c.y-40+R(-30,30),vx:R(-260,260),vy:R(-260,120),life:R(.3,.6),r:R(1.6,3.4),col:WATER,grav:400});
 sfx.water();
}
// TIERRA: PISOTÓN SÍSMICO — al aterrizar un ataque aéreo hacia abajo,
// lanza dos ondas de pinchos a izquierda y derecha (control de zona + castigo al acercarse).
function earthSlam(f){
 for(const dir of [-1,1])quakes.push({x:f.x+dir*34,dir:dir,i:0,max:5,cd:0,owner:f,dmg:10,scale:3.0,launch:-500});
 shakeT=Math.max(shakeT,.3);f.sq=.32;
 try{spawnFX('earthspike',f.x,GROUND-6,{anchor:'b',scale:3})}catch(_){}
 for(let i=0;i<16;i++)parts.push({x:f.x+R(-34,34),y:GROUND-R(0,12),vx:R(-200,200),vy:R(-180,-20),life:R(.3,.62),r:R(1.8,3.8),col:Math.random()<.4?'#6a5638':'rgba(26,23,20,.6)',grav:420});
 try{sfx.pillar()}catch(_){}
}
// TIERRA: terremoto (linea de pinchos que avanza hacia el rival)
function earthquake(f){
 const dir=f.face>=0?1:-1;
 quakes.push({x:f.x+dir*42,dir:dir,i:0,max:6,cd:0,owner:f});
 shakeT=Math.max(shakeT,.3);sfx.pillar();
}
// AIRE: tornado (proyectil ancho que eleva)
function windTornado(f){
 const dir=f.face>=0?1:-1,oy=f.y-58;
 projs.push({type:'wind',dmg:6,x:f.x+dir*32,y:oy,vx:dir*300,vy:0,r:28,life:1.7,owner:f,rot:0,trail:[],fx:'tornado',fxs:4.2});
 f.face=dir; sfx.whoosh();
}
// gesto VERTICAL por elemento: aire=rayo, tierra=pincho que sube, fuego/agua=cae del cielo
function boltFor(f,g){
 const x=clamp(g.x,40,WORLD-40),e=f.elem;
 if(e==='wind'){bolts.push({x:clamp(g.x,30,WORLD-30),t:.7,strike:0,owner:f});playTone(196,392,.68,.05,'sawtooth');return;}
 if(e==='earth'){spawnFX('earthspike',x,GROUND-6,{anchor:'b',scale:4});for(const tg of fighters){if(tg!==f&&!tg.dead&&Math.abs(tg.x-x)<46&&tg.y>GROUND-72){launch(tg,-760);damage(tg,14,f,'pillar');}}for(let k=0;k<8;k++)parts.push({x:x+R(-18,18),y:GROUND-R(0,8),vx:R(-160,160),vy:-R(120,320),life:R(.3,.6),r:R(1.6,4),col:Math.random()<.4?'rgba(154,123,62,.6)':'rgba(26,23,20,.6)',grav:620});shakeT=Math.max(shakeT,.2);sfx.pillar();return;}
 const isFire=e==='fire';
 projs.push({type:isFire?'fire':'wind',dmg:isFire?16:14,x:x,y:110,vx:0,vy:880,r:15,life:1.2,owner:f,rot:Math.PI/2,trail:[],fx:isFire?'moltenspear':'water',fxs:3.4,elem:e,drop:!isFire});
 sfx.fire();
}
function launch(f,vy){f.vy=vy;f.grounded=false}
function applyGale(caster,x,y,dir){
 const RANGE=185,PUSH=620,HALF=.62;
 const inCone=(px,py)=>{const d=dist(x,y,px,py);if(d>RANGE||d<4)return false;let a=Math.atan2(py-y,px-x)-dir;while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return Math.abs(a)<HALF};
 for(const f of fighters){if(f===caster||f.dead)continue;if(inCone(f.x,f.y-70)){f.kvx=(f.kvx||0)+Math.cos(dir)*PUSH;f.vy=Math.min(f.vy,-230);f.hitT=Math.max(f.hitT||0,.3);damage(f,4,caster,'wind');}}
 // desvía proyectiles enemigos que entren en la palma
 for(const pr of projs){if(pr.owner!==caster&&inCone(pr.x,pr.y)){pr.vx+=Math.cos(dir)*260;pr.vy-=120;}}
}
function applyWater(caster,x,y,dir,RANGE,PUSH,DMG){
 RANGE=RANGE||250;PUSH=PUSH||620;const HALF=.55;
 const inCone=(px,py)=>{const d=dist(x,y,px,py);if(d>RANGE||d<4)return false;let a=Math.atan2(py-y,px-x)-dir;while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return Math.abs(a)<HALF};
 for(const f of fighters){if(f===caster||f.dead)continue;if(inCone(f.x,f.y-70)){f.kvx=(f.kvx||0)+Math.cos(dir)*PUSH;f.vy=Math.min(f.vy,-160);f.burn=0;if(DMG)damage(f,DMG,caster,'water');}}
 projs=projs.filter(p=>{if(p.type==='fire'&&inCone(p.x,p.y)){splat(p.x,p.y,'rgba(80,110,125,.6)');return false}return true});
 for(const p of planks){const mx=(p.x1+p.x2)/2,my=(p.y1+p.y2)/2;if(inCone(mx,my))p.burn=0}
}
function damage(f,amt,src,kind){
 if(f.dead)return;
 if((f.parryT||0)>0&&amt>0){f.parryT=0;parryOk(f,src);return;}
 if((f.inv||0)>0&&amt>0)return;
 if(f.shield&&amt>0){f.shield=0;f.deflect=0;for(let i=0;i<14;i++)parts.push({x:f.x+Math.cos(i/14*7)*34,y:f.y-30+Math.sin(i/14*7)*34,vx:Math.cos(i/14*7)*180,vy:Math.sin(i/14*7)*180-60,life:.5,r:2.4,col:GREEN,grav:300});sfx.shield();return}
 if(f.pending){f.mana=Math.min(100,f.mana+(COST[f.pending.type]||0)*.5);f.pending=null}
 f.hp-=amt;if(src&&src!==f&&amt>0){src.dmgOut=(src.dmgOut||0)+amt;src.hits=(src.hits||0)+1;}f.dmgFlash=.22;f.lastHitT=performance.now();f.decomp=.1;f.hitT=.35;
 freezeT=Math.max(freezeT,amt>=18?.13:amt>=12?.09:.05);
 rings.push({x:f.x,y:f.y-70,t:.4,a0:Math.random()*6.3});
 for(let i2=0;i2<8;i2++){const a2=Math.random()*6.3;parts.push({x:f.x,y:f.y-70,vx:Math.cos(a2)*R(200,380),vy:Math.sin(a2)*R(200,380),life:R(.12,.22),r:R(1.5,2.6),col:'rgba(26,23,20,.8)',grav:0})}
 if(src)shakeDir=Math.sign(f.x-src.x)||1;
 shakeT=Math.max(shakeT,.16);
 splat(f.x,f.y-80,f===fighters[0]?'rgba(43,76,126,.65)':'rgba(179,58,43,.6)');
 sfx.hit();punchT=amt>=18?.22:.14;
 if(f.hp<=0){f.hp=0;f.dead=true;f.dissolve=0;winner=fighters.find(o=>o!==f);}
}

// ---------- AI ----------
const AILV={easy:{think:.30,cd0:1.5,cd1:2.6,jit:.34,aggr:.5},normal:{think:.16,cd0:.7,cd1:1.3,jit:.12,aggr:1},hard:{think:.10,cd0:.45,cd1:.85,jit:0,aggr:1.4}};
function aiThink(ai,pl,dt){
 const AK=AILV[SET.aiDiff]||AILV.normal;
 ai.decideT-=dt;ai.castCd-=dt;
 let dodge=0;
 for(const z of flameZones){if(z.owner!==ai&&ai.grounded&&ai.x>z.x-20&&ai.x<z.x+z.w+20){dodge=(ai.x-z.x<z.w/2)?-1:1}}
 for(const z of mistZones){if(z.owner!==ai&&ai.grounded&&ai.x>z.x-20&&ai.x<z.x+z.w+20&&Math.random()<.4){dodge=(ai.x-z.x<z.w/2)?-1:1}}
 if(!arenaVoid()&&pl.y>ai.y+70&&ai.y<GROUND-2&&Math.random()<.06)ai.dropT=.28;
 for(const b of bolts){if(b.t>0&&Math.abs(b.x-ai.x)<115){dodge=ai.x<b.x?-1:1}}
 for(const p of projs){if(p.owner!==ai){const heading=(p.vx>0&&p.x<ai.x)||(p.vx<0&&p.x>ai.x);const closing=Math.abs(p.x-ai.x)<270&&Math.abs(p.y-(ai.y-70))<100;
  if(heading&&closing){ if(!ai.shield&&ai.mana>=COST.shield&&Math.random()<.03){aiCast(ai,{type:'shield'});} else if(Math.random()<.15&&(ai.parryCd||0)<=0){doParry(ai)}else if(Math.random()<.02&&ai.grounded){ai.wantJump=true} }
 }}
 if(ai.decideT<=0){
  ai.decideT=AK.think;
  const dx=pl.x-ai.x,ad=Math.abs(dx);
  let dir=0;
  if(dodge)dir=dodge;
  else if(ad<240)dir=dx>0?-1:1;
  else if(ad>520)dir=dx>0?1:-1;
  else dir=Math.random()<.12?(Math.random()<.5?-1:1):0;
  dir=aiSafeDir(ai,dir);                                                    // no salir de las islas
  if(dodge&&dir&&(ai.dashCd||0)<=0&&Math.random()<.7&&(!arenaVoid()||groundUnderX(ai.x+dir*150)))doDash(ai,dir); // esquiva solo hacia suelo firme
  ai.moveDir=dir;
  if(ad<140&&(ai.meleeCd||0)<=0&&Math.random()<clamp(.45*AK.aggr,.12,.8)){ai.face=Math.sign(dx)||1;meleeStrike(ai);}
  if(ai.grounded&&(Math.random()<.05||(pl.y<ai.y-80&&Math.random()<.3)))ai.wantJump=true;
  for(const pi of pillars){if(Math.abs(pi.x-(ai.x+dir*40))<40&&ai.y>GROUND-pi.h+6)ai.wantJump=true}
  for(const b of barriers){if(Math.abs(b.x-(ai.x+dir*40))<44&&ai.y>GROUND-b.h+6)ai.wantJump=true}
  if(ai.castCd<=0&&!aiTele&&!ai.pending&&!ai.dead){
   const m=ai.mana;const opts=[];
   if(ad>430&&m>=COST.bolt)opts.push({type:'bolt',x:clamp(pl.x+pl.vx*.45,30,WORLD-30)},{type:'bolt',x:clamp(pl.x+pl.vx*.45,30,W-30)});
   if(ad>200&&m>=COST.fire)opts.push({type:'fire',dir:Math.atan2((pl.y-70)-(ai.y-78),pl.x-ai.x)+AK.jit*(Math.random()-.5)});
   if(ad>160&&m>=COST.wind)opts.push({type:'wind',dir:Math.atan2((pl.y-70)-(ai.y-78),pl.x-ai.x)+AK.jit*(Math.random()-.5)});
   if(ad<170&&m>=COST.pillar&&ai.elem!=='wind')opts.push({type:'pillar',x:pl.x});
   if(ad<200&&m>=COST.water)opts.push({type:'water',cx:pl.x,cy:pl.y-70});
   if(!ai.shield&&ai.hp<45&&m>=COST.shield)opts.push({type:'shield'});
   if(ad<340&&m>=26&&Math.random()<.5)opts.push({type:'mode2'});
   if(opts.length&&Math.random()<clamp(.75*AK.aggr,.35,.92)){
    const pick=opts[Math.floor(Math.random()*opts.length)];
    aiTele={g:pick,t:.5};ai.castCd=R(AK.cd0,AK.cd1);
   }
  }
 }
}
function aiCast(ai,g){ai.face=Math.sign(fighters[0].x-ai.x)||1;if(g.type==='mode2'){const dA=ai.face>=0?1:-1;mode2Stroke([{x:ai.x+dA*40,y:GROUND-20},{x:ai.x+dA*260,y:GROUND-30}],ai);ai.pose=.5;return;}if(ai.mana<COST[g.type])return;ai.mana-=COST[g.type];ai.pose=.5;slips.push({x:ai.x-46,y:ai.y-165,t:1.2,txt:spellKanji(g.type,ai.elem),sub:spellName(g.type,ai.elem),col:g.type==='fire'?RED:INK});
 if(spritesOK()){ai.pending=g;ai.pendT=0;ai.curAtk=CAST_ANIM[ai.elem]||'attack2';ai.pendFrame=CH[ai.char.spr].act[ai.curAtk];}
 else executeSpell(ai,g)}

// envoltura de acciones para replicacion online (el propio -> cola de red)
{const _dd=doDash;doDash=function(f,dir){if(netActive()&&f===myF())NET.q.push({a:'dash',d:dir});_dd(f,dir)};
 const _dp=doParry;doParry=function(f){if(netActive()&&f===myF())NET.q.push({a:'parry'});_dp(f)};
 const _ba=basicAttack;basicAttack=function(f){if(netActive()&&f===myF())NET.q.push({a:'basic'});NOQ=true;try{_ba(f)}finally{NOQ=false}};
 const _ms=meleeStrike;meleeStrike=function(f,dn){if(dn===undefined)dn=!!(keys.KeyS||keys.ArrowDown||touchDropHeld);if(netActive()&&f===myF())NET.q.push({a:'melee',d:dn?1:0});_ms(f,dn)};
 const _ca=cast;let NOQ=false;cast=function(f,g,pts){if(netActive()&&f===myF()&&!NOQ)NET.q.push({a:'cast',g:{type:g.type,x:g.x,y:g.y,cx:g.cx,cy:g.cy,dir:g.dir,score:g.score}});_ca(f,g,pts)};
 const _m2=mode2Stroke;mode2Stroke=function(pts,f){if(netActive()&&f===myF())NET.q.push({a:'m2',p:pts.filter((q,i)=>i%3===0||i===pts.length-1).map(q=>({x:Math.round(q.x),y:Math.round(q.y)}))});_m2(pts,f)};}
// ---------- physics ----------
function stepFighter(f,dt,inputDir,jump,jumpHeld){
 if(f.fireDash){const fd=f.fireDash,pts=fd.pts;fd.t=(fd.t||0)+dt;if(fd.t>1.0){f.fireDash=null;f.vy=0;f.grounded=(f.y>=GROUND);}else{let tgt=pts[Math.min(fd.seg+1,pts.length-1)];
  const dx=tgt.x-f.x,dy=(tgt.y)-(f.y-30),d=Math.hypot(dx,dy)||1,step=980*dt;
  if(d<=step){f.x=tgt.x;f.y=Math.min(tgt.y+30,GROUND);fd.seg++;if(fd.seg>=pts.length-1){f.fireDash=null;f.vy=0;f.dashT=0;}}
  else{f.x+=dx/d*step;f.y+=dy/d*step;}
  f.x=clamp(f.x,64,WORLD-64);if(f.y>GROUND)f.y=GROUND;
  f.face=dx>1?1:(dx<-1?-1:f.face);f.inv=Math.max(f.inv||0,.1);f.grounded=(f.y>=GROUND);f.vx=0;f.kvx=0;
  if(flameZones.length<3&&Math.random()<dt*26)flameZones.push({x:f.x-24,w:64,t:1.3,owner:f});
  const en=fighters[0]===f?fighters[1]:fighters[0];
  if(!fd.hit&&en&&!en.dead&&dist(f.x,f.y-30,en.x,en.y-30)<54){damage(en,7,f,'fire');en.burn=Math.max(en.burn||0,1.2);en.kvx=(en.kvx||0)+(f.face)*180;launch(en,-160);fd.hit=true;}
  for(let i=0;i<2;i++)parts.push({x:f.x+R(-10,10),y:f.y-R(10,60),vx:R(-90,90),vy:R(-50,40),life:R(.2,.45),r:R(1.6,3.2),col:Math.random()<.5?RED:'rgba(26,23,20,.6)',grav:-24});}
  return;}
 const SPD=470*(((f.slow||0)>0)?.65:1);
 if((f.dashT||0)>0){f.dashT-=dt;f.vx=f.dashDir*860;f.vy=0;}
 else f.vx+=(inputDir*SPD-f.vx)*Math.min(1,dt*(f.grounded?16:11));
 f.kvx=(f.kvx||0)*Math.exp(-(f.grounded?6:2.2)*dt);if(Math.abs(f.kvx)<4)f.kvx=0;
 if(jump){if(f.grounded||f.coyote>0){f.dashT=0;f.vy=(f.onOwnBarrier&&f.elem==='earth')?-950:-GROUND_JUMP_SPEED;f.grounded=false;f.coyote=0;f.jumps=0;f.jumpBufT=0;f.jumpCut=false;f.sq=-.2;playNoise(.1,600,1400,.06)}
  else if(f.elem==='wind'&&(f.jumps||0)<1){f.vy=-720;f.jumps=(f.jumps||0)+1;f.jumpBufT=0;f.jumpCut=false;for(let i=0;i<8;i++)parts.push({x:f.x+R(-14,14),y:f.y-8,vx:R(-90,90),vy:R(20,90),life:R(.2,.4),r:R(1.2,2.4),col:'rgba(26,23,20,.4)',grav:-40});playNoise(.1,700,1600,.05)}}
 if((f.dashT||0)<=0){f.vy+=(f.vy>0?2500:2050)*(f.fastFall&&f.vy>-100?1.8:1)*dt;f.vy=Math.min(f.vy,f.fastFall?1700:1400);}
 if(jumpHeld===false&&f.vy<-260&&!f.jumpCut){f.vy*=.52;f.jumpCut=true;}  // altura de salto variable
 const wasAir=!f.grounded,impactVy=f.vy;
 const oldY=f.y;
 f.x+=(f.vx+(f.kvx||0))*dt;f.y+=f.vy*dt;
 f.x=clamp(f.x,64,WORLD-64);
 for(const p of pillars){const top=GROUND-p.h;if(f.y>top+8){if(Math.abs(f.x-p.x)<p.w/2+13){f.x=p.x+(f.x<p.x?-(p.w/2+13):(p.w/2+13));f.vx=0;f.kvx=0}}}
 for(const b of barriers){const top=GROUND-b.h;if(f.y>top+8){if(Math.abs(f.x-b.x)<b.w/2+13){f.x=b.x+(f.x<b.x?-(b.w/2+13):(b.w/2+13));f.vx=0;f.kvx=0}}}
 f.grounded=false;
 if(f.vy>=0){
  if(!arenaVoid()&&f.y>=GROUND){f.y=GROUND;f.vy=0;f.grounded=true}
  if(f.dropT<=0)for(const p of PLATS){const py=platY(p);if(f.x>p.x-6&&f.x<p.x+p.w+6&&oldY<=py+4&&f.y>=py){f.y=py;f.vy=0;f.grounded=true}}
  if(f.dropT<=0&&f.elem==='wind')for(const p of airPlats){if(p.hp<=0)continue;if(f.x>p.x-6&&f.x<p.x+p.w+6&&oldY<=p.y+4&&f.y>=p.y){f.y=p.y;f.vy=0;f.grounded=true;if(!p.stepped){p.stepped=true;p.crumbleT=.35}}}
  for(const p of pillars){const top=GROUND-p.h;if(Math.abs(f.x-p.x)<=p.w/2+10&&oldY<=top+6&&f.y>=top){f.y=top;f.vy=0;f.grounded=true}}
  for(const b of barriers){const top=GROUND-b.h;if(Math.abs(f.x-b.x)<=b.w/2+10&&oldY<=top+6&&f.y>=top){f.y=top;f.vy=0;f.grounded=true;if(f.elem==='earth')f.onOwnBarrier=true}}
  if(f.dropT<=0&&f.elem==='wind')for(const p of planks){
   if(p.hp<=0)continue;
   const dx=p.x2-p.x1,dy=p.y2-p.y1,L2=dx*dx+dy*dy;if(L2<1)continue;
   if(Math.abs(dy)>Math.abs(dx)*1.2)continue;
   let t=((f.x-p.x1)*dx+(f.y-p.y1)*dy)/L2;t=clamp(t,0,1);
   const sy=p.y1+dy*t,sx=p.x1+dx*t;
   if(Math.abs(f.x-sx)<40&&oldY<=sy+5&&f.y>=sy&&f.y<sy+22){f.y=sy;f.vy=0;f.grounded=true;if(!p.stepped){p.stepped=true;p.crumbleT=.3}if(p.burn>0&&f.burn<=0){f.burn=2}}
  }
 }
 if(wasAir&&f.grounded&&impactVy>640)f.sq=.24;
 if(f.grounded){f.coyote=.13;f.jumps=0;f.airDashN=0;f.jumpCut=false;if(f.slamPending&&f.elem==='earth'){f.slamPending=false;earthSlam(f);}}else f.coyote-=dt;
 if((f.dashT||0)>0&&f.elem==='fire')for(const z of flameZones){if(z.owner===f&&f.x>z.x&&f.x<z.x+z.w){f.dashCd=Math.min(f.dashCd,.12);break}}
 f.onOwnBarrier=false;
 if(Math.abs(f.vx)>40&&f.grounded)f.walk+=dt*Math.abs(f.vx)/38;
 if(inputDir)f.face=inputDir<0?-1:1;
}

// ---------- update ----------
let last=performance.now();
function update(dt){
 if(scene!=='fight'||(paused&&!netActive()))return;arenaClock+=dt;if(coarse&&innerHeight>innerWidth*1.05)return;
 if(freezeT>0){freezeT-=dt;return}
 if(MODE!=='practice'&&roundIntroT<=0&&tutStep<0){timeLeft-=dt;matchClock+=dt;}if(timeLeft<=0&&!sudden){sudden=true;slips.push({x:W/2,y:200,t:2,txt:'死合',sub:L('sub_sudden'),col:RED});sfx.thunder()}
 const [pl,ai]=fighters;
 if(roundIntroT>0){const wasRI=roundIntroT;roundIntroT-=dt;if(wasRI>.12&&roundIntroT<=.12)sting('asalto');}
 if(tutStep>=0){tutT+=dt;if(tutT>22){tutStep=-1;SET.tut1=true;saveSet();}else if(tutStep===3&&tutT>1.1){tutStep=-1;SET.tut1=true;saveSet();slips.push({x:W/2,y:220,t:1.4,txt:'始',sub:L('vs_prepare'),col:RED});sting('comienza');}}
 const LF=myF(),RF=netActive()?(LF===pl?ai:pl):null;
 let dir=0;if(keys.KeyA||keys.ArrowLeft)dir-=1;if(keys.KeyD||keys.ArrowRight)dir+=1;dir=clamp(dir+touchDir,-1,1);
 const jheld=!!(keys.Space||keys.KeyW||keys.ArrowUp||touchJumpHeld||touchJumpAssistT>0);if(touchJumpAssistT>0)touchJumpAssistT=Math.max(0,touchJumpAssistT-dt);
 if(jheld&&!LF.jprev)LF.jumpBufT=.12;LF.jprev=jheld;LF.jumpBufT=Math.max(0,(LF.jumpBufT||0)-dt);
 const downH=!!(keys.KeyS||keys.ArrowDown||touchDropHeld);
 LF.fastFall=downH&&!LF.grounded;
 if(downH&&LF.y<GROUND-2)LF.dropT=.28;

 if(pressBuf.KeyE){if((LF.parryCd||0)<=0){if(performance.now()-pressBuf.KeyE<150)doParry(LF);delete pressBuf.KeyE;}else if(performance.now()-pressBuf.KeyE>=150)delete pressBuf.KeyE;}
 const stunL=(LF.hitT||0)>.15;
 const gateL=stunL||roundIntroT>0;
 if(!LF.dead)stepFighter(LF,dt,gateL?0:dir,gateL?false:(LF.jumpBufT>0),jheld);
 if(netActive()){
  if(RF&&!RF.dead){const RK=NET.remoteKeys||{};const rd=(RK.L?-1:0)+(RK.R?1:0);
   if(RK.J&&!RF.jprev)RF.jumpBufT=.12;if(!RK.J&&RF.jprev&&RF.vy<-260)RF.vy=-260;RF.jprev=!!RK.J;RF.jumpBufT=Math.max(0,(RF.jumpBufT||0)-dt);
   RF.fastFall=!!RK.S&&!RF.grounded;if(RK.S&&RF.y<GROUND-2)RF.dropT=.28;
   const stunR=(RF.hitT||0)>.15;
   stepFighter(RF,dt,stunR?0:rd,stunR?false:(RF.jumpBufT>0),!!RK.J);}
 }else{
  const stunA=(ai.hitT||0)>.15;
  if(!ai.dead&&!pl.dead){if(MODE!=='practice'&&roundIntroT<=0&&tutStep<0)aiThink(ai,pl,dt);else ai.moveDir=0;
   if(arenaVoid()&&!stunA){ // seguridad en islas, revalidada CADA frame
    if(ai.grounded)ai.moveDir=aiSafeDir(ai,ai.moveDir); // en tierra: no salir de la isla (o saltar al hueco)
    else if(groundUnderX(ai.x)&&ai.vy>-40){ai.moveDir=0;if(Math.abs(ai.vx)>140)ai.vx*=0.55;} // en el aire, ya sobre una isla (hueco cruzado): deja de empujar y FRENA para no sobrepasar islas estrechas
   }
   stepFighter(ai,dt,stunA?0:ai.moveDir,stunA?false:ai.wantJump,true);ai.wantJump=false}
 }
 if(aiTele){if(ai.dead||pl.dead)aiTele=null;else{aiTele.t-=dt;if(aiTele.t<=0){aiCast(ai,aiTele.g);aiTele=null}}}
 for(const f of fighters){
  let mreg=14;if(f.elem==='water')for(const z of mistZones){if(z.owner===f&&f.x>z.x-14&&f.x<z.x+z.w+14&&f.y>GROUND-60){mreg+=8;break}}
  f.mana=Math.min(100,f.mana+mreg*dt*(MODE==='practice'&&f===fighters[0]?4:1));
  f.dmgFlash=Math.max(0,f.dmgFlash-dt);f.decomp=Math.max(0,(f.decomp||0)-dt);f.hitT=Math.max(0,(f.hitT||0)-dt);f.dropT=Math.max(0,(f.dropT||0)-dt);const cdt=dt;f.meleeCd=Math.max(0,(f.meleeCd||0)-cdt);f.dashCd=Math.max(0,(f.dashCd||0)-cdt);f.fireDashCd=Math.max(0,(f.fireDashCd||0)-dt);f.inv=Math.max(0,(f.inv||0)-dt);f.parryT=Math.max(0,(f.parryT||0)-dt);f.parryCd=Math.max(0,(f.parryCd||0)-dt);if(f.shield){f.shieldT=(f.shieldT||0)-dt;if(f.shieldT<=0){f.shield=0;f.deflect=0;}}f.slow=Math.max(0,(f.slow||0)-dt);f.hpShown+=(f.hp-f.hpShown)*Math.min(1,dt*9);f.inkFlash=Math.max(0,(f.inkFlash||0)-dt);f.inkShake=Math.max(0,(f.inkShake||0)-dt);f.basicCd=Math.max(0,(f.basicCd||0)-dt);
  if(f.pending&&!f.dead){f.pendT+=dt;const ch2=CH[f.char.spr];
   if((f.anim.name===f.curAtk&&f.anim.frame>=(f.pendFrame!==undefined?f.pendFrame:ch2.act[f.curAtk]))||f.pendT>1.2){const g2=f.pending;f.pending=null;executeSpell(f,g2)}}
  f.pose=Math.max(0,f.pose-dt);f.sq+=(0-f.sq)*Math.min(1,dt*9);
  f.ghostT-=dt;
  if((Math.abs(f.vx)>330||!f.grounded)&&!f.dead&&f.ghostT<=0){f.ghosts.push({x:f.x,y:f.y,face:f.face,t:.26});f.ghostT=.05}
  f.ghosts=f.ghosts.filter(g2=>{g2.t-=dt;return g2.t>0});
  f.headLag=(f.headLag||0)+((-f.vx*.009)-(f.headLag||0))*Math.min(1,dt*8);
  f.sash=f.sash||[];f.sash.unshift({x:f.x-f.face*2,y:f.y-46});if(f.sash.length>6)f.sash.pop();
  const ph2=Math.floor(f.walk/Math.PI);
  if(ph2!==f.stepPh){f.stepPh=ph2;if(f.grounded&&Math.abs(f.vx)>140&&!f.dead){for(let d=0;d<3;d++)parts.push({x:f.x+R(-6,6),y:f.y-2,vx:R(-40,40)-f.vx*.05,vy:R(-70,-15),life:R(.22,.45),r:R(1.4,2.8),col:'rgba(90,82,66,.4)',grav:-30});playNoise(.05,300,700,.028)}}
  if(f.burn>0){f.burn-=dt;f.hp-=4*dt;if(Math.random()<.3)parts.push({x:f.x+R(-10,10),y:f.y-R(10,50),vx:R(-20,20),vy:R(-90,-30),life:.5,r:R(1.5,3),col:RED,grav:-100});if(f.hp<=0&&!f.dead){f.hp=0;f.dead=true;winner=fighters.find(o=>o!==f)}}if(arenaVoid()&&!f.dead&&f.y>GROUND+150){f.hp=0;f.dead=true;f.dissolve=0;winner=fighters.find(o=>o!==f);shakeT=Math.max(shakeT,.2);slips.push({x:W/2,y:210,t:1.3,txt:'場外',sub:L('sub_ringout'),col:'#8a8378'});}
  if(sudden&&!f.dead){f.hp-=4*dt;if(f.hp<=0){f.hp=0;f.dead=true;winner=fighters.find(o=>o!==f)}}
  if(f.dead)f.dissolve+=dt;
 }
 if(!pl.dead&&!ai.dead){const d=ai.x-pl.x;if(Math.abs(d)<30&&Math.abs(ai.y-pl.y)<64){const push=(30-Math.abs(d))*8;pl.x-=Math.sign(d)*push*dt*8;ai.x+=Math.sign(d)*push*dt*8}}
 projs=projs.filter(p=>{
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;p.age=(p.age||0)+dt;
  p.trail=p.trail||[];p.trail.push({x:p.x,y:p.y});if(p.trail.length>9)p.trail.shift();
  if(Math.random()<dt*22){const gc=PROJGLOW[p.elem]||PROJGLOW.fire;parts.push({x:p.x+R(-6,6),y:p.y+R(-6,6),vx:R(-24,24)-p.vx*.05,vy:R(-38,-6),life:R(.5,1.0),r:R(2.5,5.5),col:'rgba('+gc[0]+','+gc[1]+','+gc[2]+',.5)',grav:-18,soft:1});}
  if(p.life<=0||p.x<-30||p.x>WORLD+30||p.y<-40)return false;
  if(p.y>GROUND-4){if(p.elem==='fire'){igniteNear(p.x,GROUND,50);scarScorch(p.x,GROUND-3,26);inkFireBurst(p.x,GROUND-6,1,-1.5708,(p.dmg||18)>=14)}splat(p.x,GROUND-2,p.type==='fire'?'rgba(179,58,43,.5)':'rgba(26,23,20,.4)');return false}
  if(p.type==='fire'&&Math.random()<.5)parts.push({x:p.x,y:p.y,vx:R(-30,30),vy:R(-60,20),life:.35,r:R(1.5,3),col:Math.random()<.7?RED:'#8E2318',grav:-60});
  if(p.type==='wind'&&Math.random()<.4)parts.push({x:p.x,y:p.y,vx:-p.vx*.1,vy:R(-20,20),life:.25,r:R(1,2),col:'rgba(26,23,20,.5)',grav:0});
  for(const pk of planks){if(pk.hp<=0)continue;const mx=(pk.x1+pk.x2)/2,my=(pk.y1+pk.y2)/2;if(dist(p.x,p.y,mx,my)<40){const dxp=pk.x2-pk.x1,dyp=pk.y2-pk.y1,L2=dxp*dxp+dyp*dyp||1;const tt=clamp(((p.x-pk.x1)*dxp+(p.y-pk.y1)*dyp)/L2,0,1),qx=pk.x1+dxp*tt,qy=pk.y1+dyp*tt;if(dist(p.x,p.y,qx,qy)<p.r+6){pk.hp=0;splat(p.x,p.y,'rgba(26,23,20,.6)');for(let i=0;i<8;i++)parts.push({x:qx+R(-10,10),y:qy+R(-6,6),vx:R(-120,120),vy:R(-80,40),life:R(.3,.5),r:R(1.5,3),col:'rgba(26,23,20,.55)',grav:120});sfx.wood();return false}}}
  for(const b of barriers){const top=GROUND-b.h;if(p.x>b.x-b.w/2-p.r&&p.x<b.x+b.w/2+p.r&&p.y>top-p.r){b.hp-=(p.type==='fire'?16:12);splat(p.x,p.y,'rgba(26,23,20,.55)');sfx.hit();return false}}
  for(const pi of pillars){const top=GROUND-pi.h;if(p.x>pi.x-pi.w/2-p.r&&p.x<pi.x+pi.w/2+p.r&&p.y>top-p.r){splat(p.x,p.y,'rgba(26,23,20,.5)');return false}}
  
  for(const c of clones){if(!c._dead&&p.owner!==c.owner&&Math.abs(p.x-c.x)<38&&Math.abs(p.y-(c.y-60))<72){killClone(c);return false;}}
  for(const f of fighters){if(f===p.owner||f.dead)continue;if(dist(p.x,p.y,f.x,f.y-72)<p.r+30){if(f.deflect&&f.shield){f.shield=0;f.deflect=0;p.owner=f;p.vx=-p.vx;p.vy=-p.vy;p.rot=(p.rot||0)+Math.PI;p.life=Math.max(p.life,.8);spawnFX('wind',f.x,f.y-64,{scale:3.2});sfx.shield();return true;}
   {const dv=p.dmg||(p.type==='wind'?8:18),el=p.elem||(p.type==='wind'?'wind':'fire');damage(f,dv,p.owner,el);if(el==='fire'){if(f.hp>0)f.burn=Math.max(f.burn,1.5);inkFireBurst(p.x,p.y,1.2,Math.atan2(p.vy,p.vx),dv>=14);}else if(el==='water'){f.slow=Math.max(f.slow||0,.7);f.burn=0;f.kvx=(f.kvx||0)+Math.sign(p.vx||1)*220;}else if(el==='earth'){f.kvx=(f.kvx||0)+Math.sign(p.vx||f.face)*440;f.vy-=70;inkExplode(p.x,p.y,1);}else{f.kvx=(f.kvx||0)+Math.sign(p.vx)*470;f.vy-=110;}}
   return false}}
  return true;
 });
 bolts=bolts.filter(b=>{
  if(b.t>0){b.t-=dt;if(b.t<=0){b.strike=.26;sfx.thunder();flashA=.16;shakeT=.34;shakeDir=Math.random()<.5?-1:1;scarBolt(b.x);
   for(const f of fighters){if(!f.dead&&Math.abs(f.x-b.x)<36&&f.y>140){damage(f,26,b.owner,'bolt')}}
   
   for(const b2 of barriers){if(Math.abs(b2.x-b.x)<44)b2.hp-=40}
  }return true}
  b.strike-=dt;return b.strike>0;
 });
 for(const b of barriers){if(b.h<b.hMax)b.h=Math.min(b.hMax,b.h+dt*900)}
 for(const b of barriers){if(b.life!==undefined)b.life-=dt;}
 barriers=barriers.filter(b=>{if(b.hp<=0||(b.life!==undefined&&b.life<=0)){for(let i=0;i<12;i++)parts.push({x:b.x+R(-b.w/2,b.w/2),y:GROUND-R(0,b.h),vx:R(-120,120),vy:R(-200,-20),life:R(.3,.6),r:R(2,4),col:'rgba(26,23,20,.6)',grav:500});sfx.wood();return false}return true});
 pillars=pillars.filter(p=>{
  if(p.rise){
   const oldTop=GROUND-p.h;
   p.h+=dt*1150;if(p.h>=p.hMax*1.12){p.h=p.hMax*1.12;p.rise=false}
   const dY=(GROUND-p.h)-oldTop; // negativo: la cima sube
   // ascensor: cualquier luchador de pie sobre la cima sube con el pilar
   for(const f of fighters){if(!f.dead&&f.grounded&&Math.abs(f.x-p.x)<=p.w/2+10&&Math.abs(f.y-oldTop)<16){f.y+=dY;f.vy=0}}
  }else{
   if(p.h>p.hMax)p.h+=(p.hMax-p.h)*Math.min(1,dt*13);
   p.life-=dt;
   if(p.life<.6)p.h=Math.min(p.h,p.hMax*Math.max(0,p.life/.6));
   if(p.life<=0){for(let i=0;i<16;i++)parts.push({x:p.x+R(-p.w/2,p.w/2),y:GROUND-R(0,p.hMax*.9),vx:R(-150,150),vy:R(-230,-20),life:R(.3,.7),r:R(2,4.5),col:i%3?'rgba(26,23,20,.6)':'rgba(154,123,62,.55)',grav:620});sfx.wood();return false}
  }
  return true;
 });
 cones=cones.filter(c=>{c.t-=dt;if(Math.random()<.6)parts.push({x:c.x+Math.cos(c.dir+R(-.4,.4))*R(30,220),y:c.y+Math.sin(c.dir+R(-.4,.4))*R(30,220),vx:Math.cos(c.dir)*120,vy:R(-30,60),life:.3,r:R(1.5,3.2),col:WATER,grav:300});return c.t>0});
 for(const p of planks){
  if(p.hp<=0)continue;
  if(p.life!==undefined){p.life-=dt;if(p.life<=0){p.hp=0;continue;}}
  if(p.burn>0){p.burn-=dt;p.hp-=6*dt;p.charT+=dt;
   if(Math.random()<.25)parts.push({x:(p.x1+p.x2)/2+R(-14,14),y:(p.y1+p.y2)/2+R(-4,4),vx:R(-15,15),vy:R(-80,-30),life:R(.3,.6),r:R(1.4,3),col:Math.random()<.6?RED:'rgba(90,78,60,.6)',grav:-80});
   if(Math.random()<.06){for(const q of planks){if(q!==p&&q.burn<=0&&q.hp>0){const d=Math.min(dist(p.x1,p.y1,q.x1,q.y1),dist(p.x2,p.y2,q.x1,q.y1),dist(p.x1,p.y1,q.x2,q.y2),dist(p.x2,p.y2,q.x2,q.y2));if(d<38)q.burn=3}}}
  }
  if(p.hp<=0){const mx2=(p.x1+p.x2)/2,my2=(p.y1+p.y2)/2;splat(mx2,my2,'rgba(26,23,20,.5)');if(p.charT>0)scarScorch(mx2,my2,30)}
 }
 planks=planks.filter(p=>p.hp>0);
 parts=parts.filter(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.grav||0)*dt;return p.life>0});
 fxAnim=fxAnim.filter(function(e){e.t+=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.vy+=e.grav*dt;return e.t<(INKFX_DUR[e.name]||.5);});
 airPlats=airPlats.filter(function(p){p.t-=dt;return p.t>0&&p.hp>0;});
 currents=currents.filter(function(c){c.t-=dt;
  for(const ft of fighters){if(ft.dead)continue;
   let best=1e9,tx=0,ty=0;
   for(let i=1;i<c.pts.length;i++){const a=c.pts[i-1],b=c.pts[i],ex=b.x-a.x,ey=b.y-a.y,L2=ex*ex+ey*ey||1;
    let u=((ft.x-a.x)*ex+((ft.y-30)-a.y)*ey)/L2;u=clamp(u,0,1);
    const px=a.x+ex*u,py=a.y+ey*u,dd=dist(ft.x,ft.y-30,px,py);
    if(dd<best){best=dd;const m=Math.hypot(ex,ey)||1;tx=ex/m;ty=ey/m;}}
   if(best<56){const S=(ft===c.owner)?560:380;
    ft.kvx=(ft.kvx||0)*0.35+tx*S;ft.slow=0;ft.burn=0;
    if(ty<-0.15){ft.vy=Math.min(ft.vy,ty*S*0.8);ft.grounded=false;}
    if(Math.random()<dt*20)parts.push({x:ft.x+R(-16,16),y:ft.y-R(10,50),vx:tx*R(60,160),vy:R(-40,20),life:R(.3,.6),r:R(2,4),col:Math.random()<.5?WATER:'rgba(120,170,220,.7)',grav:10});
   }}
  return c.t>0;});
 flameZones=flameZones.filter(function(z){z.t-=dt;for(const tg of fighters){if(tg!==z.owner&&!tg.dead&&tg.x>z.x-14&&tg.x<z.x+z.w+14&&tg.y>GROUND-46){tg.burn=Math.max(tg.burn,1.1);}}if(Math.random()<dt*16){const sx=z.x+Math.random()*z.w;parts.push({x:sx,y:GROUND-22,vx:R(-16,16),vy:R(-72,-40),life:R(.7,1.3),r:R(3,6.5),col:'rgba(26,23,20,.22)',grav:-24});}return z.t>0;});
 mistZones=mistZones.filter(z=>{z.t-=dt;for(const tg of fighters){if(tg.dead||tg.x<z.x-14||tg.x>z.x+z.w+14||tg.y<=GROUND-60)continue;tg.burn=0;if(tg!==z.owner)tg.slow=Math.max(tg.slow||0,.4);}
  flameZones=flameZones.filter(fz=>!(fz.x<z.x+z.w&&fz.x+fz.w>z.x));
  for(const pk of planks){const mx=(pk.x1+pk.x2)/2;if(mx>z.x&&mx<z.x+z.w)pk.burn=0;}
  projs=projs.filter(pp=>{if(pp.elem==='fire'&&pp.x>z.x&&pp.x<z.x+z.w&&pp.y>GROUND-90){splat(pp.x,pp.y,'rgba(80,110,125,.6)');return false}return true});
  if(Math.random()<dt*10)parts.push({x:z.x+Math.random()*z.w,y:GROUND-R(4,30),vx:R(-14,14),vy:R(-30,-10),life:R(.6,1.2),r:R(3,6),col:'rgba(80,110,125,.25)',grav:-14});
  return z.t>0;});
 for(const p of planks){if(p.stepped&&p.hp>0){p.crumbleT-=dt;if(p.crumbleT<=0){p.hp=0;const mx=(p.x1+p.x2)/2,my=(p.y1+p.y2)/2;splat(mx,my,'rgba(26,23,20,.55)');for(let i=0;i<6;i++)parts.push({x:mx+R(-16,16),y:my+R(-4,4),vx:R(-90,90),vy:R(-40,60),life:R(.25,.5),r:R(1.4,3),col:'rgba(26,23,20,.5)',grav:260});sfx.wood();}}}
 for(const p of airPlats){if(p.stepped&&p.hp>0){p.crumbleT-=dt;if(p.crumbleT<=0){p.hp=0;for(let i=0;i<8;i++)parts.push({x:p.x+Math.random()*p.w,y:p.y+R(-4,4),vx:R(-90,90),vy:R(-30,60),life:R(.2,.45),r:R(1.2,2.6),col:'rgba(26,23,20,.45)',grav:200});sfx.wood();}}}
 erupts=erupts.filter(e=>{e.t+=dt;return e.t<.55;});inkfx=inkfx.filter(e=>{e.t+=dt;return e.t<(e.kind==='himon'?.55:(e.kind==='burst'||e.kind==='mslash')?.22:.42);});
 clones=clones.filter(function(c){if(c._dead)return false;c.t-=dt;
  const en=fighters[0]===c.owner?fighters[1]:fighters[0];
  if(en&&!en.dead)c.face=Math.sign(en.x-c.x)||c.face;
  c.atkT=(c.atkT===undefined?1.0:c.atkT)-dt;
  if(c.atkT<=0){c.atkT=1.05;if(en&&!en.dead&&scene==='fight'&&roundIntroT<=0){const d=Math.atan2((en.y-60)-(c.y-60),en.x-c.x);projs.push({type:'water',fx:'water',dmg:5,x:c.x,y:c.y-60,vx:Math.cos(d)*580,vy:Math.sin(d)*580,r:11,life:1.0,owner:c.owner,rot:d,trail:[],elem:'water'});muzzle(c.x,c.y-60,d,WATER);}}
  if(c.t<=0){cloneBurst(c);return false;}return true;});
 quakes=quakes.filter(function(q){q.cd-=dt;if(q.cd<=0){const sx=q.x+q.dir*q.i*66;spawnFX('earthspike',sx,GROUND-6,{anchor:'b',scale:q.scale||3.4});for(const tg of fighters){if(tg!==q.owner&&!tg.dead&&Math.abs(tg.x-sx)<46&&tg.y>GROUND-72){launch(tg,q.launch||-620);damage(tg,q.dmg||10,q.owner,'pillar');}}for(let k=0;k<6;k++)parts.push({x:sx+R(-20,20),y:GROUND-R(0,8),vx:R(-160,160),vy:-R(100,300),life:R(.3,.6),r:R(1.6,4),col:Math.random()<.4?'rgba(154,123,62,.6)':'rgba(26,23,20,.6)',grav:620});q.i++;q.cd=.08;}return q.i<=q.max;});
 if(parts.length>600)parts.splice(0,parts.length-600);
 slips=slips.filter(s=>{if(s.t0===undefined)s.t0=s.t;s.t-=dt;return s.t>0});
 echoes=echoes.filter(e=>{e.t-=dt;return e.t>0});rings=rings.filter(r2=>{r2.t-=dt;return r2.t>0});
 punchT=Math.max(0,punchT-dt);flashA=Math.max(0,flashA-dt*2.2);shakeT=Math.max(0,shakeT-dt);
 if(MODE==='practice'){for(const f2 of fighters){if(f2.dead){f2.respT=(f2.respT||0)+dt;if(f2.respT>1.1){f2.respT=0;f2.dead=false;f2.hp=100;f2.mana=100;f2.dissolve=0;f2.burn=0;f2.slow=0;f2.kvx=0;f2.x=f2===pl?(WORLD/2-460):(WORLD/2+460);f2.y=GROUND;f2.vx=0;f2.vy=0;f2.anim={name:"idle",frame:0,acc:0,lastT:0};f2.hitT=0;f2.pose=0;f2.pending=null;f2.fireDash=null;f2.dmgFlash=0;f2.inv=0;slips.push({x:f2.x,y:f2.y-170,t:1.2,txt:'稽古',sub:L('sub_reset'),col:INK})}}else f2.respT=0}winner=null}
 if(MODE!=='practice'&&!(netActive()&&NET.mode==='guest')&&fighters.some(f=>f.dead&&f.dissolve>1.6)){
  if(fighters[0].dead&&fighters[1].dead){
   roundReset();slips.push({x:W/2,y:214,t:2.2,txt:'相打',sub:L('sub_draw'),col:INK});sfx.stamp();
  }else if(winner){
   const wi=winner===fighters[0]?0:1,wname=winner.name;
   wins[wi]++;
   if(wins[wi]>=2){scene='victory';victoryT=0;sfx.stamp();sting(winner===myF()?'victoria':'derrota')}
   else{round++;roundReset();roundBanner={until:performance.now()+1900,txt:'一本',sub:L('sub_round').replace('%N',wname).replace('%R',''+(round-1)),col:wi===0?'#2B4C7E':RED};announce(roundBanner.sub);sting('ippon');roundIntroT=netActive()?0:2.1;sfx.stamp()}
  }
 }
 if(TUT.on)tutorialStep(dt);
}

// ---------- fighter: real fighting-game sprites, ink-converted ----------
// Halo de papel suave detrás del luchador: lo despega de fondos oscuros (volcán, cielo).
// Solo aparece en arenas con 'scrim' (oscuras); en las claras no hace falta.
function fighterHalo(c,f){
 if(f.dead)return;const sc=ARENAS[curArena].scrim||0;if(sc<=0)return;
 c.save();c.globalAlpha=Math.min(.44,sc*1.15);
 const R=70,g=c.createRadialGradient(f.x,f.y-42,6,f.x,f.y-42,R);
 g.addColorStop(0,'rgba(242,235,219,.6)');g.addColorStop(.7,'rgba(242,235,219,.22)');g.addColorStop(1,'rgba(242,235,219,0)');
 c.fillStyle=g;c.beginPath();c.ellipse(f.x,f.y-42,R*.78,R,0,0,7);c.fill();c.restore();
}
const INKSHEET=new Map();
function inkSheet(img,filt){
 if(!img||!img.complete||!img.naturalWidth)return null;
 const key=(img.src||'')+'|'+filt;
 let cn=INKSHEET.get(key);
 if(cn!==undefined)return cn;
 try{
  const o=document.createElement('canvas');o.width=img.naturalWidth;o.height=img.naturalHeight;
  const g=o.getContext('2d');g.filter=filt;g.drawImage(img,0,0);g.filter='none';
  INKSHEET.set(key,o);return o;
 }catch(_){INKSHEET.set(key,null);return null;}
}
function drawFighter(c,f){
 if(!spritesOK())return drawPuppet(c,f);
 const ch=CH[(f.char&&f.char.spr)||(f===fighters[0]?'mack':'kenji')];
 let want='idle';
 if(f.dead)want='death';
 else if(f.hitT>0)want='takeHit';
 else if(f.pose>0||f.pending)want=f.curAtk||'attack1';
 else if(!f.grounded)want=f.vy<0?'jump':'fall';
 else if(Math.abs(f.vx)>60)want='run';
 setAnim(f,want,ch);
 const tn=performance.now();
 const dtMs=Math.min(100,tn-(f.anim.lastT||tn));f.anim.lastT=tn;
 if(freezeT<=0)advance(f,ch,dtMs);
 const A=ch.spr[f.anim.name];
 if(!A||!A.img.complete)return drawPuppet(c,f);
 const fr=Math.min(f.anim.frame,A.frames-1);
 const cw=A.img.width/A.frames,chh=A.img.height;const pv=PREVIEW[(f.char&&f.char.spr)||(f===fighters[0]?'mack':'kenji')]||{cx:cw/2,fy:chh*.62,h:chh*.55};const k=115/pv.h,dx=-pv.cx*k,dy=-pv.fy*k,dw=cw*k,dh=chh*k;
 const flip=f.face!==ch.base;
 c.save();c.translate(f.x,f.y);if(flip)c.scale(-1,1);
 const alpha=f.dead?Math.max(0,1-f.dissolve/1.6):1;
 const filt=((f.char&&f.char.tint)||'grayscale(1) brightness(.7) contrast(1.4)')+(f.dead?' blur('+(f.dissolve*3).toFixed(1)+'px)':'');
 c.globalCompositeOperation='multiply';
 const baked=f.dead?null:inkSheet(A.img,filt);
 if(baked){
  // sangrado humedo sin blur: cuatro copias desplazadas (mucho mas barato en movil)
  c.save();c.globalAlpha=alpha*.11;
  const o=2.2*(dw/cw);
  c.drawImage(baked,fr*cw,0,cw,chh,dx-o,dy,dw,dh);c.drawImage(baked,fr*cw,0,cw,chh,dx+o,dy,dw,dh);
  c.drawImage(baked,fr*cw,0,cw,chh,dx,dy-o,dw,dh);c.drawImage(baked,fr*cw,0,cw,chh,dx,dy+o,dw,dh);
  c.restore();
  c.globalAlpha=alpha*.96;
  c.drawImage(baked,fr*cw,0,cw,chh,dx,dy,dw,dh);
 }else{
  c.save();c.globalAlpha=alpha*.32;c.filter=filt+' blur(3px)';c.drawImage(A.img,fr*cw,0,cw,chh,dx,dy,dw,dh);c.restore();
  c.globalAlpha=alpha*.96;c.filter=filt;
  c.drawImage(A.img,fr*cw,0,cw,chh,dx,dy,dw,dh);
 }
 c.restore();
 if((f.anim.name==='attack1'||f.anim.name==='attack2')&&ch.act[f.anim.name]!==undefined){
  const d2=f.anim.frame-ch.act[f.anim.name];
  if(d2>=0&&d2<=1){c.save();c.globalAlpha=.5-d2*.22;const arc2=[];for(let a2=0;a2<=7;a2++){const th=-1.15+a2*.31;arc2.push({x:f.x+f.face*(18+Math.cos(th)*60),y:f.y-86+Math.sin(th)*60})}drawBrush(c,arc2,8,'rgba(26,23,20,.6)',16);c.restore()}
 }
 if(f.shield){const _sc=f.deflect?[140,190,160]:[120,164,206],_R=64,_pl=0.9+0.1*Math.sin(performance.now()/150),_fade=(f.shieldT!==undefined?clamp(f.shieldT/0.6,0,1):1);c.save();c.globalAlpha=_fade;const _g=c.createRadialGradient(f.x,f.y-70,_R*0.25,f.x,f.y-70,_R*_pl);_g.addColorStop(0,'rgba('+_sc[0]+','+_sc[1]+','+_sc[2]+',.03)');_g.addColorStop(.72,'rgba('+_sc[0]+','+_sc[1]+','+_sc[2]+',.14)');_g.addColorStop(1,'rgba('+_sc[0]+','+_sc[1]+','+_sc[2]+',.02)');c.fillStyle=_g;c.beginPath();c.arc(f.x,f.y-70,_R*_pl,0,7);c.fill();c.globalAlpha=_fade*.5;c.strokeStyle='rgba('+_sc[0]+','+_sc[1]+','+_sc[2]+',.85)';c.lineWidth=2.2;c.setLineDash([13,11]);c.lineDashOffset=-performance.now()/70;c.beginPath();c.arc(f.x,f.y-70,_R*_pl,0,7);c.stroke();c.setLineDash([]);c.restore();}
 if(f.burn>0){c.save();c.globalAlpha=.5;c.drawImage(daubRed,f.x-12+R(-4,4),f.y-70+R(-4,4),26,26);c.restore()}
}
// ---------- fighter (wash puppet, fallback) ----------
function drawPuppet(c,f){
 c.save();if(f.dead&&f.dissolve>0){c.globalAlpha=Math.max(0,1-f.dissolve/1.6);c.filter='blur('+Math.min(6,f.dissolve*4).toFixed(1)+'px)';c.translate(0,f.dissolve*26)}
 const x=f.x,y=f.y;
 if(Math.random()<f.dissolve*.8)parts.push({x:x+R(-14,14),y:y-R(0,58),vx:R(-20,20),vy:R(-120,-40),life:.7,r:R(1.5,3.5),col:'rgba(26,23,20,.6)',grav:-60});
 const lean=clamp(f.vx/860,-.24,.24);
 c.translate(x,y);c.rotate(lean);
 c.scale(1+f.sq*.5,1-f.sq*.55);
 const t2=performance.now(),qt=Math.floor(t2/83)*83,dj=(f.decomp||0)>0?7:0,wq=Math.round(f.walk/0.5236)*0.5236;
 const moving=Math.abs(f.vx)>60&&f.grounded;
 const air=!f.grounded;
 const idleB=moving||air?0:Math.sin(qt/580)*1.6;
 const bounce=moving?Math.abs(Math.sin(wq))*2.4:0;
 const hipY=-30-bounce+idleB*.5, chestY=-48-bounce+idleB, headY=-62-bounce+idleB;
 const hl=f.headLag||0;
 const pk=clamp(f.pose/.28,0,1);
 const stride=moving?13:5.5;
 const leg=(ph,side)=>{
  let fx,fy,kneeLift;
  if(air){fx=side*6+(f.vy<0?-f.face*4:f.face*3);fy=-14+(f.vy<0?-6:4)*side;kneeLift=8}
  else if(moving){const s=Math.sin(wq+ph);const lift=Math.max(0,Math.sin(wq+ph+Math.PI/2))*(Math.abs(f.vx)/380)*7;fx=s*stride;fy=-lift;kneeLift=5+lift*.5}
  else{fx=side*5.5;fy=0;kneeLift=3}
  const kx=fx*.45+f.face*kneeLift*.55, ky=hipY*.5+fy*.5+3;
  return [{x:0,y:hipY},{x:kx,y:ky},{x:fx,y:fy}];
 };
 const wetStroke=(pts,w)=>{c.save();if(dj)c.translate(R(-dj,dj),R(-dj,dj));inkLine(c,pts,w*.9,daubInk);drawBrush(c,pts,w,'rgba(26,23,20,.92)',4);c.restore()};
 wetStroke(leg(0,-1),7.5);wetStroke(leg(Math.PI,1),7.5);
 wetStroke([{x:0,y:hipY+4},{x:f.face*2,y:(hipY+chestY)/2},{x:0,y:chestY-2}],10.5*(1+.07*Math.sin(qt/199)));
 const hx=f.face*(14-6*pk),hy=chestY+16-22*pk;
 const swing=moving?Math.sin(wq+Math.PI)*7:0;
 wetStroke([{x:0,y:chestY+4},{x:-f.face*7+swing*.4,y:chestY+13},{x:-f.face*(10-swing*.3),y:chestY+16}],6);
 wetStroke([{x:0,y:chestY+4},{x:hx*.6,y:(chestY+hy)/2},{x:hx,y:hy}],6);
 c.strokeStyle='#6a5638';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(hx,hy);c.lineTo(hx+f.face*8,hy-9);c.stroke();
 c.strokeStyle=INK;c.lineWidth=4;c.beginPath();c.moveTo(hx+f.face*8,hy-9);c.lineTo(hx+f.face*11,hy-14);c.stroke();
 if(pk>0){c.strokeStyle='rgba(179,58,43,'+(pk*.8).toFixed(2)+')';c.lineWidth=3;c.beginPath();c.arc(hx+f.face*10,hy-10,16,-1.2,.6);c.stroke()}
 c.drawImage(daubInk,hl-13,headY-13,26,26);
 c.fillStyle=INK;c.beginPath();c.arc(hl,headY,9,0,7);c.fill();
 c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.moveTo(hl-3,headY-9);c.quadraticCurveTo(hl-8-f.face*4,headY-15,hl-f.face*11,headY-12);c.stroke();
 const hbw=8*(.3+.7*f.hp/100);
 c.strokeStyle=f.col;c.lineWidth=2.6;c.beginPath();c.moveTo(hl-hbw,headY-3);c.quadraticCurveTo(hl,headY-1,hl+hbw,headY-3);c.stroke();
 if(f.hp<70){c.globalAlpha=.7;c.lineWidth=1.4;c.beginPath();c.moveTo(hl+hbw,headY-3);c.quadraticCurveTo(hl+hbw+4+f.face*2,headY+2,hl+hbw+3,headY+7);c.stroke();c.globalAlpha=1}
 if(f.hp<35){c.globalAlpha=.5;c.lineWidth=1.2;c.beginPath();c.moveTo(hl-hbw,headY-3);c.quadraticCurveTo(hl-hbw-3,headY+3,hl-hbw-1,headY+8);c.stroke();c.globalAlpha=1}
 c.restore();
 if(f.shield){const _sc=f.deflect?[140,190,160]:[120,164,206],_R=46,_pl=0.9+0.1*Math.sin(performance.now()/150),_fade=(f.shieldT!==undefined?clamp(f.shieldT/0.6,0,1):1);ctx.save();ctx.globalAlpha=_fade;const _g=ctx.createRadialGradient(x,y-34,_R*0.25,x,y-34,_R*_pl);_g.addColorStop(0,'rgba('+_sc[0]+','+_sc[1]+','+_sc[2]+',.03)');_g.addColorStop(.72,'rgba('+_sc[0]+','+_sc[1]+','+_sc[2]+',.14)');_g.addColorStop(1,'rgba('+_sc[0]+','+_sc[1]+','+_sc[2]+',.02)');ctx.fillStyle=_g;ctx.beginPath();ctx.arc(x,y-34,_R*_pl,0,7);ctx.fill();ctx.globalAlpha=_fade*.5;ctx.strokeStyle='rgba('+_sc[0]+','+_sc[1]+','+_sc[2]+',.85)';ctx.lineWidth=2.2;ctx.setLineDash([13,11]);ctx.lineDashOffset=-performance.now()/70;ctx.beginPath();ctx.arc(x,y-34,_R*_pl,0,7);ctx.stroke();ctx.setLineDash([]);ctx.restore();}
 if(f.burn>0){ctx.save();ctx.globalAlpha=.5;ctx.drawImage(daubRed,x-10+R(-4,4),y-48+R(-4,4),22,22);ctx.restore()}
}

function drawStatusBadges(f){
 if(f.dead)return;
 const B=[];
 if(f.burn>0)B.push('burn');if(f.slow>0)B.push('slow');
 if(f.shield)B.push(f.deflect?'deflect':'shield');
 if(f.inv>0)B.push('inv');if(f.parryT>0)B.push('parry');
 if(!f.grounded)B.push('rise');
 if(!B.length)return;
 const now=performance.now(),rm=SET.reduceMotion,nf=SET.reduceMotion||SET.reduceFlashes,col=cbCol(f);
 const KAN={burn:'火',slow:'遅',shield:'盾',deflect:'反',inv:'空',parry:'弾',rise:'昇'};
 const gap=24,x0=f.x-(B.length-1)*gap/2,by=f.y-110;
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineCap='round';ctx.lineJoin='round';
 for(let i=0;i<B.length;i++){
  const s=B[i];ctx.save();ctx.translate(x0+i*gap,by);
  let a=1,oy=0;
  if(s==='burn')a=nf?1:.45+.55*Math.abs(Math.sin(now/85));
  else if(s==='inv')a=nf?.6:(Math.floor(now/70)%2?.92:.26);
  else if(s==='rise')oy=rm?0:Math.sin(now/240)*3;
  ctx.translate(0,oy);ctx.globalAlpha=a;
  // seña de movimiento propia del estado (detras del disco, redundante con el color)
  if(s==='slow'){const tr=rm?7:7+Math.sin(now/300)*2;ctx.globalAlpha=a*.5;ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-f.face*(11+tr),0);ctx.lineTo(-f.face*11,0);ctx.stroke();ctx.globalAlpha=a;}
  else if(s==='deflect'){ctx.save();ctx.rotate(rm?0:now/600);ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=1.4;for(let k=0;k<3;k++){ctx.rotate(2.094);ctx.beginPath();ctx.arc(0,0,13,-.5,.5);ctx.stroke();ctx.beginPath();ctx.moveTo(13,3.4);ctx.lineTo(13.6,6.6);ctx.lineTo(10.4,5.6);ctx.closePath();ctx.fill();}ctx.restore();}
  else if(s==='shield'){ctx.strokeStyle=col;ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(0,0,13,0,7);ctx.stroke();}
  else if(s==='parry'){const pr=rm?12:12+2.5*Math.sin(now/70);ctx.globalAlpha=a*.85;ctx.strokeStyle=GOLD;ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(0,0,pr,0,7);ctx.stroke();ctx.globalAlpha=a;}
  else if(s==='rise'){ctx.strokeStyle=col;ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(-4,-14);ctx.moveTo(0,-19);ctx.lineTo(4,-14);ctx.moveTo(0,-19);ctx.lineTo(0,-11);ctx.stroke();}
  // disco de papel + kanji (portador de forma, siempre presente aunque falle el color)
  ctx.fillStyle='rgba(237,230,214,.85)';ctx.beginPath();ctx.arc(0,0,10,0,7);ctx.fill();
  ctx.lineWidth=1.4;ctx.strokeStyle=SET.highContrast?INK:col;ctx.beginPath();ctx.arc(0,0,10,0,7);ctx.stroke();
  ctx.fillStyle=INK;ctx.font='13px '+BRUSHF;ctx.fillText(KAN[s],0,1);
  // barra de duracion de quemadura (se agota)
  if(s==='burn'){ctx.globalAlpha=1;ctx.fillStyle='rgba(26,23,20,.22)';ctx.fillRect(-8,12,16,2.4);ctx.fillStyle=col;ctx.fillRect(-8,12,clamp(f.burn/2,0,1)*16,2.4);}
  ctx.restore();
 }
 ctx.restore();
}
// ---------- HUD ----------

function hpTicks(c,x,y,f,align){
 const dir=align>0?1:-1,W2=170,shown=clamp(f.hpShown,0,100)/100,real=clamp(f.hp,0,100)/100;
 const crit=f.hp>0&&f.hp<=20,now=performance.now(),hot=now-f.lastHitT<380;
 const x0=dir>0?x:x-W2,seed=f===fighters[0]?5:9;
 c.save();
 const stroke=(frac,col,al,w0)=>{if(frac<=0)return;srand(seed);const pts=[];const n=10;
  for(let i=0;i<=n;i++){const u=i/n;pts.push({x:x0+(dir>0?u:1-u)*W2*0+0,y:0});}
  // trazo conico manual: segmentos con grosor decreciente y borde irregular
  c.globalAlpha=al;c.fillStyle=col;c.beginPath();
  const L=W2*frac;
  for(let i=0;i<=n;i++){const u=i/n,px=dir>0?x0+u*L:x0+W2-u*L;const hw=(5.4-u*2.6)*(1+(srnd()-.5)*.24);
   if(i===0)c.moveTo(px,y-hw);else c.lineTo(px,y-hw);}
  for(let i=n;i>=0;i--){const u=i/n,px=dir>0?x0+u*L:x0+W2-u*L;const hw=(5.4-u*2.6)*(1+(srnd()-.5)*.24);
   c.lineTo(px,y+hw);}
  c.closePath();c.fill();};
 // base seca (recorrido completo)
 stroke(1,'rgba(26,23,20,1)',.13,5);
 // fantasma de dano: lo perdido recientemente en rojo (hpShown va por detras de hp)
 stroke(shown,'rgba(179,58,43,.85)',hot?.85:.55,5);
 // vida real encima, tinta (o rojo pulsante en critico)
 const critPulse=crit&&!SET.reduceFlashes?(.75+.25*Math.sin(now/140)):1;
 stroke(real,crit?RED:'rgba(26,23,20,.92)',.92*critPulse,5);
 // muescas cada 20
 c.globalAlpha=.3;c.strokeStyle='rgba(26,23,20,.6)';c.lineWidth=1;
 for(let k=1;k<5;k++){const px=dir>0?x0+W2*k/5:x0+W2-W2*k/5;c.beginPath();c.moveTo(px,y-7);c.lineTo(px,y+7);c.stroke();}
 c.restore();
}
function manaWell(c,x,y,f){
 const mana=f?f.mana:100,now=performance.now(),pulse=!!(f&&f.inkFlash>0);
 c.save();c.translate(x,y);
 if(f&&f.inkShake>0&&!SET.reduceMotion)c.translate(R(-2,2),0);
 c.strokeStyle=(pulse&&!SET.reduceFlashes)?RED:'rgba(26,23,20,.55)';c.lineWidth=pulse?2.9:2.2;
 c.beginPath();c.moveTo(-19,-12);c.quadraticCurveTo(0,-16,19,-12);c.quadraticCurveTo(23,0,19,12);c.quadraticCurveTo(0,16,-19,12);c.quadraticCurveTo(-23,0,-19,-12);c.closePath();c.stroke();
 const lvl=clamp(mana/100,0,1),surf=12-24*lvl,amp=SET.reduceMotion?0:1.4,ph=Math.sin(now/300);
 c.save();
 c.beginPath();c.moveTo(-19,-12);c.quadraticCurveTo(0,-16,19,-12);c.quadraticCurveTo(23,0,19,12);c.quadraticCurveTo(0,16,-19,12);c.quadraticCurveTo(-23,0,-19,-12);c.closePath();c.clip();
 c.fillStyle='rgba(26,23,20,.85)';c.beginPath();
 c.moveTo(-22,surf+amp*ph);c.quadraticCurveTo(-8,surf-amp*ph-1.2,0,surf+amp*ph*.5);c.quadraticCurveTo(10,surf+amp*ph+1.2,22,surf-amp*ph);
 c.lineTo(22,18);c.lineTo(-22,18);c.closePath();c.fill();
 c.restore();
 const CN=[12,18,22,25,30,35];
 for(let i=0;i<6;i++){const cst=CN[i],ny=12-24*(cst/100),unpay=mana<cst,ext=unpay?7:4.5;
  let a=.5;if(unpay&&!SET.reduceFlashes)a=.28+Math.abs(Math.sin(now/220))*.6;else if(unpay)a=.85;
  c.globalAlpha=a;c.strokeStyle=(unpay&&!SET.highContrast)?RED:'rgba(26,23,20,.6)';c.lineWidth=1.4;
  c.beginPath();c.moveTo(19,ny);c.lineTo(19+ext,ny);c.stroke()}
 c.globalAlpha=1;c.fillStyle=INK;c.font='10px '+BRUSHF;c.textAlign='center';c.fillText('墨',0,-22);
 c.restore();
}
function sealChip(c,x,y,s,ch,col,rot){c.save();c.translate(x,y);c.rotate(rot||-.07);
 srand(((x*7+y*13)|0)%9973);const h=s/2,n=()=>(srnd()-.5)*s*.06;
 c.fillStyle='rgba(26,23,20,.18)';c.fillRect(-h+2,-h+3,s,s);
 c.fillStyle=col;c.beginPath();
 c.moveTo(-h+n(),-h+s*.08);c.quadraticCurveTo(-h+n(),-h+n(),-h+s*.1,-h+n());
 c.lineTo(h-s*.12,-h+n());c.quadraticCurveTo(h+n(),-h+n(),h+n(),-h+s*.1);
 c.lineTo(h+n(),h-s*.1);c.quadraticCurveTo(h+n(),h+n(),h-s*.1,h+n());
 c.lineTo(-h+s*.09,h+n());c.quadraticCurveTo(-h+n(),h+n(),-h+n(),h-s*.09);
 c.closePath();c.fill();
 c.strokeStyle='rgba(237,230,214,.6)';c.lineWidth=1.4;c.strokeRect(-h+3,-h+3,s-6,s-6);
 c.strokeStyle='rgba(237,230,214,.22)';c.lineWidth=1;c.strokeRect(-h+5.5,-h+5.5,s-11,s-11);
 c.fillStyle=PAPER;c.font=(s*.62)+'px '+BRUSHF;c.textAlign='center';c.textBaseline='middle';c.fillText(ch,0,1);
 c.restore()}
function slip(c,x,y,txt,sub,col){
 c.save();c.translate(x,y);c.rotate(-.05);
 const h=26+txt.length*24;
 const gold=col===GOLD;
 c.fillStyle=col||RED;c.fillRect(-17,0,34,h);
 c.strokeStyle=gold?'rgba(26,23,20,.5)':'rgba(237,230,214,.55)';c.lineWidth=1.5;c.strokeRect(-13,4,26,h-8);
 c.fillStyle=gold?INK:PAPER;c.font='24px '+BRUSHF;c.textAlign='center';c.textBaseline='top';
 for(let i=0;i<txt.length;i++)c.fillText(txt[i],0,12+i*24);
 if(sub){c.font='9px "Zen Kaku Gothic New",sans-serif';c.fillStyle=INK;c.fillText(sub,0,h+6)}
 c.restore();
}
const GLYPHS=Object.fromEntries(FORMS.map(s=>[s.id,s.glyph]));
function drawGlyph(c,g,x,y,s,color,lw){const p=GLYPHS[g];c.save();c.strokeStyle=color;c.lineWidth=lw||2;c.lineCap='round';c.lineJoin='round';c.beginPath();p.forEach((pt,i)=>{const px=x+(pt[0]-12)*s/24,py=y+(pt[1]-8)*s/24;i?c.lineTo(px,py):c.moveTo(px,py)});c.stroke();c.restore()}
// Arranca el tutorial: arena dojo plana + jugador y poste de práctica cerca del centro.
function beginTutorial(){
 const di=ARENAS.findIndex(A=>A.id==='dojo');
 startFight('practice',pChar||0,((pChar||0)+1)%ROSTER.length);
 setArena(di>=0?di:0);
 tutStep=-1;                                   // desactiva el tutorial pasivo antiguo
 fighters[0].x=WORLD/2-130;fighters[0].face=1;fighters[0].vx=0;
 fighters[1].x=WORLD/2+130;fighters[1].face=-1;fighters[1].vx=0;
 TUT={on:true,step:0,t:0,flags:{},mL:0,mR:0,wasG:1,celebrate:0,done:false,doneT:0};
 cam.x=WORLD/2;roundIntroT=0;
}
function tutExit(){TUT={on:false};inkWipe('ink',function(){scene='menu';skipIntro();});}
// Avanza el paso cuando el jugador realiza la accion pedida.
function tutorialStep(dt){
 if(!TUT.on)return;
 const pl=fighters[0];if(!pl)return;
 pl.mana=100;                                       // sin friccion de tinta durante el tutorial
 const dm=fighters[1];if(dm&&dm.hp<25)dm.hp=100;    // el poste no muere
 if(TUT.wrong>0)TUT.wrong-=dt;
 if(TUT.done){TUT.doneT+=dt;return;}
 const st=TUT_STEPS[TUT.step];if(!st)return;
 TUT.t+=dt;
 // reproducir en bucle el video de la forma que toca aprender
 if(st.key==='form'){ if(TUT.curForm!==st.form){ if(TUT.curForm)stopForm(TUT.curForm); TUT.curForm=st.form; const v=formVid[st.form]; if(v){v.loop=true;playForm(st.form);} } }
 else if(TUT.curForm){stopForm(TUT.curForm);TUT.curForm=null;}
 let ok=false;
 if(st.key==='move'){if(pl.vx<-140)TUT.mL=1;if(pl.vx>140)TUT.mR=1;ok=TUT.mL&&TUT.mR;}
 else if(st.key==='jump'){if(TUT.wasG&&!pl.grounded&&pl.vy<-140)TUT.flags.jump=1;ok=!!TUT.flags.jump;}
 else if(st.key==='dash'){if((pl.dashT||0)>0)TUT.flags.dash=1;ok=!!TUT.flags.dash;}
 else if(st.key==='strike'){if(dm&&(dm.hitT||0)>0)TUT.flags.strike=1;ok=!!TUT.flags.strike;}   // debe IMPACTAR el poste
 else if(st.key==='parry'){if((pl.parryT||0)>0)TUT.flags.parry=1;ok=!!TUT.flags.parry;}
 else if(st.key==='tech'){ok=!!TUT.flags.tech;}
 else if(st.key==='form'){ if(TUT.gesture){ if(TUT.gesture===st.gest){ok=true;} else {TUT.wrong=1.5;} TUT.gesture=null; } }  // exige el gesto correcto
 TUT.wasG=pl.grounded;
 if(ok&&TUT.celebrate<=0)TUT.celebrate=.9;
 if(TUT.celebrate>0){TUT.celebrate-=dt;if(TUT.celebrate<=0)tutNext();}
}
function tutNext(){
 if(TUT.curForm){stopForm(TUT.curForm);TUT.curForm=null;}
 TUT.step++;TUT.t=0;TUT.flags={};TUT.mL=TUT.mR=0;TUT.gesture=null;TUT.wrong=0;TUT.celebrate=0;
 if(TUT.step>=TUT_STEPS.length){TUT.done=true;TUT.doneT=0;}
}
function tutSkip(){ if(TUT.on&&!TUT.done&&TUT.t>8)tutNext(); }
// world -> pantalla (para marcar el poste)
function tutW2S(x,y){return {x:(x-cam.x)*cam.z+W/2,y:(y-cam.y)*cam.z+H*.62};}
function tutChip(x,y,label){
 ctx.font='700 15px '+SANSF;const w=ctx.measureText(label).width+26,h=30;
 ctx.fillStyle='rgba(26,23,20,.05)';pillPath(x,y,w,h,8);ctx.fill();
 ctx.strokeStyle='rgba(26,23,20,.32)';ctx.lineWidth=1.3;pillPath(x,y,w,h,8);ctx.stroke();
 ctx.fillStyle='#3a332a';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,x+w/2,y+h/2+1);
 return w+10;
}
function renderTutorial(){
 if(!TUT.on)return;
 const cx=W/2;
 if(TUT.done){
  ctx.save();ctx.globalAlpha=Math.min(1,TUT.doneT*2.2);
  ctx.fillStyle='rgba(18,20,28,.74)';ctx.fillRect(0,0,W,H);
  ctx.fillStyle=GOLD;ctx.font='96px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('修了',cx,H/2-64);
  ctx.fillStyle=NAVY_HI;ctx.font='700 22px '+SANSF;try{ctx.letterSpacing='5px'}catch(e){}ctx.fillText(L('tut_done_t'),cx,H/2+6);try{ctx.letterSpacing='0px'}catch(e){}
  ctx.fillStyle=NAVY_MUTE;ctx.font='14px '+SANSF;ctx.fillText(L('tut_done_d'),cx,H/2+40);
  ctx.fillStyle='rgba(216,178,110,.85)';ctx.font='13px '+SANSF;ctx.fillText(L(coarse?'tut_done_action_t':'tut_exit'),cx,H/2+92);
  ctx.restore();return;
 }
 const st=TUT_STEPS[TUT.step];if(!st)return;
 const isForm=st.key==='form';
 // marcador sobre el poste en el golpe
 if(st.key==='strike'){const d=fighters[1];if(d){const s=tutW2S(d.x,d.y-120),pu=1+Math.sin(performance.now()/220)*.12;
   ctx.save();ctx.globalAlpha=.9;ctx.strokeStyle='#c0392b';ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(s.x,s.y,26*pu,0,7);ctx.stroke();
   ctx.fillStyle='#c0392b';ctx.beginPath();ctx.moveTo(s.x,s.y+34);ctx.lineTo(s.x-8,s.y+20);ctx.lineTo(s.x+8,s.y+20);ctx.closePath();ctx.fill();ctx.restore();}}
 // ---- tarjeta de PAPEL (tinta sobre papel) ----
 const cw=isForm?680:600,ch=isForm?186:132,cxL=cx-cw/2,cy=sT(46);
 ctx.save();ctx.shadowColor='rgba(35,25,12,.32)';ctx.shadowBlur=28;ctx.shadowOffsetY=9;
 ctx.fillStyle='#f4eede';pillPath(cxL,cy,cw,ch,16);ctx.fill();ctx.restore();
 ctx.strokeStyle='rgba(26,23,20,.18)';ctx.lineWidth=1.4;pillPath(cxL,cy,cw,ch,16);ctx.stroke();
 ctx.strokeStyle='rgba(180,140,70,.32)';ctx.lineWidth=1;pillPath(cxL+4.5,cy+4.5,cw-9,ch-9,12);ctx.stroke();
 // puntos de progreso (tinta)
 const dn=TUT_STEPS.length,dw=15,dtot=dn*dw,dx0=cx-dtot/2+dw/2;
 for(let i=0;i<dn;i++){ctx.beginPath();ctx.arc(dx0+i*dw,cy+18,i===TUT.step?4.4:2.6,0,7);ctx.fillStyle=i<TUT.step?'#b0472f':(i===TUT.step?'#1a1714':'rgba(26,23,20,.24)');ctx.fill();}
 let tx;
 if(isForm){
  // swatch de papel con el VIDEO de la forma dibujandose (tinta multiply)
  const vw=126,vh=120,vx=cxL+24,vy=cy+ch/2-vh/2+7;
  ctx.fillStyle='#eae2cd';pillPath(vx,vy,vw,vh,10);ctx.fill();
  ctx.save();ctx.beginPath();pillPath(vx,vy,vw,vh,10);ctx.clip();ctx.globalCompositeOperation='multiply';
  const v=formVid[st.form];if(v&&v.readyState>=2){try{ctx.drawImage(v,vx,vy,vw,vh);}catch(e){}}
  else{const im=formStill&&formStill[st.form];if(im&&im.complete)try{ctx.drawImage(im,vx,vy,vw,vh);}catch(e){}}
  ctx.restore();
  ctx.strokeStyle='rgba(26,23,20,.16)';ctx.lineWidth=1;pillPath(vx,vy,vw,vh,10);ctx.stroke();
  tx=vx+vw+24;
  // sello rojo del kanji + instruccion
  sealChip(ctx,tx+18,cy+52,17,st.k,RED,-.05);
  ctx.fillStyle=INK;ctx.font='700 19px '+SANSF;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText(L(st.t),tx+42,cy+58);
 } else {
  // sello rojo grande del kanji
  sealChip(ctx,cxL+58,cy+ch/2,24,st.k,RED,-.05);
  tx=cxL+104;
  ctx.fillStyle=INK;ctx.font='700 20px '+SANSF;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText(L(st.t),tx,cy+ch/2-6);
 }
 // chips (tinta)
 const chy=isForm?cy+80:cy+ch/2+6;
 let chx=tx;const chips=st.chips.map(function(c){return c[0]==='@'?L('kc_'+c.slice(1)):c;});
 for(const c of chips){chx+=tutChip(chx,chy,c);}
 // feedback: casi (gesto incorrecto)
 if(TUT.wrong>0){ctx.globalAlpha=Math.min(1,TUT.wrong);ctx.fillStyle='#bb4a34';ctx.font='700 13px '+SANSF;ctx.textAlign='left';ctx.fillText(L('tut_wrong'),tx,chy+42);ctx.globalAlpha=1;}
 // celebracion (visto bueno con sello)
 if(TUT.celebrate>0){ctx.globalAlpha=Math.min(1,TUT.celebrate*2.2);ctx.fillStyle='#b0472f';ctx.font='40px '+BRUSHF;ctx.textAlign='right';ctx.textBaseline='middle';ctx.fillText('✓',cxL+cw-26,cy+ch/2);ctx.globalAlpha=1;}
 // pie: salir + saltar
 ctx.save();ctx.fillStyle='rgba(60,54,44,.9)';ctx.font='12px '+SANSF;ctx.textAlign='center';ctx.textBaseline='alphabetic';
 const exitText=L(coarse?'tut_exit_t':'tut_exit');
 ctx.fillText(!coarse&&TUT.t>8?(exitText+'  ·  '+L('tut_skip')):exitText,cx,H-26);ctx.restore();
}
function renderCoach(){
 const now=performance.now();
 if(roundBanner){const rem=roundBanner.until-now;if(rem<=0)roundBanner=null;else{
  const a=Math.max(0,Math.min(1,rem/300,(1900-rem)/220));
  ctx.save();ctx.globalAlpha=a;
  ctx.fillStyle='rgba(237,230,214,.92)';ctx.fillRect(0,H/2-88,W,156);
  ctx.strokeStyle='rgba(26,23,20,.22)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,H/2-87.5);ctx.lineTo(W,H/2-87.5);ctx.moveTo(0,H/2+67.5);ctx.lineTo(W,H/2+67.5);ctx.stroke();
  ctx.fillStyle=INK;ctx.font='84px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(roundBanner.txt,W/2,H/2-20);
  ctx.font='13px '+SANSF;ctx.fillStyle=roundBanner.col;ctx.fillText(roundBanner.sub,W/2,H/2+44);
  ctx.restore();}}
 if(roundIntroT>0&&!netActive()&&!roundBanner){
  const k=roundIntroT>1.0?'三':roundIntroT>0.5?'二':roundIntroT>0.12?'一':'始';
  if(renderCoach._lk!==k){renderCoach._lk=k;rings.push({x:W/2,y:H/2-30,t:.5,a0:Math.random()*6.3});}
  const beatT=roundIntroT>1.0?(1.5-roundIntroT)/.5:roundIntroT>0.5?(1.0-roundIntroT)/.5:roundIntroT>0.12?(0.5-roundIntroT)/.38:1;
  const isGo=k==='始';
  ctx.save();ctx.translate(W/2,H/2-30);
  const g2=ctx.createRadialGradient(0,0,10,0,0,96);g2.addColorStop(0,'rgba(244,239,226,.94)');g2.addColorStop(.8,'rgba(244,239,226,.6)');g2.addColorStop(1,'rgba(244,239,226,0)');
  ctx.fillStyle=g2;ctx.beginPath();ctx.arc(0,0,96,0,7);ctx.fill();
  ctx.strokeStyle=isGo?RED:'rgba(26,23,20,.85)';ctx.lineCap='round';ctx.lineWidth=6;
  ctx.beginPath();ctx.arc(0,0,74,-1.7,-1.7+6.0*Math.min(1,beatT*1.15));ctx.stroke();
  ctx.globalAlpha=.35;ctx.lineWidth=9;ctx.beginPath();ctx.arc(0,2,76,-1.7,-1.7+6.0*Math.min(1,beatT*1.15));ctx.stroke();ctx.globalAlpha=1;
  const pu=1+0.05*Math.sin(roundIntroT*20);ctx.scale(pu,pu);
  ctx.fillStyle=isGo?RED:INK;ctx.font='110px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(k,0,2);
  ctx.restore();}
 if(tutStep>=0&&tutStep<3){
  const f0=fighters[0],elem=f0?f0.elem:'fire';
  const msg=tutStep===0?(showPad?L('tut1_t'):L('tut1')):tutStep===1?((showPad?L('tut2_t'):L('tut2'))+' — '+spellName('water',elem)):(showPad?L('tut3_t'):L('tut3'));
  const bw=Math.min(740,VIS.w-80),bx=W/2-bw/2,by=sT(88),bh2=150;
  ctx.save();
  washField(bx,by,bw,bh2,17,'#F6F1E4',.8,'rgba(26,23,20,.32)',1.4);
  ctx.fillStyle=RED;ctx.font='12px '+SANSF;ctx.textAlign='center';ctx.textBaseline='alphabetic';
  try{ctx.letterSpacing='3px'}catch(e){}ctx.fillText((LANG==='es'?'APRENDE':'LEARN')+'  '+(tutStep+1)+' / 3',W/2,by+26);try{ctx.letterSpacing='0px'}catch(e){}
  ctx.fillStyle=INK;ctx.font='15px '+SANSF;ctx.fillText(msg,W/2,by+50);
  const form=FORMS.find(s=>s.id===(tutStep===0?'wind':'water'));
  if(tutStep<2&&form&&form.demoPts&&form.demoPts.length>1){
   const pts=form.demoPts,rev=(tutT%2.2)/2.2,n=Math.max(2,Math.ceil(rev*pts.length));
   const sub2=pts.slice(0,n).map(q=>({x:W/2+q.x*.55,y:by+104+q.y*.3}));
   ctx.globalAlpha=.85;drawBrush(ctx,sub2,6.5,'rgba(26,23,20,.8)',18);
   const tip=sub2[sub2.length-1];ctx.globalAlpha=1;ctx.fillStyle=RED;ctx.beginPath();ctx.arc(tip.x,tip.y,3.4,0,7);ctx.fill();
  }
  if(tutStep===2){ctx.font='26px '+BRUSHF;ctx.fillStyle=INK;ctx.fillText('打',W/2,by+116);}
  ctx.restore();
 }
}
function renderHUD(t){
 const [pl,ai]=fighters;
 ctx.save();
 {const g=ctx.createLinearGradient(0,VIS.y,0,VIS.y+96);g.addColorStop(0,'rgba(230,221,201,.8)');g.addColorStop(.7,'rgba(230,221,201,.35)');g.addColorStop(1,'rgba(230,221,201,0)');ctx.fillStyle=g;ctx.fillRect(0,VIS.y,W,96);}
 sealChip(ctx,sL(44),sT(40),32,pl.char?pl.char.seal:'玄',cbCol(pl),-.07);
 ctx.fillStyle=INK;ctx.font='28px '+BRUSHF;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(pl.kanji,sL(68),sT(38));
 ctx.font='11px "Zen Kaku Gothic New",sans-serif';ctx.fillText(pl.name+' · '+(netActive()&&NET.mode==='guest'?L('net_rival'):L('you')),sL(146),sT(38));ctx.save();ctx.globalAlpha=.85;ctx.font='700 13px '+SANSF;ctx.fillText(Math.ceil(pl.hpShown),sL(236),sT(63));ctx.restore();
 hpTicks(ctx,sL(68),sT(58),pl,1);
 for(let i=0;i<2;i++){ctx.save();ctx.translate(sL(70)+i*17,sT(80));ctx.rotate(-.05);ctx.fillStyle=wins[0]>i?cbCol(pl):'rgba(26,23,20,.15)';ctx.fillRect(-5,-5,10,10);ctx.restore()}
 manaWell(ctx,sL(288),sT(52),pl);ctx.save();ctx.globalAlpha=.7;ctx.fillStyle=INK;ctx.font='700 10px '+SANSF;ctx.textAlign='center';ctx.fillText(Math.floor(pl.mana),sL(288),sT(80));ctx.restore();
 sealChip(ctx,sR(44),sT(40),32,ai.char?ai.char.seal:'紅',cbCol(ai),.07);
 ctx.textAlign='right';ctx.font='28px '+BRUSHF;ctx.fillText(ai.kanji,sR(68),sT(38));
 ctx.font='11px "Zen Kaku Gothic New",sans-serif';ctx.fillText(ai.name+' · '+(netActive()?(NET.mode==='guest'?L('you'):L('net_rival')):(MODE==='practice'?L('dummy'):L('cpu'))),sR(146),sT(38));ctx.save();ctx.globalAlpha=.85;ctx.font='700 13px '+SANSF;ctx.textAlign='right';ctx.fillText(Math.ceil(ai.hpShown),sR(236),sT(63));ctx.restore();
 hpTicks(ctx,sR(68),sT(58),ai,-1);
 for(let i=0;i<2;i++){ctx.save();ctx.translate(sR(70)-i*17,sT(80));ctx.rotate(.05);ctx.fillStyle=wins[1]>i?cbCol(ai):'rgba(26,23,20,.15)';ctx.fillRect(-5,-5,10,10);ctx.restore()}
 manaWell(ctx,sR(288),sT(52),ai);ctx.save();ctx.globalAlpha=.7;ctx.fillStyle=INK;ctx.font='700 10px '+SANSF;ctx.textAlign='center';ctx.fillText(Math.floor(ai.mana),sR(288),sT(80));ctx.restore();
 const secs=Math.max(0,Math.ceil(timeLeft));
 ctx.save();ctx.globalAlpha=.3;ctx.strokeStyle=sudden?RED:INK;ctx.lineWidth=6.5;ctx.beginPath();ctx.arc(W/2,sT(45),27,-1.2,-1.2+5.6*(MODE==='practice'?1:(sudden?1:timeLeft/99+.001)));ctx.stroke();ctx.restore();ctx.strokeStyle=sudden?RED:INK;ctx.lineWidth=4;ctx.beginPath();ctx.arc(W/2,sT(44),26,-1.2,-1.2+5.6*(MODE==='practice'?1:(sudden?1:timeLeft/99+.001)));ctx.stroke();
 ctx.fillStyle=INK;ctx.font='600 16px "Zen Kaku Gothic New",sans-serif';ctx.textAlign='center';ctx.fillText(MODE==='practice'?'稽':(sudden?'死':Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0')),W/2,sT(45));
 if(MODE!=='practice'){ctx.save();ctx.globalAlpha=.75;ctx.font='10px '+SANSF;try{ctx.letterSpacing='2px'}catch(e){}ctx.fillText(L('round')+' '+round,W/2,sT(82));try{ctx.letterSpacing='0px'}catch(e){}ctx.restore()}

 // leyenda inferior eliminada: el suelo del combate queda despejado (las formas se aprenden en 遊び方 / 型)
 ctx.restore();
}

// ---------- render ----------
let menuWashC=null,menuBgS=null;
function buildMenuWash(){menuWashC=document.createElement('canvas');menuWashC.width=W;menuWashC.height=H;const g=menuWashC.getContext('2d');g.fillStyle=PAPER;g.save();g.filter='blur(46px)';g.globalAlpha=.62;g.beginPath();g.ellipse(600,238,360,190,0,0,7);g.fill();g.restore();g.save();g.filter='blur(22px)';g.globalAlpha=.34;g.beginPath();g.ellipse(412,338,380,72,0,0,7);g.fill();g.restore();g.save();g.filter='blur(16px)';g.globalAlpha=.55;g.fillRect(975,104,250,538);g.restore();}
function drawMenuBgS(){if(!menuBgC)buildMenuBg();if(!menuBgS||menuBgS.width!==cv.width){menuBgS=document.createElement('canvas');menuBgS.width=cv.width;menuBgS.height=cv.height;menuBgS.getContext('2d').drawImage(menuBgC,0,0,cv.width,cv.height);}ctx.drawImage(menuBgS,0,0,W,H);}
let grainC=null;
function applyGrain(){}
let ariaLive=null,lastAnnScene='';
function announce(s){if(!s)return;if(!ariaLive){ariaLive=document.createElement('div');ariaLive.setAttribute('aria-live','polite');ariaLive.setAttribute('role','status');ariaLive.style.cssText='position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden';document.body.appendChild(ariaLive);}ariaLive.textContent='';setTimeout(()=>{try{ariaLive.textContent=s}catch(_){}},40);}
try{cv.setAttribute('role','application');cv.setAttribute('aria-label','RAKUGAKI');cv.setAttribute('tabindex','0');}catch(_){}
(function(){const g=document.createElement('canvas');g.width=192;g.height=192;const g2=g.getContext('2d');const id=g2.createImageData(192,192);for(let i=0;i<id.data.length;i+=4){const v=Math.random()*255;id.data[i]=v;id.data[i+1]=v;id.data[i+2]=v;id.data[i+3]=22}g2.putImageData(id,0,0);const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:5;mix-blend-mode:overlay;opacity:.28;background-image:url('+g.toDataURL()+')';document.body.appendChild(d);})();
function render(){
 const t=performance.now();
 ctx.save();
 ctx.setTransform(SS,0,0,SS,0,0);
 // 'high' reescala las pinturas de arena (1760x720) con un filtro caro en cada fotograma
 ctx.imageSmoothingQuality=coarse?'low':((scene==='fight'||scene==='versus')?'high':'medium');
 ctx.clearRect(0,0,W,H);
 // Aviso de rotar SOLO para el juego: los menus (DOM) ya funcionan en vertical.
 if(uiPortrait()&&!uiCur){
  ctx.fillStyle='#0b0d13';ctx.fillRect(0,0,W,H);
  // la maqueta se compone sobre el area REALMENTE visible, no sobre el lienzo entero
  const cx=VIS.x+VIS.w/2,cy=VIS.y+VIS.h/2;
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.save();ctx.globalAlpha=.5;const g=ctx.createRadialGradient(cx,cy-VIS.h*.12,10,cx,cy-VIS.h*.12,VIS.w*1.1);
  g.addColorStop(0,'rgba(190,70,45,.30)');g.addColorStop(1,'rgba(190,70,45,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore();
  // pictograma: telefono girando (se entiende sin leer)
  ctx.save();ctx.translate(cx,cy-VIS.h*.20);ctx.rotate(-0.32+Math.sin(t/700)*0.34);
  ctx.strokeStyle=NAVY_GOLD;ctx.lineWidth=3.4;ctx.lineJoin='round';
  const pw=46,phh=84;roundRectP(-pw/2,-phh/2,pw,phh,9);ctx.stroke();
  ctx.globalAlpha=.5;ctx.beginPath();ctx.moveTo(-9,-phh/2+9);ctx.lineTo(9,-phh/2+9);ctx.stroke();ctx.restore();
  ctx.fillStyle=NAVY_HI;ctx.font='30px '+BRUSHF;ctx.fillText(L('rotate_title'),cx,cy+VIS.h*.06);
  ctx.globalAlpha=.72;ctx.fillStyle=NAVY_PAPER;ctx.font='13px '+SANSF;ctx.fillText(L('rotate_sub'),cx,cy+VIS.h*.14);
  if(coarse&&fsSupported()&&!fsEl()){ctx.globalAlpha=.55;ctx.fillStyle=NAVY_GOLDD;ctx.font='11px '+SANSF;
   try{ctx.letterSpacing='2px'}catch(e){}ctx.fillText('⤢  '+L('rotate_fs'),cx,cy+VIS.h*.21);try{ctx.letterSpacing='0px'}catch(e){}}
  ctx.globalAlpha=1;ctx.restore();return;
 }
 const mo=SET.reduceMotion?0:1;
 const sc=1+(punchT>0?punchT*.24*mo:0);
 const sx=(shakeT>0?shakeDir*Math.sin(shakeT*55)*9*shakeT*3:0)*mo*(SET.shake?1:0),sy=(shakeT>0?R(-1.2,1.2)*shakeT*2:0)*mo*(SET.shake?1:0);
 ctx.translate(W/2+sx,H/2+sy);ctx.scale(sc,sc);ctx.translate(-W/2,-H/2);
 if(uiCur){ctx.restore();return}
 if(scene==='menu'){renderMenu(t);ctx.restore();return}
 if(scene==='forms'){renderForms(t);ctx.restore();return}
 if(scene==='howto'){renderHowTo(t);drawPanelBack();ctx.restore();return}
 if(scene==='credits'){renderCredits(t);drawPanelBack();ctx.restore();return}
 if(scene==='select'){renderSelect(t);ctx.restore();return}
 if(scene==='versus'){renderVersus(t);ctx.restore();return}
 if(scene==='lobby'){renderLobby(t);if(NET.toastT>0){ctx.save();ctx.globalAlpha=Math.min(1,NET.toastT);ctx.fillStyle=INK;ctx.font='13px '+SANSF;ctx.textAlign='center';ctx.fillText(NET.toastMsg,W/2,sB(40));ctx.restore();}ctx.restore();return}
 if(scene==='settings'){renderSettings(t);ctx.restore();return}
 cv.style.cursor='crosshair';
 if(scene==='fight'&&fighters.length===2){
  const pf=fighters[0],af=fighters[1],mid=(pf.x+af.x)/2,span=Math.abs(pf.x-af.x);
  // zoom solo al acercarse (nunca <1: el encuadre vertical queda como en la versión probada)
  const tz=SET.reduceMotion?1:clamp(1.30-span/720,1,1.12);
  const hw=W/2/tz;let tx=clamp(mid,hw,WORLD-hw);   // <-- paneo horizontal por el mundo
  let ty=SET.reduceMotion?H*.62:clamp(GROUND-150-(GROUND-Math.min(pf.y,af.y))*.3,H*.62/tz,H-(H-H*.62)/tz);
  const ex=SET.reduceMotion?.14:.10;
  cam.z+=(tz-cam.z)*.06;cam.x+=(tx-cam.x)*ex;cam.y+=(ty-cam.y)*.08;
 }else{cam.z+=(1-cam.z)*.2;cam.x+=(WORLD/2-cam.x)*.2;cam.y+=(H*.62-cam.y)*.2;}
 const camOn=scene==='fight';   // en combate la cámara SIEMPRE encuadra el mundo ancho
 if(camOn){ctx.save();ctx.translate(W/2,H*.62);ctx.scale(cam.z,cam.z);ctx.translate(-cam.x,-cam.y);}
 {const _A=ARENAS[curArena];
  if(_A.flat){
   // DOJO: arena plana de papel + una linea de tinta como suelo
   const _pg=ctx.createLinearGradient(0,0,0,H);_pg.addColorStop(0,'#f4efe2');_pg.addColorStop(.72,'#efe8d7');_pg.addColorStop(1,'#e7dfcb');
   ctx.fillStyle=_pg;ctx.fillRect(-60,-60,WORLD+120,H+120);
   srand(7);const _gp=[];for(let gx=-24;gx<=WORLD+24;gx+=54)_gp.push({x:gx,y:GROUND+4+(srnd()-.5)*2.5});
   drawBrush(ctx,_gp,16,'rgba(26,23,20,.9)',60);
   ctx.save();ctx.globalAlpha=.22;drawBrush(ctx,_gp.map(function(o){return {x:o.x+6,y:o.y+10};}),6,'rgba(26,23,20,.4)',40);ctx.restore();
  } else {const _bg=arenaBg(),_sc=_A.scrim||0;
  if(_bg){ctx.drawImage(_bg,0,0,WORLD,H);
   // velo de legibilidad: atenúa el fondo hacia el suelo para que el primer plano contraste
   if(_sc>0){ctx.save();const _vg=ctx.createLinearGradient(0,H*0.16,0,H);_vg.addColorStop(0,'rgba(238,231,215,0)');_vg.addColorStop(1,'rgba(238,231,215,'+_sc+')');ctx.fillStyle=_vg;ctx.fillRect(0,0,WORLD,H);ctx.restore();}
   ctx.drawImage(sceneFgC,0,0,WORLD,H);}
  else ctx.drawImage(sceneC,0,0,WORLD,H);}}
 drawAmbient();drawMovingPlats();
 if(SET.highContrast){ctx.save();ctx.globalAlpha=.34;ctx.fillStyle=PAPER;ctx.fillRect(0,0,W,H);ctx.restore();}
 for(const ap of airPlats){const a=clamp(Math.min((7-ap.t)/0.3,ap.t/0.6),0,1)*(ap.stepped?clamp((ap.crumbleT||0)/.35,0,1):1);if(a<=0)continue;inkCloud(ap.x,ap.y,ap.x+ap.w,ap.y,a*.95,ap.seed,null);}
 for(const z of flameZones)drawInkFlameField(z);
 for(const z of mistZones)drawMistZone(z);
 for(const c of currents)drawCurrent(c);
 for(const e of erupts)drawFireErupt(e);
 // deposited drying ink
 ictx.save();ictx.globalCompositeOperation='destination-out';ictx.globalAlpha=.011;ictx.fillRect(0,0,WORLD,H);ictx.restore();
 ctx.save();ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.95;ctx.drawImage(inkC,0,0,WORLD,H);ctx.globalAlpha=.9;ctx.drawImage(scarC,0,0,WORLD,H);ctx.restore();
 // planks (wash wood)
 for(const p of planks){
  const pa=(p.stepped?clamp((p.crumbleT||0)/.3,0,1):1);if(pa<=0)continue;
  const bt=p.burn>0?(clamp(p.charT/1.6,0,1)<.5?'rgba(90,50,28,.85)':'rgba(179,58,43,.88)'):null;
  inkCloud(p.x1,p.y1,p.x2,p.y2,pa,p.seed,bt);
  if(p.burn>0){ctx.save();ctx.strokeStyle='rgba(179,58,43,.8)';ctx.lineWidth=2;ctx.setLineDash([6,9]);ctx.lineDashOffset=-t/30;ctx.beginPath();ctx.moveTo(p.x1,p.y1);ctx.lineTo(p.x2,p.y2);ctx.stroke();ctx.setLineDash([]);ctx.restore();}
 }
 // ink walls
 for(const b of barriers){
  const top=GROUND-b.h;
  ctx.save();
  ctx.save();ctx.filter='blur(3px)';ctx.fillStyle='rgba(26,23,20,.22)';ctx.fillRect(b.x-b.w/2-3,top+3,b.w+6,b.h+4);ctx.restore();
  ctx.fillStyle='rgba(26,23,20,.86)';
  ctx.beginPath();ctx.moveTo(b.x-b.w/2,GROUND+4);ctx.lineTo(b.x-b.w/2+2,top+5);ctx.quadraticCurveTo(b.x,top-4,b.x+b.w/2-2,top+5);ctx.lineTo(b.x+b.w/2,GROUND+4);ctx.closePath();ctx.fill();
  inkLine(ctx,[{x:b.x-b.w/2+4,y:top+4},{x:b.x+b.w/2-4,y:top+2}],5,daubInk);
  if(b.hp<40){ctx.strokeStyle='rgba(237,230,214,.5)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.x-8,top+10);ctx.lineTo(b.x+2,top+b.h*.45);ctx.lineTo(b.x-4,top+b.h*.8);ctx.stroke()}
  ctx.restore();
 }
 // pillars (columna de tinta que erupciona, pincel seco + acentos de tierra)
 for(const p of pillars){
  const top=GROUND-p.h;srand(p.seed||1);
  ctx.save();
  // sombra de contacto en el suelo
  ctx.save();ctx.filter='blur(4px)';ctx.globalAlpha=.28;ctx.fillStyle=INK;ctx.beginPath();ctx.ellipse(p.x,GROUND+6,p.w*.85,7,0,0,7);ctx.fill();ctx.restore();
  // cuerpo de tinta irregular (estrecha en la cima)
  const segs=Math.max(5,Math.ceil(p.h/20)),L=[],Rr=[];
  for(let i=0;i<=segs;i++){const yy=GROUND+4-(GROUND+4-top)*i/segs;const edge=(i===segs?.34:1);const wob=Math.sin(i*1.6+p.seed)*3.2;L.push({x:p.x-p.w/2*edge+wob+(srnd()-.5)*5,y:yy});Rr.push({x:p.x+p.w/2*edge+wob+(srnd()-.5)*5,y:yy})}
  ctx.fillStyle='rgba(38,32,26,.93)';
  ctx.beginPath();ctx.moveTo(L[0].x,L[0].y);for(const q of L)ctx.lineTo(q.x,q.y);for(let i=Rr.length-1;i>=0;i--)ctx.lineTo(Rr[i].x,Rr[i].y);ctx.closePath();ctx.fill();
  // vetas verticales de pincel seco (kasure) + acentos ocre y musgo
  for(let i=0;i<8;i++){const bx=p.x+(srnd()-.5)*p.w*.72,c=srnd();ctx.globalAlpha=.12+srnd()*.28;ctx.strokeStyle=c<.28?'rgba(154,123,62,.55)':(c<.46?'rgba(107,110,69,.45)':'rgba(20,17,14,.6)');ctx.lineWidth=1+srnd()*2.6;ctx.beginPath();ctx.moveTo(bx,GROUND+2);ctx.lineTo(bx+(srnd()-.5)*7,top+8+srnd()*22);ctx.stroke()}
  ctx.globalAlpha=1;
  // cresta seca irregular en la cima
  ctx.strokeStyle='rgba(20,17,14,.8)';ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<=6;i++){const xx=p.x-p.w/2+p.w*i/6,yy=top+(srnd()-.5)*6;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.stroke();
  // grietas que aparecen justo antes de desmoronarse
  if(p.life<1.6){ctx.globalAlpha=clamp((1.6-p.life)/1.6,0,1)*.6;ctx.strokeStyle='rgba(237,230,214,.5)';ctx.lineWidth=1.5;for(let k=0;k<2;k++){let cx2=p.x+(srnd()-.5)*p.w*.5,cy2=top+10;ctx.beginPath();ctx.moveTo(cx2,cy2);for(let s=0;s<4;s++){cx2+=(srnd()-.5)*10;cy2+=p.h/5;ctx.lineTo(cx2,cy2)}ctx.stroke()}ctx.globalAlpha=1}
  ctx.restore();
 }
 // bolt telegraphs & strikes
 for(const b of bolts){
  if(b.t>0){
   const f2=1-b.t/.7;
   ctx.save();
   ctx.save();blobClip(ctx,b.x,120,22+f2*54,b.x*.13);
   ctx.fillStyle=INK;ctx.font='84px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('雷',b.x,120);ctx.restore();
   ctx.globalAlpha=.2+f2*.3;ctx.strokeStyle=RED;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(b.x,120,56,0,7);ctx.stroke();
   ctx.restore();
  }else if(b.strike>0){
   const s=clamp(b.strike/.26,0,1);  // 1 -> 0: se desvanece suave (sin corte)
   srand(b.x);const bp=[];for(let by2=-14;by2<=GROUND;by2+=44)bp.push({x:b.x+(srnd()-.5)*10,y:by2});
   // halo eléctrico ADITIVO que se atenúa (en vez de invertir la pantalla de golpe)
   if(!SET.reduceFlashes){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=s*s*.55;
    const fg=ctx.createLinearGradient(b.x-150,0,b.x+150,0);fg.addColorStop(0,'rgba(226,238,255,0)');fg.addColorStop(.5,'rgba(245,250,255,.95)');fg.addColorStop(1,'rgba(226,238,255,0)');
    ctx.fillStyle=fg;ctx.fillRect(b.x-170,0,340,H);ctx.restore();}
   // trazo del rayo + núcleo eléctrico claro, alpha desvaneciéndose
   ctx.save();ctx.globalAlpha=s;drawBrush(ctx,bp,20,'rgba(26,23,20,.92)',0);
   ctx.globalAlpha=s*.9;drawBrush(ctx,bp,5,'rgba(240,248,255,.95)',0);
   ctx.restore();
  }
 }
 // contact shadows
 for(const f of fighters){if(f.dead)continue;let sy2=GROUND;for(const p of PLATS){if(f.x>p.x-4&&f.x<p.x+p.w+4&&p.y>=f.y-4&&p.y<sy2)sy2=p.y}for(const pi of pillars){const top=GROUND-pi.h;if(Math.abs(f.x-pi.x)<=pi.w/2+8&&top>=f.y-4&&top<sy2)sy2=top}
  const hgt=clamp((sy2-f.y)/160,0,1);ctx.save();ctx.globalAlpha=.22*(1-hgt*.7);ctx.fillStyle=INK;ctx.beginPath();ctx.ellipse(f.x,sy2+3,26*(1-hgt*.55),5.5*(1-hgt*.4),0,0,7);ctx.fill();ctx.restore()}
 // sash ribbons (puppet mode only)
 if(!spritesOK())for(const f of fighters){if(f.sash&&f.sash.length>2&&!f.dead){const tS=performance.now();const pts=f.sash.map((p,i2)=>({x:p.x-f.face*i2*3,y:p.y+i2*2.2+Math.sin(tS/400+i2*.8)*1.4}));ctx.save();ctx.globalAlpha=.8;drawBrush(ctx,pts,5.5,f.col,14);ctx.restore()}}
 // afterimages (puppet mode only)
 if(!spritesOK())for(const f of fighters)for(const g2 of f.ghosts){ctx.save();ctx.globalAlpha=g2.t/.26*.16;ctx.translate(g2.x,g2.y);inkLine(ctx,[{x:0,y:-4},{x:g2.face*2,y:-30},{x:0,y:-50}],8,daubInk);ctx.drawImage(daubInk,-10,-68,20,20);ctx.restore()}
 for(const f of fighters){fighterHalo(ctx,f);drawFighter(ctx,f);}
 for(const f of fighters)if(!f.dead)drawStatusBadges(f);
 for(const c of clones){const pv=PREVIEW[c.spr],ch=CH[c.spr];if(!pv||!ch)continue;const A=ch.spr['idle'];if(!A||!A.img.complete||!A.img.naturalWidth)continue;const n=A.frames,cw=A.img.width/n,chh=A.img.height,fr=Math.floor(performance.now()/110)%n,k=115/pv.h;ctx.save();ctx.globalAlpha=(.42+.12*Math.sin(performance.now()/220))*clamp(c.t,0,1);ctx.translate(c.x,c.y);if(c.face!==ch.base)ctx.scale(-1,1);ctx.globalCompositeOperation='multiply';ctx.filter='grayscale(.3) sepia(.5) hue-rotate(172deg) saturate(2.2) brightness(.9)';ctx.drawImage(A.img,fr*cw,0,cw,chh,-pv.cx*k,-pv.fy*k,cw*k,chh*k);ctx.restore();}
 if(aiTele){const ai=fighters[1];ctx.save();ctx.globalAlpha=.9;ctx.drawImage(daubRed,ai.x-24,ai.y-128,48,48);ctx.fillStyle=RED;ctx.font='38px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(spellKanji(aiTele.g.type,fighters[1].elem)||MODE2K[fighters[1].elem]||'技',ai.x,ai.y-104);ctx.restore()}
 // projectiles
 for(const p of projs){
  if(p.type==='fire'&&p.trail&&p.trail.length>2){
   const tp=[{x:p.x,y:p.y}].concat(p.trail.slice().reverse());
   ctx.save();ctx.globalAlpha=.5;drawBrush(ctx,tp,15,'rgba(26,23,20,.55)',44);ctx.restore();
   ctx.save();ctx.globalAlpha=.62;drawBrush(ctx,tp,6,p.elem==='water'?'rgba(43,76,126,.7)':'rgba(179,58,43,.72)',40);ctx.restore();
   for(let i=1;i<p.trail.length;i+=2){const q=p.trail[i];ctx.save();ctx.globalAlpha=(i/p.trail.length)*.4;ctx.fillStyle=Math.random()<.28?(p.elem==='water'?'#2B4C7E':RED):INK;ctx.beginPath();ctx.arc(q.x+R(-3,3),q.y+R(-3,3),R(.6,2),0,7);ctx.fill();ctx.restore()}
  }else if(p.trail)for(let i=1;i<p.trail.length;i++){const q=p.trail[i],a=i/p.trail.length,col=PROJGLOW[p.elem]||PROJGLOW.fire,rr=10*a;ctx.save();ctx.globalAlpha=a*a*.55;const g=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,rr);g.addColorStop(0,'rgba('+col[0]+','+col[1]+','+col[2]+',.6)');g.addColorStop(1,'rgba('+col[0]+','+col[1]+','+col[2]+',0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(q.x,q.y,rr,0,7);ctx.fill();ctx.restore()}
  ctx.save();ctx.translate(p.x,p.y);
  if(!(p.type==='wind'&&p.slash))drawProjGlow(ctx,p.elem||'fire',p.r||12,p.age);
  ctx.rotate(p.rot||0);
  if(p.slash){drawInkSlash(ctx,p);}
  else if(p.dart){drawInkDart(ctx,p);}
  else if(p.drop){drawInkDrop(ctx,p);}
  else if(p.type==='fire'&&(p.elem||'fire')==='fire'){drawInkFire(ctx,p);}
  else if(p.fx==='tornado'){drawInkTornado(ctx,p);}
  else if(p.fx==='water'||p.elem==='water'){drawInkWater(ctx,p);}
  else if(p.fx==='rocks'||p.elem==='earth'){drawInkRock(ctx,p);}
  else if(p.fx){drawInkWind(ctx,p);}
  else if(p.type==='wind'){
   drawBrush(ctx,[{x:-32,y:7},{x:-10,y:2},{x:12,y:-2},{x:28,y:-6}],10,'rgba(26,23,20,.92)',22);
   ctx.save();ctx.globalAlpha=.4;ctx.strokeStyle=INK;ctx.lineWidth=1.4;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(-48,11);ctx.lineTo(-18,8);ctx.stroke();
   ctx.beginPath();ctx.moveTo(-42,-2);ctx.lineTo(-22,-4);ctx.stroke();ctx.restore();
  }else{
   const gs=clamp((p.age||1)/.12,0,1),pulse=1+.16*Math.sin((p.age||0)*40),rr=(p.r+2)*gs*pulse;
   ctx.globalAlpha=gs;
   ctx.drawImage(daubRed,-rr-10,-rr-10,(rr+10)*2,(rr+10)*2);          // halo humedo
   ctx.save();ctx.scale(1.15,.9);ctx.fillStyle='rgba(179,58,43,.96)';  // masa organica alargada
   ctx.beginPath();ctx.arc(0,0,rr,0,7);ctx.fill();
   ctx.beginPath();ctx.arc(rr*.42,-rr*.18,rr*.64,0,7);ctx.fill();
   ctx.beginPath();ctx.arc(-rr*.26,rr*.22,rr*.58,0,7);ctx.fill();ctx.restore();
   ctx.strokeStyle='rgba(26,23,20,.7)';ctx.lineWidth=rr*.5;ctx.lineCap='round';  // borde delantero chamuscado
   ctx.beginPath();ctx.arc(0,0,rr*.92,-1.0,1.0);ctx.stroke();
   ctx.fillStyle='#8E2318';ctx.beginPath();ctx.arc(-rr*.15,0,rr*.5,0,7);ctx.fill();      // interior oscuro
   ctx.fillStyle='rgba(217,164,65,.95)';ctx.beginPath();ctx.arc(-rr*.05,-rr*.08,rr*.26,0,7);ctx.fill(); // nucleo dorado
   ctx.globalAlpha=1;
  }
  ctx.restore();
 }
 for(const c2 of cones){
  ctx.save();ctx.translate(c2.x,c2.y);ctx.rotate(c2.dir);ctx.globalAlpha=Math.min(1,c2.t*3.4);
  ctx.strokeStyle=WATER;ctx.lineCap='round';
  const RG=(c2.rng||250)/250;
  for(let i=0;i<3;i++){ctx.lineWidth=8-i*2;ctx.globalAlpha=(Math.min(1,c2.t*3.4))*(.6-i*.15);ctx.beginPath();ctx.arc(0,0,(60+i*62+(1-c2.t/.5)*50)*RG,-.5,.5);ctx.stroke()}
  ctx.restore();
 }
 for(const p of parts){ctx.save();ctx.globalAlpha=clamp(p.life*2,0,1);if(p.soft){const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r);g.addColorStop(0,p.col);g.addColorStop(1,p.col.replace(/[0-9.]+\)$/,"0)"));ctx.fillStyle=g;}else ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();ctx.restore()}
 for(const r2 of rings){const pr=1-r2.t/.4,rr=18+pr*50;const ap=[];for(let a=0;a<=10;a++)ap.push({x:r2.x+Math.cos(r2.a0+a*.42)*rr,y:r2.y+Math.sin(r2.a0+a*.42)*rr});ctx.save();ctx.globalAlpha=r2.t*1.6;drawBrush(ctx,ap,4.5,'rgba(26,23,20,.5)',10);ctx.restore()}
 for(const e of echoes){ctx.save();ctx.globalAlpha=clamp(e.t*2,0,1)*.5;drawOutline(ctx,e.poly,e.col);ctx.restore()}
 for(const e of inkfx)drawInkFx(e);
 for(const e of fxAnim){ctx.save();ctx.translate(e.x,e.y);if(e.rot)ctx.rotate(e.rot);if(e.flip)ctx.scale(-1,1);drawInkFXEntity(e);ctx.restore();}
 if(strokePts.length>1){
  const col=strokeBtn===2?'rgba(26,23,20,.9)':'rgba(26,23,20,.92)';
  drawOutline(ctx,strokeOutline(strokePts,strokeBtn===2?12:11,26,9),col);
  const tip=strokePts[strokePts.length-1];ctx.save();ctx.fillStyle=col;ctx.beginPath();ctx.arc(tip.x,tip.y,3.4,0,7);ctx.fill();ctx.restore();
 }
 for(const s of slips){const kk=clamp(((s.t0||s.t)-s.t)/.14,0,1),sc2=1.35-.35*kk;ctx.save();ctx.globalAlpha=clamp(s.t*2,0,1)*Math.min(1,kk+.3);ctx.translate(s.x,s.y);ctx.scale(sc2,sc2);slip(ctx,0,0,s.txt,s.sub,s.col);ctx.restore()}
 if(camOn)ctx.restore();
 if(!TUT.on)renderHUD(t);renderCoach();drawPad();if(TUT.on)renderTutorial();
 if(netActive()&&NET.peerPaused){ctx.save();ctx.globalAlpha=.75;ctx.fillStyle=INK;ctx.font='12px '+SANSF;ctx.textAlign='center';ctx.fillText(L('net_peer_paused'),W/2,sT(96));ctx.restore();}
 if(flashA>0){ctx.save();ctx.globalAlpha=flashA*(SET.reduceFlashes?.25:1);ctx.fillStyle='rgba(42,38,34,.75)';ctx.fillRect(0,0,W,H);ctx.restore()}
 if(sudden){ctx.save();ctx.globalAlpha=.12+Math.sin(t/300)*.05;const g=ctx.createRadialGradient(W/2,H/2,H*.4,W/2,H/2,H*.8);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,RED);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore()}
 applyGrain();
 if(paused)renderPause(t);
 if(scene==='victory')renderVictory(t);
 ctx.restore();
}

// ---------- menu ----------
function renderMenu(t){
 const dt=Math.min(.05,(t-lastMenuT)/1000)||1/60;lastMenuT=t;
 menuT+=dt;punchT=Math.max(0,punchT-dt);
 cv.style.cursor=hoverBtn?'pointer':'default';
 if(fontsOK&&!kanjiC)bakeKanji();
 if(!menuBgC)buildMenuBg();
 ctx.fillStyle=PAPER;ctx.fillRect(0,0,W,H);
 const bgF=eoc(clamp((menuT-T_MTN)/1.1,0,1));
 // fondo animado (video) con marco + columna + sakura encima; reserva estatica si el video no carga
 if(drawMenuVideo(bgF)){
  ctx.save();ctx.globalAlpha=bgF;
  ctx.strokeStyle='rgba(26,23,20,.22)';ctx.lineWidth=1;ctx.strokeRect(18.5,18.5,W-37,H-37);
  ctx.strokeStyle='rgba(26,23,20,.5)';ctx.lineWidth=2;ctx.lineCap='butt';
  [[20,20,1,1],[W-20,20,-1,1],[20,H-20,1,-1],[W-20,H-20,-1,-1]].forEach(([cx2,cy2,dx,dy])=>{ctx.beginPath();ctx.moveTo(cx2+dx*16,cy2);ctx.lineTo(cx2,cy2);ctx.lineTo(cx2,cy2+dy*16);ctx.stroke()});
  ctx.fillStyle='rgba(179,58,43,.75)';ctx.beginPath();ctx.arc(42,180,2.6,0,7);ctx.fill();
  ctx.fillStyle='rgba(26,23,20,.5)';ctx.font='13px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';
  {const mk='墨の決闘';for(let i=0;i<mk.length;i++)ctx.fillText(mk[i],42,206+i*23);}
  if(refOK('sakura')){const sk=REFS.sakura,hh=150,ww=sk.naturalWidth/sk.naturalHeight*hh;ctx.globalAlpha=bgF*.95;ctx.drawImage(sk,W-ww+34,-8,ww,hh);}
  ctx.restore();
 }else{
  ctx.save();ctx.globalAlpha=bgF;drawMenuBgS();ctx.restore();
 }
 if(!samCache.live)samCache.paint();if(samCache.ready()){ctx.save();ctx.globalAlpha=bgF*.94;ctx.globalCompositeOperation="multiply";ctx.drawImage(samCache.canvas,-92,96,1280,720);ctx.restore();}

 if(AC&&menuT>M_TOTAL&&!musicOn){kotoT-=dt;if(kotoT<=0){sfx.koto();kotoT=12+Math.random()*9}}

 // red sun blooms
 const sunF=eoc(clamp((menuT-T_SUN)/.5,0,1));
 if(sunF>0&&!bgEverReady&&(bgA.error||menuT>2.5)){ctx.save();ctx.globalAlpha=sunF*.96;
  if(refOK('jsun')){const im=REFS.jsun;const hh=452*(0.9+.1*sunF)*(1+0.008*Math.sin(t/1600)),ww=im.naturalWidth/im.naturalHeight*hh;ctx.drawImage(im,478-ww/2,240-hh/2,ww,hh)}
  else if(refOK('sun')){const im=REFS.sun;const hh=300*(0.9+.1*sunF)*(1+0.008*Math.sin(t/1600)),ww=im.naturalWidth/im.naturalHeight*hh;ctx.drawImage(im,472-ww/2,236-hh/2,ww,hh)}
  else{ctx.globalCompositeOperation='source-over';sunDisc(ctx,452,236,150*(0.9+.1*sunF))}
  ctx.restore()}
 // giant kanji, ink-bloom reveal
 if(menuT>T_K){if(!menuWashC)buildMenuWash();ctx.save();ctx.globalAlpha=eoc(clamp((menuT-T_K)/.8,0,1));ctx.drawImage(menuWashC,0,0,W,H);ctx.restore();}
 const LGX=243,LGY=44,LGS=0.92;ctx.save();ctx.translate(LGX,LGY);ctx.scale(LGS,LGS);
 const KC=[{x:196,y:180},{x:432,y:180},{x:638,y:180}];
 const wob={x:Math.sin(t/11000)*3,y:Math.cos(t/13000)*2};
 ctx.save();ctx.translate(wob.x,wob.y);
 for(let i=0;i<3;i++){
  const f=clamp((menuT-(T_K+i*T_KSTEP))/T_KDUR,0,1);
  if(f<=0)continue;
  if(kanjiC){
   ctx.save();
   ctx.translate(KC[i].x,KC[i].y+[3,-5,2][i]);ctx.rotate([-.018,.022,-.014][i]);ctx.translate(-KC[i].x,-KC[i].y);
   if(f<1)blobClip(ctx,KC[i].x,KC[i].y,f*200,i*3.3);
   ctx.drawImage(kanjiC[i],KC[i].x-128,KC[i].y-145,256,290);
   ctx.restore();
   if(f>0&&f<1){const th=Math.random()*7;const rr=f*180;
    if(Math.random()<.5)mParts.push({x:KC[i].x+Math.cos(th)*rr*.8,y:KC[i].y+Math.sin(th)*rr*.8,vx:R(-40,40),vy:R(-50,20),life:R(.18,.4),r:R(.8,1.8),col:'rgba(26,23,20,.7)',grav:200});
    if(++brushTick%4===0)sfx.brush();
   }
  }else{ctx.save();ctx.globalAlpha=f;ctx.font='214px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=INK;ctx.fillText(['落','書','き'][i],KC[i].x,KC[i].y);ctx.restore()}
 }
 // paper wash to keep the latin block legible over the painting
 // latin
 const latF=eoc(clamp((menuT-T_LAT)/.4,0,1));
 if(latF>0){ctx.save();ctx.beginPath();ctx.rect(98,278,latF*640,70);ctx.clip();
  ctx.font='46px '+BRUSHF;try{ctx.letterSpacing='22px'}catch(e){}
  ctx.textAlign='center';ctx.textBaseline='alphabetic';
  ctx.fillStyle=INK;ctx.fillText(LATIN,432,326);
  try{ctx.letterSpacing='0px'}catch(e){}
  ctx.restore()}
 // red brush slash under latin

 ctx.restore();
 if(menuT>T_SLASH){
  const f=eoc(clamp((menuT-T_SLASH)/.28,0,1));
  if(refOK('underline')){
   // brochazo de tinta real, revelado izquierda->derecha, a su proporcion nativa (sin estirar, HANDOFF 8.2)
   const im=REFS.underline,uw=506,ux=179,uh=uw*im.naturalHeight/im.naturalWidth,uy=343-uh/2;
   ctx.save();ctx.beginPath();ctx.rect(ux-6,uy-12,f*(uw+18),uh+24);ctx.clip();
   ctx.globalAlpha=.95;ctx.drawImage(im,ux,uy,uw,uh);ctx.restore();
  }else{
   const upts=partialPts([{x:110,y:345},{x:250,y:342.5},{x:390,y:341},{x:520,y:340},{x:624,y:337}],f);
   ctx.save();ctx.globalAlpha=.42;inkLine(ctx,upts,5,daubInk);ctx.restore();
   drawBrush(ctx,upts,7.5,'rgba(26,23,20,.9)',26);
   if(f>.92){ctx.save();ctx.globalAlpha=.7;ctx.fillStyle=INK;ctx.beginPath();ctx.arc(648,452,1.5,0,7);ctx.fill();ctx.beginPath();ctx.arc(671,440,1,0,7);ctx.fill();ctx.beginPath();ctx.arc(174,452,1.1,0,7);ctx.fill();ctx.restore()}
  }
 }
 // subtitle + seal
 if(menuT>T_SEAL){ctx.save();ctx.globalAlpha=clamp((menuT-T_SEAL)*3,0,1);ctx.font='11px "Zen Kaku Gothic New",sans-serif';try{ctx.letterSpacing='5px'}catch(e){}ctx.fillStyle='rgba(26,23,20,.62)';ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillText(L('subtitle'),432,374);try{ctx.letterSpacing='0px'}catch(e){}ctx.restore()}
 ctx.restore();
 {const chov=mouse.x>104&&mouse.x<330&&mouse.y>H-46&&mouse.y<H-14;ctx.save();ctx.globalAlpha=(chov?.9:.55)*clamp((menuT-T_SEAL)*2,0,1);ctx.font='11px '+SANSF;ctx.fillStyle=PAPER;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText('奥付 · '+L('cr_gloss')+'  ·  v0.9',sL(110),sB(24));ctx.restore();}
 {const mch=Math.abs(mouse.x-W/2)<92&&mouse.y>sB(32)&&mouse.y<sB(10);if(mch)cv.style.cursor='pointer';ctx.save();ctx.globalAlpha=(mch?.95:.5)*clamp((menuT-T_SEAL)*2,0,1);ctx.font='11px '+SANSF;ctx.fillStyle=PAPER;ctx.textAlign='center';ctx.textBaseline='alphabetic';try{ctx.letterSpacing='1px'}catch(e){}ctx.fillText('created by mcebral.com',W/2,sB(20));try{ctx.letterSpacing='0px'}catch(e){}ctx.restore();}
 if(menuT>T_SEAL){
  const f=clamp((menuT-T_SEAL)/.3,0,1);const sc2=1.7-.7*easeOB(f);
  if(f>.55&&f<.72&&Math.random()<.5)mParts.push({x:850+R(-22,22),y:390+R(-22,22),vx:R(-90,90),vy:R(-60,60),life:R(.2,.4),r:R(.8,1.8),col:'rgba(179,58,43,.85)',grav:140});
  ctx.save();ctx.globalAlpha=Math.min(1,f*3);ctx.translate(850,392);ctx.scale(sc2,sc2);ctx.shadowColor='rgba(26,23,20,.35)';ctx.shadowBlur=7;ctx.shadowOffsetY=2;sealChip(ctx,0,0,52,'落',RED,-.08);ctx.restore();
  if(f>=1&&!menuSealed){menuSealed=true;sfx.stamp();punchT=.12;sealRingT=0}
 }
 if(sealRingT<.55){sealRingT+=dt;const rp2=sealRingT/.55;ctx.save();ctx.globalAlpha=(1-rp2)*.35;ctx.strokeStyle=INK;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(850,392,30+rp2*85,0,7);ctx.stroke();ctx.restore()}
 // paper wash behind the menu column
 // menu entries: ink text, vertical accents
 const items=[{k:'対戦',en:L('m_duel'),on:true,chip:'戦'},{k:'網',en:L('m_online'),on:true,chip:'網'},{k:'修練',en:L('m_practice'),on:true,chip:'稽'},{k:'遊び方',en:L('m_howto'),on:true,chip:'遊'},{k:'調整',en:L('m_settings'),on:true,chip:'調'}];
 hoverBtn=false;hoverIdx=-1;
 items.forEach((s,i)=>{
  const st0=T_ITEMS+i*.12;if(menuT<st0)return;
  const f=clamp((menuT-st0)/.4,0,1);
  const bx=Math.min(1020,sR(260)),by=menuItemY(i);
  const hov=s.on&&f>=1&&((mouse.x>bx-30&&mouse.x<bx+190&&mouse.y>by-30&&mouse.y<by+44)||i===menuFocus);
  if(hov&&!itemHov[i])playTone(520,720,.07,.04);
  itemHov[i]=hov;
  itemHA[i]+=((hov?1:0)-itemHA[i])*Math.min(1,dt*10);
  const ha=itemHA[i];
  if(hov){hoverBtn=true;hoverIdx=i}
  if(f>=1&&!itemLand[i]){itemLand[i]=true}
  ctx.save();ctx.globalAlpha=eoc(f)*(s.on?1:.52);
  ctx.translate(0,(1-eoc(f))*14-ha*3);
  ctx.fillStyle=INK;ctx.font=(s.on?46:32)+'px '+BRUSHF;ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.fillText(s.k,bx,by);
  if(s.on&&ha>.03){ctx.save();ctx.globalAlpha=ha*.16;ctx.fillStyle=RED;ctx.fillText(s.k,bx+1,by+1);ctx.restore()}
  ctx.font='10px "Zen Kaku Gothic New",sans-serif';try{ctx.letterSpacing='3px'}catch(e){}
  ctx.fillStyle='rgba(26,23,20,'+(s.on?.55+.35*ha:.85)+')';ctx.fillText(s.en,bx+2,by+30);
  try{ctx.letterSpacing='0px'}catch(e){}
  if(s.on){
   if(ha>.25){ctx.save();ctx.globalAlpha=.9;sealChip(ctx,bx-26,by-6,17,s.chip,RED,-.1);ctx.restore()}
   else{ctx.save();ctx.translate(bx-26,by-6);ctx.rotate(-.1);ctx.strokeStyle='rgba(26,23,20,.55)';ctx.lineWidth=1.4;ctx.strokeRect(-8.5,-8.5,17,17);ctx.fillStyle='rgba(26,23,20,.6)';ctx.font='11px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s.chip,0,1);ctx.restore()}
  }
  if(s.on&&ha>.04){ctx.save();ctx.globalAlpha=ha*.9;drawBrush(ctx,[{x:bx-4,y:by+42},{x:bx+70,y:by+45},{x:bx+150,y:by+42}],5.5,'rgba(179,58,43,.85)',18);ctx.restore()}
  ctx.restore();
 });

 mParts=mParts.filter(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.grav||0)*dt;return p.life>0});
 for(const p of mParts){ctx.save();ctx.globalAlpha=clamp(p.life*3,0,1);ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();ctx.restore()}
 applyGrain();
}
function pillPath(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
let sigRect=null;   // pergamino en coordenadas del bloque (sin escalar)
function sigN(p){    // pantalla -> normalizado
 if(!sigBox||!sigBox.w||!sigBox.h)return {x:0,y:0};
 return {x:(p.x-sigBox.x)/sigBox.w,y:(p.y-sigBox.y)/sigBox.h};
}
function sigStroke(pts){
 if(!pts||pts.length<2||!sigRect)return;
 const R=sigRect,M=function(q){return {x:R.x+clamp(q.x,0,1)*R.w,y:R.y+clamp(q.y,0,1)*R.h};};
 const P=pts.map(M);
 ctx.beginPath();ctx.moveTo(P[0].x,P[0].y);
 for(let i=1;i<P.length-1;i++){const b=P[i],c=P[i+1];ctx.quadraticCurveTo(b.x,b.y,(b.x+c.x)/2,(b.y+c.y)/2);}
 const e=P[P.length-1];ctx.lineTo(e.x,e.y);
 ctx.lineWidth=4.5;ctx.stroke();
}
let panelBack=null,pauseHits=[];
function drawPanelBack(){
 const bw=118,bh=42,bx=sR(bw+38),by=sT(36);panelBack={x:bx,y:by,w:bw,h:bh};
 const hov=mouse.x>bx&&mouse.x<bx+bw&&mouse.y>by&&mouse.y<by+bh;
 ctx.save();
 ctx.fillStyle=hov?'rgba(179,58,43,.14)':'rgba(237,230,214,.5)';pillPath(bx,by,bw,bh,bh/2);ctx.fill();
 ctx.strokeStyle=hov?RED:'rgba(26,23,20,.4)';ctx.lineWidth=1.5;ctx.stroke();
 ctx.fillStyle=INK;ctx.font='21px '+BRUSHF;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText('戻',bx+18,by+bh/2+1);
 ctx.font='13px '+SANSF;ctx.fillText(L('back'),bx+48,by+bh/2+1);
 ctx.restore();
 if(hov)cv.style.cursor='pointer';
}
function roundRectP(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function renderPause(t){
 ctx.save();
 ctx.globalAlpha=.74;ctx.fillStyle='#0b0d13';ctx.fillRect(0,0,W,H);
 ctx.globalAlpha=1;ctx.textAlign='center';ctx.textBaseline='middle';
 const _btnsN=(netActive()?3:4)+((coarse&&fsSupported())?1:0);
 const PW=384,PH=Math.min(VIS.h-16,236+_btnsN*64),PX=W/2-PW/2,PY=VIS.y+(VIS.h-PH)/2;
 // tarjeta lacada oscura
 ctx.save();let pg=ctx.createLinearGradient(0,PY,0,PY+PH);pg.addColorStop(0,'#1c2029');pg.addColorStop(1,'#101219');ctx.fillStyle=pg;roundRectP(PX,PY,PW,PH,14);ctx.fill();
 ctx.strokeStyle='rgba(200,156,86,.45)';ctx.lineWidth=1.4;roundRectP(PX,PY,PW,PH,14);ctx.stroke();
 ctx.strokeStyle='rgba(236,226,204,.09)';ctx.lineWidth=1;roundRectP(PX+5,PY+5,PW-10,PH-10,10);ctx.stroke();ctx.restore();
 // marca de agua 休 recortada a la tarjeta
 ctx.save();roundRectP(PX,PY,PW,PH,14);ctx.clip();ctx.globalAlpha=.045;ctx.fillStyle=NAVY_HI;ctx.font='300px '+BRUSHF;ctx.fillText('休',W/2,PY+300);ctx.restore();
 // enso + 休
 const ensoY=PY+96;
 ctx.strokeStyle='rgba(200,156,86,.5)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(W/2,ensoY,54,.55,6.05);ctx.stroke();
 ctx.fillStyle=NAVY_HI;ctx.font='84px '+BRUSHF;ctx.fillText('休',W/2,ensoY);
 ctx.fillStyle=NAVY_GOLDD;ctx.font='700 12px '+SANSF;try{ctx.letterSpacing='5px'}catch(e){}ctx.fillText(L('pause_gloss'),W/2+3,PY+162);try{ctx.letterSpacing='0px'}catch(e){}
 // regla fina bajo el titulo
 ctx.save();const rg=ctx.createLinearGradient(W/2-70,0,W/2+70,0);rg.addColorStop(0,'rgba(200,156,86,0)');rg.addColorStop(.5,'rgba(200,156,86,.5)');rg.addColorStop(1,'rgba(200,156,86,0)');ctx.fillStyle=rg;ctx.fillRect(W/2-70,PY+178,140,1);ctx.restore();
 // botones
 pauseHits=[];
 // online: sin REINICIAR (desincronizaria) y 選 = los dos vuelven a elegir sin cortar la sala
 const bw=256,bh=50,gap=14,btns=netActive()
  ?[['resume','続','pause_resume'],['select','選','win_change'],['menu','戻','win_leave']]
  :[['resume','続','pause_resume'],['restart','再','pause_restart'],['select','選','pause_select'],['menu','戻','pause_menu']];
 if(coarse&&fsSupported())btns.splice(1,0,['fs','全',fsEl()?'fs_off':'fs_on']);
 let by=PY+200,_pi=0;
 for(const bt of btns){
  const bx=W/2-bw/2,cy=by+bh/2,hov=(mouse.x>bx&&mouse.x<bx+bw&&mouse.y>by&&mouse.y<by+bh)||_pi===pauseFocus;_pi++;
  ctx.save();
  ctx.fillStyle=hov?'rgba(216,178,110,.16)':'rgba(240,232,212,.04)';pillPath(bx,by,bw,bh,bh/2);ctx.fill();
  ctx.strokeStyle=hov?NAVY_GOLD:'rgba(200,156,86,.34)';ctx.lineWidth=hov?1.8:1.1;pillPath(bx,by,bw,bh,bh/2);ctx.stroke();
  // sello de kanji, cuadro fijo a la izquierda
  const sq=32,sx=bx+16,sy=cy-sq/2;
  ctx.fillStyle=hov?'rgba(216,178,110,.16)':'rgba(236,226,204,.04)';roundRectP(sx,sy,sq,sq,6);ctx.fill();
  ctx.strokeStyle=hov?'rgba(216,178,110,.55)':'rgba(236,226,204,.18)';ctx.lineWidth=1;roundRectP(sx,sy,sq,sq,6);ctx.stroke();
  ctx.fillStyle=NAVY_GOLD;ctx.font='21px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(bt[1],sx+sq/2,cy+1);
  // etiqueta
  ctx.font='16px '+SANSF;ctx.textAlign='left';ctx.fillStyle=hov?NAVY_HI:'rgba(236,229,211,.86)';ctx.fillText(L(bt[2]),bx+62,cy+1);
  ctx.restore();
  pauseHits.push({x:bx,y:by,w:bw,h:bh,id:bt[0]});
  by+=bh+gap;
 }
 // pie con margen holgado
 ctx.textAlign='center';ctx.textBaseline='middle';
 if(netActive()){ctx.font='12px '+SANSF;ctx.fillStyle='#e0a03a';ctx.fillText(L('net_pause_note'),W/2,PY+PH-40);}
 ctx.font='11px '+SANSF;ctx.fillStyle='rgba(236,226,204,.45)';try{ctx.letterSpacing='1px'}catch(e){}ctx.fillText(L(coarse?'pause_keys_t':'pause_keys'),W/2,PY+PH-20);try{ctx.letterSpacing='0px'}catch(e){}
 ctx.restore();
 if(pauseHits.some(b=>mouse.x>b.x&&mouse.x<b.x+b.w&&mouse.y>b.y&&mouse.y<b.y+b.h))cv.style.cursor='pointer';
}
function renderVictory(t){
 victoryT+=1/60;
 const a=Math.min(1,victoryT*1.4);
 const w=winner||fighters[0];
 const lo=(w===fighters[0]?fighters[1]:fighters[0]);
 const youWin=w===myF();
 const AC=cbCol(w);
 const seal=w.char?w.char.seal:(w===fighters[0]?'\u7384':'\u7d05');
 const cx=VIS.x+VIS.w/2;
 // Botones dimensionados en PIXELES REALES (en movil se quedaban en 30 px de alto).
 const vBW=Math.max(160,px2u(152)),vBH=Math.max(46,px2u(48)),vGAP=Math.max(14,px2u(14));
 // El bloque entero se escala si la pantalla es baja, asi nunca se corta ni se solapa.
 const BLKH=498+vBH, vcy=VIS.y+VIS.h/2;
 const VS=Math.min(1,(VIS.h-14)/BLKH);
 const oy=vcy-BLKH/2;
 const vT=function(x,y){return {x:cx+(x-cx)*VS,y:vcy+(y-vcy)*VS};};
 ctx.save();
 // ---- fondo navy SEMITRANSPARENTE (deja ver el combate detras) ----
 ctx.globalAlpha=.9*a;
 let bg=ctx.createRadialGradient(cx,VIS.y+VIS.h*.4,40,cx,VIS.y+VIS.h*.42,VIS.w*.82);
 bg.addColorStop(0,'rgba(29,33,43,.96)');bg.addColorStop(.62,'rgba(18,20,28,.97)');bg.addColorStop(1,'rgba(11,13,19,.98)');
 ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 // resplandor del elemento tras el heroe
 ctx.globalAlpha=a*.16;
 let gl=ctx.createRadialGradient(cx,oy+80,10,cx,oy+80,VIS.w*.5);
 gl.addColorStop(0,AC);gl.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=gl;ctx.fillRect(0,0,W,H);
 // marca de agua del sello del elemento
 ctx.globalAlpha=a*.05;ctx.fillStyle=NAVY_HI;ctx.font='420px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(seal,VIS.x+VIS.w*.83,VIS.y+VIS.h*.66);
 ctx.globalAlpha=a;

 ctx.save();ctx.translate(cx,vcy);ctx.scale(VS,VS);ctx.translate(-cx,-vcy);   // <- encaje en pantallas bajas
 // ===== HERO =====
 ctx.textAlign='center';ctx.textBaseline='alphabetic';
 ctx.fillStyle=youWin?'rgba(216,178,110,.92)':'rgba(202,120,110,.88)';
 ctx.font='700 14px '+SANSF;try{ctx.letterSpacing='9px'}catch(e){}
 ctx.fillText(netActive()?L('win_wins_fmt').replace('%N',((youWin?NET.myName:NET.peerName)||L('net_anon')).toUpperCase()):(youWin?L('win_you'):L('win_rival2')),cx+5,oy+18);try{ctx.letterSpacing='0px'}catch(e){}
 ctx.textBaseline='middle';
 ctx.shadowColor=youWin?'rgba(240,225,190,.3)':'rgba(210,150,140,.24)';ctx.shadowBlur=46;
 ctx.fillStyle=NAVY_HI;ctx.font='96px '+BRUSHF;ctx.fillText(youWin?'\u52dd':'\u6557',cx-2,oy+78);ctx.shadowBlur=0;
 const stp=clamp((victoryT-.5)*3,0,1);
 if(stp>0){ctx.save();ctx.translate(cx+88,oy+74);ctx.rotate(-.08);ctx.scale(1.5-stp*.55,1.5-stp*.55);ctx.globalAlpha=stp*a;sealChip(ctx,0,0,36,seal,AC,0);ctx.restore();}
 // floritura dorada
 {const fy=oy+132,fw=196;
  let rg=ctx.createLinearGradient(cx-fw,fy,cx+fw,fy);
  rg.addColorStop(0,'rgba(200,156,86,0)');rg.addColorStop(.5,'rgba(216,178,110,.72)');rg.addColorStop(1,'rgba(200,156,86,0)');
  ctx.fillStyle=rg;ctx.fillRect(cx-fw,fy,fw*2,1.4);
  ctx.save();ctx.translate(cx,fy);ctx.rotate(.785);ctx.globalAlpha=a*.9;ctx.fillStyle=NAVY_GOLD;ctx.fillRect(-3,-3,6,6);ctx.restore();}

 // ===== PANELES =====
 const panelTop=oy+164,panelH=270,lW=432,rW=432,gp=44,totW=lW+rW+gp,lX=cx-totW/2,rX=lX+lW+gp;

 // --- panel izquierdo: registro del duelo ---
 ctx.save();ctx.globalAlpha=a;
 ctx.fillStyle='rgba(240,232,212,.05)';pillPath(lX,panelTop,lW,panelH,16);ctx.fill();
 ctx.strokeStyle='rgba(200,156,86,.3)';ctx.lineWidth=1.2;pillPath(lX,panelTop,lW,panelH,16);ctx.stroke();
 ctx.globalAlpha=a*.8;ctx.fillStyle=AC;pillPath(lX+22,panelTop+0.5,lW-44,3,1.5);ctx.fill();
 ctx.restore();
 // avatar circular con el sello
 const avX=lX+64,avY=panelTop+60,avR=34;
 ctx.save();ctx.globalAlpha=a;
 let ag=ctx.createRadialGradient(avX-9,avY-11,4,avX,avY,avR);
 ag.addColorStop(0,'rgba(216,178,110,.36)');ag.addColorStop(1,'rgba(216,178,110,.06)');
 ctx.fillStyle=ag;ctx.beginPath();ctx.arc(avX,avY,avR,0,7);ctx.fill();
 ctx.strokeStyle='rgba(200,156,86,.52)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(avX,avY,avR,0,7);ctx.stroke();
 ctx.fillStyle=NAVY_HI;ctx.font='34px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(seal,avX,avY+1);
 ctx.restore();
 // nombre + escuela
 ctx.save();ctx.globalAlpha=a;ctx.textAlign='left';ctx.textBaseline='alphabetic';
 ctx.fillStyle=NAVY_PAPER;ctx.font='30px '+BRUSHF;ctx.fillText(w.kanji,lX+110,panelTop+56);
 const kw2=ctx.measureText(w.kanji).width;
 ctx.fillStyle='rgba(236,229,211,.9)';ctx.font='16px '+SANSF;try{ctx.letterSpacing='2px'}catch(e){}ctx.fillText(w.name,lX+110+kw2+14,panelTop+54);try{ctx.letterSpacing='0px'}catch(e){}
 ctx.fillStyle=NAVY_MUTE;ctx.font='10.5px '+SANSF;try{ctx.letterSpacing='2px'}catch(e){}ctx.fillText((''+L(w.school)).toUpperCase(),lX+110,panelTop+78);try{ctx.letterSpacing='0px'}catch(e){}
 ctx.restore();
 // divisor
 ctx.save();ctx.globalAlpha=a*.5;ctx.strokeStyle='rgba(200,156,86,.24)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(lX+26,panelTop+104);ctx.lineTo(lX+lW-26,panelTop+104);ctx.stroke();ctx.restore();
 // estadisticas 2x2
 const _m=Math.floor(matchClock/60),_s=('0'+Math.floor(matchClock%60)).slice(-2);
 const stats=[['\u52dd',wins[0]+' \u00b7 '+wins[1],L('vs_rounds')],['\u50b7',((w.dmgOut||0)|0)+' \u00b7 '+((lo.dmgOut||0)|0),L('vs_dmg')],['\u6253',''+((w.hits||0)|0),L('vs_hits')],['\u6642',_m+':'+_s,L('vs_time')]];
 const sPad=26,sGap=12,scW=(lW-sPad*2-sGap)/2,scH=60,sgx=lX+sPad,sgy=panelTop+122;
 stats.forEach((s,i)=>{const ccx=sgx+(i%2)*(scW+sGap),ccy=sgy+((i/2)|0)*(scH+sGap);
  ctx.save();ctx.globalAlpha=a;
  ctx.fillStyle='rgba(240,232,212,.045)';pillPath(ccx,ccy,scW,scH,10);ctx.fill();
  ctx.strokeStyle='rgba(200,156,86,.2)';ctx.lineWidth=1;pillPath(ccx,ccy,scW,scH,10);ctx.stroke();
  ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='rgba(216,178,110,.82)';ctx.font='20px '+BRUSHF;ctx.fillText(s[0],ccx+15,ccy+scH/2);
  ctx.textAlign='right';ctx.fillStyle=NAVY_HI;ctx.font='700 21px '+SANSF;ctx.fillText(s[1],ccx+scW-15,ccy+scH/2-7);
  ctx.fillStyle=NAVY_MUTE;ctx.font='9px '+SANSF;try{ctx.letterSpacing='1.5px'}catch(e){}ctx.fillText((''+(s[2]||'')).toUpperCase(),ccx+scW-15,ccy+scH/2+14);try{ctx.letterSpacing='0px'}catch(e){}
  ctx.restore();});

 // --- panel derecho: pergamino de firma (online: ambos lo ven, el ganador firma y el otro lo ve en vivo) ---
 const showScroll=youWin||netActive();
 if(showScroll){
  const canSign=youWin;
  sigRect={x:rX,y:panelTop,w:rW,h:panelH};
  if(canSign){const _s0=vT(rX,panelTop),_s1=vT(rX+rW,panelTop+panelH);sigBox={x:_s0.x,y:_s0.y,w:_s1.x-_s0.x,h:_s1.y-_s0.y};}else sigBox=null;
  ctx.save();ctx.globalAlpha=a;
  ctx.fillStyle='rgba(236,229,211,.055)';pillPath(rX,panelTop,rW,panelH,16);ctx.fill();
  ctx.strokeStyle='rgba(200,156,86,.32)';ctx.lineWidth=1.2;pillPath(rX,panelTop,rW,panelH,16);ctx.stroke();
  ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle='rgba(216,178,110,.92)';ctx.font='22px '+BRUSHF;ctx.fillText('\u7f72\u540d',rX+28,panelTop+44);
  ctx.fillStyle=NAVY_MUTE;ctx.font='11px '+SANSF;try{ctx.letterSpacing='.5px'}catch(e){}ctx.fillText(canSign?L('win_sign'):L('win_rival_signs'),rX+28,panelTop+63);try{ctx.letterSpacing='0px'}catch(e){}
  ctx.strokeStyle='rgba(200,156,86,.22)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(rX+34,panelTop+panelH-38);ctx.lineTo(rX+rW-34,panelTop+panelH-38);ctx.stroke();
  ctx.restore();
  ctx.save();ctx.beginPath();ctx.rect(rX+2,panelTop+2,rW-4,panelH-4);ctx.clip();
  ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#e6b866';ctx.globalAlpha=a;
  for(const s of sig)sigStroke(s);
  if(sigCur)sigStroke(sigCur);
  ctx.restore();
  if(!sig.length&&!sigCur){ctx.save();ctx.globalAlpha=a*.32+.13*Math.sin(victoryT*2.4);ctx.fillStyle=NAVY_MUTE;ctx.textAlign='center';ctx.textBaseline='middle';
   if(canSign){ctx.font='26px '+BRUSHF;ctx.fillText('\u3053\u3053\u306b\u7f72\u540d',rX+rW/2,panelTop+panelH*.56);}else{ctx.font='15px '+SANSF;ctx.fillText(L('win_await_sign'),rX+rW/2,panelTop+panelH*.56);}ctx.restore();}
 } else {
  sigBox=null;sigRect={x:rX,y:panelTop,w:rW,h:panelH};
  ctx.save();ctx.globalAlpha=a;
  ctx.fillStyle='rgba(150,70,62,.07)';pillPath(rX,panelTop,rW,panelH,16);ctx.fill();
  ctx.strokeStyle='rgba(168,86,78,.3)';ctx.lineWidth=1.2;pillPath(rX,panelTop,rW,panelH,16);ctx.stroke();
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='rgba(210,150,140,.9)';ctx.font='58px '+BRUSHF;ctx.fillText('\u6557\u5317',rX+rW/2,panelTop+panelH*.42);
  ctx.fillStyle=NAVY_MUTE;ctx.font='13px '+SANSF;ctx.fillText(L('win_defeat'),rX+rW/2,panelTop+panelH*.42+48);
  ctx.restore();
 }

 // ===== BOTONES ===== (justo bajo los paneles, sin solaparse)
 vicHits=[];
 // ONLINE: \u9078 CAMBIAR lleva a los DOS a la seleccion (sin cerrar la sala) y \u623b SALIR es la salida explicita
 const bw=vBW,bh=vBH,gap=vGAP,by=panelTop+panelH+26,btns=netActive()
  ?[['rematch','\u518d\u6226',L('win_rematch')],['select','\u9078',L('win_change')],['menu','\u623b',L('win_leave')]]
  :[['rematch','\u518d\u6226',L('win_rematch')],['select','\u9078',L('win_select')],['menu','\u623b',L('win_menu')]];
 let bx=cx-(bw*3+gap*2)/2;
 for(const bt of btns){
  const hov=mouse.x>bx&&mouse.x<bx+bw&&mouse.y>by&&mouse.y<by+bh;
  ctx.save();ctx.globalAlpha=a;
  ctx.fillStyle=hov?'rgba(216,178,110,.2)':'rgba(240,232,212,.06)';pillPath(bx,by,bw,bh,bh/2);ctx.fill();
  ctx.strokeStyle=hov?NAVY_GOLD:'rgba(200,156,86,.4)';ctx.lineWidth=hov?1.8:1.2;pillPath(bx,by,bw,bh,bh/2);ctx.stroke();
  ctx.fillStyle=NAVY_GOLD;ctx.font='22px '+BRUSHF;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(bt[1],bx+22,by+bh/2+1);const kw=ctx.measureText(bt[1]).width;
  ctx.font='13px '+SANSF;ctx.fillStyle=hov?NAVY_HI:'rgba(236,229,211,.82)';ctx.fillText(bt[2],bx+30+kw,by+bh/2+1);
  ctx.restore();
  const _p0=vT(bx,by),_p1=vT(bx+bw,by+bh);
  vicHits.push({x:_p0.x,y:_p0.y,w:_p1.x-_p0.x,h:_p1.y-_p0.y,act:bt[0]});
  bx+=bw+gap;
 }
 ctx.font='12px '+SANSF;ctx.fillStyle='rgba(236,226,204,.42)';ctx.textAlign='center';ctx.textBaseline='alphabetic';
 ctx.fillText(coarse?L('win_keys_t'):(youWin?L('win_keys'):L('win_keys_lose')),cx,by+bh+22);
 if(netActive()&&NET.rematchPend){ctx.save();ctx.globalAlpha=a*.75;ctx.fillStyle=NAVY_MUTE;ctx.font='13px '+SANSF;ctx.textAlign='center';ctx.fillText(L('net_wait_host'),cx,by-14);ctx.restore();}
 ctx.restore();   // fin del bloque escalado
 ctx.restore();
}

function washField(x,y,w,h,seed,tone,al,border,lw){
 tone=tone||'#F6F1E4';al=al==null?.5:al;border=border||'rgba(26,23,20,.26)';lw=lw||1.3;
 const r=Math.min(14,h*.42);
 ctx.save();
 pillPath(x,y,w,h,r);ctx.globalAlpha=al;ctx.fillStyle=tone;ctx.fill();
 ctx.save();pillPath(x,y,w,h,r);ctx.clip();
 srand((seed|0)+3);ctx.globalAlpha=al*.4;try{ctx.filter='blur(15px)'}catch(e){}ctx.fillStyle='rgba(206,190,158,.7)';
 for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(x+(.18+srnd()*.64)*w,y+(.18+srnd()*.64)*h,w*(.22+srnd()*.28),h*(.2+srnd()*.3),0,0,7);ctx.fill();}
 try{ctx.filter='none'}catch(e){}ctx.restore();
 ctx.globalAlpha=Math.min(1,al+.35);ctx.strokeStyle=border;ctx.lineWidth=lw;ctx.lineJoin='round';pillPath(x,y,w,h,r);ctx.stroke();
 srand((seed|0)+11);ctx.globalAlpha=al*.55;ctx.fillStyle=border;
 for(let i=0;i<5;i++){const s2=srnd(),px=x+(s2<.5?srnd()*w:(s2<.75?0:w)),py=y+(s2<.5?(srnd()<.5?0:h):srnd()*h);ctx.beginPath();ctx.arc(px,py,.8+srnd()*1.7,0,7);ctx.fill();}
 ctx.restore();
}
// ===== sistema de paneles compartido =====
function wrapText(txt,x,y,maxw,lh,max){const words=(''+txt).split(' ');let line='',yy=y,ln=0;for(const w of words){const test=line?line+' '+w:w;if(ctx.measureText(test).width>maxw&&line){ctx.fillText(line,x,yy);line=w;yy+=lh;if(++ln>=(max||3))return yy;}else line=test;}if(line)ctx.fillText(line,x,yy);return yy;}
function panelBg(kanji,latinKey,subKey,wm){
 ctx.fillStyle=PAPER;ctx.fillRect(0,0,W,H);
 if(!menuBgC)buildMenuBg();drawMenuBgS();
 ctx.save();ctx.globalAlpha=.85;ctx.fillStyle=PAPER;ctx.fillRect(0,0,W,H);ctx.restore();
 ctx.save();ctx.globalAlpha=.045;ctx.fillStyle=INK;ctx.font='440px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(wm||kanji.charAt(0),VIS.x+VIS.w*.68,VIS.y+VIS.h*.54);ctx.restore();
 ctx.save();ctx.strokeStyle='rgba(26,23,20,.28)';ctx.lineWidth=1;ctx.strokeRect(sL(24),sT(24),VIS.w-48,VIS.h-48);ctx.strokeStyle='rgba(179,58,43,.35)';ctx.strokeRect(sL(28),sT(28),VIS.w-56,VIS.h-56);ctx.restore();
 ctx.save();ctx.fillStyle=INK;ctx.font='46px '+BRUSHF;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText(kanji,sL(56),sT(100));
 const kw=ctx.measureText(kanji).width;
 ctx.font='12px '+SANSF;ctx.fillStyle='rgba(26,23,20,.6)';try{ctx.letterSpacing='4px'}catch(e){}ctx.fillText(L(latinKey),sL(72)+kw,sT(80));try{ctx.letterSpacing='0px'}catch(e){}
 if(subKey){ctx.font='10px '+SANSF;ctx.fillStyle='rgba(26,23,20,.5)';ctx.fillText(L(subKey),sL(72)+kw,sT(98));}
 ctx.globalAlpha=.85;drawBrush(ctx,[{x:sL(58),y:sT(115)},{x:sL(58)+kw*.55,y:sT(118)},{x:sL(58)+kw*1.02,y:sT(114)}],4,'rgba(179,58,43,.8)',12);
 ctx.restore();
 drawPanelBack();
}
function drawSetRow(r,x,y,w,hov){
 const ROWH=46;
 washField(x,y,w,ROWH,(y|0)+17,hov?'#F6F1E4':'#EFE8D8',hov?.62:.42,hov?'rgba(26,23,20,.32)':'rgba(26,23,20,.16)',hov?1.7:1.1);
 if(hov){ctx.save();ctx.fillStyle=RED;ctx.globalAlpha=.85;ctx.fillRect(x+6,y+8,3,ROWH-16);ctx.restore();}
 ctx.fillStyle=INK;ctx.font='19px '+BRUSHF;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText(L(r.labelK),x+20,y+22);
 ctx.font='10px '+SANSF;ctx.fillStyle='rgba(26,23,20,.5)';ctx.fillText(L(r.hintK),x+20,y+38);
 const cxR=x+w-20;
 if(r.type==='toggle'){
  const on=!!SET[r.key],sw=46,sh=22,sx=cxR-sw,sy=y+ROWH/2-sh/2;
  ctx.save();ctx.globalAlpha=.95;ctx.fillStyle=on?'rgba(179,58,43,.85)':'rgba(26,23,20,.16)';pillPath(sx,sy,sw,sh,sh/2);ctx.fill();
  ctx.strokeStyle=on?RED:'rgba(26,23,20,.4)';ctx.lineWidth=1.4;pillPath(sx,sy,sw,sh,sh/2);ctx.stroke();
  const kx=on?sx+sw-sh/2:sx+sh/2;
  ctx.fillStyle=PAPER;ctx.beginPath();ctx.arc(kx,sy+sh/2,sh/2-3.5,0,7);ctx.fill();
  ctx.strokeStyle=on?RED:'rgba(26,23,20,.5)';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(kx,sy+sh/2,sh/2-3.5,0,7);ctx.stroke();
  ctx.restore();
 } else if(r.type==='level'){
  const lvl=clamp(SET[r.key],0,1),sw=124,sx=cxR-sw,sy=y+ROWH/2+2;
  ctx.save();ctx.strokeStyle='rgba(26,23,20,.22)';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+sw,sy);ctx.stroke();
  ctx.strokeStyle=RED;ctx.globalAlpha=.85;ctx.lineWidth=3.6;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+sw*lvl,sy);ctx.stroke();ctx.globalAlpha=1;
  sealChip(ctx,sx+sw*lvl,sy,17,'墨',RED,-.05);
  ctx.fillStyle=INK;ctx.font='700 11px '+SANSF;ctx.textAlign='right';ctx.textBaseline='middle';ctx.fillText(Math.round(lvl*100)+'%',sx-10,sy);
  ctx.restore();
 } else {
  const c=r.choices.find(cc=>cc[0]===SET[r.key]||Math.abs(cc[0]-SET[r.key])<0.01);const v=c?L(c[1]):String(SET[r.key]);
  ctx.save();ctx.fillStyle='rgba(26,23,20,.35)';ctx.font='13px '+SANSF;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('‹',cxR-Math.max(58,ctx.measureText(v).width*.5+40),y+ROWH/2);ctx.fillText('›',cxR,y+ROWH/2);
  ctx.fillStyle=INK;ctx.font='700 14px '+SANSF;ctx.fillText(v,cxR-Math.max(58,ctx.measureText(v).width*.5+40)/2-14,y+ROWH/2);
  ctx.restore();
 }
}
function renderSettings(t){
 panelBg('調整','m_settings','set_hint','整');
 setHits=[];
 const lx0=VIS.x+VIS.w*0.32,lw=Math.min(700,VIS.w*0.58),y0=sT(146);
 const secs=['set_sec_display','set_sec_audio','set_sec_access','set_sec_game'];
 const curSec=setFocus>=0&&SETROWS[setFocus]?SETROWS[setFocus].sec:((mouse.x>lx0&&mouse.x<lx0+lw)?null:null);
 ctx.save();ctx.textAlign='left';ctx.textBaseline='alphabetic';
 secs.forEach((s,i)=>{const yy=sT(196)+i*32,on=s===curSec;
  if(on){ctx.fillStyle=RED;ctx.fillRect(sL(44),yy-10,3,13);}
  ctx.fillStyle=on?RED:'rgba(26,23,20,.42)';ctx.font=(on?'700 ':'')+'12px '+SANSF;try{ctx.letterSpacing='2px'}catch(e){}
  ctx.fillText(L(s),sL(58),yy);try{ctx.letterSpacing='0px'}catch(e){}});
 ctx.restore();
 let y=y0,lastSec=null;
 SETROWS.forEach((r,i)=>{
  if(r.sec!==lastSec){lastSec=r.sec;
   ctx.save();ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle=RED;ctx.globalAlpha=.8;ctx.font='700 11px '+SANSF;try{ctx.letterSpacing='2px'}catch(e){}ctx.fillText(L(r.sec),lx0+2,y+4);try{ctx.letterSpacing='0px'}catch(e){}
   ctx.globalAlpha=.28;ctx.strokeStyle=INK;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(lx0+140,y);ctx.lineTo(lx0+lw,y);ctx.stroke();ctx.restore();
   y+=16;}
  const ROWH=46,hov=(mouse.x>lx0&&mouse.x<lx0+lw&&mouse.y>y&&mouse.y<y+ROWH)||i===setFocus;
  setHits.push({x:lx0,y:y,w:lw,h:ROWH,row:r});
  drawSetRow(r,lx0,y,lw,hov);
  y+=ROWH+6;
 });
 setBack=null;
 applyGrain();
}
function drawCharPreview(c,px,footY,th,faceDir){
 const ch=CH[c.spr],pv=PREVIEW[c.spr]; if(!ch||!pv)return false;
 const A=ch.spr['idle']; if(!A||!A.img||!A.img.complete||!A.img.width)return false;
 const n=A.frames||1, cw=A.img.width/n, chh=A.img.height;
 const fr=Math.floor(performance.now()/110)%n, k=(th||212)/pv.h;
 ctx.save();
 ctx.translate(px,footY);
 if(((faceDir||1))!==ch.base)ctx.scale(-1,1);
 ctx.globalCompositeOperation='multiply';
 ctx.filter=c.tint||'grayscale(1) brightness(.7) contrast(1.4)';
 ctx.drawImage(A.img, fr*cw,0, cw,chh, -pv.cx*k, -pv.fy*k, cw*k, chh*k);
 ctx.restore();
 return true;
}
let selHits=[];
function drawDowel(y){
 const x0=8,x1=W-8,h=16,g=ctx.createLinearGradient(0,y,0,y+h);
 g.addColorStop(0,'#8a7452');g.addColorStop(.5,'#6a5638');g.addColorStop(1,'#4a3a23');
 ctx.save();
 ctx.fillStyle=g;pillPath(x0,y,x1-x0,h,h/2);ctx.fill();
 ctx.strokeStyle='rgba(26,20,10,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x0+9,y+h*.52);ctx.lineTo(x1-9,y+h*.52);ctx.stroke();
 ctx.strokeStyle='rgba(255,240,210,.16)';ctx.beginPath();ctx.moveTo(x0+10,y+2.6);ctx.lineTo(x1-10,y+2.6);ctx.stroke();
 ctx.fillStyle='#574627';for(const kx of [x0,x1]){ctx.beginPath();ctx.ellipse(kx,y+h/2,7,h/2+2,0,0,7);ctx.fill();}
 ctx.restore();
}
function scrollFrame(){
 ctx.save();
 ctx.strokeStyle='rgba(26,23,20,.2)';ctx.lineWidth=1;ctx.strokeRect(19.5,29.5,W-39,H-59);
 ctx.globalAlpha=.5;ctx.strokeStyle=RED;ctx.lineWidth=1;ctx.strokeRect(23.5,33.5,W-47,H-67);ctx.globalAlpha=1;
 drawDowel(14);drawDowel(H-30);
 ctx.restore();
}
function renderSelect(t){
 cv.style.cursor='default';
 if(!menuBgC)buildMenuBg();
 drawMenuBgS();
 ctx.save();ctx.globalAlpha=.85;ctx.fillStyle=PAPER;ctx.fillRect(0,0,W,H);ctx.restore();
 scrollFrame();
 ctx.fillStyle=INK;ctx.font='42px '+BRUSHF;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText('選択',sL(54),sT(104));ctx.save();ctx.globalAlpha=.85;drawBrush(ctx,[{x:sL(56),y:sT(118)},{x:sL(102),y:sT(121)},{x:sL(146),y:sT(117)}],4,'rgba(179,58,43,.8)',12);ctx.restore();
 ctx.font='12px '+SANSF;ctx.fillStyle='rgba(26,23,20,.62)';try{ctx.letterSpacing='4px'}catch(e){}ctx.fillText(L('sel_gloss'),sL(150),sT(84));try{ctx.letterSpacing='0px'}catch(e){}
 ctx.font='10px '+SANSF;ctx.fillStyle='rgba(26,23,20,.5)';ctx.fillText(selMode==='practice'?L('sel_practice'):L('sel_hint'),sL(150),sT(102));
 selHits=[];
 const EL={fire:'el_fire',water:'el_water',wind:'el_wind',earth:'el_earth'};
 const n=ROSTER.length,gap=18,cardW=Math.min(270,Math.floor((VIS.w-56-(n-1)*gap)/n)),totalW=n*cardW+(n-1)*gap,x0=VIS.x+(VIS.w-totalW)/2,y=sT(140),cardH=452;
 ROSTER.forEach((c,i)=>{
  const x=x0+i*(cardW+gap);
  selHits.push({x:x,y:y,w:cardW,h:cardH,idx:i});
  const hov=(mouse.x>x&&mouse.x<x+cardW&&mouse.y>y&&mouse.y<y+cardH)||selFocus===i;
  washField(x,y,cardW,cardH,i*31+5,hov?'#F6F1E4':'#EDE6D6',hov?.62:.4,hov?c.col:'rgba(26,23,20,.24)',hov?2:1.3);
  ctx.save();ctx.globalAlpha=hov?.9:.6;ctx.fillStyle=(THEME.elem[c.elem]||THEME.elem.fire).ink;ctx.fillRect(x+12,y+6,cardW-24,2.5);ctx.restore();
  ctx.save();ctx.globalAlpha=.05;ctx.fillStyle=INK;ctx.font='170px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(c.seal,x+cardW/2,y+280);ctx.restore();
  ctx.save();ctx.globalAlpha=.3;ctx.drawImage(daubInk,x+cardW/2-70,y+cardH-66,140,22);ctx.restore();
  ctx.save();sealChip(ctx,x+48,y+52,42,c.seal,c.col,-.05);ctx.restore();
  ctx.fillStyle=INK;ctx.font='38px '+BRUSHF;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText(c.kanji,x+84,y+58);
  ctx.font='13px '+SANSF;ctx.fillStyle='rgba(26,23,20,.72)';ctx.fillText(c.name,x+84,y+80);
  ctx.font='11px '+SANSF;ctx.fillStyle=(THEME.elem[c.elem]||THEME.elem.fire).ink;try{ctx.letterSpacing='2px'}catch(e){}ctx.fillText(L(EL[c.elem]||'el_fire'),x+22,y+112);try{ctx.letterSpacing='0px'}catch(e){}
  ctx.strokeStyle='rgba(26,23,20,.12)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+20,y+126);ctx.lineTo(x+cardW-20,y+126);ctx.stroke();
  if(!drawCharPreview(c,x+cardW/2,y+cardH-56)){ctx.save();ctx.globalAlpha=.1;ctx.fillStyle=INK;ctx.font='150px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(c.seal,x+cardW/2,y+272);ctx.restore();}
  ctx.textAlign='center';ctx.textBaseline='alphabetic';
  const KI=KITLINES[c.elem]||KITLINES.fire,kl=LANG==='es'?KI.es:KI.en;
  ctx.save();ctx.textAlign='center';ctx.font='11px '+SANSF;
  ctx.fillStyle='rgba(26,23,20,.8)';ctx.fillText(kl[0],x+cardW/2,y+cardH-38);
  ctx.fillStyle=(THEME.elem[c.elem]||THEME.elem.fire).ink;ctx.fillText(kl[1],x+cardW/2,y+cardH-20);
  ctx.restore();
  ctx.textAlign='left';
 });
 drawPanelBack();
 applyGrain();
}
let credHits=[];
function renderCredits(t){
 cv.style.cursor='pointer';
 if(!menuBgC)buildMenuBg();
 drawMenuBgS();
 ctx.save();ctx.globalAlpha=.87;ctx.fillStyle=PAPER;ctx.fillRect(0,0,W,H);ctx.restore();
 ctx.save();ctx.translate(VIS.x,VIS.y);ctx.scale(VIS.w/W,VIS.h/H);
 scrollFrame();
 ctx.fillStyle=INK;ctx.font='42px '+BRUSHF;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText('奥付',54,104);
 ctx.font='12px '+SANSF;ctx.fillStyle='rgba(26,23,20,.62)';try{ctx.letterSpacing='4px'}catch(e){}ctx.fillText(L('cr_gloss'),150,84);try{ctx.letterSpacing='0px'}catch(e){}
 ctx.font='10px '+SANSF;ctx.fillStyle='rgba(26,23,20,.5)';ctx.fillText(L('cr_back'),150,102);
 const rows=[['制作',L('cr_made'),'Michael Cebral','https://mcebral.com'],['武者',L('cr_chars'),'LuizMelo — Martial Hero 1 & 2, Hero Knight, Wizard','https://luizmelo.itch.io'],['効果',L('cr_fx'),'Foozle · Devkidd · BDragon1727','https://foozle.io'],['字',L('cr_font'),'Yuji Syuku · Zen Kaku Gothic New · SIL OFL 1.1','https://fonts.google.com']];
 credHits=[];
 let y=176;const x=W/2-330,w=660;
 const mlx=(mouse.x-VIS.x)/(VIS.w/W),mly=(mouse.y-VIS.y)/(VIS.h/H);
 for(const r of rows){
  const hov=r[3]&&mlx>x-30&&mlx<x+w&&mly>y-2&&mly<y+46;
  ctx.save();ctx.globalAlpha=hov?.85:.5;ctx.fillStyle=RED;ctx.fillRect(x-30,y-2,hov?4:3,34);ctx.restore();
  ctx.fillStyle=INK;ctx.font='26px '+BRUSHF;ctx.textAlign='left';ctx.textBaseline='middle';ctx.globalAlpha=.9;ctx.fillText(r[0],x,y+12);ctx.globalAlpha=1;
  ctx.fillStyle=INK;ctx.font='16px '+BRUSHF;ctx.textBaseline='alphabetic';ctx.fillText(r[1],x+52,y+8);
  ctx.font='11px '+SANSF;ctx.fillStyle=hov?RED:'rgba(26,23,20,.62)';ctx.fillText(r[2],x+52,y+27);
  if(r[3]){const tw=ctx.measureText(r[2]).width;ctx.fillStyle=hov?RED:'rgba(26,23,20,.42)';ctx.fillText('↗',x+52+tw+7,y+27);
   credHits.push({x:VIS.x+(x-30)*(VIS.w/W),y:VIS.y+(y-2)*(VIS.h/H),w:(w+30)*(VIS.w/W),h:46*(VIS.h/H),url:r[3]});}
  ctx.strokeStyle='rgba(26,23,20,.1)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y+44);ctx.lineTo(x+w,y+44);ctx.stroke();
  y+=56;
 }
 y+=10;
 ctx.font='10px '+SANSF;ctx.fillStyle='rgba(26,23,20,.55)';ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText(L('cr_lic'),x,y+8);
 ctx.textAlign='right';ctx.fillStyle='rgba(26,23,20,.4)';ctx.fillText('RAKUGAKI 落書き · v0.9',x+w,y+8);ctx.textAlign='left';
 ctx.restore();
 applyGrain();
}
function renderHowTo(t){
 cv.style.cursor='pointer';
 panelBg('遊び方','m_howto','ht_back','遊');
 const rules=[['描',L(coarse?'ht_cast_t':'ht_cast'),L('ht_cast_d')],['打',L('ht_strike'),L('ht_strike_d')],['木',L('ht_wood'),L('ht_wood_d')],['迅',L('ht_dash'),L('ht_dash_d')],['弾',L('ht_parry'),L('ht_parry_d')],['射',L('ht_basic'),L('ht_basic_d')],['動',L('ht_move'),L('ht_move_d')],['勝',L('ht_win'),L('ht_win_d')]];
 const cols=2,gx0=VIS.x+VIS.w*0.30,gw=VIS.w*0.66,gap=16,cw=(gw-gap)/2,gy0=sT(138),chh=110,rgap=10;
 rules.forEach((r,i)=>{const col=i%cols,row=(i/cols)|0,x=gx0+col*(cw+gap),y=gy0+row*(chh+rgap);
  const hov=mouse.x>x&&mouse.x<x+cw&&mouse.y>y&&mouse.y<y+chh;
  washField(x,y,cw,chh,i*17+3,hov?'#F6F1E4':'#F2ECDF',hov?.62:.5,hov?'rgba(179,58,43,.4)':'rgba(26,23,20,.22)',hov?1.6:1.1);
  ctx.save();sealChip(ctx,x+38,y+38,42,r[0],'#3a332b',-.05);ctx.restore();
  ctx.fillStyle=INK;ctx.font='14px '+BRUSHF;ctx.textAlign='left';ctx.textBaseline='alphabetic';const _ty=wrapText(r[1],x+72,y+26,cw-82,17,2);
  ctx.font='10.5px '+SANSF;ctx.fillStyle='rgba(26,23,20,.6)';wrapText(r[2],x+72,_ty+17,cw-82,13,2);
 });
 // demo de gesto en el rail (dibuja una espiral en bucle)
 const sp=FORMS.find(f=>f.id==='water');
 if(sp&&sp.demoPts){const cx=sL(88),cy=sT(300);
  ctx.save();ctx.globalAlpha=.5;ctx.fillStyle='rgba(26,23,20,.5)';ctx.font='10px '+SANSF;ctx.textAlign='center';try{ctx.letterSpacing='2px'}catch(e){}ctx.fillText(L('ht_draw'),cx,cy-70);try{ctx.letterSpacing='0px'}catch(e){}
  const rev=((performance.now()/1500)%1),pts=sp.demoPts,n=Math.max(2,Math.ceil(rev*pts.length));
  const sub=pts.slice(0,n).map(q=>({x:cx+q.x*.42,y:cy+q.y*.42}));
  ctx.globalAlpha=.85;drawBrush(ctx,sub,5,'rgba(26,23,20,.8)',16);
  const tip=sub[sub.length-1];ctx.globalAlpha=1;ctx.fillStyle=RED;ctx.beginPath();ctx.arc(tip.x,tip.y,3.4,0,7);ctx.fill();
  ctx.restore();}
 // tip abajo
 ctx.save();ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillStyle=RED;ctx.globalAlpha=.7;ctx.beginPath();ctx.arc(gx0+gw/2-118,sB(38)-4,2.4,0,7);ctx.fill();
 ctx.globalAlpha=.6;ctx.fillStyle=INK;ctx.font='11px '+SANSF;ctx.fillText(L('ht_tip'),gx0+gw/2,sB(36));ctx.restore();
 applyGrain();
}
// cabecera/back CLAROS: mismo lenguaje visual que las pantallas oscuras, pero tinta sobre papel (vídeos legibles)
function lightHeader(kanji,latinKey,subKey){
 ctx.save();ctx.textAlign='left';ctx.textBaseline='alphabetic';
 ctx.fillStyle=INK;ctx.font='58px '+BRUSHF;ctx.fillText(kanji,54,96);
 const kw=ctx.measureText(kanji).width;
 const rg=ctx.createLinearGradient(56,0,206,0);rg.addColorStop(0,'#c89c56');rg.addColorStop(1,'rgba(200,156,86,0)');
 ctx.fillStyle=rg;ctx.fillRect(56,108,150,2);
 ctx.fillStyle='#9a7b3e';ctx.font='17px '+SANSF;try{ctx.letterSpacing='6px'}catch(e){}ctx.fillText(L(latinKey),64+kw,78);try{ctx.letterSpacing='0px'}catch(e){}
 if(subKey){ctx.fillStyle='rgba(26,23,20,.5)';ctx.font='300 12px '+SANSF;try{ctx.letterSpacing='2px'}catch(e){}ctx.fillText(L(subKey),66+kw,98);try{ctx.letterSpacing='0px'}catch(e){}}
 ctx.restore();
}
function lightBack(){
 const bw=118,bh=42,bx=W-bw-38,by=30;panelBack={x:VIS.x+bx*(VIS.w/W),y:VIS.y+by*(VIS.h/H),w:bw*(VIS.w/W),h:bh*(VIS.h/H)};
 const mx=(mouse.x-VIS.x)/(VIS.w/W),my=(mouse.y-VIS.y)/(VIS.h/H);
 const hov=mx>bx&&mx<bx+bw&&my>by&&my<by+bh;
 ctx.save();
 ctx.fillStyle=hov?'rgba(200,156,86,.16)':'rgba(255,250,238,.5)';pillPath(bx,by,bw,bh,bh/2);ctx.fill();
 ctx.strokeStyle=hov?'#b98f43':'rgba(160,128,70,.55)';ctx.lineWidth=1.4;pillPath(bx,by,bw,bh,bh/2);ctx.stroke();
 ctx.fillStyle='#7a5f2e';ctx.font='21px '+BRUSHF;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText('戻',bx+18,by+bh/2+1);
 ctx.font='13px '+SANSF;try{ctx.letterSpacing='3px'}catch(e){}ctx.fillText(L('back'),bx+48,by+bh/2+1);try{ctx.letterSpacing='0px'}catch(e){}
 ctx.restore();if(hov)cv.style.cursor='pointer';
}
function renderForms(t){
 cv.style.cursor='pointer';
 // fondo tinta nocturna (mismo shell que selección/ajustes)
 darkBg('型',performance.now());
 ctx.save();ctx.translate(VIS.x,VIS.y);ctx.scale(VIS.w/W,VIS.h/H);
 darkHeader('型','six_forms',coarse?'forms_hint_t':'forms_hint');
 darkBack();
 const gx0=74,gy0=182,gw=W-148,gh=H-244,gap=26,cols=3,rows=2;
 const cw=(gw-gap*(cols-1))/cols,ch=(gh-gap*(rows-1))/rows;
 let hov=-1;
 if(!SET.reduceMotion){for(let i=0;i<FORMS.length;i++){const col=i%cols,row=(i/cols)|0,x=gx0+col*(cw+gap),y=gy0+row*(ch+gap);if(mouse.x>=x&&mouse.x<=x+cw&&mouse.y>=y&&mouse.y<=y+ch){hov=i;break;}}}
 if(hov!==formHover){if(formHover>=0&&FORMS[formHover])stopForm(FORMS[formHover].id);if(hov>=0&&FORMS[hov])playForm(FORMS[hov].id);formHover=hov;}
 FORMS.forEach((s,i)=>{
  const col=i%cols,row=(i/cols)|0,x=gx0+col*(cw+gap),y=gy0+row*(ch+gap),on=hov===i;
  // carta oscura translúcida
  ctx.save();ctx.fillStyle=on?'rgba(240,232,212,.07)':'rgba(240,232,212,.035)';roundRectP(x,y,cw,ch,6);ctx.fill();
  ctx.strokeStyle=on?'rgba(216,178,110,.75)':'rgba(236,226,204,.14)';ctx.lineWidth=on?1.6:1;roundRectP(x,y,cw,ch,6);ctx.stroke();ctx.restore();
  // trazo de acento superior (oro) que se extiende al hover
  ctx.save();const aw=(cw-24)*(on?1:.34);const ag=ctx.createLinearGradient(x+12,0,x+12+aw,0);ag.addColorStop(0,'#d8b26e');ag.addColorStop(1,'rgba(216,178,110,0)');ctx.fillStyle=ag;ctx.globalAlpha=on?.95:.55;ctx.fillRect(x+12,y+2,aw,3);ctx.restore();
  ctx.save();ctx.globalAlpha=.7;ctx.fillStyle='#c89c56';ctx.beginPath();ctx.arc(x+cw-16,y+16,2.6,0,7);ctx.fill();ctx.restore();
  // tinta real: video/still INVERTIDO (tinta negra→clara) + 'lighten' para lucir sobre la carta oscura
  const animSize=Math.min(cw-54,ch-92),dx=x+cw/2-animSize/2,dy=y+16;
  let media=null;
  if(i===hov&&vReady(formVid[s.id]))media=formVid[s.id];
  else if(imReady(formStill[s.id]))media=formStill[s.id];
  if(media){ctx.save();ctx.beginPath();ctx.rect(x+1,y+1,cw-2,ch-2);ctx.clip();try{ctx.filter='invert(1)';}catch(e){}ctx.globalCompositeOperation='lighten';ctx.globalAlpha=.94;ctx.drawImage(media,dx,dy,animSize,animSize);ctx.restore();}
  // sello del kanji (oro sobre oscuro)
  const sq=34,sx=x+18,sy=y+20;
  ctx.save();ctx.fillStyle='rgba(216,178,110,.14)';roundRectP(sx,sy,sq,sq,6);ctx.fill();ctx.strokeStyle='rgba(216,178,110,.5)';ctx.lineWidth=1;roundRectP(sx,sy,sq,sq,6);ctx.stroke();
  ctx.fillStyle='#d8b26e';ctx.font='21px '+BRUSHF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s.kanji,sx+sq/2,sy+sq/2+1);ctx.restore();
  // caption
  const capY=y+ch-42;const SV=SPELLVAR[s.id];
  ctx.fillStyle=NAVY_HI;ctx.font='16px '+BRUSHF;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText(SV?L('gname_'+s.id):L('name_'+s.id),x+16,capY);
  if(SV){const vks=['fire','water','wind','earth'].map(e2=>SV[e2].k).join(' ');
   ctx.font='10px '+SANSF;ctx.fillStyle=NAVY_MUTE;ctx.fillText(L('gest_'+s.gesture)+' · '+L('gdesc_per'),x+16,capY+18);
   ctx.save();ctx.textAlign='right';ctx.font='15px '+BRUSHF;ctx.fillStyle='rgba(216,178,110,.85)';ctx.fillText(vks,x+cw-16,capY+18);ctx.restore();}
  else{ctx.font='10px '+SANSF;ctx.fillStyle=NAVY_MUTE;ctx.fillText(L('gest_'+s.gesture)+' · '+L('desc_'+s.id),x+16,capY+18);}
  ctx.textAlign='right';ctx.font='13px '+SANSF;ctx.fillStyle='#e0876b';ctx.fillText('墨 '+s.cost,x+cw-16,capY);ctx.textAlign='left';
 });
 ctx.restore();
}
// arrancar audio+musica en el PRIMER gesto en cualquier parte de la pagina (lo antes posible;
// el navegador bloquea el sonido con volumen antes de la primera interaccion, es inevitable).
['pointerdown','keydown','touchstart','mousedown'].forEach(ev=>addEventListener(ev,function(){audio();startMusic();},{capture:true}));
// ================= pantallas DOM · 選択 / 遊び方 / 調整 (tema tinta nocturna) =================
Object.assign(TR,{
 ui_back:{es:'ATRÁS',en:'BACK'},
 el_fire:{es:'FUEGO',en:'FIRE'},el_water:{es:'AGUA',en:'WATER'},el_wind:{es:'VIENTO',en:'WIND'},el_earth:{es:'TIERRA',en:'EARTH'},
 k_brush:{es:'PINCEL',en:'BRUSH'},k_spiral:{es:'ESPIRAL',en:'SPIRAL'},
 kit_fire_b:{es:'brasas · dash incendiario',en:'embers · igniting dash'},kit_fire_s:{es:'→ suelo ardiente',en:'→ burning ground'},
 kit_water_b:{es:'niebla · dash purificador',en:'mist · cleansing dash'},kit_water_s:{es:'→ señuelo',en:'→ decoy clone'},
 kit_wind_b:{es:'tablones · doble salto',en:'planks · double jump'},kit_wind_s:{es:'→ tornado',en:'→ tornado'},
 kit_earth_b:{es:'piedra · dash acorazado',en:'stone · armored dash'},kit_earth_s:{es:'→ terremoto',en:'→ earthquake'},
 sel_foot:{es:'CUATRO MAESTROS DE LA TINTA',en:'FOUR INK MASTERS'},
 cat_atk:{es:'ATAQUE',en:'ATTACK'},cat_field:{es:'TERRENO',en:'FIELD'},cat_move:{es:'MOVIMIENTO',en:'MOVEMENT'},cat_def:{es:'DEFENSA',en:'DEFENSE'},cat_win:{es:'VICTORIA',en:'VICTORY'},
 ht_sub:{es:'los preceptos del duelo',en:'the precepts of the duel'},
 kc_hold:{es:'MANTÉN + ARRASTRA',en:'HOLD + DRAG'},kc_down:{es:'= hacia abajo',en:'= downward'},
 kc_x2:{es:'×2 o',en:'×2 or'},kc_onhit:{es:'al recibir el golpe',en:'on incoming hit'},
 kc_sd:{es:'TIEMPO → MUERTE SÚBITA',en:'TIME-OUT → SUDDEN DEATH'},
 set_foot:{es:'volver al menú',en:'back to menu'},
 sp_general:{es:'GENERAL',en:'GENERAL'},sp_combat:{es:'COMBATE',en:'COMBAT'},sp_motion:{es:'MOVIMIENTO',en:'MOTION'},sp_sound:{es:'SONIDO',en:'SOUND'},sp_brush:{es:'PINCEL',en:'BRUSH'},sp_display:{es:'PANTALLA',en:'DISPLAY'},
 pad_joystick:{es:'movimiento',en:'movement'},kc_drag:{es:'MANTÉN Y ARRASTRA',en:'HOLD AND DRAG'},kc_switch:{es:'TOCA PARA CAMBIAR',en:'TAP TO SWITCH'},
 kc_joy_lr:{es:'JOYSTICK ↔',en:'JOYSTICK ↔'},kc_joy_up:{es:'JOYSTICK ↑',en:'JOYSTICK ↑'},kc_pad_dash:{es:'BOTÓN 迅',en:'迅 BUTTON'},kc_pad_strike:{es:'BOTÓN 打',en:'打 BUTTON'},
 kc_screen_draw:{es:'DIBUJA EN PANTALLA',en:'DRAW ON SCREEN'},kc_brush_draw:{es:'MODO TÉCNICA + DIBUJA',en:'TECHNIQUE MODE + DRAW'},kc_pad_parry_key:{es:'BOTÓN 弾',en:'弾 BUTTON'},
 tut_move_t:{es:'Inclina el joystick a ambos lados',en:'Tilt the joystick both ways'},tut_jump_t:{es:'Inclina el joystick hacia arriba',en:'Tilt the joystick upward'},
 tut_dash_t:{es:'Toca 迅 para esquivar',en:'Tap 迅 to dash'},tut_strike_t:{es:'Acércate y toca 打',en:'Approach and tap 打'},
 tut_tech_t:{es:'Cambia a técnica y dibuja',en:'Switch to technique mode and draw'},tut_parry_t:{es:'Toca 弾 para defender',en:'Tap 弾 to guard'},
 tut_exit_t:{es:'Pulsa SALIR dos veces para abandonar',en:'Tap EXIT twice to leave'},tut_done_action_t:{es:'TOCA PARA EMPEZAR UN DUELO',en:'TAP TO START A DUEL'},
 g_draw_t:{es:'Modo tinta: dibuja un hechizo',en:'Ink mode: draw a spell'},g_tech_t:{es:'Cambia de modo y dibuja una técnica',en:'Switch mode and draw a technique'}
});
const UI_AC={fire:'224,118,95',water:'130,174,222',wind:'126,201,169',earth:'216,172,92',victory:'226,92,74',gold:'216,178,110'};
const UI_SEALCOL={fire:'#eb9a82',water:'#a4c4e8',wind:'#9ed8bd',earth:'#e4c184',victory:'#ef9683'};
const UI_CARD={fire:{km:'火',jp:'炎の型',h:292},water:{km:'水',jp:'水の型',h:278},wind:{km:'風',jp:'風の型',h:284},earth:{km:'土',jp:'土の型',h:276}};
const UI_HOW=[
 {k:'描',ac:'fire',cat:'攻 '+'cat_atk',t:'ht_cast',d:'ht_cast_d',in:'ms-r|kc:kc_hold'},
 {k:'打',ac:'fire',cat:'攻 cat_atk',t:'ht_strike',d:'ht_strike_d',in:'ms-l|+|kc:S|p:kc_down'},
 {k:'木',ac:'earth',cat:'地 cat_field',t:'ht_wood',d:'ht_wood_d',in:'ms-l|kc:kc_hold'},
 {k:'動',ac:'wind',cat:'動 cat_move',t:'ht_moveall',d:'ht_moveall_d',in:'kc:A/D|kc:SPACE|kc:SHIFT'},
 
 {k:'弾',ac:'water',cat:'防 cat_def',t:'ht_parry',d:'ht_parry_d',in:'kcw:E|p:kc_onhit'},
 {k:'勝',ac:'victory',cat:'勝 cat_win',t:'ht_win',d:'ht_win_d',in:'red:kc_sd'}
];
const UI_PANELS=[
 [{seal:'言',title:'sp_general',jp:'一般',keys:['lang']},
  {seal:'闘',title:'sp_combat',jp:'戦',keys:['aiDiff','arena']}],
 [{seal:'画',title:'sp_display',jp:'表示',keys:['highContrast','cbMode']},
  {seal:'筆',title:'sp_brush',jp:'筆',keys:['tolerance']}],
 [{seal:'音',title:'sp_sound',jp:'音',keys:['volume']},
  {seal:'動',title:'sp_motion',jp:'動',keys:['reduceFlashes','reduceMotion','shake']}]
];
function uiBody(html){return '<div class="body">'+html+'</div>';}
function uiEsc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function uiRow(k){return SETROWS.find(r=>r.key===k);}
function uiChoiceLabel(r){
 const c=r.choices.find(cc=>cc[0]===SET[r.key]||(typeof cc[0]==='number'&&typeof SET[r.key]==='number'&&Math.abs(cc[0]-SET[r.key])<0.01));
 if(!c)return String(SET[r.key]);
 return TR[c[1]]?L(c[1]):c[1];
}
function uiShell(kanji,ruleW,etKey,subHtml,wmStyle,wmChar){
 return '<div class="glow"></div><div class="noise"></div>'+
  '<div class="wm" style="'+wmStyle+'">'+wmChar+'</div><div class="dust"></div>'+
  '<div class="vtxt">墨の決闘 — 夜の巻</div>'+
  '<div class="hdr"><div><div class="jt">'+kanji+'</div><div class="jrule" style="width:'+ruleW+'px"></div></div>'+
  '<div class="hsub"><div class="et">'+uiEsc(L(etKey))+'</div><div class="sub">'+subHtml+'</div></div></div>'+
  '<button class="back" data-back><span class="k">戻</span><span class="t">'+uiEsc(L('ui_back'))+'</span></button>';
}
function uiBuildSelect(){
 let cards='';
 ROSTER.forEach((c,i)=>{const d=UI_CARD[c.elem];
  cards+='<button class="acard fcard" type="button" data-idx="'+i+'" style="--ac:'+UI_AC[c.elem]+'">'+
   '<div class="aline"></div><div class="akm">'+d.km+'</div><div class="ahalo"></div>'+
   '<div class="fhead"><div class="aseal"><span style="color:'+UI_SEALCOL[c.elem]+'">'+c.seal+'</span></div>'+
    '<div><div class="aname fname">'+c.kanji+'</div><div class="flat">'+c.name+'</div></div></div>'+
   '<div class="felem">'+uiEsc(L('el_'+c.elem))+' · '+d.jp+'</div>'+
   '<div class="fart aspr"><div class="amotes"><span></span><span></span><span></span></div>'+
    '<img src="art/sprites/'+c.elem+'.png" alt="'+c.name+'" style="height:'+d.h+'px"></div>'+
   '<div class="fbadges"><span class="fbadge you"><b>決</b>'+uiEsc(L('net_you'))+'</span>'+
    '<span class="fbadge rival"><b>敵</b>'+uiEsc(L('net_rival'))+'</span></div>'+
   '<div class="fmoves">'+
    '<div class="frow"><span class="flab">'+uiEsc(L('k_brush'))+'</span><span class="fval">'+uiEsc(L('kit_'+c.elem+'_b'))+'</span></div>'+
    '<div class="frow"><span class="flab">'+uiEsc(L('k_spiral'))+'</span><span class="fval hi">'+uiEsc(L('kit_'+c.elem+'_s'))+'</span></div>'+
   '</div></button>';
 });
 const sub=selMode==='practice'?uiEsc(L(coarse?'sel_practice_t':'sel_practice')):uiEsc(L(coarse?'sel_hint_t':'sel_hint'));
 const arList=[{id:'random',km:'乱',jp:'随機',th:''},{id:'valley',km:'谷',jp:'谷',th:'art/arena-valley.jpg'},{id:'bamboo',km:'竹',jp:'竹',th:'art/arena-bamboo.jpg'},{id:'volcano',km:'火',jp:'火',th:'art/arena-volcano.jpg'},{id:'sky',km:'天',jp:'天',th:'art/arena-sky.jpg'}];
 const arena='<div class="arenaCol"><div class="acTitle">選 · '+uiEsc(L('sel_stage'))+'</div><div class="arenaStrip">'+arList.map(function(A){
  const sel=((SET.arena||'random')===A.id)?' sel':'';
  const bg=A.th?('background-image:url('+A.th+')'):('background:linear-gradient(135deg,rgba(70,80,102,.7),rgba(28,32,42,.7))');
  const full=uiEsc(L('ar_'+A.id)),visible=uiEsc(L((coarse?'ar_short_':'ar_')+A.id));
  return '<button class="arenaRow'+sel+'" type="button" data-arena="'+A.id+'" aria-label="'+full+'"><span class="arThumb" style="'+bg+'">'+(A.th?'':A.km)+'</span><span class="arTxt"><b>'+visible+'</b><i>'+A.jp+' の 巻</i></span></button>';
 }).join('')+'</div></div>';
 return uiShell('選択',224,'sel_gloss',sub,'left:-40px;bottom:-140px;font-size:680px','墨')+
  uiBody('<div class="fcards">'+cards+'</div>'+arena+
  '<div class="foot" style="letter-spacing:.3em;color:#6f684f"><span class="rule-lr"></span>'+
  '<span style="color:#a89466">四人の墨師 · '+uiEsc(L('sel_foot'))+'</span><span class="rule-lr"></span></div>');
}
function uiChips(spec){
 return spec.split('|').map(function(p){
  if(p==='ms-r')return '<span class="ms"><i></i><b class="r"></b></span>';
  if(p==='ms-l')return '<span class="ms"><i></i><b class="l"></b></span>';
  if(p==='+')return '<span class="plus">+</span>';
  if(p.indexOf('joy:')===0){const d=p.slice(4),g=d==='lr'?'↔':(d==='up'?'↑':'↓');return '<span class="joykey joy-'+d+'" aria-hidden="true"><b>'+g+'</b><i></i></span>';}
  if(p.indexOf('pad:')===0)return '<span class="padkey" aria-hidden="true">'+uiEsc(p.slice(4))+'</span>';
  const v=p.slice(p.indexOf(':')+1),txt=TR[v]?L(v):v;
  if(p.indexOf('kcw:')===0)return '<span class="kc" style="padding:4px 13px">'+uiEsc(txt)+'</span>';
  if(p.indexOf('kc:')===0)return '<span class="kc">'+uiEsc(txt)+'</span>';
  if(p.indexOf('red:')===0)return '<span class="kc red">'+uiEsc(txt)+'</span>';
  return '<span class="plus">'+uiEsc(txt)+'</span>';
 }).join('');
}
function uiBuildHowTo(){
 // The guide mirrors the actual input layer instead of showing desktop shortcuts on touch devices.
 const ctrls=coarse?
  [{c:'joy:lr',t:'g_move'},{c:'joy:up',t:'g_jump'},{c:'joy:down',t:'g_drop'},{c:'pad:迅',t:'g_dash'},
   {c:'pad:打',t:'g_strike'},{c:'pad:弾',t:'g_parry'},{c:'pad:墨|kc:kc_drag',t:'g_draw_t'},{c:'pad:墨|kc:kc_switch',t:'g_tech_t'}]:
  [{c:'ms-l',t:'g_strike'},{c:'ms-l|kc:kc_hold',t:'g_tech'},{c:'ms-r|kc:kc_hold',t:'g_draw'},{c:'kc:A/D',t:'g_move'},{c:'kc:SPACE',t:'g_jump'},{c:'kc:kc_dbl',t:'g_dash'},{c:'kc:S',t:'g_drop'},{c:'kcw:E',t:'g_parry'}];
 const ctrlHtml=ctrls.map(function(c){return '<div class="gc-row">'+uiChips(c.c)+'<span class="gc-t">'+uiEsc(L(c.t))+'</span></div>';}).join('');
 // --- pasos: dibujar = conjurar ---
 const stepKeys=coarse?['ht_cast_t','g_step2','g_step3']:['g_step1','g_step2','g_step3'];
 const stepsHtml=stepKeys.map(function(k,i){return '<div class="gstep"><b>'+(i+1)+'</b><span>'+uiEsc(L(k))+'</span></div>';}).join('');
 // --- galeria de gestos (los seis trazos) con la animacion de tinta ---
 const shapeK={line:'g_sh_line',zigzag:'g_sh_zig',spiral:'g_sh_spi',vertical:'g_sh_ver',triangle:'g_sh_tri',circle:'g_sh_cir'};
 const acForm={wind:'wind',fire:'fire',water:'water',bolt:'water',pillar:'earth',shield:'wind'};
 const gestHtml=FORMS.map(function(s){return '<div class="gest-card" style="--ac:'+UI_AC[acForm[s.id]]+'">'+
   '<div class="gest-med"><video src="art/form-'+s.id+'.mp4" muted playsinline preload="metadata" poster="art/form-'+s.id+'.png"></video></div>'+
   '<div class="gest-info"><div class="gest-top"><span class="gest-k">'+s.kanji+'</span><span class="gest-cost">'+s.cost+'<i>墨</i></span></div>'+
    '<div class="gest-name">'+uiEsc(L('nm_'+s.id))+'</div>'+
    '<div class="gest-eff">'+uiEsc(L(shapeK[s.gesture]))+' · '+uiEsc(L('ef_'+s.id))+'</div></div></div>';
 }).join('');
 // --- los cuatro maestros ---
 const masterHtml=ROSTER.map(function(c){return '<div class="mtile" style="--ac:'+UI_AC[c.elem]+'">'+
   '<div class="msl" style="color:'+UI_SEALCOL[c.elem]+'">'+c.seal+'</div>'+
   '<div><div class="mnm">'+c.kanji+' · '+c.name+'</div><div class="mtr">'+uiEsc(L('tr_'+c.elem))+'</div></div></div>';
 }).join('');
 return uiShell('遊び方',300,'m_howto',uiEsc(L('ht_sub')),'right:-70px;top:-90px;font-size:700px','遊')+
  uiBody('<div class="guide">'+
   '<div class="gcol gcol-l">'+
     '<div class="gobj"><span class="gobjk">目</span><div><b>'+uiEsc(L('g_obj_t'))+'</b><span>'+uiEsc(L('g_obj_d'))+'</span></div></div>'+
     '<div><div class="gsh">操作 · '+uiEsc(L('g_controls'))+'</div><div class="gctrl">'+ctrlHtml+'</div></div>'+
     '<div><div class="gsh">呪 · '+uiEsc(L('g_casth'))+'</div><div class="gsteps">'+stepsHtml+'</div></div>'+
   '</div>'+
   '<div class="gcol gcol-r">'+
     '<div class="gsh">型 · '+uiEsc(L('g_gestures'))+'</div><div class="gest-grid">'+gestHtml+'</div>'+
     '<div class="gsh gsh2">四人 · '+uiEsc(L('g_masters'))+'</div><div class="master-row">'+masterHtml+'</div>'+
   '</div>'+
  '</div>');
}
function uiCtrl(r){
 if(r.type==='toggle')return '<div class="tgwrap"><span class="tg"><i></i></span><span class="tglab">OFF</span></div>';
 if(r.type==='level')return '<div class="sldwrap"><div class="sld" data-slider="'+r.key+'"><div class="tr"></div><div class="fl"></div><div class="kn"></div></div><span class="sldval">50%</span></div>';
 return '<div class="stp" data-stepper="'+r.key+'"><button type="button" data-dir="-1">‹</button><span class="val"></span><button type="button" data-dir="1">›</button></div>';
}
function uiBuildSettings(){
 const cols=UI_PANELS.map(function(col){
  return '<div class="scol">'+col.map(function(p){
   const rows=p.keys.map(function(k){const r=uiRow(k);if(!r)return '';
    return '<div class="srow" data-key="'+k+'" tabindex="0"><div><div class="sname">'+uiEsc(L(r.labelK))+'</div>'+
     '<div class="sdesc">'+uiEsc(L(r.hintK))+'</div></div>'+uiCtrl(r)+'</div>';}).join('');
   return '<div class="acard still spanel" style="--ac:'+UI_AC.gold+'"><div class="aline"></div><div class="akm">'+p.seal+'</div>'+
    '<div class="sphead"><div class="aseal"><span>'+p.seal+'</span></div><span class="sptitle">'+uiEsc(L(p.title))+' · '+p.jp+'</span></div>'+
    rows+'</div>';
  }).join('')+'</div>';
 }).join('');
 return uiShell('調整',224,'set_gloss',uiEsc(L('set_hint')),'right:-70px;top:-90px;font-size:700px','調')+
  uiBody('<div class="scols">'+cols+'</div>'+
  '<div class="foot"><span class="kbadge">ESC</span><span style="font-family:var(--jp)">戻</span> '+uiEsc(L('set_foot'))+'</div>');
}
function uiRefreshSettings(){
 const root=document.getElementById('scr-settings');if(!root)return;
 root.querySelectorAll('.srow').forEach(function(row){
  const r=uiRow(row.dataset.key);if(!r)return;
  if(r.type==='toggle'){const on=!!SET[r.key],w=row.querySelector('.tgwrap');w.classList.toggle('on',on);row.querySelector('.tglab').textContent=on?'ON':'OFF';}
  else if(r.type==='level'){const v=clamp(SET[r.key],0,1)*100;row.querySelector('.fl').style.width=v+'%';row.querySelector('.kn').style.left=v+'%';row.querySelector('.sldval').textContent=Math.round(v)+'%';}
  else row.querySelector('.val').textContent=uiChoiceLabel(r);
 });
 document.getElementById('ui').classList.toggle('rm',!!SET.reduceMotion);
}
function uiSetCycle(r,dir){
 if(r.type==='toggle')SET[r.key]=!SET[r.key];
 else if(r.type==='choice'){const i=r.choices.findIndex(c=>c[0]===SET[r.key]||(typeof c[0]==='number'&&typeof SET[r.key]==='number'&&Math.abs(c[0]-SET[r.key])<0.01));
  SET[r.key]=r.choices[(((i<0?0:i)+dir)%r.choices.length+r.choices.length)%r.choices.length][0];}
 else return;
 saveSet();playTone(520,720,.06,.04);
 if(r.key==='lang'){uiBuild();}else uiRefreshSettings();
 announce(L(r.labelK));
}
function uiBuildCredits(){
 const rows=[
  {seal:'制',role:L('cr_made'),name:'Michael Cebral',url:'https://mcebral.com'},
  {seal:'武',role:L('cr_chars'),name:'LuizMelo — Martial Hero 1 & 2, Hero Knight, Wizard',url:'https://luizmelo.itch.io'},
  {seal:'効',role:L('cr_fx'),name:'Foozle · Devkidd · BDragon1727',url:'https://foozle.io'},
  {seal:'字',role:L('cr_font'),name:'Yuji Syuku · Zen Kaku Gothic New · SIL OFL 1.1',url:'https://fonts.google.com'}
 ];
 const rowsHtml=rows.map(function(r){
  const tag=r.url?'a':'div',attr=r.url?(' href="'+r.url+'" target="_blank" rel="noopener"'):'';
  return '<'+tag+' class="cr-row'+(r.url?' link':'')+'"'+attr+'>'+
    '<span class="cr-seal">'+r.seal+'</span>'+
    '<div class="cr-txt"><div class="cr-role">'+uiEsc(r.role)+'</div><div class="cr-name">'+uiEsc(r.name)+'</div></div>'+
    (r.url?'<span class="cr-arrow">↗</span>':'')+
   '</'+tag+'>';
 }).join('');
 return uiShell('奥付',196,'cr_gloss',uiEsc(L('cr_sub')),'right:-70px;top:-90px;font-size:680px','奥')+
  uiBody('<div class="credits"><div class="cr-card">'+rowsHtml+'</div>'+
  '<div class="cr-thanks">'+uiEsc(L('cr_thanks'))+'</div></div>');
}
// Menu propio para tactil en vertical: el menu del lienzo esta compuesto en 1280x720
// y en vertical solo se veria una franja. Aqui es una lista grande y tocable.
const MN_ITEMS=[
 {k:'戦',t:'m_duel',d:'mn_duel_d'},
 {k:'網',t:'m_online',d:'mn_online_d'},
 {k:'稽',t:'m_practice',d:'mn_practice_d'},
 {k:'遊',t:'m_howto',d:'mn_howto_d'},
 {k:'調',t:'m_settings',d:'mn_settings_d'}];
function uiBuildMenu(){
 const rows=MN_ITEMS.map(function(it,i){
  return '<button class="mn-item" type="button" data-menu="'+i+'">'+
   '<span class="mk">'+it.k+'</span>'+
   '<span class="mt"><b>'+uiEsc(L(it.t)).toUpperCase()+'</b><i>'+uiEsc(L(it.d))+'</i></span>'+
   '<span class="marrow">›</span></button>';
 }).join('');
 return '<video class="mn-bgvid" src="art/bg-loop.mp4" muted playsinline loop preload="metadata"></video>'+
  '<div class="mn-veil"></div><div class="noise"></div>'+
  '<div class="mn-wrap">'+
   '<div class="mn-top"><div class="mn-k">落書き</div><div class="mn-lat">RAKUGAKI</div>'+
    '<div class="mn-rule"></div><div class="mn-sub">'+uiEsc(L('mn_tagline'))+'</div></div>'+
   '<div class="mn-list">'+rows+'</div>'+
   '<div class="mn-foot"><button type="button" data-menu="credits">奥付 · '+uiEsc(L('cr_gloss'))+'</button>'+
    '<a href="https://mcebral.com" target="_blank" rel="noopener">mcebral.com ↗</a></div>'+
  '</div>';
}
function uiBuildLobby(){
 return uiShell('網',210,'net_title',uiEsc(L('net_share')),'right:-70px;top:-90px;font-size:700px','網')+
  uiBody('<div class="lobby"><div class="lb-card">'+
    '<div class="lb-namewrap"><span class="lb-lab">'+uiEsc(L('net_your_name'))+'</span>'+
      '<input id="lb-name-in" class="lb-input" maxlength="16" autocomplete="off" spellcheck="false" placeholder="'+uiEsc(L('net_anon'))+'"></div>'+
    '<div class="lb-slots">'+
      '<div class="lb-slot on"><div class="lb-role" id="lb-you-role"></div><div class="lb-av">墨</div><div class="lb-nm" id="lb-you-name"></div></div>'+
      '<div class="lb-vs">対</div>'+
      '<div class="lb-slot wait" id="lb-opp"></div>'+
    '</div>'+
    '<div class="lb-room" id="lb-room"></div>'+
    '<div class="lb-action" id="lb-action"></div>'+
  '</div></div>');
}
function uiEnterLobby(){
 var lb=document.getElementById('scr-lobby');if(!lb)return;
 var nameIn=lb.querySelector('#lb-name-in');if(nameIn)nameIn.value=NET.myName;
 var yr=lb.querySelector('#lb-you-role');if(yr)yr.textContent=NET.mode==='host'?L('net_role_host'):L('net_role_guest');
 var yn=lb.querySelector('#lb-you-name');if(yn)yn.textContent=NET.myName||L('net_anon');
 var room=lb.querySelector('#lb-room');
 if(room){
  if(NET.mode==='host')room.innerHTML='<div class="lb-link">'+uiEsc(NET.link||'')+'</div><button class="lb-btn ghost" data-lb-copy><i>写</i>'+uiEsc(L('net_copy'))+'</button>';
  else room.innerHTML='<div class="lb-roomcode">'+uiEsc(L('net_room'))+' \u00b7 '+uiEsc((NET.room||'').toUpperCase())+'</div>';
  var via=lb.querySelector('#lb-via');
  if(!via&&room){via=document.createElement('div');via.id='lb-via';
   via.style.cssText='font-family:var(--sans);font-size:11px;letter-spacing:.06em;color:#6f684f';room.appendChild(via);}
 }
 uiRefreshLobby();
}
function uiRefreshLobby(){
 var lb=document.getElementById('scr-lobby');if(!lb)return;
 var via=lb.querySelector('#lb-via');
 if(via)via.textContent=NET.relay?('via '+String(NET.relay).replace('wss://','').replace('/room/','')):'';
 var yn=lb.querySelector('#lb-you-name');if(yn)yn.textContent=NET.myName||L('net_anon');
 var opp=lb.querySelector('#lb-opp');
 if(opp){
  if(NET.peerHere){opp.className='lb-slot on';opp.innerHTML='<div class="lb-role ok">'+uiEsc(L('net_rival'))+' \u2713</div><div class="lb-av">剣</div><div class="lb-nm">'+uiEsc(NET.peerName||L('net_anon'))+'</div>';}
  else{opp.className='lb-slot wait';
   const waiting=(NET.mode==='guest'&&NET.noHost)?L('net_empty'):L('net_waiting_join');
   opp.innerHTML='<div class="lb-role">'+uiEsc(L('net_rival'))+'</div><div class="lb-av dim">'+
    (NET.noHost?'<span style="font-family:var(--jp);font-size:26px;color:#8f8873">空</span>':'<span class="lb-dots"><i></i><i></i><i></i></span>')+
    '</div><div class="lb-nm dim">'+uiEsc(waiting)+'</div>';}
 }
 var act=lb.querySelector('#lb-action');
 if(act){
  if(NET.mode==='host')act.innerHTML='<button class="lb-btn start'+(NET.peerHere?'':' off')+'" data-lb-start'+(NET.peerHere?'':' disabled')+'><i>始</i>'+uiEsc(L('net_start'))+'</button>'+(NET.peerHere?'':'<div class="lb-hint">'+uiEsc(L('net_waiting_join'))+'</div>');
  else if(NET.noHost&&!NET.peerHere)
   act.innerHTML='<div class="lb-hint" style="color:#e0a03a">'+uiEsc(L('net_empty'))+'</div>'+
     '<div class="lb-hint">'+uiEsc(L('net_empty_h'))+'</div>'+
     '<button class="lb-btn" data-lb-retry><i>再</i>'+uiEsc(L('net_retry'))+'</button>';
  else act.innerHTML='<div class="lb-waithost">'+(NET.peerHere?uiEsc(L('net_wait_host')):uiEsc(L('net_joining')))+'</div>';
 }
}
function uiWireLobby(){
 var lb=document.getElementById('scr-lobby');if(!lb)return;
 var nameIn=lb.querySelector('#lb-name-in');
 if(nameIn){nameIn.value=NET.myName;
  nameIn.addEventListener('input',function(){NET.myName=nameIn.value.slice(0,16);try{localStorage.setItem('rakugaki_name',NET.myName)}catch(_){}
   var y=lb.querySelector('#lb-you-name');if(y)y.textContent=NET.myName||L('net_anon');
   if(netActive())netSend({t:'name',name:NET.myName});});}
 if(!lb.__wired){lb.__wired=true;
  lb.addEventListener('click',function(e){
   if(e.target.closest('[data-lb-copy]'))copyLink();
   else if(e.target.closest('[data-lb-start]'))netHostBegin();
   else if(e.target.closest('[data-lb-retry]'))netRetry();});}
}
var uiCur=null,uiPick=false; // var: fit() puede llamar a uiFit antes de esta linea
function uiBack(){uiPick=false;netLeave();inkWipe('wash',function(){scene='menu';skipIntro();});}
function uiBuild(){
 document.getElementById('scr-menu').innerHTML=uiBuildMenu();
 document.getElementById('scr-select').innerHTML=uiBuildSelect();
 document.getElementById('scr-howto').innerHTML=uiBuildHowTo();
 document.getElementById('scr-settings').innerHTML=uiBuildSettings();
 document.getElementById('scr-lobby').innerHTML=uiBuildLobby();
 document.getElementById('scr-credits').innerHTML=uiBuildCredits();
 uiRefreshSettings();
 uiWireLobby();
 const root=document.getElementById('ui');
 if(!root.__audioWired){root.__audioWired=true;
  root.addEventListener('pointerdown',function(){try{audio();startMusic();}catch(_){ }},{passive:true});}
 // galeria de gestos: la tinta se dibuja al pasar el raton (o en bucle en tactil)
 root.querySelectorAll('.gest-card').forEach(function(card){const v=card.querySelector('video');if(!v)return;
  if(coarse){v.loop=true;v.play&&v.play().catch(function(){});}
  else{card.addEventListener('mouseenter',function(){try{v.currentTime=0;v.play()}catch(_){}});card.addEventListener('mouseleave',function(){try{v.pause();if(v.duration)v.currentTime=v.duration}catch(_){}});}
 });
 // el foco de una tarjeta puede provocar scrollIntoView del contenedor y descuadrar la pantalla
 root.addEventListener('scroll',function(){root.scrollTop=0;root.scrollLeft=0;});
 root.querySelectorAll('[data-back]').forEach(function(b){b.addEventListener('click',uiBack);});
 root.querySelectorAll('[data-menu]').forEach(function(b){
  b.addEventListener('click',function(){audio();startMusic();
   const v=b.dataset.menu;
   if(v==='credits'){inkWipe('wash',function(){scene='credits';});return}
   playTone(560,760,.07,.05);menuActivate(+v);});
 });
 root.querySelectorAll('[data-arena]').forEach(function(el){
  el.addEventListener('click',function(){
   // online: los DOS jugadores pueden cambiar la arena y el cambio se ve al instante en las dos pantallas
   SET.arena=el.dataset.arena;saveSet();playTone(560,760,.07,.05);
   uiSyncArena();
   if(netActive())netSend({t:'arena',a:SET.arena});
  });
 });
 root.querySelectorAll('[data-idx]').forEach(function(c){
  c.addEventListener('click',function(){
   if(netActive()){netPickChar(+c.dataset.idx);return;}
   if(uiPick)return;uiPick=true;
   root.querySelectorAll('[data-idx]').forEach(function(o){o.classList.remove('sel');});
   c.classList.add('sel');selFocus=+c.dataset.idx;playTone(660,880,.09,.06);
   setTimeout(function(){uiPick=false;beginVersus(selMode,+c.dataset.idx);},210);
  });
 });
 root.querySelectorAll('#scr-settings .srow').forEach(function(row){
  const r=uiRow(row.dataset.key);if(!r)return;
  row.addEventListener('click',function(e){if(e.target.closest('.stp,.sld'))return;uiSetCycle(r,1);});
  row.addEventListener('keydown',function(e){
   if(e.code==='Enter'||e.code==='Space'){e.preventDefault();uiSetCycle(r,1);}
   else if(e.code==='ArrowRight'){e.preventDefault();uiSetCycle(r,1);}
   else if(e.code==='ArrowLeft'){e.preventDefault();uiSetCycle(r,-1);}
  });
 });
 root.querySelectorAll('#scr-settings .stp button').forEach(function(b){
  b.addEventListener('click',function(e){e.stopPropagation();uiSetCycle(uiRow(b.closest('.srow').dataset.key),+b.dataset.dir);});
 });
 root.querySelectorAll('#scr-settings .sld').forEach(function(sl){
  const key=sl.dataset.slider;
  function set(e){const r2=sl.getBoundingClientRect();SET[key]=clamp((e.clientX-r2.left)/r2.width,0,1);uiRefreshSettings();applySet();}
  sl.addEventListener('pointerdown',function(e){e.stopPropagation();sl.setPointerCapture(e.pointerId);set(e);
   function mv(e2){set(e2);}
   function up(){sl.removeEventListener('pointermove',mv);sl.removeEventListener('pointerup',up);saveSet();}
   sl.addEventListener('pointermove',mv);sl.addEventListener('pointerup',up);});
 });
 if(!window.__uiNavWired){window.__uiNavWired=true;
  document.addEventListener('keydown',function(e){
   if(!uiCur)return;const root=document.getElementById('ui');
   if(uiCur==='select'){
    const cards=[...root.querySelectorAll('#scr-select .fcard')];if(!cards.length)return;
    let i=cards.indexOf(document.activeElement);
    if(e.code==='ArrowRight'||e.code==='ArrowDown'){e.preventDefault();cards[(i<0?0:(i+1)%cards.length)].focus();}
    else if(e.code==='ArrowLeft'||e.code==='ArrowUp'){e.preventDefault();cards[(i<0?0:(i-1+cards.length)%cards.length)].focus();}
    else if((e.code==='Enter'||e.code==='Space')&&i>=0){e.preventDefault();cards[i].click();}
   } else if(uiCur==='settings'){
    const rows=[...root.querySelectorAll('#scr-settings .srow')];if(!rows.length)return;
    let i=rows.indexOf(document.activeElement);
    if(e.code==='ArrowDown'){e.preventDefault();rows[(i<0?0:(i+1)%rows.length)].focus();}
    else if(e.code==='ArrowUp'){e.preventDefault();rows[(i<0?0:(i-1+rows.length)%rows.length)].focus();}
   }
  });
 }
}
function uiSyncArena(){const root=document.getElementById('ui');if(!root)return;
 const cur=SET.arena||'random';
 root.querySelectorAll('[data-arena]').forEach(function(o){o.classList.toggle('sel',o.dataset.arena===cur);});}
function uiPortrait(){return coarse&&innerHeight>innerWidth*1.05;}
// Tactil = maquetacion fluida. Raton = el lienzo escalado de siempre.
// (por debajo de ~1100 px de lado menor, escalar 1920x1080 dejaba el texto a 4-7 px reales)
function phoneUI(){return coarse&&Math.min(innerWidth,innerHeight)<=1100;}
function uiApply(){document.getElementById('ui').style.display=uiCur?'block':'none';}

/* ---------- pantalla completa + bloqueo de orientacion ---------- */
function fsEl(){return document.fullscreenElement||document.webkitFullscreenElement||null;}
function fsSupported(){const e=document.documentElement;return !!(e.requestFullscreen||e.webkitRequestFullscreen);}
function fsEnter(){const e=document.documentElement;
 try{const p=(e.requestFullscreen||e.webkitRequestFullscreen).call(e,{navigationUI:'hide'});
  if(p&&p.then)p.then(fsLockLandscape).catch(function(){});else fsLockLandscape();}catch(_){ }}
function fsExit(){try{(document.exitFullscreen||document.webkitExitFullscreen).call(document);}catch(_){ }
 try{if(screen.orientation&&screen.orientation.unlock)screen.orientation.unlock();}catch(_){ }}
function fsToggle(){if(fsEl())fsExit();else fsEnter();}
function fsLockLandscape(){ // solo en combate: los menus valen en vertical
 try{if(screen.orientation&&screen.orientation.lock&&(scene==='fight'||scene==='versus'||scene==='victory'))
  screen.orientation.lock('landscape').catch(function(){});}catch(_){ }}
function fsRefresh(){const b=document.getElementById('fsbtn');if(!b)return;
 // durante el juego estorbaria a los botones de accion: alli se entra por el menu de pausa
 let inGame=false;
 try{inGame=(scene==='fight'||scene==='versus'||scene==='victory')&&!uiPortrait();}catch(_){ }  // fit() corre antes que scene
 const show=coarse&&fsSupported()&&!inGame;
 b.style.display=show?'flex':'none';
 if(!show)return;
 const on=!!fsEl();
 try{b.setAttribute('aria-label',L(on?'fs_off':'fs_on'));}catch(_){ }  // fit() puede llegar antes que TR
 b.innerHTML=on
  ?'<svg viewBox="0 0 24 24"><path d="M9 4v4a1 1 0 0 1-1 1H4M20 9h-4a1 1 0 0 1-1-1V4M15 20v-4a1 1 0 0 1 1-1h4M4 15h4a1 1 0 0 1 1 1v4"/></svg>'
  :'<svg viewBox="0 0 24 24"><path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/></svg>';}
(function(){const b=document.getElementById('fsbtn');if(!b)return;
 b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();audio();fsToggle();});
 ['fullscreenchange','webkitfullscreenchange'].forEach(function(ev){
  document.addEventListener(ev,function(){fsRefresh();setTimeout(function(){fit();uiFit();},60);});});
})();
function uiNetRefresh(){
 const sc=document.getElementById('scr-select');if(!sc)return;
 const on=netActive();
 sc.classList.toggle('net',on);
 sc.classList.toggle('locked',on&&NET.myPick!==null);
 sc.querySelectorAll('[data-idx]').forEach(function(c){const i=+c.dataset.idx;
  c.classList.toggle('you',on&&NET.myPick===i);
  c.classList.toggle('rival',on&&NET.remPick===i);
  c.classList.toggle('sel',on?(NET.myPick===i):(i===(selFocus<0?pChar:selFocus)));});
 const sub=sc.querySelector('.sub');
 if(sub)sub.textContent=on
  ?(NET.myPick===null?L('net_sel_pick'):(NET.remPick===null?L('net_sel_wait'):L('net_sel_ready')))
  :(selMode==='practice'?L(coarse?'sel_practice_t':'sel_practice'):L(coarse?'sel_hint_t':'sel_hint'));
}
function uiFit(){const st=document.getElementById('stage');if(!st)return;
 const root=document.getElementById('ui');
 const ph=phoneUI(),pt=uiPortrait();
 root.classList.toggle('ph',ph);
 root.classList.toggle('pt',ph&&pt);
 root.classList.toggle('ls',ph&&!pt);
 fsRefresh();
 if(ph){  // TACTIL: sin escalado, la maqueta se adapta de verdad al tamaño real
  st.style.width='';st.style.height='';st.style.transform='';
  root.style.setProperty('--dx','0px');root.style.setProperty('--dy','0px');
  uiApply();return;
 }
 // RATON: contain (nada se recorta) y despues estiramos el escenario hasta cubrir la ventana entera:
 // asi no hay bandas negras y el shell se apoya en los bordes de verdad, como el area segura VIS del canvas.
 const s=Math.min(innerWidth/1920,innerHeight/1080);
 const sw=Math.max(1920,innerWidth/s),sh=Math.max(1080,innerHeight/s);
 st.style.width=sw+'px';st.style.height=sh+'px';
 st.style.transform='translate(-50%,-50%) scale('+s+')';
 root.style.setProperty('--dx',((sw-1920)/2)+'px');
 root.style.setProperty('--dy',((sh-1080)/2)+'px');
 uiApply();}
addEventListener('resize',uiFit);
addEventListener('orientationchange',function(){setTimeout(function(){fit();uiFit();},120);});
function uiSync(){
 let want=(scene==='select'||scene==='howto'||scene==='settings'||scene==='lobby'||scene==='credits')?scene:null;
 if(!want&&scene==='menu'&&uiPortrait())want='menu';   // en vertical el menu tambien es DOM
 if(want===uiCur)return;
 uiCur=want;
 const root=document.getElementById('ui');
 uiApply();
 ['menu','select','howto','settings','lobby','credits'].forEach(function(k){document.getElementById('scr-'+k).classList.toggle('on',k===want);});
 if(want){
  uiFit();uiRefreshSettings();
  if(want==='menu'){skipIntro();const mv=document.querySelector('#scr-menu .mn-bgvid');if(mv&&!SET.reduceMotion){try{mv.play().catch(function(){})}catch(_){ }}}
  if(want==='select'){uiNetRefresh();uiSyncArena();}
  if(want==='lobby')uiEnterLobby();
  const first=root.querySelector('#scr-'+want+' .fcard')||root.querySelector('#scr-'+want+' .srow')||root.querySelector('#scr-'+want+' .back');
  if(first&&!coarse)try{first.focus({preventScroll:true})}catch(_){}
 }
}


uiBuild();uiFit();
// ---------- loop ----------
function loop(now){
 let dt=Math.max(0,Math.min(.05,(now-last)/1000));const frameMs=now-last;last=now;
 // The portrait overlay hides a local fight; do not let its round timer or AI continue unseen.
 // Online sessions stay live because this relay does not provide a synchronized pause protocol.
 const orientationBlocked=coarse&&uiPortrait()&&!uiCur&&scene==='fight'&&!netActive();
 if(!orientationBlocked){
  drsTick(dt,frameMs);
  let steps=Math.max(1,Math.round(dt/(1/120)));
  for(let i=0;i<steps;i++)update(dt/steps);
 }else{drsAcc=0;drsFrames=0;}
 uiSync();manageVideos();netTick(dt);render();renderWipe(dt);musicTick(dt);
 if(scene!==lastFsScene){lastFsScene=scene;fsRefresh();}
 requestAnimationFrame(loop);
}
document.fonts.ready.then(()=>{fontsOK=true;buildScene()});
try{Promise.all([document.fonts.load('216px "Yuji Syuku"'),document.fonts.load('16px "Zen Kaku Gothic New"')]).then(()=>{kanjiC=null;buildScene()})}catch(e){}
// gancho de QA: #settings / #fight saltan directos (inofensivo en uso normal)
(function(){try{const rid=new URLSearchParams(location.search).get('room');if(rid){NET.room=rid;skipIntro();selMode='online';netJoinStart();}}catch(_){}})();
// Diagnostico de red: abre la pagina con ?relaycheck=1 desde la red que sospeches
// y te dice, puerta por puerta, cual deja pasar y en cuanto tiempo.
(function(){try{
 if(new URLSearchParams(location.search).get('relaycheck')===null)return;
 var d=document.createElement('div');
 d.style.cssText='position:fixed;inset:0;z-index:99;background:#0b0d13;color:#ece5d3;overflow:auto;'+
  'font:14px/1.6 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;'+
  'padding:calc(env(safe-area-inset-top,0px) + 26px) 20px calc(env(safe-area-inset-bottom,0px) + 26px)';
 var h=document.createElement('div');
 h.style.cssText='font-family:"Yuji Syuku",serif;font-size:26px;color:#d8b26e';h.textContent='網 · relay check';
 var sub=document.createElement('div');
 sub.style.cssText='color:#8f8873;margin:6px 0 16px';sub.textContent='Which relay doors this network lets through';
 var box=document.createElement('div');
 d.appendChild(h);d.appendChild(sub);d.appendChild(box);document.body.appendChild(d);
 // esperar a que la pagina termine de cargar: si no, el hilo principal esta saturado
 // y los tiempos medidos salen inflados varios segundos
 function runProbes(){RELAYS.forEach(function(base){
  var row=document.createElement('div');
  row.style.cssText='margin:10px 0;padding:12px 14px;border:1px solid #2c3040;border-radius:10px;word-break:break-all';
  row.textContent='… '+base;box.appendChild(row);
  var t0=Date.now(),done=false,ws;
  function fin(okv,txt){if(done)return;done=true;row.textContent=(okv?'OK  ':'BLOCKED  ')+txt+'   '+base;
   row.style.borderColor=okv?'#3f7d55':'#8e3b34';row.style.color=okv?'#cfe6d5':'#efb1a3';try{if(ws)ws.close()}catch(_){ }}
  try{ws=new WebSocket(base+'diag'+Math.random().toString(36).slice(2,7));}catch(e){fin(false,'(cannot open)');return;}
  var to=setTimeout(function(){fin(false,'timeout');},9000);
  ws.onopen=function(){clearTimeout(to);fin(true,(Date.now()-t0)+' ms');};
  ws.onerror=function(){clearTimeout(to);fin(false,'error');};
 });}
 if(document.readyState==='complete')setTimeout(runProbes,250);
 else addEventListener('load',function(){setTimeout(runProbes,250);});
}catch(_){ }})();
if(location.hash==='#settings')scene='settings';
if(location.hash==='#forms')scene='howto';
if(location.hash==='#howto')scene='howto';
if(location.hash==='#credits')scene='credits';
if(location.hash==='#select'){selMode='duel';scene='select';}
requestAnimationFrame(loop);
