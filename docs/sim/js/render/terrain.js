// Deformable crater patch, damage decals and cross-section view.
import { app, api } from '../core/state.js';
import { PI, clamp, lerp, mulberry32, vnoise } from '../core/util.js';
import { HI } from '../core/quality.js';
import { T_BLAST, winU } from '../core/procedure.js';
import { C, scene } from './stage.js';
import { TEX } from './textures.js';
import { GU, N, PATCH, RES, groundMat } from './airfield.js';

const NV=N*N;
const patchGeo=new THREE.BufferGeometry();
const pPos=new Float32Array(NV*3),pCol=new Float32Array(NV*3),pW=new Float32Array(NV*4),pX=new Float32Array(NV*2),pUV=new Float32Array(NV*2);
const idx=[];for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){const a=j*N+i,b=a+1,c=a+N,d=c+1;idx.push(a,c,b,b,c,d)}
for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;const x=-PATCH+i*RES,z=-PATCH+j*RES;pPos[k*3]=x;pPos[k*3+2]=z;pUV[k*2]=x/10;pUV[k*2+1]=(z-2.5)/10}
patchGeo.setIndex(idx);
patchGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));
patchGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
patchGeo.setAttribute('uv',new THREE.BufferAttribute(pUV,2));
patchGeo.setAttribute('aW',new THREE.BufferAttribute(pW,4));
patchGeo.setAttribute('aX',new THREE.BufferAttribute(pX,2));
const SECTION_PLANE=new THREE.Plane(new THREE.Vector3(0,0,-1),0);
const patchMat=groundMat({side:THREE.DoubleSide});
const patch=new THREE.Mesh(patchGeo,patchMat);patch.receiveShadow=true;patch.castShadow=true;scene.add(patch);
const H0=new Float32Array(NV),RAD=new Float32Array(NV),NZ=new Float32Array(NV),HF=new Float32Array(NV);
export function craterH(x,z){const {R,D,L,upR}=app.SC;const r=Math.hypot(x,z);let h=0;
  if(r<R)h-=D*(1-(r/R)*(r/R));
  h+=L*Math.exp(-Math.pow((r-R)/(0.35*R),2))*(r<R?Math.pow(r/R,4):1);
  if(r<upR*1.1)h+=(vnoise(x*1.3,z*1.3)-.5)*0.22*Math.max(0,1-r/(upR*1.1));
  if(r<R*1.05)h+=(vnoise(x*3.1+5,z*3.1)-.5)*0.18;
  return h}
app.damageCanvas=null;
function buildDamage(){const S=HI?1024:512;if(!app.damageCanvas){app.damageCanvas=document.createElement('canvas');app.damageCanvas.width=app.damageCanvas.height=S;GU.tDamage.value=new THREE.CanvasTexture(app.damageCanvas)}
  const {R,upR}=app.SC;const px=x=>(x+PATCH)/(2*PATCH)*S,py=z=>(1-(z+PATCH)/(2*PATCH))*S,sc=S/(2*PATCH);
  const cr=document.createElement('canvas');cr.width=cr.height=S;const a=cr.getContext('2d');a.fillStyle='#000';a.fillRect(0,0,S,S);
  const so=document.createElement('canvas');so.width=so.height=S;const b=so.getContext('2d');b.fillStyle='#000';b.fillRect(0,0,S,S);
  const r=mulberry32(app.SC.key.length*977+5);
  // radial + branching cracks
  a.strokeStyle='#fff';a.lineCap='round';a.lineJoin='round';
  function crack(x,z,ang,len,w,depth){let cx=x,cz=z;a.lineWidth=w*sc;a.beginPath();a.moveTo(px(cx),py(cz));const st=0.35;
    for(let s=0;s<len;s+=st){ang+=(r()-.5)*0.6;cx+=Math.cos(ang)*st;cz+=Math.sin(ang)*st;a.lineTo(px(cx),py(cz));
      if(depth<2&&r()<0.07)crack(cx,cz,ang+(r()<.5?-1:1)*(0.5+r()*0.6),(len-s)*0.5,w*0.6,depth+1)}a.stroke()}
  const nc=14+Math.round(R*2);for(let i=0;i<nc;i++){const an=i/nc*PI*2+r()*0.3;crack(Math.cos(an)*R*0.95,Math.sin(an)*R*0.95,an,(upR-R)*(0.8+r()*0.7),0.05+r()*0.04,0)}
  for(let i=0;i<3;i++){const rr=R*(1.15+i*0.25);a.lineWidth=(0.035)*sc;a.beginPath();let st=r()*PI*2;const len=PI*(0.6+r()*0.9);
    for(let t2=0;t2<=len;t2+=0.06){const q=rr*(1+(r()-.5)*0.04);const xx=px(Math.cos(st+t2)*q),yy=py(Math.sin(st+t2)*q);t2?a.lineTo(xx,yy):a.moveTo(xx,yy)}a.stroke()}
  // soot / blast scorch with radial streaks
  const g=b.createRadialGradient(px(0),py(0),R*0.3*sc,px(0),py(0),R*2.4*sc);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.45,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');
  b.fillStyle=g;b.fillRect(0,0,S,S);
  for(let i=0;i<90;i++){const an=r()*PI*2,l=R*(1.4+r()*2.2),w=0.04+r()*0.1;b.fillStyle=`rgba(255,255,255,${0.08+r()*0.18})`;b.beginPath();b.moveTo(px(0),py(0));
    b.lineTo(px(Math.cos(an-w)*l),py(Math.sin(an-w)*l));b.lineTo(px(Math.cos(an+w)*l*0.9),py(Math.sin(an+w)*l*0.9));b.fill()}
  const A=a.getImageData(0,0,S,S).data,B=b.getImageData(0,0,S,S).data;const ctx=app.damageCanvas.getContext('2d');const out=ctx.createImageData(S,S);const o=out.data;
  for(let i=0;i<S*S;i++){const x=i%S,y=(i/S)|0;const n=vnoise(x*0.03,y*0.03);o[i*4]=A[i*4];o[i*4+1]=B[i*4]*(0.55+0.7*n);o[i*4+2]=0;o[i*4+3]=255}
  ctx.putImageData(out,0,0);GU.tDamage.value.needsUpdate=true;GU.uUpR.value=upR;GU.uS.value=app.SC.S}
export function precomputePatch(){
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,x=-PATCH+i*RES,z=-PATCH+j*RES;
    H0[k]=craterH(x,z);RAD[k]=Math.hypot(x,z);NZ[k]=vnoise(x*2.1+9,z*2.1-3)}
  buildDamage();
}
app.lastKey='';
export const ST={};
export function computeState(t){
  ST.blast=clamp((t-T_BLAST)/0.3,0,1);
  ST.measure=winU(1,t,.3,.55);
  ST.debris=t<T_BLAST?0:1;
  ST.cut=winU(3,t,.12,.88)*4;
  ST.exc=winU(4,t,.08,.92);
  ST.fill=winU(5,t,.25,.9);
  ST.comp=winU(6,t,.1,.9);
  const ffm=app.method==="ffm";
  ST.conc=ffm?0:winU(7,t,.12,.88);
  ST.cure=ffm?0:winU(8,t,0,1);
  ST.unfold=ffm?winU(7,t,.06,.36):0;
  ST.hook=ffm?winU(7,t,.40,.50):0;
  ST.tow=ffm?winU(7,t,.50,.84):0;
  ST.anchor=ffm?winU(8,t,.12,.9):0;
  ST.sweep=winU(9,t,.08,.92);
  ST.mark=winU(10,t,.1,.45);
  ST.fillTop=ffm?(ST.comp>0?lerp(0.06,0.0,ST.comp):lerp(-app.SC.D-0.05,0.06,ST.fill))
    :(ST.comp>0?lerp(-0.24,-0.30,ST.comp):lerp(-app.SC.D-0.05,-0.24,ST.fill));
}
export function updatePatch(){
  const {R,S,slab,upR}=app.SC;const b=ST.blast;
  const fillOn=ST.fill>0,fillTop=ST.fillTop;const concOn=ST.conc>0,cx=-S+ST.conc*2*S;
  const excW=3,excFront=ST.exc*(2*S+excW);const cure=ST.cure;
  for(let j=0;j<N;j++){for(let i=0;i<N;i++){const x=-PATCH+i*RES;const k=j*N+i;
    const h0=H0[k]*b;let h=h0;let type=0;const r=RAD[k];
    if(b>0){if(r<R*1.03)type=1;else if(r<upR)type=2}
    const z=-PATCH+j*RES;const inside=Math.abs(x)<=S+1e-6&&Math.abs(z)<=S+1e-6;
    if(inside){
      const a=clamp((excFront-(x+S))/excW,0,1);
      if(a>0){h=lerp(h0,Math.min(h0,-slab),a);if(a>.5)type=3}
      if(fillOn&&fillTop>h){h=fillTop;type=4}
      if(concOn&&x<=cx){h=0;type=5}
    }else if(ST.exc>0){h=h0*(1-ST.exc)}
    HF[k]=h;pPos[k*3+1]=h;
    const n=NZ[k];let w0=0,w1=0,w2=0,w3=0,tint=1,wet=0,orig=1;
    switch(type){
      case 0:w0=1;break;
      case 1:w1=1;tint=clamp(1+h*0.17,0.42,1)*(0.8+n*0.35);break;
      case 2:w0=1;tint=0.88+n*0.1;break;
      case 3:w1=1;orig=0;tint=(1.05+n*0.25)*clamp(1+h*0.12,0.6,1);break;
      case 4:w2=1;orig=0;tint=(1-0.18*ST.comp)*(0.92+n*0.14);break;
      default:w3=1;orig=0;tint=lerp(0.55,1.0,cure)*(0.97+n*0.06);wet=(1-cure)*0.9;
    }
    pW[k*4]=w0;pW[k*4+1]=w1;pW[k*4+2]=w2;pW[k*4+3]=w3;pX[k*2]=wet;pX[k*2+1]=orig;
    pCol[k*3]=tint;pCol[k*3+1]=tint;pCol[k*3+2]=tint*(type===5?1.0:0.99);
  }}
  const A=patchGeo.attributes;A.position.needsUpdate=A.color.needsUpdate=A.aW.needsUpdate=A.aX.needsUpdate=true;
  patchGeo.computeVertexNormals();patchGeo.computeBoundingSphere();
  GU.uBlast.value=b;GU.uCut.value=ST.cut;GU.uConcOn.value=concOn?1:0;GU.uConcX.value=cx;GU.uMarkX.value=ST.mark>0?-S-3+ST.mark*(2*S+6):-999;
  if(app.sectionOn)updateSection();
}
export function groundAt(x,z){if(Math.abs(x)>=PATCH-RES||Math.abs(z)>=PATCH-RES)return 0;
  const fi=(x+PATCH)/RES,fj=(z+PATCH)/RES;const i=Math.floor(fi),j=Math.floor(fj),u=fi-i,v=fj-j;
  const k=j*N+i;return lerp(lerp(HF[k],HF[k+1],u),lerp(HF[k+N],HF[k+N+1],u),v)}

// ---------- cross-section face ----------
app.sectionOn=false;
const SEC_ROWS=48,SEC_BOT=-5.2;
const secGeo=new THREE.BufferGeometry();
const sPos=new Float32Array(N*(SEC_ROWS+1)*3),sCol=new Float32Array(N*(SEC_ROWS+1)*3);
{const si=[];for(let r=0;r<SEC_ROWS;r++)for(let i=0;i<N-1;i++){const a=r*N+i,b=a+1,c=a+N,d=c+1;si.push(a,b,c,b,d,c)}secGeo.setIndex(si)}
secGeo.setAttribute('position',new THREE.BufferAttribute(sPos,3));secGeo.setAttribute('color',new THREE.BufferAttribute(sCol,3));
const secMesh=new THREE.Mesh(secGeo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false}));
secMesh.visible=false;scene.add(secMesh);
const secFloor=new THREE.Mesh(new THREE.PlaneGeometry(PATCH*2,PATCH),new THREE.MeshStandardMaterial({color:C(0x3a2e24),roughness:1,map:TEX.soil}));secFloor.rotation.x=-PI/2;secFloor.position.set(0,SEC_BOT+0.01,PATCH/2);secFloor.visible=false;scene.add(secFloor);
const secWalls=new THREE.Group();[-1,1].forEach(s=>{const w=new THREE.Mesh(new THREE.PlaneGeometry(PATCH,-SEC_BOT),new THREE.MeshStandardMaterial({color:C(0x5a4632),roughness:1,map:TEX.soil,side:THREE.DoubleSide}));w.rotation.y=PI/2;w.position.set(s*PATCH,SEC_BOT/2,PATCH/2);secWalls.add(w)});secWalls.visible=false;scene.add(secWalls);
const secEdge=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffffff,toneMapped:false}));secEdge.visible=false;scene.add(secEdge);
const LIN=v=>Math.pow(v,2.2);
function updateSection(){
  const {S,slab,cap,R,upR}=app.SC;const j0=Math.round(PATCH/RES);const cx=-S+ST.conc*2*S;const top=app.SC.L+0.3;
  const edgePts=[];
  for(let r=0;r<=SEC_ROWS;r++){const yg=SEC_BOT+(top-SEC_BOT)*r/SEC_ROWS;
    for(let i=0;i<N;i++){const x=-PATCH+i*RES;const k=j0*N+i;const hs=HF[k];const y=Math.min(yg,hs);const v=r*N+i;
      sPos[v*3]=x;sPos[v*3+1]=y;sPos[v*3+2]=0;
      const inside=Math.abs(x)<=S;const orig=H0[k]*ST.blast;let c;
      if(inside&&ST.conc>0&&x<=cx&&y>-cap-0.02){const q=lerp(0.38,0.8,ST.cure);c=[q,q,q-0.02]}
      else if(inside&&ST.fill>0&&y<=ST.fillTop+0.01&&y>Math.min(orig,-slab)-0.05)c=ST.comp>0?[0.52,0.50,0.45]:[0.62,0.59,0.53];
      else if(y>-slab&&!(ST.blast>0&&Math.abs(x)<upR))c=[0.58,0.58,0.57];
      else if(y>-slab&&ST.blast>0&&Math.abs(x)<upR&&Math.abs(x)>=R)c=[0.45,0.45,0.44];
      else if(y>-1.2)c=[0.56,0.46,0.33];
      else c=[0.42,0.32,0.23];
      if(ST.blast>0&&Math.abs(x)<R*1.3&&y<0&&y>orig-0.6&&y<=-slab&&!(inside&&ST.fill>0&&y<=ST.fillTop))c=[c[0]*0.82,c[1]*0.8,c[2]*0.8];
      const sh=0.9+0.1*((r*7+i)%3)/2;
      sCol[v*3]=LIN(c[0]*sh);sCol[v*3+1]=LIN(c[1]*sh);sCol[v*3+2]=LIN(c[2]*sh);
      if(r===0)edgePts.push(new THREE.Vector3(x,hs+0.01,0.01));
    }}
  secGeo.attributes.position.needsUpdate=true;secGeo.attributes.color.needsUpdate=true;secGeo.computeBoundingSphere();
  secEdge.geometry.dispose();secEdge.geometry=new THREE.BufferGeometry().setFromPoints(edgePts);
}
export function setSection(on){app.sectionOn=on;secMesh.visible=on;secEdge.visible=on;secFloor.visible=on;secWalls.visible=on;
  patchMat.clippingPlanes=on?[SECTION_PLANE]:[];patchMat.needsUpdate=true;
  api.debrisMat.clippingPlanes=patchMat.clippingPlanes;api.debrisMat.needsUpdate=true;api.fod.material.clippingPlanes=patchMat.clippingPlanes;api.fod.material.needsUpdate=true;if(api.ffmClip)api.ffmClip(patchMat.clippingPlanes);
  document.getElementById('camSection').classList.toggle('on',on);app.lastKey='';}
