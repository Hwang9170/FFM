// Playback state, phase list, timeline, camera and panel controls.
import { app, api } from '../core/state.js';
import { clamp, fmt, hm, store } from '../core/util.js';
import { COARSE, HI, QPREF } from '../core/quality.js';
import { makeScenario } from '../core/scenario.js';
import { METHODS, PH, T_BLAST, applyMethod, phU, phaseAt, winU } from '../core/procedure.js';
import { buildFFM, ffmCard, matMeshes } from '../render/ffm.js';
import { EQ, EQ_ORDER } from '../core/equipment.js';
import { camera, controls, renderer } from '../render/stage.js';
import { ST, precomputePatch, setSection } from '../render/terrain.js';
import { buildDebris, debris } from '../render/effects.js';
import { buildPaths } from '../sim/paths.js';
import { DL, buildDims } from '../render/overlay.js';
import { SND, audioInit, setSound, sfx } from '../sim/audio.js';

app.t=0;app.playing=true;app.speed=1;app.showDims=true;app.showLabels=true;app.autoCam=true;app.selected=null;app.follow=false;app.zoomMul=1;app.scrubbing=false;app.mode='learn';
export const $=id=>document.getElementById(id);
export const BODY=document.body;
app.lastAct=performance.now();export const kick=()=>{app.lastAct=performance.now()};
export const phaseListEl=$('phaseList'),timelineEl=$('timeline');
PH.forEach((p,i)=>{const li=document.createElement('li');li.innerHTML=`<button><span class="n">${String(i).padStart(2,'0')}</span><span class="t"></span><span class="m"></span></button>`;
  li.querySelector('button').onclick=()=>jump(i);phaseListEl.appendChild(li);p.li=li;
  const sg=document.createElement('div');sg.className='sg';sg.innerHTML=`<i></i><em>${String(i).padStart(2,'0')}</em>`;timelineEl.insertBefore(sg,$('head'));p.sg=sg});
function renderPhaseList(){PH.forEach(p=>{p.li.querySelector('.t').textContent=p.title;p.li.querySelector('.m').textContent=p.real+'분';p.li.classList.toggle('ffm',!!p.kit);p.sg.style.flexGrow=p.dur;p.sg.title=p.title})}
renderPhaseList();
app.camSnap=false;
export function jump(i,u){app.t=PH[i].s+(u?u*PH[i].d:0.001);app.lastKey='';if(app.autoCam)app.camSnap=true;kick()}
app.curPhase=-1;
export function renderPhaseCard(i){const p=PH[i];
  $('phStep').textContent=`단계 ${String(i).padStart(2,'0')} / ${String(PH.length-1).padStart(2,'0')} · ${p.en}`;
  $('phTitle').textContent=p.title;$('phReal').textContent=`소요 ${p.real}분 · 누적 T+${hm(p.rs)}~${hm(p.rs+p.real)}`;
  $('phGoal').textContent=p.goal;$('phSteps').innerHTML=p.steps.map(s=>`<li>${s}</li>`).join('');$('mLabel').textContent=p.m;
  const ch=$('phEquip');ch.innerHTML='';
  if(!p.equip.length){const s=document.createElement('span');s.className='none';s.textContent=p.noEq||(i===0?'모든 장비가 대기 지역에서 출동 준비':'투입 장비 없음 · 표면 보호 중');ch.appendChild(s)}
  if(p.kit){const b=document.createElement('button');b.textContent='FFM 매트 키트';b.className='kit';b.onclick=()=>ffmCard();ch.appendChild(b)}
  p.equip.forEach(k=>{const b=document.createElement('button');b.textContent=EQ[k].name;b.onclick=()=>select(k,true);ch.appendChild(b)});
  PH.forEach((q,j)=>{q.li.classList.toggle('cur',j===i);q.li.classList.toggle('done',j<i);q.sg.classList.toggle('cur',j===i)});
}
function renderDims(){const {R,D,upR,S,slab,cap}=app.SC;const sw=c=>`<span class="sw" style="background:${c}"></span>`;
  $('dimTable').innerHTML=[
    [sw('#f0b429')+'겉보기 직경',fmt(R*2)+' m'],[sw('#5cc8e0')+'깊이 (원지반 기준)',fmt(D)+' m'],[sw('#ffffff')+'융기부 직경',fmt(upR*2)+' m'],
    [sw('#ffffff')+'절단 규격 (정사각형)',`${fmt(2*S)} × ${fmt(2*S)} m`],['절단 총연장',fmt(app.SC.perim)+' m'],['파쇄 포장 제거량 (약)',fmt(app.SC.removeVol)+' m³'],
    ...(app.method==='ffm'?[['되메움 쇄석량 (약)',fmt(app.SC.fillVolFFM)+' m³'],['FFM 매트 (예시)',`${fmt(app.SC.matL)} × ${fmt(app.SC.matW)} m · 패널 ${app.SC.matN}장`],['앵커 볼트 (예시)',app.FFM.anchorN+'개']]
      :[['되메움 골재량 (약)',fmt(app.SC.fillVol)+' m³'],['급속경화 콘크리트 (두께 '+fmt(cap,2)+' m)',fmt(app.SC.concVol)+' m³']]),['기존 슬래브 두께',fmt(slab,2)+' m']
  ].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
  DL.dia.textContent=`겉보기 직경 ${fmt(R*2)} m`;DL.depth.textContent=`깊이 ${fmt(D)} m`;DL.up.textContent=`융기부 Ø${fmt(upR*2)} m`;
}
export function meter(i){const {perim,concVol}=app.SC;let v=0,txt='';
  if(app.method==='ffm'&&(i===7||i===8)){const F=app.FFM;
    if(i===7){const u=phU(7,app.t);v=clamp((u-.06)/.84,0,1);
      txt=u<.06?'매트 묶음 하역':u<.36?`패널 펼침 ${Math.min(F.n,1+Math.floor(ST.unfold*(F.n-1)+1e-6))} / ${F.n}장`:u<.40?'패널 연결 볼트 체결':u<.50?'견인 빔·체인 연결':u<.84?`견인 ${fmt(ST.tow*F.D)} / ${fmt(F.D)} m`:'위치 확인 · 체인 분리'}
    else{v=F.placed/F.anchorN;txt=phU(8,app.t)<.12?'견인 빔 분리':phU(8,app.t)>.9?'최종 점검':`앵커 ${F.placed} / ${F.anchorN}개`}
    $('mVal').textContent=txt;$('mBar').style.width=(clamp(v,0,1)*100)+'%';return}
  switch(i){
   case 0:v=clamp(phU(0,app.t),0,1);txt=app.t<T_BLAST?'경보 발령':'탄착 확인 · 운용 중지';break;
   case 1:v=clamp(phU(1,app.t),0,1);txt=ST.measure<=0?'UXO 탐지 중':ST.measure<1?'치수 측정 중':'MOS 선정 완료';break;
   case 2:v=1-debris.count/app.DEB.length;txt=Math.round(v*100)+'%';break;
   case 3:v=ST.cut/4;txt=`${fmt(v*perim)} / ${fmt(perim)} m`;break;
   case 4:v=ST.exc;txt=Math.round(v*100)+'%';break;
   case 5:v=ST.fill;txt=ST.fill>0?`표면 ${fmt(ST.fillTop,2)} m`:'골재 투하';break;
   case 6:v=ST.comp;txt=`${Math.min(3,Math.floor(ST.comp*3)+(ST.comp>0?1:0))} / 3 패스`;break;
   case 7:v=ST.conc;txt=`${fmt(v*concVol)} / ${fmt(concVol)} m³`;break;
   case 8:v=ST.cure;txt=`${Math.round(v*60)} / 60분`;break;
   case 9:v=ST.sweep;txt=Math.round(v*100)+'%';break;
   case 10:v=winU(10,app.t,.1,1);txt=ST.mark<1?'도색 '+Math.round(ST.mark*100)+'%':(phU(10,app.t)>.55?'이륙 · 운용 재개':'최종 점검');break}
  $('mVal').textContent=txt;$('mBar').style.width=(clamp(v,0,1)*100)+'%'}

export function select(k,focus){app.selected=k;const e=EQ[k];$('eqCard').hidden=false;$('eqName').textContent=e.name;$('eqRole').textContent=e.role;
  $('eqSpecs').innerHTML=`<tr><td>영문 명칭</td><td>${e.en}</td></tr>`+e.specs.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')+'<tr><td colspan="2" style="text-align:left;font-family:var(--sans);color:var(--muted);font-size:12px;padding-top:8px">제원은 교육용 대표값이며 실제 장비와 다를 수 있습니다.</td></tr>';
  $('eqFollow').hidden=false;if(focus){app.follow=true;setAuto(false)}$('eqFollow').classList.toggle('on',app.follow);setPanel('info',true);setPanel('ui',true);$('info').scrollTop=0;
  if(!app.PG.eq.includes(k)){app.PG.eq.push(k);api.save();api.addXP(10,`${e.short} 제원 확인`);if(app.PG.eq.length>=EQ_ORDER.length)api.award('eq')}}
$('eqClose').onclick=()=>{app.selected=null;app.follow=false;$('eqCard').hidden=true};
$('eqFollow').onclick=()=>{app.follow=!app.follow;if(app.follow)setAuto(false);$('eqFollow').classList.toggle('on',app.follow)};

export function setScenario(key){app.SC=makeScenario(key);precomputePatch();buildDebris();buildFFM();buildPaths();buildDims();renderDims();app.lastKey='';kick();
  document.querySelectorAll('#sizeSeg button').forEach(b=>b.classList.toggle('on',b.dataset.size===key))}
document.querySelectorAll('#sizeSeg button').forEach(b=>b.onclick=()=>setScenario(b.dataset.size));
export function setMethod(m){const was=app.method;applyMethod(m);renderPhaseList();setScenario(app.SC.key);app.curPhase=-1;
  if(app.t>app.TT)app.t=app.TT;
  document.querySelectorAll('#methodSeg button').forEach(b=>b.classList.toggle('on',b.dataset.method===app.method));
  if(api.renderLvl)api.renderLvl();if(was!==app.method&&api.toast)api.toast(`복구 방식 · <b>${METHODS[app.method].label}</b>`)}
document.querySelectorAll('#methodSeg button').forEach(b=>b.onclick=()=>{if(b.dataset.method===app.method)return;setMethod(b.dataset.method);if(b.dataset.method==='ffm'&&app.mode==='learn'){jump(7);setPlay(true)}});
document.querySelectorAll('#speedSeg button').forEach(b=>b.onclick=()=>{app.speed=+b.dataset.sp;document.querySelectorAll('#speedSeg button').forEach(x=>x.classList.toggle('on',x===b))});
export function setPlay(p){app.playing=p;if(p&&app.t>=app.TT-0.01)app.t=0;$('playIc').innerHTML=p?'<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>':'<path d="M7 4l13 8-13 8z"/>';kick()}
$('play').onclick=()=>setPlay(!app.playing);
$('prev').onclick=()=>{const i=phaseAt(app.t);jump(phU(i,app.t)>0.15||i===0?i:i-1)};
$('next').onclick=()=>{const i=phaseAt(app.t);if(i<PH.length-1)jump(i+1)};
export function setAuto(on){app.autoCam=on;$('camAuto').classList.toggle('on',on);if(on){app.follow=false;$('eqFollow').classList.remove('on');app.zoomMul=1;app.camSnap=false}}
$('camAuto').onclick=()=>setAuto(!app.autoCam);
app.camAnim=null;
export function camTo(px,py,pz,tx,ty,tz){setAuto(false);app.follow=false;$('eqFollow').classList.remove('on');app.camAnim={from:camera.position.clone(),to:new THREE.Vector3(px,py,pz),tf:controls.target.clone(),tt:new THREE.Vector3(tx,ty,tz),k:0};kick()}
$('camAll').onclick=()=>{if(app.sectionOn)setSection(false);camTo(-60,48,72,0,0,0)};
$('camClose').onclick=()=>{if(app.sectionOn)setSection(false);const S=app.SC.S;camTo(-S*1.3-3,S*1.1+4,S*1.6+5,0,-0.5,0)};
$('camTop').onclick=()=>{if(app.sectionOn)setSection(false);camTo(0,app.SC.S*4+22,0.01,0,0,0)};
$('camSection').onclick=()=>{const on=!app.sectionOn;setSection(on);if(on){const S=app.SC.S;camTo(2,1.2+app.SC.D*0.3,S*1.5+9,0,-app.SC.D*0.45,-1)}};
function zoom(f){if(app.autoCam){app.zoomMul=clamp(app.zoomMul*f,0.25,4);kick();return}const off=camera.position.clone().sub(controls.target);const len=clamp(off.length()*f,controls.minDistance,controls.maxDistance);camera.position.copy(controls.target).add(off.setLength(len));app.camAnim=null;kick()}
$('zoomIn').onclick=()=>zoom(0.8);$('zoomOut').onclick=()=>zoom(1.25);
$('tgDims').onclick=e=>{app.showDims=!app.showDims;e.currentTarget.classList.toggle('on',app.showDims)};
$('tgLabels').onclick=e=>{app.showLabels=!app.showLabels;e.currentTarget.classList.toggle('on',app.showLabels)};
$('tgSound').classList.toggle('on',SND.on);$('tgSound').onclick=()=>{audioInit();setSound(!SND.on)};
const QLBL={auto:'화질 자동',high:'화질 고',low:'화질 저'};$('tgQ').textContent=QLBL[QPREF]+(QPREF==='auto'?(HI?'(고)':'(저)'):'');
$('tgQ').onclick=()=>{const nx={auto:'high',high:'low',low:'auto'}[QPREF];store.set('radr.q',nx);location.reload()};
// ---------- panel toggles ----------
export function setPanel(name,on){BODY.classList.toggle('no-'+name,!on);
  const b={phases:'tgPhases',info:'tgInfo'}[name];if(b)$(b).classList.toggle('on',on);
  if(name==='ui'){$('tgUI').classList.toggle('on',!on);if(on)syncBarH()}kick()}
export const isOpen=name=>!BODY.classList.contains('no-'+name);
$('tgPhases').onclick=()=>setPanel('phases',!isOpen('phases'));
$('tgInfo').onclick=()=>{if(app.mode!=='learn')api.setMode('learn');else setPanel('info',!isOpen('info'))};
$('tgUI').onclick=()=>setPanel('ui',false);
$('uiRestore').onclick=()=>setPanel('ui',true);
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>setPanel(b.dataset.close,false));
$('rotateTipClose').onclick=()=>BODY.classList.add('no-tip');
if(window.innerWidth<1100||window.innerHeight<=520)setPanel('phases',false);
export function syncBarH(){const h=$('bar').offsetHeight;if(h)document.documentElement.style.setProperty('--barH',h+'px')}
if(window.ResizeObserver)new ResizeObserver(syncBarH).observe($('bar'));
window.addEventListener('resize',syncBarH);syncBarH();
if(COARSE)$('hint').textContent='한 손가락 회전 · 두 손가락 확대·축소·이동 · 장비를 탭하면 제원';
setTimeout(()=>$('hint').classList.add('gone'),9000);
controls.addEventListener('start',()=>{if(app.autoCam)setAuto(false);app.camAnim=null;kick()});
controls.addEventListener('change',kick);
function scrubAt(e){const segs=PH.map(p=>p.sg.getBoundingClientRect());for(let i=0;i<PH.length;i++){const s=segs[i];if(e.clientX<=s.right||i===PH.length-1){const u=clamp((e.clientX-s.left)/s.width,0,1);app.t=PH[i].s+u*PH[i].d;break}}
  app.lastKey='';kick()}
timelineEl.addEventListener('pointerdown',e=>{app.scrubbing=true;timelineEl.setPointerCapture(e.pointerId);scrubAt(e)});
timelineEl.addEventListener('pointermove',e=>{if(app.scrubbing)scrubAt(e)});
timelineEl.addEventListener('pointerup',()=>{app.scrubbing=false});
timelineEl.addEventListener('pointercancel',()=>{app.scrubbing=false});
window.addEventListener('pointerdown',()=>{audioInit();kick()},{passive:true});
document.addEventListener('click',e=>{if(e.target.closest('button'))sfx.click()});
window.addEventListener('keydown',e=>{audioInit();kick();if(e.target.tagName==='INPUT')return;if(!$('modal').hidden){if(e.key==='Escape')api.closeModal();return}
  if(app.mode==='quiz'&&app.QZ&&!app.QZ.answered&&/^[1-4]$/.test(e.key)){const b=$('qOpts').children[+e.key-1];if(b)b.click();return}
  if(app.mode==='quiz'&&app.QZ&&app.QZ.answered&&(e.key==='Enter'||e.code==='Space')){e.preventDefault();const b=$('qNext');if(b)b.click();return}
  if(e.code==='Space'){e.preventDefault();if(app.mode!=='quiz')setPlay(!app.playing)}else if(e.key==='ArrowRight'&&app.mode!=='quiz')$('next').click();else if(e.key==='ArrowLeft'&&app.mode!=='quiz')$('prev').click();
  else if(e.key==='+'||e.key==='=')zoom(0.8);else if(e.key==='-')zoom(1.25);
  else if(e.key==='p'||e.key==='P')$('tgPhases').click();else if(e.key==='i'||e.key==='I')$('tgInfo').click();
  else if(e.key==='m'||e.key==='M')setSound(!SND.on);
  else if(e.key==='h'||e.key==='H')setPanel('ui',!isOpen('ui'))});
// picking
const ray=new THREE.Raycaster(),mv2=new THREE.Vector2();app.downXY=null;
renderer.domElement.addEventListener('pointerdown',e=>{app.downXY=[e.clientX,e.clientY]});
renderer.domElement.addEventListener('pointerup',e=>{if(!app.downXY)return;const d=Math.hypot(e.clientX-app.downXY[0],e.clientY-app.downXY[1]);app.downXY=null;if(d>8)return;
  const r=renderer.domElement.getBoundingClientRect();mv2.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
  camera.updateMatrixWorld();ray.setFromCamera(mv2,camera);
  const hits=ray.intersectObjects(EQ_ORDER.map(k=>EQ[k].g),true);const k=hits.length?hits[0].object.userData.eq:null;
  if(!k&&app.mode!=='quiz'&&app.method==='ffm'&&matMeshes()[0].parent.visible&&ray.intersectObjects(matMeshes(),true).length){ffmCard();return}
  if(app.mode==='quiz'){if(app.QZ&&!app.QZ.answered&&app.QZ.list[app.QZ.i].find&&k)api.answerFind(k);return}
  if(k)select(k,false)});

// late-bound for modules loaded earlier
Object.assign(api, { $, setPanel, setMethod });
