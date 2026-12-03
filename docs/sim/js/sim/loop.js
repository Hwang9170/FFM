// Per-frame updates of equipment, crew, camera, labels and the render loop.
import { app } from '../core/state.js';
import { PI, clamp, fmt, hm, lerp, sm, track } from '../core/util.js';
import { SIZES } from '../core/scenario.js';
import { P, PH, T_BLAST, phU, phaseAt, winU } from '../core/procedure.js';
import { EQ, EQ_ORDER } from '../core/equipment.js';
import { C, camera, controls, renderer, scene, stage, updateSun } from '../render/stage.js';
import { SCN } from '../render/airfield.js';
import { ST, computeState, groundAt, updatePatch } from '../render/terrain.js';
import { emit, heap, ptMat, updParticles, updateDebris, updateFx } from '../render/effects.js';
import { animFigure, crewFinish, crewMeasure, crewSignal, jet, screed, selRing, stream, updHyd } from '../render/models.js';
import { pose } from './paths.js';
import { updateFFM, matPose } from '../render/ffm.js';
import { DL, DM, crewLbl, jetLbl, place, sigLbl, zoneLbl } from '../render/overlay.js';
import { SND, sfx, updateAudio } from './audio.js';
import { $, isOpen, jump, kick, meter, renderPhaseCard, select, setMethod, setPlay, setScenario, timelineEl } from '../ui/controls.js';
import { toast, trackLearning } from '../ui/progress.js';
import { QSETS, qTimer, startQuiz } from '../ui/quiz.js';
import { setMode } from '../ui/mode.js';

const _wp=new THREE.Vector3();
function rearDust(e,k,rate,dt,col){if(Math.random()>rate*dt)return;const back=k==='excavator'?-2.2:-2.6;const a=e.g.rotation.y;const s=e.pos.rv?-1:1;
  const x=e.g.position.x+Math.cos(a)*back*s,z=e.g.position.z-Math.sin(a)*back*s;emit(x,0.3,z,{s0:0.8,s1:3.4,life:2.6,a:0.28,col:col||[0.6,0.54,0.45],spread:2,jit:0.8})}
function updateEquipment(dt){
  const live=app.playing&&!app.scrubbing;const i=phaseAt(app.t);const {S}=app.SC;
  EQ_ORDER.forEach(k=>{const e=EQ[k];const p=pose(e.path,app.t);e.pos=p;
    e.g.position.set(p.x,groundAt(p.x,p.z),p.z);e.g.rotation.y=p.a;e.work=0;
    const pr=e.prev;let dist=0;if(pr){dist=Math.hypot(p.x-pr.x,p.z-pr.z);if(dist>8)dist=0}e.prev={x:p.x,z:p.z};
    e.spd=dt>0?lerp(e.spd,dist/dt,0.2):0;
    if(dist>0)e.wheels.forEach(w=>{w.m.rotation.z-=dist/w.r*(p.rv?-1:1)});
    if(live&&e.spd>0.6&&Math.abs(p.x)<S+12&&Math.abs(p.z)<S+12&&i>=2&&i<=6&&k!=='saw')rearDust(e,k,8,dt)});
  // loader arm
  {const e=EQ.loader;const p=e.pos;const tgt=(i===7&&app.method==='ffm')?0.15:p.mv?(p.rv?0.25:-0.44):-0.1;e.armCur+=(tgt-e.armCur)*Math.min(1,dt*3+(app.scrubbing?1:0));e.arm.rotation.z=e.armCur;e.bucket.rotation.z=-e.armCur*0.9+(p.rv?0.35:0);
    if(p.mv&&!p.rv&&(i===2||i===5)){e.work=0.6;if(live&&Math.random()<dt*10){e.bucket.getWorldPosition(_wp);emit(_wp.x,0.3,_wp.z,{s0:0.7,s1:3,life:2,a:0.3,spread:2.5,col:i===5?[0.66,0.63,0.58]:[0.62,0.56,0.47]})}}}
  // dump bed + load
  {const e=EQ.dump;let tilt=0,load=0;
    if(app.t>=P(2,.4)&&app.t<P(2,1))load=winU(2,app.t,.4,.85);
    if(app.t>=P(4,0)&&app.t<P(4,1))load=clamp(winU(4,app.t,.1,.9),0.05,1);
    if(app.t>=P(5,0)&&app.t<P(5,.56)){load=1-winU(5,app.t,.2,.32);tilt=track(phU(5,app.t),[[0,0],[.17,0],[.27,0.85],[.34,0.85],[.42,0],[1,0]])}
    e.bed.rotation.z=tilt;e.load.visible=load>0.02;e.load.scale.set(1,Math.max(0.05,load),1);
    e.load.material.color.setHex(app.t>=P(5,0)?0xffffff:0xb8a690);
    if(tilt>0.3){e.work=0.6;if(live&&load>0.05&&Math.random()<dt*25){_wp.set(0.2,0.4,0);e.bed.localToWorld(_wp);emit(_wp.x,_wp.y,_wp.z,{s0:0.8,s1:4,life:2.8,a:0.32,vy:-0.4,spread:2.2,col:[0.68,0.65,0.6]})}}}
  // excavator
  {const e=EQ.excavator;const u=phU(4,app.t);let c=-1;
    if(u>=.08&&u<.47)c=(u-.08)/.39*3;else if(u>=.54&&u<.92)c=(u-.54)/.38*3;
    if(c>=0){c=c%1;e.work=1;e.upper.rotation.y=track(c,[[0,0],[.55,0],[.72,-PI/2],[.85,-PI/2],[1,0]]);e.boom.rotation.z=track(c,[[0,.9],[.25,.15],[.4,.15],[.55,.9],[1,.9]]);
      e.arm.rotation.z=track(c,[[0,-2.0],[.25,-1.0],[.4,-1.9],[.72,-1.9],[.85,-1.3],[1,-2.0]]);e.bucket.rotation.z=track(c,[[0,.3],[.25,-.6],[.4,1.2],[.72,1.2],[.85,-.8],[1,.3]]);
      if(live&&((c>.2&&c<.4)||(c>.74&&c<.86))&&Math.random()<dt*22){e.g.updateMatrixWorld(true);e.bucket.getWorldPosition(_wp);emit(_wp.x,Math.max(0.3,_wp.y-0.5),_wp.z,{s0:0.6,s1:3,life:2.2,a:0.3,vy:c>.7?-0.6:0.4,spread:1.2,col:[0.6,0.52,0.42]})}}
    else{e.upper.rotation.y=0;e.boom.rotation.z=0.55;e.arm.rotation.z=-2.3;e.bucket.rotation.z=1.2}}
  // saw
  {const e=EQ.saw;const cutting=phU(3,app.t)>.12&&phU(3,app.t)<.88;if(cutting){e.work=1;if(app.playing)e.blade.rotation.z-=dt*app.speed*40;
      if(live&&Math.random()<dt*30){e.blade.getWorldPosition(_wp);emit(_wp.x,0.25,_wp.z,{s0:0.3,s1:1.6,life:1.4,a:0.4,vy:0.8,jit:1.2,spread:0.3,col:[0.86,0.86,0.84]})}}
    e.blade.position.y=cutting?0.22:0.55}
  // roller vibration
  {const e=EQ.roller;const u=phU(6,app.t);if(u>.1&&u<.9){e.work=1;e.g.position.y+=Math.sin(app.t*90)*0.012;e.drum.rotation.z-=dt*app.speed*1.5*(e.pos.rv?-1:1)}}
  // mixer chute + stream
  {const e=EQ.mixer;const u=phU(7,app.t);const pour=app.method!=='ffm'&&u>.12&&u<.88;e.chute.rotation.x=pour?-0.32:1.1;if(pour)e.work=0.5;
    stream.visible=pour;if(pour){e.g.updateMatrixWorld(true);const tp=new THREE.Vector3();e.tip.getWorldPosition(tp);const h=Math.max(0.1,tp.y);stream.scale.set(1,h,1);stream.position.set(tp.x,h/2,tp.z)}}
  // sweeper
  {const e=EQ.sweeper;const u=phU(9,app.t);const on=u>.05&&u<.95;if(on){e.work=0.6;if(app.playing)e.brushes.forEach((b,j)=>b.rotation.y+=(j?1:-1)*dt*app.speed*12);
      if(live&&Math.random()<dt*14){const b=e.brushes[Math.random()<.5?0:1];b.getWorldPosition(_wp);emit(_wp.x,0.2,_wp.z,{s0:0.5,s1:2.2,life:1.6,a:0.22,spread:0.6,col:[0.7,0.68,0.64]})}}
    e.beacon.visible=on?(Math.floor(performance.now()/350)%2===0):false}
  // painter spray
  {const e=EQ.painter;const u=phU(10,app.t);e.spray.visible=u>.1&&u<.45;if(e.spray.visible)e.work=0.3}
  // measuring crew (phase 1)
  {const u=phU(1,app.t);const {upR}=app.SC;const rr=upR+1.0;const base={x:-app.SC.S-9.5,z:3};
    crewMeasure.forEach((c,ci)=>{const vis=u>.18&&u<.84;c.g.visible=vis;if(!vis){c.p=null;return}let x,z,a;const span=(ci?1:-1)*PI*0.9;
      if(u<.3){const k=sm((u-.18)/.12);x=lerp(base.x,-rr,k);z=lerp(base.z+ci*1.2,0,k);a=Math.atan2(-(0-base.z),(-rr-base.x))}
      else if(u<.72){const k=sm((u-.3)/.42);const th=PI+span*k;x=Math.cos(th)*rr;z=Math.sin(th)*rr;const th2=th+Math.sign(span)*0.1;a=Math.atan2(-(Math.sin(th2)*rr-z),Math.cos(th2)*rr-x)}
      else{const k=sm((u-.72)/.12);const th=PI+span;const sx=Math.cos(th)*rr,sz=Math.sin(th)*rr;x=lerp(sx,base.x,k);z=lerp(sz,base.z+ci*1.2,k);a=Math.atan2(-(base.z-sz),base.x-sx)}
      const d=c.p?Math.hypot(x-c.p.x,z-c.p.z):0;c.p={x,z};animFigure(c,d<2?d:0,d>0.001?'walk':'stand');
      c.g.position.set(x,groundAt(x,z),z);c.g.rotation.y=a})}
  // signalman (phase 4)
  {const u=phU(4,app.t);const vis=u>.04&&u<.95;crewSignal.g.visible=vis;if(vis){const exZ=-(S+3.2);const xx=u<.5?-0.45*S-3.4:0.45*S-3.4;
      crewSignal.g.position.set(xx,0,exZ-5);crewSignal.g.rotation.y=PI/2*0.8;animFigure(crewSignal,0,'wave')}}
  // finishing crew + screed (phase 7)
  {const u=phU(7,app.t);const vis=app.method!=='ffm'&&u>.12&&u<.9;screed.visible=vis;crewFinish.forEach(c=>c.g.visible=vis);
    if(vis){const cx=-S+ST.conc*2*S;screed.scale.z=2*S+1.4;screed.position.set(cx-0.45,0.06,0);
      crewFinish.forEach((c,ci)=>{const z=(ci?1:-1)*(S+0.75);const x=cx-0.6;const d=c.p?Math.abs(x-c.p):0;c.p=x;c.g.position.set(x,0,z);c.g.rotation.y=ci?-PI/2:PI/2;animFigure(c,d<1?d*2:0,'hold')})}}
  // jet
  {const u=phU(10,app.t);const k=clamp((u-.55)/.45,0,1);jet.g.visible=u>.55&&u<1&&app.t<app.TT+1;if(jet.g.visible){const x=-170+380*k*k;const y=Math.max(0,x-35)*0.12;jet.g.position.set(x,y,0);jet.g.rotation.z=x>35?0.13:0;
      jet.gear.visible=y<3;jet.ab.visible=true;jet.ab.scale.set(0.8+Math.random()*0.3,1,1);jet.ab.material.opacity=0.55+Math.random()*0.25;
      if(live&&y<1&&Math.random()<dt*40)emit(x-9,0.5,(Math.random()-.5)*3,{s0:1,s1:6,life:2,a:0.12,vx:-12,col:[0.8,0.8,0.8],spread:1})}}
  // gravel heap
  {const u=phU(5,app.t);const s=app.t>=P(5,0)&&app.t<P(5,1)?Math.min(sm((u-.18)/.14),1-sm((u-.55)/.35)):0;heap.visible=s>0.02;heap.scale.set(Math.max(s,.01),Math.max(s,.01),Math.max(s,.01));heap.position.set(-app.SC.S+0.4,-0.45+0.7*s,0)}
  // windsock
  {const sk=SCN.userData.sock;const tt=performance.now()/1000;sk.rotation.y=-0.6+Math.sin(tt*0.3)*0.15;sk.rotation.z=-0.12+Math.sin(tt*2.1)*0.04}
  updateFFM(ST,dt,live);
  scene.updateMatrixWorld();updHyd();
}
function updateDims(){
  const {R,D,L,upR,S}=app.SC;const m=ST.measure;const before=ST.conc<1;const vis=app.showDims&&app.mode!=='quiz'&&ST.blast>=1&&m>0&&before&&ST.exc<1;
  DM.ring.visible=DM.dia.visible=DM.depth.visible=DM.depthTick.visible=vis;DM.up.visible=vis;
  if(vis){DM.ring.scale.setScalar(Math.max(0.01,m));DM.up.scale.setScalar(Math.max(0.01,sm((m-.3)/.7)));DM.dia.scale.set(Math.max(0.01,m),1,1);DM.depth.scale.set(1,Math.max(0.01,m),1)}
  const sqVis=app.showDims&&app.mode!=='quiz'&&ST.blast>=1&&(app.t>=P(1,.6))&&!(app.t>=P(10,0));DM.sq.visible=sqVis;
  const y=L+0.12;
  place(DL.dia,R*0.55,y+0.55,0,vis&&m>=1);place(DL.depth,0.1,-D*0.55,0,vis&&m>=1);place(DL.up,-upR*0.72,0.25,upR*0.72,vis&&m>=1);
  DL.sq.textContent=app.method==='ffm'&&app.t>=P(7,0)?`보수 구역 ${fmt(2*S)} × ${fmt(2*S)} m · FFM 매트 ${fmt(app.SC.matL)} × ${fmt(app.SC.matW)} m`:ST.conc>0?`보수 구역 ${fmt(2*S)} × ${fmt(2*S)} m · 두께 0.30 m`:`절단선 ${fmt(2*S)} × ${fmt(2*S)} m`;
  place(DL.sq,S,0.3,-S,sqVis);
}
const tmpV=new THREE.Vector3();
function focusPoint(){const i=phaseAt(app.t);const p=PH[i];const S=app.SC.S;
  if(i===10&&jet.g.visible)return {x:jet.g.position.x*0.6,z:0,d:70};
  if(i===0)return {x:0,z:0,d:62};
  if(app.method==='ffm'&&i===7){const X=matPose(ST),F=app.FFM;const lp=EQ.loader.pos;const xs=[X-F.L/2,X+F.L/2];if(Math.hypot(lp.x,lp.z)<S+25)xs.push(lp.x);
    const a=Math.min(...xs),b=Math.max(...xs);return {x:(a+b)/2,z:0,d:Math.max(S*2.6+20,(b-a)*1.25+F.W*0.6+10)}}
  if(app.method==='ffm'&&i===8)return {x:0,z:0,d:app.FFM.L*1.6+14};
  const pts=[[0,0]];p.equip.forEach(k=>{const ps=EQ[k].pos;if(Math.hypot(ps.x,ps.z)<S+25)pts.push([ps.x,ps.z])});
  let x=0,z=0;pts.forEach(q=>{x+=q[0];z+=q[1]});x/=pts.length;z/=pts.length;
  let spread=0;pts.forEach(q=>spread=Math.max(spread,Math.hypot(q[0]-x,q[1]-z)));
  return {x,z,d:Math.max(S*2.6+20,spread*2.4+14)}}
function updateCamera(dt){
  if(app.camAnim){app.camAnim.k=Math.min(1,app.camAnim.k+dt/0.9);const e=sm(app.camAnim.k);camera.position.lerpVectors(app.camAnim.from,app.camAnim.to,e);controls.target.lerpVectors(app.camAnim.tf,app.camAnim.tt,e);if(app.camAnim.k>=1)app.camAnim=null;return}
  if(app.follow&&app.selected){const p=EQ[app.selected].g.position;const k=1-Math.exp(-dt*3);tmpV.set(p.x,p.y+1,p.z);const delta=tmpV.clone().sub(controls.target).multiplyScalar(k);controls.target.add(delta);camera.position.add(delta);return}
  if(!app.autoCam)return;
  const f=focusPoint();const k=app.camSnap?1:1-Math.exp(-dt*1.6);app.camSnap=false;
  tmpV.set(f.x,0,f.z);const delta=tmpV.clone().sub(controls.target).multiplyScalar(k);controls.target.add(delta);camera.position.add(delta);
  const off=camera.position.clone().sub(controls.target);const len=lerp(off.length(),f.d*app.zoomMul,k);
  if(app.playing&&!app.scrubbing){off.applyAxisAngle(new THREE.Vector3(0,1,0),dt*0.035)}
  camera.position.copy(controls.target).add(off.setLength(len));
}
function updateLabels(){const i=phaseAt(app.t);const act=PH[i].equip;
  EQ_ORDER.forEach(k=>{const e=EQ[k];const isAct=act.includes(k);const isSel=app.selected===k;const show=app.showLabels||app.reveal===k;
    e.lbl.classList.toggle('active',isAct&&app.mode!=='quiz');e.lbl.classList.toggle('sel',isSel);
    const parked=Math.abs(e.pos.z-e.park.z)<0.5&&Math.abs(e.pos.x-e.park.x)<0.5;
    place(e.lbl,e.g.position.x,e.g.position.y+(k==='saw'||k==='painter'?2.2:4.4),e.g.position.z,show&&(app.reveal===k||!parked||isSel||isAct||camera.position.distanceTo(e.g.position)<70))});
  place(jetLbl,jet.g.position.x,jet.g.position.y+5,0,app.showLabels&&jet.g.visible);
  place(crewLbl,crewMeasure[0].g.position.x,2.4,crewMeasure[0].g.position.z,app.showLabels&&crewMeasure[0].g.visible);
  place(sigLbl,crewSignal.g.position.x,2.4,crewSignal.g.position.z,app.showLabels&&crewSignal.g.visible);
  place(zoneLbl,-4,0.2,47,app.showLabels||app.mode==='quiz');
  if(app.selected){const p=EQ[app.selected].g.position;selRing.visible=true;selRing.position.set(p.x,p.y+0.06,p.z);const s=app.selected==='saw'||app.selected==='painter'?0.45:1;selRing.scale.setScalar(s);selRing.rotation.z+=0.01;
    selRing.material.color.copy(app.mode==='quiz'&&app.QZ===null&&app.reveal===null?C(0xf0b429):(app.QZ&&app.QZ.answered&&app.selected!==app.reveal)?C(0xe8705e):C(0xf0b429))}else selRing.visible=false;
}
function updateUI(){const i=phaseAt(app.t);if(i!==app.curPhase){app.curPhase=i;renderPhaseCard(i)}meter(i);
  const u=clamp(phU(i,app.t),0,1);const real=PH[i].rs+u*PH[i].real;
  $('clkReal').textContent='T+'+hm(real);$('clkSim').textContent=`작업 시간(예시) / 총 ${hm(app.RT)}`;
  PH.forEach((p,j)=>{p.sg.firstChild.style.width=(j<i?100:j>i?0:u*100)+'%'});
  const r=timelineEl.getBoundingClientRect(),sr=PH[i].sg.getBoundingClientRect();$('head').style.left=(sr.left-r.left+u*sr.width-1)+'px';
}
app.vox=0;app.voy=0;
function updateViewOffset(dt){let tx=0,ty=0;
  if(isOpen('ui')){const bar=$('bar').getBoundingClientRect();const sideEl=app.mode==='quiz'?$('quiz'):app.mode==='ai'?$('ai'):$('info');const info=sideEl.getBoundingClientRect();
    const infoOn=(app.mode!=='learn'||isOpen('info'))&&info.height>0;
    if(app.W<=820&&app.H>520){const topB=(isOpen('phases')&&app.mode!=='quiz'?$('left'):$('top')).getBoundingClientRect().bottom;const botT=infoOn?info.top:bar.top;ty=((app.H-botT)-Math.min(topB,$('top').getBoundingClientRect().bottom))/2}
    else{const leftR=isOpen('phases')&&app.mode!=='quiz'?$('left').getBoundingClientRect().right:$('top').getBoundingClientRect().right;const rightL=infoOn?app.W-info.left:0;tx=(rightL-leftR)/2;ty=(app.H-bar.top)/2}}
  const k=1-Math.exp(-dt*6);app.vox+=(tx-app.vox)*k;app.voy+=(ty-app.voy)*k;
  if(Math.abs(app.vox)<0.5&&Math.abs(app.voy)<0.5&&tx===0&&ty===0){if(camera.view&&camera.view.enabled){camera.clearViewOffset()}return}
  camera.setViewOffset(app.W,app.H,app.vox,app.voy,app.W,app.H)}
const _db=new THREE.Vector2();
function resize(){app.W=stage.clientWidth;app.H=stage.clientHeight;renderer.setSize(app.W,app.H,false);camera.aspect=app.W/app.H;camera.updateProjectionMatrix();
  renderer.getDrawingBufferSize(_db);ptMat.uniforms.uScale.value=_db.y/(2*Math.tan(camera.fov*PI/360));kick()}
window.addEventListener('resize',resize);
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();console.error('webgl context lost')});renderer.domElement.addEventListener('webglcontextrestored',()=>{console.warn('webgl context restored');kick()});
document.addEventListener('visibilitychange',()=>{if(SND.ctx){if(document.hidden)SND.ctx.suspend();else if(SND.on)SND.ctx.resume()}});

window.RADR={jump:(i,u)=>{jump(i,u)},play:setPlay,mode:setMode,size:setScenario,method:setMethod,cam:id=>$(id).click(),sel:k=>select(k,true),state:()=>({t:app.t,mode:app.mode,xp:app.PG.xp})};
// ---------- loop ----------
setScenario('medium');resize();setPlay(true);
// deep links from the landing page: ?size=small|medium|large &phase=0-10 &mode=learn|quiz|ai &quiz=general|english|find
{const q=new URLSearchParams(location.search);const sz=q.get('size');if(SIZES[sz])setScenario(sz);
  if(q.get('method')==='ffm')setMethod('ffm');
  const ph=parseInt(q.get('phase'),10);if(ph>=0&&ph<PH.length)jump(ph);
  const m=q.get('mode');if(m==='quiz'||m==='ai')setMode(m);const qs=q.get('quiz');if(m==='quiz'&&QSETS.some(s=>s.id===qs))startQuiz(qs)}
// Google Fonts serves Korean in unicode-range chunks per weight; until a chunk arrives a single
// glyph (e.g. 교) can render in a fallback face. Load every chunk the UI text needs first.
function preloadFonts(){if(!document.fonts||!document.fonts.load)return Promise.resolve();
  const txt=(document.body.innerText||'')+' AI 교관 질의응답 교범 FFM 매트 앵커 견인 패널 유도요원 복구 방식 콘크리트 캡';
  return Promise.all([400,500,600,700].map(w=>document.fonts.load(w+' 14px "IBM Plex Sans KR"',txt).catch(()=>{})))}
const fontsReady=Promise.race([preloadFonts(),new Promise(r=>setTimeout(r,2500))]);
function revealWhenFontsReady(){fontsReady.then(()=>{const l=$('loading');if(!l)return;l.classList.add('gone');setTimeout(()=>l.remove(),600)})}
app.last=performance.now();app.prevT=0;app.frames=0;
function frame(now){const dt=clamp((now-app.last)/1000,0,0.1);app.last=now;
  if(app.playing&&!app.scrubbing){app.t+=dt*app.speed;if(app.t>=app.TT){app.t=app.TT;setPlay(false);if(app.mode==='learn')toast('복구 완료 · 「평가」에서 배운 내용을 확인해 보세요')}}
  if(app.prevT<T_BLAST&&app.t>=T_BLAST&&app.playing&&!app.scrubbing&&app.t-app.prevT<0.5)sfx.boom(camera.position.length());app.prevT=app.t;
  computeState(app.t);
  const key=[app.method,app.SC.key,ST.blast,ST.cut,ST.exc,ST.fill,ST.comp,ST.conc,ST.cure,ST.mark,app.sectionOn].map(v=>typeof v==='number'?v.toFixed(3):v).join('|');
  if(key!==app.lastKey){app.lastKey=key;updatePatch();kick()}
  updateDebris(app.t);updateFx(app.t);updateEquipment(dt);updateDims();updateCamera(dt);controls.update();updateViewOffset(dt);updateLabels();updateUI();
  const alive=updParticles(dt);trackLearning(dt);qTimer();updateAudio(dt);
  const fx=app.t>T_BLAST&&app.t<T_BLAST+16;
  if(app.playing||app.camAnim||alive>0||fx||now-app.lastAct<1800||app.frames<3){updateSun();renderer.render(scene,camera);app.frames++;
    if(app.frames===2)revealWhenFontsReady()}
  requestAnimationFrame(frame)}
requestAnimationFrame(frame);
