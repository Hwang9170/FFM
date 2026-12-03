// FFM (folded fiberglass mat): 3D mat panels, tow bar, chains, anchor bolts,
// the anchoring crew, and the per-frame animation of steps 07–08 in FFM mode.
import { app, api } from '../core/state.js';
import { PI, clamp, lerp, sm } from '../core/util.js';
import { HI } from '../core/quality.js';
import { P, phU } from '../core/procedure.js';
import { EQ } from '../core/equipment.js';
import { C, scene } from './stage.js';
import { canvasTex } from './textures.js';
import { M, STEEL, DARK } from './materials.js';
import { buildFigure, animFigure } from './models.js';
import { emit } from './effects.js';
import { mkLabel, place } from './overlay.js';

const TH=0.04;            // panel thickness drawn (exaggerated slightly so it reads in 3D)
const Y0=0.02;            // mat underside above the pavement
const SPACING=1.5;        // anchor spacing along the edge (teaching example)
const INSET=0.3;          // anchor distance in from the mat edge

const matTex=canvasTex((x,w,h)=>{x.fillStyle='#a59c76';x.fillRect(0,0,w,h);
  for(let i=0;i<5200;i++){const v=150+Math.random()*50|0;x.fillStyle=`rgba(${v},${v-8},${v-40},${0.08+Math.random()*0.12})`;x.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1)}
  x.strokeStyle='rgba(70,64,40,.18)';x.lineWidth=1;for(let i=0;i<w;i+=8){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke()}
  for(let j=0;j<h;j+=8){x.beginPath();x.moveTo(0,j);x.lineTo(w,j);x.stroke()}
  x.fillStyle='rgba(40,38,30,.75)';for(let j=12;j<h;j+=48){x.beginPath();x.arc(10,j,3,0,PI*2);x.fill();x.beginPath();x.arc(w-10,j,3,0,PI*2);x.fill()}},256,1024,true);
matTex.wrapS=matTex.wrapT=THREE.RepeatWrapping;
const MAT=new THREE.MeshStandardMaterial({color:C(0xd8d0b0),map:matTex,roughness:.62,metalness:.05,envMapIntensity:.6});
const EDGE=M(0x5f5a45,{roughness:.8});
const HINGE=M(0x3b3d3f,{metalness:.6,roughness:.45});
const BAR=M(0xe0a526,{metalness:.35,roughness:.45});
const CHAIN=M(0x5d6266,{metalness:.85,roughness:.35});
const PAINT=new THREE.MeshStandardMaterial({color:C(0xeeeeea),roughness:.6});
const BOLT=M(0x9aa0a4,{metalness:.9,roughness:.3});

const root=new THREE.Group();root.visible=false;scene.add(root);
const matG=new THREE.Group();root.add(matG);
let panels=[],anchors=null,anchorList=[],sides=[],bar=null,chains=[],stripe=null;
const F=app.FFM={};

function clearGroup(g){while(g.children.length){const c=g.children.pop();c.traverse(o=>{if(o.geometry)o.geometry.dispose()})}}
export function buildFFM(){
  clearGroup(matG);if(anchors){root.remove(anchors);anchors.geometry.dispose()}
  const {S,matL,matW,matN}=app.SC;const pw=matL/matN;
  Object.assign(F,{L:matL,W:matW,n:matN,pw,xs:-(S+2+matL/2)});F.D=-F.xs;
  panels=[];
  for(let j=0;j<matN;j++){
    const pivot=new THREE.Group();matG.add(pivot);
    const body=new THREE.Group();pivot.add(body);
    const geo=new THREE.BoxGeometry(pw-0.02,TH,matW);
    const m=new THREE.Mesh(geo,[EDGE,EDGE,MAT,MAT,EDGE,EDGE]);m.castShadow=true;m.receiveShadow=true;body.add(m);
    const tx=matTex.clone();tx.needsUpdate=true;tx.repeat.set(1,matW/16);m.material=[EDGE,EDGE,new THREE.MeshStandardMaterial({color:MAT.color,map:tx,roughness:.62,metalness:.05,envMapIntensity:.6}),MAT,EDGE,EDGE];
    // hinge strip along the leading edge of each panel (except the last)
    if(j<matN-1){const hg=new THREE.Mesh(new THREE.BoxGeometry(0.1,TH*1.3,matW-0.3),HINGE);hg.position.set(pw/2-0.02,0,0);hg.castShadow=true;body.add(hg)}
    panels.push({pivot,body});
  }
  // tow bar across the leading (+x) edge, with chain bridle to the loader
  bar=new THREE.Group();matG.add(bar);
  const beam=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.22,matW+0.4),BAR);beam.castShadow=true;bar.add(beam);
  [-1,1].forEach(s=>{const e=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.08,0.5),STEEL);e.position.set(-0.2,-0.08,s*(matW/2-0.6));bar.add(e)});
  for(let i=-3;i<=3;i++){const c=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.25,6),DARK);c.position.set(-0.22,0,i*matW/7);bar.add(c)}
  bar.position.set(matL/2+0.15,Y0+0.13,0);
  chains.forEach(c=>{root.remove(c);c.geometry.dispose()});chains=[-1,1].map(()=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,1,6),CHAIN);c.castShadow=true;root.add(c);return c});
  // repainted centerline on the mat (same dash pattern as the runway: painted where mod(x+1000,50)<=30)
  stripe=new THREE.Mesh(new THREE.PlaneGeometry(1,0.9),PAINT);stripe.rotation.x=-PI/2;stripe.receiveShadow=true;matG.add(stripe);
  // anchors: one row per side, inset from the edge, all on existing pavement outside the repair
  const hx=matL/2-INSET,hz=matW/2-INSET;const nx=Math.floor(2*hx/SPACING)+1,nz=Math.floor(2*hz/SPACING)+1;
  const line=(n,f)=>Array.from({length:n},(_,i)=>f(n>1?i/(n-1):0.5));
  sides=[
    line(nx,u=>[lerp(-hx,hx,u), hz]),                       // +z edge (corners included)
    line(nx,u=>[lerp(hx,-hx,u),-hz]),                       // -z edge
    line(nz,u=>[ hx,lerp(hz,-hz,u)]).slice(1,-1),           // +x edge (leading)
    line(nz,u=>[-hx,lerp(-hz,hz,u)]).slice(1,-1)            // -x edge (trailing)
  ];
  anchorList=[];sides.forEach((sd,si)=>sd.forEach((p,i)=>anchorList.push({x:p[0],z:p[1],side:si,i})));
  F.anchorN=anchorList.length;
  const ag=new THREE.CylinderGeometry(0.07,0.09,0.05,10);
  anchors=new THREE.InstancedMesh(ag,BOLT,anchorList.length);anchors.castShadow=true;root.add(anchors);
  const d=new THREE.Object3D();anchorList.forEach((a,k)=>{d.position.set(a.x,Y0+TH+0.02,a.z);d.updateMatrix();anchors.setMatrixAt(k,d.matrix)});
  anchors.count=0;anchors.instanceMatrix.needsUpdate=true;
  F.placed=0;
}

// crew: three general hands and one signal person (lime vest)
const crew=[buildFigure(),buildFigure(),buildFigure(),buildFigure(new THREE.MeshStandardMaterial({color:C(0xc8e83a),roughness:.7,emissive:C(0x1a2000)}))];
crew.forEach(c=>{c.g.visible=false;c.g.traverse(m=>{if(m.isMesh)m.castShadow=true});scene.add(c.g);c.p=null});
const matLbl=mkLabel('','FFM 매트');const crewLbl=mkLabel('','앵커 고정조');const sigLbl=mkLabel('','유도요원');const barLbl=mkLabel('','견인 빔');

function setCrew(c,x,z,a,pose){const d=c.p?Math.hypot(x-c.p.x,z-c.p.z):0;c.p={x,z};c.g.visible=true;c.g.position.set(x,0,z);c.g.rotation.y=a;animFigure(c,d<2?d:0,pose||(d>0.002?'walk':'stand'))}
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_y=new THREE.Vector3(0,1,0);
const _d=new THREE.Vector3(),_e=new THREE.Vector3();
function chainBetween(c,a,b){_d.copy(b).sub(a);const L=_d.length();c.position.copy(a).addScaledVector(_d,0.5);c.scale.set(1,L,1);c.quaternion.setFromUnitVectors(_y,_d.normalize())}

export function matPose(ST){return F.xs+F.D*ST.tow}   // mat center x

// lay out panels for unfold progress f∈[0,1] (accordion: the folded stack rides over each hinge)
function layPanels(f){const n=F.n,pw=F.pw,x0=-F.L/2;const g=f*(n-1);const k=Math.min(n-2,Math.floor(g)),a=f>=1?1:g-k;
  const th=Math.PI*(1-sm(a));
  panels.forEach((p,j)=>{
    if(j<=k||f>=1){p.pivot.position.set(x0+j*pw,Y0+TH,0);p.pivot.rotation.z=0;p.body.position.set(pw/2,-TH/2,0);return}
    const h=x0+(k+1)*pw;
    if(j===k+1){p.pivot.position.set(h,Y0+TH,0);p.pivot.rotation.z=th;p.body.position.set(pw/2,-TH/2,0);return}
    // remaining stack, horizontal, following the far edge of the flipping panel
    const m=j-(k+2);const cx=h+Math.cos(th)*pw/2;const cy=Y0+TH*(2+m)+Math.sin(th)*pw*0.5+TH*0.5;
    p.pivot.position.set(cx-pw/2,cy,0);p.pivot.rotation.z=0;p.body.position.set(pw/2,0,0)});
}

export function updateFFM(ST,dt,live){
  const on=app.method==='ffm'&&app.t>=P(7,0.02);root.visible=on;
  const u7=phU(7,app.t),u8=phU(8,app.t);const showCrew=on&&(u7<1||u8<0.97);
  crew.forEach(c=>{if(!showCrew){c.g.visible=false;c.p=null}});
  if(!on){[matLbl,crewLbl,sigLbl,barLbl].forEach(l=>place(l,0,0,0,false));return}
  const X=matPose(ST);matG.position.x=X;layPanels(ST.unfold);
  const L=F.L,W=F.W,front=X+L/2,back=X-L/2;
  // tow bar & chains
  bar.visible=u7>=0.40&&u8<0.08;
  const chainOn=u7>=0.46&&u7<0.88;
  if(chainOn){const ld=EQ.loader;ld.g.updateMatrixWorld(true);_a.set(-3.95,0.9,0);ld.g.localToWorld(_a);
    [-1,1].forEach((s,i)=>{_e.set(front+0.2,Y0+0.15,s*(W/2-0.6));chainBetween(chains[i],_e,_a);chains[i].visible=true})}
  else chains.forEach(c=>c.visible=false);
  // centerline repaint on the mat during step 10 (painter drives along z=0)
  const mk=ST.mark>0?-app.SC.S-3+ST.mark*(2*app.SC.S+6):-999;
  const s0=Math.max(back,0),s1=Math.min(front,mk);
  stripe.visible=app.t>=P(10,0)&&s1>s0+0.05;if(stripe.visible){stripe.scale.x=s1-s0;stripe.position.set((s0+s1)/2-X,Y0+TH+0.006,0)}
  // anchors (positions are in world coords; the mat is at x=0 by then)
  const g=clamp(ST.anchor,0,1);let placed=0;const per=sides.map(sd=>{const q=g*sd.length;return {q,idx:Math.min(sd.length-1,Math.floor(q)),fr:q-Math.floor(q)}});
  anchorList.forEach(a=>{const p=per[a.side];if(a.i<p.idx||(a.i===p.idx&&(p.fr>=0.7||g>=1)))placed++});
  // instances are listed side by side, so count by side
  {let k=0;const d=new THREE.Object3D();sides.forEach((sd,si)=>{const p=per[si];sd.forEach((pt,i)=>{const shown=app.t>=P(8,0)&&(i<p.idx||(i===p.idx&&(p.fr>=0.7||g>=1)));
      d.position.set(pt[0],shown?Y0+TH+0.02:-50,pt[1]);d.updateMatrix();anchors.setMatrixAt(k++,d.matrix)})});anchors.count=k;anchors.instanceMatrix.needsUpdate=true}
  F.placed=app.t>=P(8,0)?placed:0;
  // crew choreography
  const hingeX=X-L/2+Math.min(F.n-1,ST.unfold*(F.n-1)+1)*F.pw;
  if(u7<1&&u7>=0.02){
    if(u7<0.40){ // unfolding: two hands on each side walk the hinge forward
      [[0,1],[1,-1],[2,1],[3,-1]].forEach(([ci,s],j)=>{const x=hingeX-(j>1?F.pw*0.8:0)-0.2;setCrew(crew[ci],x,s*(W/2+0.55),s>0?-PI/2:PI/2,'hold')});
    }else if(u7<0.50){ // hooking up the tow bar
      setCrew(crew[0],front+0.7,W/2-0.6,PI,'hold');setCrew(crew[1],front+0.7,-W/2+0.6,PI,'hold');
      setCrew(crew[2],front-2,W/2+1.2,0,'stand');setCrew(crew[3],front+6,W/2+4,PI*0.75,'wave');
    }else{ // towing: walk alongside, signal person ahead
      setCrew(crew[0],front-1,W/2+1.3,0);setCrew(crew[1],front-1,-W/2-1.3,0);
      setCrew(crew[2],back+1,W/2+1.3,0);setCrew(crew[3],front+5,W/2+4.5,PI*0.75,u7<0.86?'wave':'stand');
      if(live&&u7<0.84&&Math.random()<dt*10)emit(back,0.15,(Math.random()-.5)*W,{s0:0.4,s1:2,life:1.4,a:0.18,spread:0.8,col:[0.7,0.68,0.62]});
    }
  }else if(u8>=0&&u8<0.97){ // anchoring: one crew per side, drilling then stepping to the next hole
    sides.forEach((sd,si)=>{const p=per[si];const c=crew[si];const a=sd[p.idx],b=sd[Math.min(sd.length-1,p.idx+1)];
      const w=p.fr>0.75?sm((p.fr-0.75)/0.25):0;let x=lerp(a[0],b[0],w),z=lerp(a[1],b[1],w);
      const out=si===0?[0,0.55]:si===1?[0,-0.55]:si===2?[0.55,0]:[-0.55,0];x+=out[0];z+=out[1];
      const face=Math.atan2(out[1],-out[0])+PI;setCrew(c,x,z,face,u8<0.12?'walk':(w>0?'walk':'hold'));
      if(live&&ST.anchor>0&&ST.anchor<1&&p.fr<0.7&&Math.random()<dt*12)emit(a[0],0.15,a[1],{s0:0.2,s1:1.1,life:1,a:0.35,vy:0.5,jit:0.6,spread:0.15,col:[0.85,0.85,0.82]})});
  }
  // labels
  const show=app.showLabels&&app.mode!=='quiz';
  place(matLbl,X-L/2+1.5,1.4,W/2-1,show&&(u7<1||u8<1));
  place(barLbl,front+0.2,1.2,0,show&&bar.visible&&u7<0.6);
  place(sigLbl,crew[3].g.position.x,2.4,crew[3].g.position.z,show&&crew[3].g.visible&&u7>=0.40&&u7<1);
  place(crewLbl,crew[0].g.position.x,2.4,crew[0].g.position.z,show&&crew[0].g.visible&&u8>=0&&u8<0.97);
}
export const matMeshes=()=>[matG];
export function ffmClip(planes){[MAT,EDGE,HINGE,BAR,PAINT,BOLT,CHAIN].forEach(m=>{m.clippingPlanes=planes;m.needsUpdate=true});
  matG.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{m.clippingPlanes=planes;m.needsUpdate=true})})}

// spec card for the mat kit (shown in the equipment panel)
export function ffmCard(){const $=api.$;const {matL,matW,matN,S}=app.SC;
  $('eqCard').hidden=false;$('eqName').textContent='FFM 접이식 유리섬유 매트';
  $('eqRole').textContent='경첩으로 이어진 유리섬유 강화 패널을 펼쳐 조립하고, 다짐한 쇄석 보수면 위에 덮어 항공기 바퀴가 직접 골재를 밟지 않게 하고 FOD를 막는다. 가장자리는 기존 포장에 앵커 볼트로 고정한다.';
  $('eqSpecs').innerHTML=[['영문 명칭','Folded Fiberglass Mat (FFM)'],['구성','유리섬유 강화 패널 + 힌지, 연결 볼트, 견인 빔, 앵커 볼트'],
    ['이 장면의 매트',`${matL.toFixed(1)} × ${matW.toFixed(1)} m · 패널 ${matN}장`],['덮는 범위',`보수 구역(${(2*S).toFixed(1)} m)보다 사방 1.5 m 크게`],
    ['고정',`둘레 앵커 볼트 ${F.anchorN}개 (간격 약 ${SPACING} m)`],['포설 장비','휠로더 견인 + 공병 4명'],['운반','접은 상태로 묶어 운반']]
    .map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')+'<tr><td colspan="2" style="text-align:left;font-family:var(--sans);color:var(--muted);font-size:12px;padding-top:8px">규격·간격은 교육용 예시값입니다. 실제 키트 규격과 포설 절차는 부대 교범과 기술지시서를 따릅니다.</td></tr>';
  app.selected=null;app.follow=false;$('eqFollow').classList.remove('on');$('eqFollow').hidden=true;api.setPanel('info',true);api.setPanel('ui',true);$('info').scrollTop=0;
  if(!app.PG.ffmCard){app.PG.ffmCard=true;api.save();api.addXP(10,'FFM 매트 제원 확인')}}

Object.assign(api,{ffmClip,ffmCard});
