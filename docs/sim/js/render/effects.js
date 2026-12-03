// Debris, FOD, smoke, fire, gravel heap and particles.
import { app, api } from '../core/state.js';
import { PI, clamp, hash2, lerp, mulberry32 } from '../core/util.js';
import { HI } from '../core/quality.js';
import { T_BLAST, winU } from '../core/procedure.js';
import { C, scene } from './stage.js';
import { TEX } from './textures.js';
import { ST, craterH } from './terrain.js';

const DEB_N=HI?110:70,FOD_N=HI?220:140;
function chunkGeo(seed,det){const g=new THREE.BoxGeometry(1,1,1,det,det,det);const p=g.attributes.position;const r=mulberry32(seed);const map=new Map();
  for(let i=0;i<p.count;i++){const key=p.getX(i).toFixed(3)+p.getY(i).toFixed(3)+p.getZ(i).toFixed(3);let o=map.get(key);if(!o){o=[(r()-.5)*0.28,(r()-.5)*0.22,(r()-.5)*0.28];map.set(key,o)}
    p.setXYZ(i,p.getX(i)+o[0],p.getY(i)+o[1],p.getZ(i)+o[2])}
  g.computeVertexNormals();return g}
const debrisMat=new THREE.MeshStandardMaterial({color:C(0xd0cec8),map:TEX.fresh,normalMap:TEX.gravelN,roughness:.95,metalness:0,envMapIntensity:.5});
export const debris=new THREE.InstancedMesh(chunkGeo(3,2),debrisMat,DEB_N);debris.castShadow=true;debris.receiveShadow=true;scene.add(debris);
const fod=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5,0),new THREE.MeshStandardMaterial({color:C(0x8a8780),roughness:.9,flatShading:true}),FOD_N);fod.receiveShadow=true;scene.add(fod);
app.DEB=[];app.FODP=[];
const dummy=new THREE.Object3D();const tmpCol=new THREE.Color();
export function buildDebris(){
  const r=mulberry32(42);const {R,S,upR}=app.SC;const L=[],Rt=[];
  for(let i=0;i<DEB_N;i++){const th=r()*PI*2,rr=R*(0.75+r()*1.7);const x=Math.cos(th)*rr,z=Math.sin(th)*rr;
    const big=r()<.35;const s=big?[0.5+r()*0.9*(R/3.75)**0.5,0.3+r()*0.16,0.4+r()*0.7]:[0.18+r()*0.35,0.1+r()*0.15,0.15+r()*0.35];
    const o={x,z,y:craterH(x,z)+s[1]*0.35,s,rot:[r()*.5,r()*PI,r()*.5],arc:6+r()*8,del:r()*0.25};
    (x<0?L:Rt).push(o);const v=0.82+r()*0.3;debris.setColorAt(i,tmpCol.setRGB(v,v*0.99,v*0.96))}
  app.DEB=Rt.concat(L);app.DEB.nL=L.length;app.DEB.nR=Rt.length;
  app.FODP=[];let guard=0;while(app.FODP.length<FOD_N&&guard++<5000){const th=r()*PI*2,rr=S+0.3+r()*(S*1.1+4);const x=Math.cos(th)*rr,z=Math.sin(th)*rr;
    if(Math.abs(x)<=S+0.2&&Math.abs(z)<=S+0.2)continue;if(Math.abs(z)>21)continue;
    app.FODP.push({x,z,s:0.05+r()*0.12,ry:r()*PI})}
  app.FODP.forEach((f,i)=>{dummy.position.set(f.x,f.s*0.25,f.z);dummy.rotation.set(f.ry,f.ry*2,0);dummy.scale.set(f.s,f.s*0.6,f.s*0.8);dummy.updateMatrix();fod.setMatrixAt(i,dummy.matrix);
    const v=0.7+r()*0.5;fod.setColorAt(i,tmpCol.setRGB(v,v,v*0.95))});
  fod.instanceMatrix.needsUpdate=true;if(fod.instanceColor)fod.instanceColor.needsUpdate=true;if(debris.instanceColor)debris.instanceColor.needsUpdate=true;
}
export function updateDebris(t){
  if(t<T_BLAST){debris.count=0;fod.count=0;return}
  const tb=t-T_BLAST;const fly=1.4;
  const removedL=Math.round(app.DEB.nL*winU(2,t,.12,.36)),removedR=Math.round(app.DEB.nR*winU(2,t,.58,.82));
  debris.count=app.DEB.length-removedL-removedR;
  for(let i=0;i<debris.count;i++){const d=app.DEB[i];let k=clamp((tb-d.del)/fly,0,1);const ke=1-Math.pow(1-k,2);
    dummy.position.set(d.x*ke,lerp(0,d.y,ke)+d.arc*k*(1-k),d.z*ke);
    dummy.rotation.set(d.rot[0]+(1-k)*6,d.rot[1]+(1-k)*4,d.rot[2]);dummy.scale.set(d.s[0],d.s[1],d.s[2]);dummy.updateMatrix();debris.setMatrixAt(i,dummy.matrix)}
  debris.instanceMatrix.needsUpdate=true;
  fod.count=tb<0.8?0:Math.round(FOD_N*(1-ST.sweep));
}
// explosion: fireball, smoke column, ground surge (time-based so scrubbing replays it)
const smokes=[],fires=[];
{const r=mulberry32(5);const NS=HI?44:26;
  for(let i=0;i<NS;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.puff,color:0x5a524a,transparent:true,depthWrite:false}));
    const ring=i>=NS*0.65;m.userData={ring,an:r()*PI*2,dx:(r()-.5)*5,dz:(r()-.5)*5,up:ring?0.5+r()*1.5:4+r()*16,sz:ring?3+r()*3:4+r()*7,del:ring?r()*0.3:r()*1.2,life:ring?4+r()*3:7+r()*7,rot:r()*PI*2,spin:(r()-.5)*0.4,shade:0.55+r()*0.35};
    m.material.rotation=m.userData.rot;m.visible=false;scene.add(m);smokes.push(m)}
  for(let i=0;i<8;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.fire,color:0xffffff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
    m.userData={dx:(r()-.5)*3,dz:(r()-.5)*3,up:1+r()*4,sz:3+r()*4,del:r()*0.15};m.visible=false;scene.add(m);fires.push(m)}}
const blastLight=new THREE.PointLight(0xffa040,0,80,2);blastLight.position.set(0,3,0);scene.add(blastLight);
const smokeC0=new THREE.Color(0x3b342d),smokeC1=new THREE.Color(0x9a9286);
export function updateFx(t){const tb=t-T_BLAST;const sz=(app.SC.R/3.75)**0.5;
  fires.forEach(f=>{const d=f.userData;const k=(tb-d.del)/0.9;f.visible=k>0&&k<1;if(f.visible){f.position.set(d.dx*(1+k),1+d.up*k,d.dz*(1+k));f.scale.setScalar(d.sz*sz*(0.6+k*1.4));f.material.opacity=(1-k)*(1-k)}});
  blastLight.intensity=tb>0&&tb<0.8?(1-tb/0.8)*60:0;
  smokes.forEach(s=>{const d=s.userData;const k=(tb-d.del)/d.life;s.visible=k>0&&k<1;if(!s.visible)return;const e=1-Math.pow(1-k,2.2);
    if(d.ring){const rr=app.SC.R*0.8+e*app.SC.R*3.2;s.position.set(Math.cos(d.an)*rr,0.6+d.up*e,Math.sin(d.an)*rr)}
    else s.position.set(d.dx*(1+e*1.6)+e*6,1+d.up*Math.sqrt(e),d.dz*(1+e*1.6)+e*3);
    s.scale.setScalar(d.sz*sz*(0.5+e*2.2));s.material.rotation=d.rot+d.spin*k*6;
    s.material.color.copy(smokeC0).lerp(smokeC1,clamp(k*1.6,0,1)).multiplyScalar(d.shade);
    s.material.opacity=0.9*Math.min(1,k*10)*(1-k)*(d.ring?0.7:1)})
}
// gravel heap (phase 5)
const heapGeo=new THREE.ConeGeometry(2.2,1.4,24,6);{const p=heapGeo.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<0.69){const s=1+(hash2(p.getX(i)*4,p.getZ(i)*4)-.5)*0.18;p.setX(i,p.getX(i)*s);p.setZ(i,p.getZ(i)*s)}}heapGeo.computeVertexNormals()}
export const gravTex=TEX.gravel.clone();gravTex.needsUpdate=true;gravTex.repeat.set(3,1.5);
const GRAVEL_MAT=new THREE.MeshStandardMaterial({map:gravTex,normalMap:TEX.gravelN,roughness:.95,envMapIntensity:.5});
export const heap=new THREE.Mesh(heapGeo,GRAVEL_MAT);heap.castShadow=true;heap.receiveShadow=true;scene.add(heap);

// ---------- particle dust (real-time) ----------
const PN=HI?520:220;
const parts=[];for(let i=0;i<PN;i++)parts.push({life:0});
const ptGeo=new THREE.BufferGeometry();
const ptP=new Float32Array(PN*3),ptS=new Float32Array(PN),ptA=new Float32Array(PN),ptC=new Float32Array(PN*3),ptR=new Float32Array(PN);
ptGeo.setAttribute('position',new THREE.BufferAttribute(ptP,3));ptGeo.setAttribute('aSize',new THREE.BufferAttribute(ptS,1));ptGeo.setAttribute('aAlpha',new THREE.BufferAttribute(ptA,1));
ptGeo.setAttribute('aCol',new THREE.BufferAttribute(ptC,3));ptGeo.setAttribute('aRot',new THREE.BufferAttribute(ptR,1));
export const ptMat=new THREE.ShaderMaterial({uniforms:{tex:{value:TEX.puff},uScale:{value:600}},transparent:true,depthWrite:false,
  vertexShader:'attribute float aSize,aAlpha,aRot;attribute vec3 aCol;varying float vA,vR;varying vec3 vC;uniform float uScale;void main(){vA=aAlpha;vR=aRot;vC=aCol;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aSize*uScale/max(0.6,-mv.z);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform sampler2D tex;varying float vA,vR;varying vec3 vC;void main(){vec2 p=gl_PointCoord-.5;float c=cos(vR),s=sin(vR);p=mat2(c,-s,s,c)*p+.5;float a=texture2D(tex,p).a*vA;if(a<0.003)discard;gl_FragColor=vec4(vC,a);}'});
const ptMesh=new THREE.Points(ptGeo,ptMat);ptMesh.frustumCulled=false;ptMesh.renderOrder=5;scene.add(ptMesh);
app.pCursor=0;
export function emit(x,y,z,o){for(let n=0;n<PN;n++){app.pCursor=(app.pCursor+1)%PN;if(parts[app.pCursor].life<=0)break}
  const p=parts[app.pCursor];const r=Math.random;
  p.x=x+(r()-.5)*(o.spread||0.5);p.y=y;p.z=z+(r()-.5)*(o.spread||0.5);p.vx=(o.vx||0)+(r()-.5)*(o.jit||0.6);p.vy=(o.vy||0.4)+r()*(o.jit||0.6)*0.5;p.vz=(o.vz||0)+(r()-.5)*(o.jit||0.6);
  p.life=p.max=(o.life||2.5)*(0.7+r()*0.6);p.s0=o.s0||0.6;p.s1=o.s1||2.5;p.a=o.a||0.35;p.col=o.col||[0.62,0.56,0.47];p.rot=r()*6;p.g=o.g||0;p.drag=o.drag||0.6}
export function updParticles(dt){let alive=0;
  for(let i=0;i<PN;i++){const p=parts[i];if(p.life>0){p.life-=dt;const k=1-p.life/p.max;const dr=Math.exp(-p.drag*dt);p.vx*=dr;p.vz*=dr;p.vy=p.vy*dr-p.g*dt;
      p.x+=p.vx*dt+0.25*dt;p.y=Math.max(0.05,p.y+p.vy*dt);p.z+=p.vz*dt;
      ptP[i*3]=p.x;ptP[i*3+1]=p.y;ptP[i*3+2]=p.z;ptS[i]=lerp(p.s0,p.s1,Math.sqrt(k));ptA[i]=p.a*Math.min(1,k*6)*(1-k);ptC[i*3]=p.col[0];ptC[i*3+1]=p.col[1];ptC[i*3+2]=p.col[2];ptR[i]=p.rot+k;alive++}
    else ptA[i]=0}
  const A=ptGeo.attributes;A.position.needsUpdate=A.aSize.needsUpdate=A.aAlpha.needsUpdate=A.aCol.needsUpdate=A.aRot.needsUpdate=true;return alive}

// late-bound for modules loaded earlier
Object.assign(api, { debrisMat, fod });
