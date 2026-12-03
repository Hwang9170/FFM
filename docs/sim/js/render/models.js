// Equipment, crew and aircraft 3D models.
import { PI, hash2 } from '../core/util.js';
import { HI } from '../core/quality.js';
import { EQ, EQ_ORDER } from '../core/equipment.js';
import { C, scene } from './stage.js';
import { TEX } from './textures.js';
import { AMBER, BLACK, CHROME, DARK, GLASS, LAMP, M, SEAT, STEEL, TAIL, TIRE, TIRE_CACHE, WEAR, addMesh, box, cylX, cylY, cylZ, paint, rail, rbox, shapeGeo, tireGeo, wheel } from './materials.js';
import { gravTex } from './effects.js';

const HYD=[];const _hv=new THREE.Vector3(),_hy=new THREE.Vector3(0,1,0);
function hyd(pa,a,pb,b,r){const h=new THREE.Group();h.position.set(a[0],a[1],a[2]);pa.add(h);
  const barrel=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,10),M(0x2f3133,{metalness:.5,roughness:.5}));barrel.castShadow=true;h.add(barrel);
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(r*0.55,r*0.55,1,8),CHROME);rod.castShadow=true;h.add(rod);
  const o={pa,a:new THREE.Vector3(...a),pb,b:new THREE.Vector3(...b),h,barrel,rod};HYD.push(o);return o}
export function updHyd(){HYD.forEach(o=>{_hv.copy(o.b);o.pb.localToWorld(_hv);o.pa.worldToLocal(_hv);_hv.sub(o.a);const L=Math.max(0.05,_hv.length());
  o.h.quaternion.setFromUnitVectors(_hy,_hv.normalize());o.barrel.scale.y=L*0.58;o.barrel.position.y=L*0.29;o.rod.scale.y=L*0.5;o.rod.position.y=L*0.75})}

// ---------- vehicles ----------
function cab(g,w,h,d,mat,x,y,z,glassFront){ // body with inset glass on four sides
  rbox(g,w,h,d,mat,x,y,z,0.1);
  box(g,w*0.82,h*0.5,d+0.02,GLASS,x,y+h*0.16,z);box(g,w+0.02,h*0.5,d*0.84,GLASS,x,y+h*0.16,z)}
function mirrors(g,x,y,z){[-1,1].forEach(s=>{cylX(g,0.02,0.35,DARK,x,y+0.15,s*(z+0.15),5);box(g,0.06,0.32,0.2,BLACK,x,y,s*(z+0.32))})}
function lights(g,x,y,z){[-1,1].forEach(s=>{box(g,0.06,0.16,0.28,LAMP,x,y,s*z)})}
function buildEOD(){const g=new THREE.Group();const p=paint(0xb3a27a);const W=[];
  box(g,4.4,0.3,1.5,DARK,0,0.72,0);rbox(g,4.9,0.8,2.2,p,0,1.18,0,0.12);rbox(g,1.55,0.42,2.1,p,1.62,1.72,0,0.12);
  box(g,0.06,0.38,1.4,BLACK,2.46,1.28,0);for(let i=0;i<5;i++)box(g,0.07,0.04,1.3,DARK,2.47,1.15+i*0.07,0);
  lights(g,2.44,1.5,0.82);rbox(g,0.28,0.3,2.3,DARK,2.55,0.88,0,0.05);[-1,1].forEach(s=>box(g,0.06,0.12,0.2,TAIL,-2.46,1.4,s*0.85));
  rbox(g,2.85,1.0,2.15,p,-0.75,2.08,0,0.12);box(g,0.06,0.62,1.86,GLASS,0.68,2.2,0).rotation.z=-0.2;box(g,1.95,0.5,2.18,GLASS,-0.55,2.25,0);box(g,0.06,0.45,1.6,GLASS,-2.19,2.25,0);
  [1.6,-1.6].forEach(x=>[-1,1].forEach(s=>rbox(g,1.3,0.22,0.38,DARK,x,1.42,s*1.0,0.08)));
  box(g,2.6,0.05,1.9,DARK,-0.75,2.66,0);[-0.9,0.9].forEach(z=>cylX(g,0.03,2.6,DARK,-0.75,2.78,z,6));
  box(g,0.22,0.12,1.2,AMBER,0.2,2.66,0);cylY(g,0.012,2.2,DARK,-1.9,3.7,0.85,5);mirrors(g,0.5,2.0,1.1);
  const sp=new THREE.Mesh(TIRE_CACHE['0.44_0.3']||(TIRE_CACHE['0.44_0.3']=tireGeo(0.44,0.3)),TIRE);sp.rotation.y=PI/2;sp.position.set(-2.62,1.55,0);sp.castShadow=true;g.add(sp);
  [[1.6,1],[1.6,-1],[-1.6,1],[-1.6,-1]].forEach(([x,z])=>wheel(g,0.48,0.38,x,0.48,z,W));return {g,wheels:W}}
function buildDump(){const g=new THREE.Group();const ol=paint(0x5a663b),W=[];
  box(g,7.6,0.36,1.1,DARK,0,0.95,0.0);[-0.6,0.6].forEach(z=>box(g,7.6,0.3,0.12,DARK,0,0.95,z));
  cab(g,2.0,1.6,2.4,ol,2.95,2.35,0);rbox(g,1.0,0.9,2.42,ol,3.55,1.45,0,0.1);box(g,0.06,0.7,1.6,BLACK,4.06,1.45,0);for(let i=0;i<6;i++)box(g,0.07,0.05,1.5,DARK,4.07,1.2+i*0.1,0);
  lights(g,4.05,1.05,0.95);rbox(g,0.3,0.32,2.5,DARK,4.15,0.85,0,0.06);mirrors(g,3.7,2.5,1.2);box(g,0.2,0.12,1.0,AMBER,2.9,3.2,0);
  cylY(g,0.09,1.6,CHROME,1.85,2.7,-1.0,10);cylX(g,0.32,1.2,STEEL,1.6,1.25,1.05,14);box(g,0.9,0.5,0.5,DARK,1.6,1.25,-1.0);
  [-1,1].forEach(s=>{box(g,0.5,0.6,0.04,BLACK,-3.5,0.75,s*1.1);box(g,0.5,0.6,0.04,BLACK,1.85,0.75,s*1.1)});
  const bed=new THREE.Group();bed.position.set(-3.7,1.35,0);g.add(bed);
  const bm=paint(0x657042);box(bed,5.0,0.15,2.45,bm,2.5,0.08,0);[-1,1].forEach(s=>{box(bed,5.0,1.1,0.1,bm,2.5,0.62,s*1.18);for(let i=0;i<5;i++)box(bed,0.1,1.1,0.14,bm,0.5+i*1.0,0.62,s*1.22)});
  box(bed,0.12,1.5,2.45,bm,4.95,0.8,0);box(bed,0.8,0.1,2.45,bm,5.3,1.5,0);const tg=box(bed,0.1,1.1,2.4,bm,0.02,0.62,0);
  const chev=new THREE.Mesh(new THREE.PlaneGeometry(2.2,0.35),new THREE.MeshStandardMaterial({map:TEX.chevron,roughness:.5}));chev.rotation.y=-PI/2;chev.position.set(-0.04,0.35,0);bed.add(chev);
  const lg=new THREE.PlaneGeometry(4.6,2.2,16,8);lg.rotateX(-PI/2);{const p=lg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/2.3,z=p.getZ(i)/1.1;p.setY(i,0.75*Math.max(0,(1-x*x*0.7)*(1-z*z))+(hash2(p.getX(i)*3,p.getZ(i)*3)-.5)*0.12)}lg.computeVertexNormals()}
  const load=addMesh(bed,lg,new THREE.MeshStandardMaterial({map:gravTex,normalMap:TEX.gravelN,color:0xffffff,roughness:.95,envMapIntensity:.5}),2.5,0.16,0);
  [[2.9,1.05],[2.9,-1.05],[-1.6,1.05],[-1.6,-1.05],[-2.9,1.05],[-2.9,-1.05]].forEach(([x,z])=>wheel(g,0.53,0.42,x,0.53,z,W));
  hyd(g,[-0.4,1.0,0],bed,[3.4,0.0,0],0.11);
  return {g,bed,load,wheels:W}}
function bucketGeo(R,Wd){const g=new THREE.Group();const sh=new THREE.CylinderGeometry(R,R,Wd,16,1,true,PI*0.15,PI*1.05);sh.rotateX(PI/2);return sh}
function buildLoader(){const g=new THREE.Group();const y=paint(0xd9a21b),W=[];
  rbox(g,3.0,1.4,2.2,y,-1.9,1.55,0,0.18);rbox(g,0.7,1.1,2.3,y,-3.55,1.55,0,0.2);for(let i=0;i<6;i++)box(g,0.06,0.04,1.6,DARK,-3.92,1.2+i*0.12,0);
  box(g,0.5,0.06,1.8,DARK,-2.4,2.28,0);cylY(g,0.08,0.9,DARK,-2.9,2.7,0.5,8);box(g,0.12,0.08,0.12,TAIL,-3.92,1.85,0.9);box(g,0.12,0.08,0.12,TAIL,-3.92,1.85,-0.9);
  rbox(g,0.9,0.9,1.4,DARK,-0.4,1.3,0,0.1);
  // ROPS cab
  box(g,1.7,0.12,1.9,y,-0.2,3.95,0);[[0.6,0.85],[0.6,-0.85],[-1.0,0.85],[-1.0,-0.85]].forEach(([x,z])=>box(g,0.1,1.7,0.1,y,x,3.05,z));
  box(g,1.5,1.5,1.7,GLASS,-0.2,3.05,0);box(g,0.3,0.15,0.3,AMBER,-0.2,4.08,0);rbox(g,1.8,0.25,2.0,y,-0.2,2.2,0,0.06);box(g,0.5,0.6,0.5,SEAT,-0.4,2.6,0);
  rbox(g,2.0,0.8,1.5,y,1.2,1.25,0,0.12);lights(g,0.7,3.85,0.75);mirrors(g,0.65,3.4,0.95);
  rail(g,[[-1.1,2.35,1.0],[-1.1,3.0,1.05],[-1.1,3.6,1.0]],0.025,DARK);
  wheel(g,0.82,0.62,1.7,0.82,1.15,W);wheel(g,0.82,0.62,1.7,0.82,-1.15,W);wheel(g,0.82,0.62,-2.1,0.82,1.15,W);wheel(g,0.82,0.62,-2.1,0.82,-1.15,W);
  [1.7,-2.1].forEach(x=>[-1,1].forEach(s=>{const f=new THREE.CylinderGeometry(0.95,0.95,0.7,16,1,true,-PI*0.45,PI*0.9);f.rotateX(PI/2);addMesh(g,f,new THREE.MeshStandardMaterial({color:C(0xd9a21b),map:TEX.grime,side:THREE.DoubleSide,roughness:.5,metalness:.25}),x,0.82,s*1.15)}));
  const arm=new THREE.Group();arm.position.set(1.2,1.9,0);g.add(arm);
  [-0.75,0.75].forEach(z=>addMesh(arm,shapeGeo([[-0.2,0.2],[1.4,0.35],[3.3,0.12],[3.3,-0.16],[1.4,-0.1],[-0.2,-0.2]],0.24,0.03),y,0,0,z));
  cylZ(arm,0.14,1.7,y,2.0,0.08,0,10);cylZ(arm,0.1,1.9,STEEL,0,0,0,10);
  const bucket=new THREE.Group();bucket.position.set(3.2,0,0);arm.add(bucket);
  const BM=new THREE.MeshStandardMaterial({color:C(0x3c3a36),map:TEX.grime,roughness:.6,metalness:.5,side:THREE.DoubleSide});
  addMesh(bucket,bucketGeo(0.72,2.9),BM,0.55,-0.22,0);
  [-1.45,1.45].forEach(z=>addMesh(bucket,shapeGeo([[0,0.4],[0.9,0.35],[1.35,-0.6],[0.9,-0.95],[0.1,-0.9],[-0.15,-0.2]],0.06),BM,0,0,z));
  box(bucket,0.6,0.06,2.9,WEAR,1.15,-0.88,0);for(let i=0;i<8;i++)box(bucket,0.22,0.05,0.12,WEAR,1.5,-0.88,-1.25+i*0.357);
  hyd(g,[0.35,1.05,0.75],arm,[1.3,-0.1,0.75],0.1);hyd(g,[0.35,1.05,-0.75],arm,[1.3,-0.1,-0.75],0.1);hyd(arm,[0.6,0.35,0],bucket,[0.1,0.35,0],0.09);
  return {g,arm,bucket,armCur:-0.1,wheels:W}}
function trackShoes(g,len,h,zc,n){const per=2*(len-h)+PI*h;const im=new THREE.InstancedMesh(new THREE.BoxGeometry(0.17,0.06,0.62),M(0x34322e,{metalness:.6,roughness:.55,map:TEX.grime}),n);
  const d=new THREE.Object3D();const r=h/2,st=len/2-r;
  for(let i=0;i<n;i++){let s=i/n*per,x,y,a;
    if(s<2*st){x=-st+s;y=-r;a=0}else if((s-=2*st)<PI*r){a=s/r;x=st+Math.sin(a)*r;y=-Math.cos(a)*r}else if((s-=PI*r)<2*st){x=st-s;y=r;a=PI}else{s-=2*st;a=PI+s/r;x=-st+Math.sin(a)*r;y=-Math.cos(a)*r}
    d.position.set(x,y+r,zc);d.rotation.set(0,0,a);d.updateMatrix();im.setMatrixAt(i,d.matrix)}
  im.castShadow=true;im.receiveShadow=true;g.add(im);return im}
function buildExcavator(){const g=new THREE.Group();const y=paint(0xe0a526);
  [-1.25,1.25].forEach(z=>{trackShoes(g,4.6,0.9,z,HI?56:40);box(g,3.6,0.5,0.45,DARK,0,0.45,z);cylZ(g,0.36,0.5,DARK,1.9,0.45,z,14);cylZ(g,0.4,0.5,DARK,-1.9,0.45,z,14);
    for(let i=0;i<5;i++)cylZ(g,0.14,0.5,STEEL,-1.3+i*0.65,0.2,z,10)});
  box(g,2.6,0.5,1.9,DARK,0,0.65,0);cylY(g,0.9,0.25,DARK,0,1.0,0,20);
  const upper=new THREE.Group();upper.position.set(0,1.1,0);g.add(upper);
  rbox(upper,3.2,1.1,2.6,y,-0.55,0.55,0,0.12);
  const cw=new THREE.CylinderGeometry(1.3,1.3,2.6,24,1,false,-PI*0.25,PI*0.5);cw.rotateX(PI/2);cw.rotateZ(PI);const cwm=addMesh(upper,cw,y,-1.0,0.6,0);cwm.scale.set(0.9,0.55,1);
  box(upper,1.6,0.06,1.2,DARK,-1.0,1.12,-0.6);for(let i=0;i<6;i++)box(upper,0.05,0.04,1.1,BLACK,-1.6+i*0.24,1.16,-0.6);
  cylY(upper,0.07,0.8,DARK,-0.9,1.5,-0.9,8);
  cab(upper,1.25,1.65,1.0,y,0.5,1.9,0.75);box(upper,0.06,1.2,0.86,GLASS,1.14,1.95,0.75);box(upper,0.2,0.12,0.2,AMBER,0.5,2.8,0.75);lights(upper,1.16,2.6,0.4);
  rail(upper,[[-1.9,1.1,-1.25],[-1.9,1.55,-1.25],[0.3,1.55,-1.25],[0.3,1.1,-1.25]],0.025,DARK);
  const boom=new THREE.Group();boom.position.set(0.9,1.0,-0.3);upper.add(boom);
  addMesh(boom,shapeGeo([[-0.35,0.3],[2.5,1.35],[5.8,0.28],[5.8,-0.25],[2.5,0.55],[-0.35,-0.32]],0.5,0.04),y,0,0,0);cylZ(boom,0.2,0.62,STEEL,0,0,0,10);
  const arm=new THREE.Group();arm.position.set(5.6,0,0);boom.add(arm);
  addMesh(arm,shapeGeo([[-0.6,0.55],[-0.2,0.35],[2.95,0.17],[2.95,-0.17],[0,-0.32],[-0.5,0.0]],0.4,0.03),y,0,0,0);cylZ(arm,0.16,0.5,STEEL,0,0,0,10);
  const bucket=new THREE.Group();bucket.position.set(2.9,0,0);arm.add(bucket);
  const BM=new THREE.MeshStandardMaterial({color:C(0x3c3a36),map:TEX.grime,roughness:.6,metalness:.5,side:THREE.DoubleSide});
  addMesh(bucket,bucketGeo(0.48,1.0),BM,0.38,-0.38,0);
  [-0.5,0.5].forEach(z=>addMesh(bucket,shapeGeo([[0,0.15],[0.55,0.1],[0.9,-0.4],[0.6,-0.9],[0.2,-0.85],[-0.1,-0.2]],0.05),BM,0,0,z));
  for(let i=0;i<4;i++)box(bucket,0.22,0.08,0.1,WEAR,0.68,-0.98,-0.36+i*0.24);
  hyd(upper,[1.5,0.35,-0.3],boom,[2.2,0.25,0],0.13);hyd(boom,[2.6,1.3,0],arm,[-0.55,0.5,0],0.11);hyd(arm,[0.4,0.25,0],bucket,[0.05,0.15,0],0.08);
  return {g,upper,boom,arm,bucket}}
function buildSaw(){const g=new THREE.Group();const o=paint(0xd8662a),gr=M(0x5d6468,{metalness:.4});const W=[];
  rbox(g,1.9,0.55,0.9,o,-0.6,0.62,-0.6,0.08);rbox(g,0.9,0.55,0.8,gr,-0.8,1.15,-0.6,0.08);for(let i=0;i<5;i++)box(g,0.8,0.03,0.82,DARK,-0.8,0.95+i*0.1,-0.6);
  cylY(g,0.22,0.5,M(0xe8e8e2,{roughness:.4}),-1.25,1.2,-0.6,14);cylY(g,0.05,0.3,DARK,-0.4,1.55,-0.4,6);
  rail(g,[[-1.4,0.9,-0.25],[-1.9,1.3,-0.25],[-2.0,1.3,-0.25]],0.03,DARK);rail(g,[[-1.4,0.9,-0.95],[-1.9,1.3,-0.95],[-2.0,1.3,-0.95]],0.03,DARK);box(g,0.06,0.06,0.75,DARK,-2.0,1.3,-0.6);
  box(g,0.3,0.2,0.3,BLACK,-1.95,1.38,-0.6);
  [[0.1,-0.1],[0.1,-1.1],[-1.3,-0.1],[-1.3,-1.1]].forEach(([x,z])=>wheel(g,0.24,0.16,x,0.24,z,W));
  const blade=new THREE.Group();blade.position.set(0.1,0.22,0);g.add(blade);
  const bg=new THREE.CylinderGeometry(0.45,0.45,0.02,48);bg.rotateX(PI/2);const bm=new THREE.Mesh(bg,M(0xbfc5c8,{metalness:.9,roughness:.25}));bm.castShadow=true;blade.add(bm);
  for(let i=0;i<12;i++){const a=i/12*PI*2;box(blade,0.06,0.03,0.035,M(0x6a6a66,{metalness:.5}),Math.cos(a)*0.45,Math.sin(a)*0.45,0).rotation.z=a}
  const gd=new THREE.CylinderGeometry(0.52,0.52,0.14,24,1,false,0,PI);gd.rotateX(PI/2);addMesh(g,gd,o,0.1,0.25,0).rotation.z=PI/2;
  box(g,1.05,0.12,0.14,o,0.1,0.6,0.08);cylX(g,0.02,1.0,DARK,0.1,0.75,0.1,5);
  return {g,blade,wheels:W}}
function buildRoller(){const g=new THREE.Group();const o=paint(0xe39a22),W=[];
  const drum=new THREE.Group();drum.position.set(1.7,0.76,0);g.add(drum);
  const dg=new THREE.CylinderGeometry(0.76,0.76,2.1,40);dg.rotateX(PI/2);const dm=new THREE.Mesh(dg,M(0xb9bdbe,{metalness:.7,roughness:.35,map:TEX.grime}));dm.castShadow=true;drum.add(dm);
  [-1.06,1.06].forEach(z=>{cylZ(drum,0.5,0.05,DARK,0,0,z,20);for(let i=0;i<6;i++){const a=i/6*PI*2;cylZ(drum,0.05,0.07,STEEL,Math.cos(a)*0.35,Math.sin(a)*0.35,z,6)}});
  [-1,1].forEach(s=>rbox(g,1.9,1.05,0.16,o,1.7,1.0,s*1.17,0.05));rbox(g,0.7,0.5,2.5,o,1.0,1.65,0,0.08);rbox(g,0.5,0.2,2.5,o,2.55,1.55,0,0.05);
  box(g,0.06,0.15,1.8,DARK,2.8,1.45,0);lights(g,2.82,1.75,0.95);
  rbox(g,2.6,1.25,2.0,o,-1.35,1.35,0,0.14);for(let i=0;i<8;i++)box(g,0.06,0.04,1.6,DARK,-2.67,1.0+i*0.1,0);box(g,1.2,0.05,1.5,DARK,-1.8,2.0,0);
  cylY(g,0.07,0.9,DARK,-1.0,2.4,-0.7,8);wheel(g,0.76,0.6,-1.7,0.76,0.95,W);wheel(g,0.76,0.6,-1.7,0.76,-0.95,W);
  box(g,1.3,0.2,1.7,o,-0.5,2.05,0);box(g,0.5,0.6,0.5,SEAT,-0.5,2.45,0);cylY(g,0.03,0.6,DARK,0.15,2.4,0,6);const sw=cylY(g,0.2,0.04,BLACK,0.15,2.72,0,16);sw.rotation.z=0.5;
  box(g,1.4,0.1,1.8,o,-0.5,3.4,0);[[0.1,0.82],[0.1,-0.82],[-1.1,0.82],[-1.1,-0.82]].forEach(([x,z])=>box(g,0.08,1.3,0.08,DARK,x,2.75,z));box(g,0.25,0.12,0.25,AMBER,-0.5,3.5,0);
  return {g,drum,wheels:W}}
function buildMixer(){const g=new THREE.Group();const w=paint(0xd8d6cf),ol=paint(0x5a663b),W=[];
  box(g,8.0,0.36,1.1,DARK,0,0.95,0);cab(g,2.0,1.6,2.4,ol,3.1,2.35,0);rbox(g,1.0,0.9,2.42,ol,3.7,1.45,0,0.1);box(g,0.06,0.7,1.6,BLACK,4.21,1.45,0);
  lights(g,4.2,1.05,0.95);rbox(g,0.3,0.32,2.5,DARK,4.3,0.85,0,0.06);mirrors(g,3.85,2.5,1.2);cylY(g,0.09,1.6,CHROME,2.0,2.7,-1.0,10);
  rbox(g,3.0,1.9,2.4,w,-0.3,2.15,0,0.12);rbox(g,2.0,1.5,2.4,M(0x9da3a6,{metalness:.5,roughness:.4,map:TEX.grime}),-2.7,1.95,0,0.12);
  cylX(g,0.55,2.6,M(0x3a6aa8,{metalness:.3,roughness:.4}),-0.3,3.4,0.6,18);box(g,3.0,0.3,0.8,w,-0.3,3.25,-0.65);
  rail(g,[[1.1,1.3,-1.25],[1.1,3.3,-1.25]],0.025,DARK);for(let i=0;i<6;i++)box(g,0.04,0.04,0.35,DARK,1.15,1.4+i*0.35,-1.15);
  cylX(g,0.18,2.4,STEEL,-3.0,1.25,-0.9,10);box(g,0.2,0.12,1.0,AMBER,3.0,3.2,0);
  [-1,1].forEach(s=>box(g,0.5,0.6,0.04,BLACK,-3.5,0.75,s*1.1));
  [[3.1,1.05],[3.1,-1.05],[-1.6,1.05],[-1.6,-1.05],[-3.0,1.05],[-3.0,-1.05]].forEach(([x,z])=>wheel(g,0.53,0.42,x,0.53,z,W));
  const chute=new THREE.Group();chute.position.set(-3.0,1.5,-1.2);g.add(chute);
  const tr=new THREE.CylinderGeometry(0.28,0.28,3.0,12,1,true,-PI/2,PI);tr.rotateX(PI/2);addMesh(chute,tr,new THREE.MeshStandardMaterial({color:C(0x8e9497),metalness:.7,roughness:.4,side:THREE.DoubleSide}),0,0.12,-1.5);
  cylY(chute,0.15,0.4,DARK,0,0.1,0,10);
  const tip=new THREE.Object3D();tip.position.set(0,-0.05,-3.0);chute.add(tip);
  return {g,chute,tip,wheels:W}}
function buildSweeper(){const g=new THREE.Group();const w=paint(0xe9e7e1),o=paint(0xe0782a),W=[];
  box(g,5.0,0.36,1.1,DARK,0,0.75,0);cab(g,1.8,1.7,2.3,w,1.7,1.95,0);rbox(g,0.6,0.7,2.32,w,2.45,1.2,0,0.08);lights(g,2.76,1.2,0.9);mirrors(g,2.4,2.2,1.15);
  rbox(g,2.9,1.9,2.3,o,-1.0,1.95,0,0.2);box(g,0.3,0.15,2.3,w,-1.0,2.95,0);for(let i=0;i<5;i++)box(g,0.04,1.4,0.04,DARK,-2.47,1.9,-0.8+i*0.4);
  cylY(g,0.25,0.9,STEEL,-0.2,1.0,-1.0,12);
  [[1.6,1.0],[1.6,-1.0],[-1.6,1.0],[-1.6,-1.0]].forEach(([x,z])=>wheel(g,0.5,0.38,x,0.5,z,W));
  const brushes=[];[[2.7,1.0],[2.7,-1.0]].forEach(([x,z])=>{const b=new THREE.Group();b.position.set(x,0.14,z);g.add(b);
    const m=new THREE.Mesh(new THREE.CylinderGeometry(0.6,0.62,0.18,24),M(0x2e2a26,{roughness:1,normalMap:TEX.tread}));m.castShadow=true;b.add(m);box(b,1.1,0.13,0.08,M(0xb87b2a),0,0.08,0);brushes.push(b);
    cylY(g,0.04,0.35,DARK,x,0.38,z,6)});
  const beacon=new THREE.Mesh(new THREE.SphereGeometry(0.16,12,8),new THREE.MeshBasicMaterial({color:0xffa000,toneMapped:false}));beacon.position.set(1.7,2.95,0);g.add(beacon);
  return {g,brushes,beacon,wheels:W}}
function buildPainter(){const g=new THREE.Group();const w=paint(0xeceae4),W=[];
  rbox(g,2.6,0.55,1.5,w,0,0.62,0,0.08);cylY(g,0.38,0.8,M(0xf2c230,{roughness:.35,metalness:.2}),-0.6,1.35,0,18);cylY(g,0.4,0.05,DARK,-0.6,1.78,0,18);
  rbox(g,0.6,0.5,0.6,DARK,0.6,1.15,0,0.06);box(g,0.5,0.5,0.5,SEAT,0.4,1.55,0.0);cylY(g,0.03,0.5,DARK,1.0,1.6,0,6);
  rail(g,[[1.3,0.9,0],[1.6,0.5,0],[1.65,0.2,0]],0.03,DARK);cylY(g,0.06,0.15,M(0xf2c230),1.65,0.12,0,8);
  wheel(g,0.3,0.22,0.9,0.3,0.7,W);wheel(g,0.3,0.22,0.9,0.3,-0.7,W);wheel(g,0.3,0.22,-0.9,0.3,0.7,W);wheel(g,0.3,0.22,-0.9,0.3,-0.7,W);
  box(g,0.12,0.5,0.12,DARK,0,0.25,0);const sp=box(g,0.6,0.02,0.9,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5}),0,0.04,0);sp.castShadow=false;
  box(g,0.2,0.12,0.2,AMBER,-0.6,1.86,0);
  return {g,spray:sp,wheels:W}}
const SKIN=M(0xc89a7a,{roughness:.7,metalness:0}),HELMET=paint(0x56623e,{roughness:.55}),UNIF=M(0x56603f,{roughness:.9,metalness:0,map:TEX.grime}),BOOT=M(0x1c1b19,{roughness:.8});
const VEST=new THREE.MeshStandardMaterial({color:C(0xf0782a),roughness:.7,emissive:C(0x301000),envMapIntensity:.6}),REFL=new THREE.MeshStandardMaterial({color:C(0xdadada),roughness:.3,metalness:.4,envMapIntensity:1.5});
export function buildFigure(vest){const g=new THREE.Group();const V=vest||VEST;
  const legs=[];[-0.11,0.11].forEach(z=>{const l=new THREE.Group();l.position.set(0,0.92,z);g.add(l);cylY(l,0.075,0.46,UNIF,0,-0.23,0,8);cylY(l,0.065,0.44,UNIF,0,-0.66,0,8);box(l,0.26,0.1,0.12,BOOT,0.05,-0.88,0);legs.push(l)});
  rbox(g,0.26,0.62,0.4,UNIF,0,1.22,0,0.08);rbox(g,0.28,0.42,0.42,V,0,1.3,0,0.07);[1.2,1.36].forEach(y=>box(g,0.29,0.04,0.43,REFL,0,y,0));
  const arms=[];[-0.25,0.25].forEach(z=>{const a=new THREE.Group();a.position.set(0,1.48,z);g.add(a);cylY(a,0.055,0.32,UNIF,0,-0.16,0,8);cylY(a,0.048,0.3,UNIF,0,-0.46,0,8);
    const h=new THREE.Mesh(new THREE.SphereGeometry(0.05,8,6),SKIN);h.position.y=-0.62;a.add(h);arms.push(a)});
  cylY(g,0.05,0.1,SKIN,0,1.57,0,8);const hd=new THREE.Mesh(new THREE.SphereGeometry(0.11,14,10),SKIN);hd.position.set(0,1.69,0);hd.scale.set(1,1.1,0.95);hd.castShadow=true;g.add(hd);
  const helm=new THREE.Mesh(new THREE.SphereGeometry(0.135,14,8,0,PI*2,0,PI/2),HELMET);helm.position.y=1.71;helm.scale.set(1.05,0.85,1);helm.castShadow=true;g.add(helm);
  box(g,0.04,0.03,0.18,BLACK,0.09,1.62,0);
  return {g,legs,arms,walk:0}}
export function animFigure(f,dist,pose){f.walk+=dist*3.2;const s=Math.sin(f.walk);const amp=pose==='stand'?0:0.5;
  f.legs[0].rotation.z=s*amp;f.legs[1].rotation.z=-s*amp;
  if(pose==='wave'){f.arms[0].rotation.z=0;f.arms[1].rotation.x=-2.5+Math.sin(performance.now()/180)*0.4}
  else if(pose==='hold'){f.arms[0].rotation.z=0.9;f.arms[1].rotation.z=0.9;f.arms[0].rotation.x=f.arms[1].rotation.x=0}
  else{f.arms[0].rotation.z=-s*amp*0.8;f.arms[1].rotation.z=s*amp*0.8;f.arms[0].rotation.x=f.arms[1].rotation.x=0}}
function buildJet(){const g=new THREE.Group();const gm=paint(0x7c868d,{metalness:.45,roughness:.42});const W=[];
  const V=THREE.Vector2;const prof=[[0.3,-6.95],[0.5,-6.8],[0.62,-6.0],[0.74,-4.8],[0.8,-2],[0.8,1],[0.7,3],[0.52,5],[0.33,6.5],[0.13,7.6],[0.02,8.1]].map(p=>new V(p[0],p[1]));
  const fg=new THREE.LatheGeometry(prof,24);fg.rotateZ(-PI/2);addMesh(g,fg,gm,0,1.6,0);
  cylX(g,0.5,0.6,M(0x3a3836,{metalness:.8,roughness:.4}),-7.1,1.6,0,18);
  const can=new THREE.SphereGeometry(0.5,20,12);can.scale(2.4,0.95,0.85);addMesh(g,can,new THREE.MeshStandardMaterial({color:C(0x3a3a20),roughness:.03,metalness:.5,envMapIntensity:2}),4.0,2.25,0);
  rbox(g,2.8,0.75,1.1,gm,1.6,1.05,0,0.25);
  const wg=shapeGeo([[2.4,0.6],[-2.6,5.2],[-3.9,5.2],[-3.6,0.6]],0.14,0.03);wg.rotateX(PI/2);addMesh(g,wg,gm,0,1.5,0);const w2=addMesh(g,wg.clone(),gm,0,1.5,0);w2.scale.z=-1;
  const hs=shapeGeo([[-5.0,0.5],[-6.6,2.6],[-7.3,2.6],[-7.1,0.5]],0.1,0.02);hs.rotateX(PI/2);addMesh(g,hs,gm,0,1.55,0);const h2=addMesh(g,hs.clone(),gm,0,1.55,0);h2.scale.z=-1;
  addMesh(g,shapeGeo([[-3.8,0.5],[-6.5,0.5],[-7.0,4.2],[-6.0,4.2]],0.12,0.03),gm,0,1.8,0);
  [-1,1].forEach(s=>box(g,0.08,0.1,0.3,new THREE.MeshBasicMaterial({color:s>0?0x20ff40:0xff2020}),-3.6,1.55,s*5.15));
  const ab=new THREE.Mesh(new THREE.ConeGeometry(0.45,3.2,16,1,true),new THREE.MeshBasicMaterial({color:0xffb060,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  ab.geometry.rotateZ(PI/2);ab.geometry.translate(-8.9,1.6,0);g.add(ab);
  const gear=new THREE.Group();g.add(gear);
  [[4.6,0],[-1.2,1.3],[-1.2,-1.3]].forEach(([x,z])=>{cylY(gear,0.06,1.0,STEEL,x,0.85,z,6);wheel(gear,0.34,0.2,x,0.34,z)});
  return {g,ab,gear}}

const builders={eod:buildEOD,loader:buildLoader,dump:buildDump,saw:buildSaw,excavator:buildExcavator,roller:buildRoller,mixer:buildMixer,sweeper:buildSweeper,painter:buildPainter};
EQ_ORDER.forEach(k=>{const o=builders[k]();Object.assign(EQ[k],o);EQ[k].wheels=o.wheels||[];o.g.userData.eq=k;o.g.traverse(m=>{m.userData.eq=k});scene.add(o.g);EQ[k].prev=null;EQ[k].spd=0});
const CREW=[];
export const crewMeasure=[buildFigure(),buildFigure()];export const crewSignal=buildFigure(new THREE.MeshStandardMaterial({color:C(0xc8e83a),roughness:.7,emissive:C(0x1a2000)}));
export const crewFinish=[buildFigure(),buildFigure()];
[...crewMeasure,crewSignal,...crewFinish].forEach(c=>{c.g.visible=false;c.g.traverse(m=>{if(m.isMesh){m.castShadow=true}});scene.add(c.g);CREW.push(c)});
export const screed=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.08,1),M(0xb8bcbe,{metalness:.8,roughness:.3}));screed.castShadow=true;screed.visible=false;scene.add(screed);
const crew=crewMeasure;
export const jet=buildJet();jet.g.visible=false;scene.add(jet.g);
const FRESH_MAT=new THREE.MeshStandardMaterial({color:C(0x8a8c86),map:TEX.fresh,roughness:.25,metalness:0,envMapIntensity:.9});
export const stream=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.22,1,12),FRESH_MAT);stream.visible=false;scene.add(stream);
export const selRing=new THREE.Mesh(new THREE.RingGeometry(4.6,5.0,64),new THREE.MeshBasicMaterial({color:C(0xf0b429),transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));selRing.rotation.x=-PI/2;selRing.visible=false;scene.add(selRing);
