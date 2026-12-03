// Renderer, scene, camera, controls, sky and lighting.
import { app } from '../core/state.js';
import { PI, clamp } from '../core/util.js';
import { HI } from '../core/quality.js';

export const stage=document.getElementById('stage');
export const renderer=new THREE.WebGLRenderer({antialias:HI||(window.devicePixelRatio||1)<2,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,HI?2:1.5));
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=0.62;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=HI?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;
renderer.localClippingEnabled=true;
stage.appendChild(renderer.domElement);
export const scene=new THREE.Scene();
export const camera=new THREE.PerspectiveCamera(42,1,0.4,7000);
camera.position.set(-38,28,46);
export const controls=new THREE.OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;controls.dampingFactor=0.08;
controls.minDistance=4;controls.maxDistance=260;controls.maxPolarAngle=PI/2-0.03;
controls.target.set(0,0,0);
export const C=h=>new THREE.Color(h).convertSRGBToLinear();

// sky + sun
const SUN_DIR=new THREE.Vector3().setFromSphericalCoords(1,THREE.MathUtils.degToRad(90-36),THREE.MathUtils.degToRad(128));
function makeSky(scale){const s=new THREE.Sky();s.scale.setScalar(scale);const u=s.material.uniforms;
  u.turbidity.value=5.5;u.rayleigh.value=1.4;u.mieCoefficient.value=0.0045;u.mieDirectionalG.value=0.82;u.sunPosition.value.copy(SUN_DIR);return s}
const sky=makeSky(6000);scene.add(sky);
const FOG_COL=0xc3cfd8;
scene.fog=new THREE.FogExp2(FOG_COL,0.00105);
const hemi=new THREE.HemisphereLight(C(0xcfdcec),C(0x6d6550),0.35);scene.add(hemi);
const sun=new THREE.DirectionalLight(C(0xfff0d8),3.1);
sun.castShadow=true;
sun.shadow.mapSize.set(HI?4096:1536,HI?4096:1536);
Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,near:1,far:400});
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.035;
scene.add(sun);scene.add(sun.target);
{ // image based lighting from the same sky
  const pm=new THREE.PMREMGenerator(renderer);const es=new THREE.Scene();es.add(makeSky(50));
  const gnd=new THREE.Mesh(new THREE.CircleGeometry(40,16),new THREE.MeshBasicMaterial({color:C(0x5f604c)}));gnd.rotation.x=-PI/2;gnd.position.y=-2;es.add(gnd);
  scene.environment=pm.fromScene(es,0.02,0.1,200).texture;pm.dispose();
}
app.shExt=50;
export function updateSun(){const tg=controls.target;const d=camera.position.distanceTo(tg);
  const ext=clamp(Math.ceil(d*0.9/10)*10,30,110);
  if(ext!==app.shExt){app.shExt=ext;Object.assign(sun.shadow.camera,{left:-ext,right:ext,top:ext,bottom:-ext});sun.shadow.camera.updateProjectionMatrix()}
  const q=ext*2/sun.shadow.mapSize.x*4;const x=Math.round(tg.x/q)*q,z=Math.round(tg.z/q)*q;
  sun.target.position.set(x,0,z);sun.position.set(x+SUN_DIR.x*200,SUN_DIR.y*200,z+SUN_DIR.z*200)}
