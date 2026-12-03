// Shared materials and mesh helpers.
import { PI } from '../core/util.js';
import { HI } from '../core/quality.js';
import { C } from './stage.js';
import { TEX } from './textures.js';

export function M(c,o){return new THREE.MeshStandardMaterial(Object.assign({color:C(c),roughness:.6,metalness:.1,envMapIntensity:.8},o||{}))}
export function paint(c,o){return M(c,Object.assign({map:TEX.grime,roughness:.48,metalness:.28,envMapIntensity:1},o||{}))}
export function addMesh(g,geo,mat,x,y,z,noShadow){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=!noShadow;m.receiveShadow=true;g.add(m);return m}
export function box(g,w,h,d,mat,x,y,z){return addMesh(g,new THREE.BoxGeometry(w,h,d),mat,x,y,z)}
export function rbox(g,w,h,d,mat,x,y,z,r){const rr=r===undefined?Math.min(w,h,d)*0.14:r;return addMesh(g,new THREE.RoundedBoxGeometry(w,h,d,HI?2:1,rr),mat,x,y,z)}
export function cylZ(g,r,len,mat,x,y,z,seg){const geo=new THREE.CylinderGeometry(r,r,len,seg||18);geo.rotateX(PI/2);return addMesh(g,geo,mat,x,y,z)}
export function cylX(g,r,len,mat,x,y,z,seg){const geo=new THREE.CylinderGeometry(r,r,len,seg||14);geo.rotateZ(PI/2);return addMesh(g,geo,mat,x,y,z)}
export function cylY(g,r,len,mat,x,y,z,seg){return addMesh(g,new THREE.CylinderGeometry(r,r,len,seg||14),mat,x,y,z)}
export function rail(g,pts,r,mat){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],p[1],p[2])),false,'catmullrom',0.05);return addMesh(g,new THREE.TubeGeometry(c,pts.length*6,r,6,false),mat,0,0,0)}
export function shapeGeo(pts,depth,bevel){const s=new THREE.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));
  const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:!!bevel,bevelThickness:bevel||0,bevelSize:bevel||0,bevelSegments:2,curveSegments:6});g.translate(0,0,-depth/2);return g}
export const TIRE=new THREE.MeshStandardMaterial({color:C(0x1f2122),roughness:.93,metalness:0,normalMap:TEX.tread,normalScale:new THREE.Vector2(1,1),envMapIntensity:.4});
const RIM=M(0x5d6157,{metalness:.55,roughness:.45}),HUB=M(0x9a9d9e,{metalness:.85,roughness:.3});
export const GLASS=new THREE.MeshStandardMaterial({color:C(0x18222a),roughness:.04,metalness:.3,envMapIntensity:1.8});
export const DARK=M(0x2b2e30,{roughness:.7,metalness:.35}),STEEL=M(0x7d8285,{metalness:.8,roughness:.38}),CHROME=M(0xdfe3e5,{metalness:1,roughness:.12,envMapIntensity:1.3});
export const BLACK=M(0x161718,{roughness:.85,metalness:.1}),WEAR=M(0x4a4a46,{metalness:.7,roughness:.5,map:TEX.grime});
export const LAMP=new THREE.MeshStandardMaterial({color:C(0xfff7e8),emissive:C(0xfff0d0),emissiveIntensity:.5,roughness:.1,metalness:.2});
export const TAIL=new THREE.MeshStandardMaterial({color:C(0x8a1010),emissive:C(0xc01818),emissiveIntensity:.35,roughness:.2});
export const AMBER=new THREE.MeshStandardMaterial({color:C(0xffa000),emissive:C(0xff9000),emissiveIntensity:.8,roughness:.3,transparent:true,opacity:.92});
export const SEAT=M(0x262626,{roughness:.9});
export function tireGeo(r,w){const V=THREE.Vector2;const rw=r*0.6,hw=w/2,sh=Math.min(w*0.3,r*0.22);const pts=[new V(rw,-hw+0.01),new V(r-sh,-hw)];
  for(let i=1;i<=4;i++){const a=-PI/2+i/4*PI/2;pts.push(new V(r-sh+Math.cos(a)*sh,-hw+sh+Math.sin(a)*sh))}
  for(let i=0;i<=4;i++){const a=i/4*PI/2;pts.push(new V(r-sh+Math.cos(a)*sh,hw-sh+Math.sin(a)*sh))}
  pts.push(new V(rw,hw-0.01));const g=new THREE.LatheGeometry(pts,HI?28:18);g.rotateX(PI/2);return g}
export const TIRE_CACHE={};
export function wheel(g,r,w,x,y,z,list){const wg=new THREE.Group();wg.position.set(x,y,z);g.add(wg);const key=r+'_'+w;
  const t=new THREE.Mesh(TIRE_CACHE[key]||(TIRE_CACHE[key]=tireGeo(r,w)),TIRE);t.castShadow=true;t.receiveShadow=true;wg.add(t);
  cylZ(wg,r*0.6,w*0.86,RIM,0,0,0,HI?20:12);cylZ(wg,r*0.24,w*0.94,HUB,0,0,0,10);
  if(HI){const s=z>=0?1:-1;for(let i=0;i<6;i++){const a=i/6*PI*2;const b=cylZ(wg,r*0.035,0.03,HUB,Math.cos(a)*r*0.36,Math.sin(a)*r*0.36,s*w*0.45,6);b.castShadow=false}}
  if(list)list.push({m:wg,r});return wg}
