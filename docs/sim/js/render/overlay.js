// Measurement lines and screen labels.
import { app } from '../core/state.js';
import { PI } from '../core/util.js';
import { EQ, EQ_ORDER } from '../core/equipment.js';
import { C, camera, scene } from './stage.js';

const dimGroup=new THREE.Group();scene.add(dimGroup);
export const DM={};
function lineMat(c,dashed){const o={color:C(c),depthTest:false,transparent:true,toneMapped:false};return dashed?new THREE.LineDashedMaterial(Object.assign(o,{dashSize:.5,gapSize:.35})):new THREE.LineBasicMaterial(o)}
function mkLine(pts,c,dashed,loop){const g=new THREE.BufferGeometry().setFromPoints(pts);const l=loop?new THREE.LineLoop(g,lineMat(c,dashed)):new THREE.Line(g,lineMat(c,dashed));if(dashed)l.computeLineDistances();l.renderOrder=10;return l}
function circle(r,y,n){const a=[];for(let i=0;i<n;i++){const t=i/n*PI*2;a.push(new THREE.Vector3(Math.cos(t)*r,y,Math.sin(t)*r))}return a}
export function buildDims(){
  while(dimGroup.children.length){const c=dimGroup.children.pop();c.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
  const {R,D,L,upR,S}=app.SC;const y=L+0.12;
  DM.ring=mkLine(circle(R,y,72),0xf0b429,false,true);
  DM.dia=new THREE.Group();DM.dia.add(mkLine([new THREE.Vector3(-R,y,0),new THREE.Vector3(R,y,0)],0xf0b429));
  [-R,R].forEach(x=>DM.dia.add(mkLine([new THREE.Vector3(x,y-0.35,0),new THREE.Vector3(x,y+0.35,0)],0xf0b429)));
  DM.depth=mkLine([new THREE.Vector3(0,0,0),new THREE.Vector3(0,-D,0)],0x5cc8e0);
  DM.depthTick=mkLine([new THREE.Vector3(-0.4,-D,0),new THREE.Vector3(0.4,-D,0)],0x5cc8e0);
  DM.up=mkLine(circle(upR,0.12,90),0xffffff,true,true);
  DM.sq=mkLine([new THREE.Vector3(-S,0.08,-S),new THREE.Vector3(S,0.08,-S),new THREE.Vector3(S,0.08,S),new THREE.Vector3(-S,0.08,S)],0xffffff,true,true);
  [DM.ring,DM.dia,DM.depth,DM.depthTick,DM.up,DM.sq].forEach(o=>dimGroup.add(o));
}

// ---------- labels ----------
const labelsEl=document.getElementById('labels');
export function mkLabel(cls,text){const d=document.createElement('div');d.className='lbl '+cls;d.textContent=text;labelsEl.appendChild(d);return d}
EQ_ORDER.forEach(k=>{EQ[k].lbl=mkLabel('',EQ[k].short)});
export const jetLbl=mkLabel('active','항공기 이륙 · 운용 재개');
export const crewLbl=mkLabel('','측정 요원');
export const sigLbl=mkLabel('','신호수');
export const zoneLbl=mkLabel('zone','장비 대기 지역');
export const DL={dia:mkLabel('dim d-amber',''),depth:mkLabel('dim d-cyan',''),up:mkLabel('dim d-white',''),sq:mkLabel('dim d-white','')};
const v3=new THREE.Vector3();
app.W=1;app.H=1;
export function place(el,x,y,z,show){if(!show){if(el._v!==0){el.style.display='none';el._v=0}return}
  v3.set(x,y,z).project(camera);if(v3.z>1||v3.z<-1){if(el._v!==0){el.style.display='none';el._v=0}return}
  if(el._v!==1){el.style.display='';el._v=1}
  el.style.transform=`translate(${((v3.x*.5+.5)*app.W)|0}px,${((-v3.y*.5+.5)*app.H)|0}px) translate(-50%,${el.classList.contains('dim')?'-50%':'-100%'})`}
