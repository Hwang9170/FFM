// Runway, ground shader, markings and airfield scenery.
import { PI, hash2, mulberry32, vnoise } from '../core/util.js';
import { HI } from '../core/quality.js';
import { EQ_ORDER } from '../core/equipment.js';
import { C, scene } from './stage.js';
import { TEX, canvasTex } from './textures.js';
import { DARK, GLASS, M, STEEL, addMesh, box, cylY, paint, rbox } from './materials.js';

export const RW_HALF=22.5, PATCH=20, RES=0.25, N=Math.round(PATCH*2/RES)+1, RW_LEN=900;
// world-space shading shared by every concrete surface, so the repair patch is seamless with the runway
export const GU={tSoil:{value:TEX.soil},tSoilN:{value:TEX.soilN},tGravel:{value:TEX.gravel},tGravelN:{value:TEX.gravelN},tFresh:{value:TEX.fresh},tFreshN:{value:TEX.freshN},
  tMacro:{value:TEX.macro},tDamage:{value:null},uBlast:{value:0},uS:{value:5},uCut:{value:0},uConcX:{value:-99},uConcOn:{value:0},uMarkX:{value:-999},uUpR:{value:6},uPatch:{value:PATCH},uRWH:{value:RW_HALF}};
const G_DECL=`
varying vec4 vW;varying vec2 vX;
uniform sampler2D tSoil,tSoilN,tGravel,tGravelN,tFresh,tFreshN,tMacro,tDamage;
uniform float uBlast,uS,uCut,uConcX,uConcOn,uMarkX,uUpR,uPatch,uRWH;`;
const G_MAP=`
vec2 gWP=vec2(vUv.x*10.0,vUv.y*10.0+2.5);
vec4 texelColor=texture2D(map,vUv)*vW.x+texture2D(tSoil,gWP*0.25)*vW.y+texture2D(tGravel,gWP*0.5)*vW.z+texture2D(tFresh,gWP*0.25)*vW.w;
texelColor=mapTexelToLinear(texelColor);
diffuseColor*=texelColor;
float gM=texture2D(tMacro,gWP*0.0045).r,gM2=texture2D(tMacro,gWP*0.037+0.3).g,gM3=texture2D(tMacro,gWP*vec2(0.004,0.09)).b;
diffuseColor.rgb*=0.86+0.2*gM+0.1*gM2;
vec2 gA=abs(gWP);
float gAA=max(fwidth(gWP.x),fwidth(gWP.y));
// rubber deposits along the touchdown zones
float tdz=smoothstep(130.0,180.0,gA.x)*(1.0-smoothstep(330.0,420.0,gA.x));
diffuseColor.rgb*=1.0-tdz*vW.x*0.5*smoothstep(0.35,0.75,gM3)*(1.0-smoothstep(4.0,13.0,gA.y));
if(gA.x<uPatch&&gA.y<uPatch){
  vec4 dm=texture2D(tDamage,(gWP+uPatch)/(2.0*uPatch));
  diffuseColor.rgb*=1.0-uBlast*(dm.r*0.85*vW.x+dm.g*0.62)*vX.y;
  float ed=abs(max(gA.x,gA.y)-uS);
  float pp;if(abs(gA.y-uS)<=abs(gA.x-uS))pp=gWP.y<0.0?(gWP.x+uS)/(2.0*uS):2.0+(uS-gWP.x)/(2.0*uS);else pp=gWP.x>0.0?1.0+(gWP.y+uS)/(2.0*uS):3.0+(uS-gWP.y)/(2.0*uS);
  float kerf=1.0-smoothstep(0.018,0.03+gAA*1.2,ed);
  diffuseColor.rgb*=1.0-0.85*kerf*step(pp,uCut)*vX.y;
  diffuseColor.rgb*=1.0-0.75*kerf*uConcOn*step(gWP.x,uConcX);
}
float gPaint=0.0;
{
  float cl=(1.0-smoothstep(0.45-gAA,0.45+gAA,gA.y))*step(mod(gWP.x+1000.0,50.0),30.0)*step(gA.x,400.0);
  float el=(1.0-smoothstep(0.45-gAA,0.45+gAA,abs(gA.y-(uRWH-0.75))))*step(gA.x,450.0)*step(gA.y,uRWH);
  float orig=vW.x*vX.y*(1.0-uBlast*step(length(gWP),uUpR*1.05));
  float fresh=vW.w*step(gWP.x,uMarkX);
  gPaint=clamp((cl*(orig+fresh)+el*vW.x)*(0.72+0.3*gM2+0.15*gM3),0.0,1.0);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.80,0.80,0.78),gPaint);
}`;
const G_NRM=THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vUv ).xyz * 2.0 - 1.0;',
  'vec3 mapN=(texture2D(normalMap,vUv).xyz*vW.x+texture2D(tSoilN,gWP*0.25).xyz*vW.y+texture2D(tGravelN,gWP*0.5).xyz*vW.z+texture2D(tFreshN,gWP*0.25).xyz*vW.w)*2.0-1.0;');
export function groundMat(extra){
  const m=new THREE.MeshStandardMaterial(Object.assign({map:TEX.conc,normalMap:TEX.concN,normalScale:new THREE.Vector2(.7,.7),roughness:.86,metalness:0,vertexColors:true,envMapIntensity:.55},extra||{}));
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,GU);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aW;attribute vec2 aX;varying vec4 vW;varying vec2 vX;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=aW;vX=aX;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+G_DECL).replace('#include <map_fragment>',G_MAP)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,0.16,vX.x);roughnessFactor=mix(roughnessFactor,0.62,gPaint);')
      .replace('#include <normal_fragment_maps>',G_NRM)};
  m.customProgramCacheKey=()=>'ground-v2';return m}
const GROUND=groundMat();
function setGroundAttrs(geo){const p=geo.attributes.position,n=p.count;const uv=new Float32Array(n*2),w=new Float32Array(n*4),xa=new Float32Array(n*2),c=new Float32Array(n*3);
  for(let i=0;i<n;i++){uv[i*2]=p.getX(i)/10;uv[i*2+1]=(p.getZ(i)-2.5)/10;w[i*4]=1;xa[i*2+1]=1;c[i*3]=c[i*3+1]=c[i*3+2]=1}
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setAttribute('aW',new THREE.BufferAttribute(w,4));geo.setAttribute('aX',new THREE.BufferAttribute(xa,2));geo.setAttribute('color',new THREE.BufferAttribute(c,3));return geo}
function concPiece(x0,x1,z0,z1,y){const geo=new THREE.PlaneGeometry(x1-x0,z1-z0);geo.rotateX(-PI/2);geo.translate((x0+x1)/2,y||0,(z0+z1)/2);setGroundAttrs(geo);
  const m=new THREE.Mesh(geo,GROUND);m.receiveShadow=true;scene.add(m);return m}
concPiece(-RW_LEN/2,-PATCH,-RW_HALF,RW_HALF);concPiece(PATCH,RW_LEN/2,-RW_HALF,RW_HALF);
concPiece(-PATCH,PATCH,PATCH,RW_HALF);concPiece(-PATCH,PATCH,-RW_HALF,-PATCH);
// staging apron + taxiway to the shelters
concPiece(-52,44,28.5,50,-0.015);concPiece(-30,-10,50,192,-0.015);concPiece(-160,140,192,214,-0.015);
// world-uv textured flats with large-scale colour variation (hides tiling)
function macroMat(map,nmap,tile,amt,o,extra){const m=new THREE.MeshStandardMaterial(Object.assign({map,normalMap:nmap,roughness:.95,metalness:0,envMapIntensity:.45},o||{}));
  m.onBeforeCompile=sh=>{sh.uniforms.tMacro={value:TEX.macro};sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tMacro;')
    .replace('#include <map_fragment>','#include <map_fragment>\n{vec2 wp=vUv*'+tile.toFixed(2)+';float m=texture2D(tMacro,wp*0.0035).r;float m2=texture2D(tMacro,wp*0.019+0.5).g;diffuseColor.rgb*=1.0-'+amt.toFixed(2)+'+'+(2*amt).toFixed(2)+'*(0.6*m+0.4*m2);'+(extra||'')+'}')};
  m.customProgramCacheKey=()=>'macro'+tile+amt+(extra||'');return m}
function flat(x0,x1,z0,z1,y,mat,tile){const geo=new THREE.PlaneGeometry(x1-x0,z1-z0);geo.rotateX(-PI/2);geo.translate((x0+x1)/2,y,(z0+z1)/2);
  const p=geo.attributes.position;for(let i=0;i<p.count;i++)geo.attributes.uv.setXY(i,p.getX(i)/tile,p.getZ(i)/tile);
  const m=new THREE.Mesh(geo,mat);m.receiveShadow=true;scene.add(m);return m}
const ASPH=macroMat(TEX.asph,TEX.asphN,4,0.12,{roughness:.9});
flat(-RW_LEN/2,RW_LEN/2,RW_HALF,RW_HALF+6,-0.01,ASPH,4);flat(-RW_LEN/2,RW_LEN/2,-RW_HALF-6,-RW_HALF,-0.01,ASPH,4);
const GRASS=macroMat(TEX.grass,TEX.grassN,8,0.2,{roughness:1,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2},'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.22,1.08,0.72),smoothstep(0.45,0.8,m2)*0.7);');
flat(-3000,3000,RW_HALF+6,3000,-0.06,GRASS,8);flat(-3000,3000,-3000,-RW_HALF-6,-0.06,GRASS,8);flat(-3000,-RW_LEN/2,-RW_HALF-6,RW_HALF+6,-0.06,GRASS,8);flat(RW_LEN/2,3000,-RW_HALF-6,RW_HALF+6,-0.06,GRASS,8);
// paint: threshold bars, touchdown zone, apron lines
const PAINT=new THREE.MeshStandardMaterial({color:C(0xe4e4de),roughness:.62,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,envMapIntensity:.5});
const YPAINT=new THREE.MeshStandardMaterial({color:C(0xd9a92a),roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,envMapIntensity:.5});
function paintRect(x,z,w,d,mat){const geo=new THREE.PlaneGeometry(w,d);geo.rotateX(-PI/2);const m=new THREE.Mesh(geo,mat||PAINT);m.position.set(x,0.006,z);m.receiveShadow=true;scene.add(m);return m}
[-1,1].forEach(s=>{for(let i=0;i<12;i++){const z=(i<6?-1:1)*(2.6+(i%6)*3.3);paintRect(s*(RW_LEN/2-26),z,30,1.8)}
  [150,300].forEach((d,j)=>{[-1,1].forEach(zs=>{for(let k=0;k<(j?2:3);k++)paintRect(s*(RW_LEN/2-d-k*0),zs*(6+k*2.4),22.5,1.6)})});
  [-1,1].forEach(zs=>paintRect(s*(RW_LEN/2-210),zs*8.5,45,7))});
for(let i=0;i<=EQ_ORDER.length;i++)paintRect(-44.5+i*9,40.5,0.15,12,YPAINT);
paintRect(-20,121,0.3,142,YPAINT);paintRect(-10,203,300,0.3,YPAINT);
// edge lights (instanced)
{const xs=[];for(let x=-RW_LEN/2;x<=RW_LEN/2;x+=60)xs.push(x);const n=xs.length*2;
  const base=new THREE.InstancedMesh(new THREE.CylinderGeometry(.09,.12,.34,8),DARK,n),lens=new THREE.InstancedMesh(new THREE.CylinderGeometry(.13,.13,.12,10),new THREE.MeshStandardMaterial({color:C(0xfff2c8),emissive:C(0xffe7a8),emissiveIntensity:.7,roughness:.1}),n);
  const d=new THREE.Object3D();let k=0;xs.forEach(x=>[-RW_HALF-1.2,RW_HALF+1.2].forEach(z=>{d.position.set(x,.17,z);d.updateMatrix();base.setMatrixAt(k,d.matrix);d.position.y=.39;d.updateMatrix();lens.setMatrixAt(k,d.matrix);k++}));
  scene.add(base,lens)}
// distance-remaining signs
{const signTex=n=>canvasTex((x,w,h)=>{x.fillStyle='#111';x.fillRect(0,0,w,h);x.fillStyle='#f2f2f2';x.font='bold 84px "IBM Plex Mono", monospace';x.textAlign='center';x.textBaseline='middle';x.fillText(n,w/2,h/2+4)},128,128,true);
  [[-300,'7'],[-150,'6'],[150,'3'],[300,'2']].forEach(([x,n])=>{const g=new THREE.Group();const tx=signTex(n);
    box(g,1.6,1.3,0.35,new THREE.MeshStandardMaterial({color:0xffffff,map:tx,roughness:.5,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:.15}),0,0.95,0);cylY(g,0.05,0.4,DARK,-0.5,0.15,0,6);cylY(g,0.05,0.4,DARK,0.5,0.15,0,6);
    g.position.set(x,0,-RW_HALF-9);g.rotation.y=PI/2;scene.add(g)})}

// ---------- airbase scenery ----------
export const SCN=new THREE.Group();scene.add(SCN);
{ const concTex=TEX.fresh.clone();concTex.needsUpdate=true;concTex.repeat.set(6,2);
  const shellMat=new THREE.MeshStandardMaterial({color:C(0xb6b2a6),map:concTex,roughness:.9,metalness:0,side:THREE.DoubleSide,envMapIntensity:.6});
  const doorMat=paint(0x55604a,{roughness:.6});const berm=macroMat(TEX.grass,TEX.grassN,8,0.2,{roughness:1});
  for(let i=0;i<5;i++){const g=new THREE.Group();g.position.set(-130+i*62,0,232);SCN.add(g);
    const geo=new THREE.CylinderGeometry(12,12,34,HI?32:18,1,true,PI/2,PI);geo.rotateX(PI/2);const sh=addMesh(g,geo,shellMat,0,0,0);sh.scale.set(1,0.78,1);
    const bg=new THREE.CircleGeometry(12,24,0,PI);const back=addMesh(g,bg,shellMat,0,0,17);back.scale.set(1,0.78,1);back.rotation.y=PI;
    box(g,22,8.6,0.5,doorMat,0,4.3,-17);for(let k=-2;k<=2;k++)box(g,0.12,8.4,0.55,DARK,k*4.4,4.3,-17.05);
    const bgeo=new THREE.CylinderGeometry(17,19,6,20,1,true,PI/2,PI);bgeo.rotateX(PI/2);const b=addMesh(g,bgeo,berm,0,0,5,true);b.scale.set(1,0.75,0.9)}
  // control tower + ops building
  const wall=paint(0xd8d2c4,{metalness:0,roughness:.8});const winMat=new THREE.MeshStandardMaterial({map:TEX.windows,roughness:.5,metalness:.1});
  const ops=new THREE.Group();ops.position.set(80,0,-110);SCN.add(ops);
  const ob=box(ops,40,9,16,winMat,0,4.5,0);TEX.windows.repeat.set(1,1);
  rbox(ops,6,24,6,wall,12,12,-2,0.4);const cab=new THREE.Mesh(new THREE.CylinderGeometry(5.4,4.6,4,8),GLASS);cab.position.set(12,26,-2);cab.castShadow=true;ops.add(cab);
  cylY(ops,6,0.8,wall,12,28.4,-2,8);cylY(ops,0.12,5,DARK,12,31,-2,6);
  // big maintenance hangar
  const hg=new THREE.Group();hg.position.set(-190,0,110);SCN.add(hg);const corr=paint(0x9aa3a6,{metalness:.5,roughness:.5});
  box(hg,60,16,44,corr,0,8,0);const roof=new THREE.CylinderGeometry(40,40,60,32,1,false,-0.58,1.16);roof.rotateZ(PI/2);const rf=addMesh(hg,roof,corr,0,-18.2,0);
  box(hg,0.5,13,36,DARK,30.1,6.5,0);
  // windsock
  const ws=new THREE.Group();ws.position.set(48,0,-34);SCN.add(ws);cylY(ws,0.07,7,STEEL,0,3.5,0,8);
  const sockG=new THREE.Group();sockG.position.set(0,6.8,0);ws.add(sockG);
  const sg=new THREE.CylinderGeometry(0.45,0.22,3.4,14,4,true);sg.rotateZ(PI/2);sg.translate(1.75,0,0);
  const sock=new THREE.Mesh(sg,new THREE.MeshStandardMaterial({map:TEX.sock,side:THREE.DoubleSide,roughness:.9}));sock.castShadow=true;sockG.add(sock);
  SCN.userData.sock=sockG;
  // perimeter fence (instanced posts)
  {const n=HI?260:130;const posts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.05,.05,2.4,5),STEEL,n);const d=new THREE.Object3D();
    for(let i=0;i<n;i++){const x=-650+i*(1300/n);d.position.set(x,1.2,-150);d.updateMatrix();posts.setMatrixAt(i,d.matrix)}SCN.add(posts);
    const wire=new THREE.Mesh(new THREE.PlaneGeometry(1300,2.2),new THREE.MeshStandardMaterial({color:C(0x8a8f90),transparent:true,opacity:.18,side:THREE.DoubleSide,depthWrite:false}));wire.position.set(0,1.2,-150);SCN.add(wire)}
  // trees
  {const n=HI?900:420;const r=mulberry32(301);const cg=new THREE.IcosahedronGeometry(1,1);const p=cg.attributes.position;for(let i=0;i<p.count;i++){const s=0.82+hash2(p.getX(i)*3,p.getY(i)*5+p.getZ(i))*0.36;p.setXYZ(i,p.getX(i)*s,p.getY(i)*s,p.getZ(i)*s)}cg.computeVertexNormals();
    const crowns=new THREE.InstancedMesh(cg,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,envMapIntensity:.7}),n);
    const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.18,.25,1,5),M(0x4a3b2c,{roughness:1}),n);const d=new THREE.Object3D();const col=new THREE.Color();
    for(let i=0;i<n;i++){let x,z;const band=r();
      if(band<.42){x=(r()-.5)*1800;z=280+r()*160+Math.sin(x*0.01)*30}else if(band<.8){x=(r()-.5)*1800;z=-(220+r()*200)+Math.sin(x*0.013)*25}else{x=(r()<.5?-1:1)*(560+r()*300);z=(r()-.5)*500}
      const h=6+r()*9,w=h*(0.35+r()*0.2);d.position.set(x,h*0.62,z);d.scale.set(w,h*0.48,w);d.rotation.set(0,r()*PI,0);d.updateMatrix();crowns.setMatrixAt(i,d.matrix);
      col.setHSL(0.2+r()*0.09,0.3+r()*0.18,0.36+r()*0.14).convertSRGBToLinear();crowns.setColorAt(i,col);
      d.position.set(x,h*0.2,z);d.scale.set(1,h*0.4,1);d.updateMatrix();trunks.setMatrixAt(i,d.matrix)}
    crowns.castShadow=false;SCN.add(crowns,trunks)}
  // distant hills
  {const seg=180,pos=[],idx=[];for(let i=0;i<=seg;i++){const a=i/seg*PI*2;const r1=1500+vnoise(i*0.13,3)*400,h=40+vnoise(i*0.09,7)*140+vnoise(i*0.4,1)*30;
      pos.push(Math.cos(a)*(r1+260),-4,Math.sin(a)*(r1+260),Math.cos(a)*r1,h,Math.sin(a)*r1,Math.cos(a)*(r1-500),h*0.4,Math.sin(a)*(r1-500),Math.cos(a)*(r1-700),-2,Math.sin(a)*(r1-700))}
    for(let i=0;i<seg;i++)for(let j=0;j<3;j++){const a=i*4+j,b=a+4;idx.push(a,b,a+1,a+1,b,b+1)}
    const hg2=new THREE.BufferGeometry();hg2.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));hg2.setIndex(idx);hg2.computeVertexNormals();
    SCN.add(new THREE.Mesh(hg2,new THREE.MeshStandardMaterial({color:C(0x56653f),roughness:1,side:THREE.DoubleSide,envMapIntensity:.3})))}
}
// grass tufts close to the work area
{const n=HI?9000:2600;const gg=new THREE.PlaneGeometry(0.7,0.42);gg.translate(0,0.21,0);const g2=gg.clone();g2.rotateY(PI/2);
  const pos=[...gg.attributes.position.array,...g2.attributes.position.array],uv=[...gg.attributes.uv.array,...g2.attributes.uv.array];const nrm=[];for(let i=0;i<pos.length/3;i++)nrm.push(0,1,0);
  const i1=[...gg.index.array,...Array.from(g2.index.array).map(v=>v+4)];const ix=[...i1];for(let q=0;q<i1.length;q+=3)ix.push(i1[q],i1[q+2],i1[q+1]);
  const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));tg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));tg.setAttribute('normal',new THREE.Float32BufferAttribute(nrm,3));tg.setIndex(ix);
  const tufts=new THREE.InstancedMesh(tg,new THREE.MeshStandardMaterial({map:TEX.grassTuft,alphaTest:.45,roughness:1,envMapIntensity:.4}),n);
  const r=mulberry32(77);const d=new THREE.Object3D();const col=new THREE.Color();let k=0;let guard=0;
  while(k<n&&guard++<n*6){const x=(r()-.5)*260,z=(r()<.5?1:-1)*(29.2+Math.pow(r(),1.6)*90);
    if(z>28&&z<51&&x>-53&&x<45)continue;if(z>49&&x>-31&&x<-9)continue;
    d.position.set(x,-0.06,z);d.rotation.set(0,r()*PI,0);const s=0.6+r()*1.0;d.scale.set(s,s*(0.7+r()*0.7),s);d.updateMatrix();tufts.setMatrixAt(k,d.matrix);
    col.setRGB(0.75+r()*0.35,0.8+r()*0.3,0.6+r()*0.3);tufts.setColorAt(k,col);k++}
  tufts.count=k;tufts.receiveShadow=true;scene.add(tufts)}
