// Equipment driving paths, keyed to procedure actions.
import { app } from '../core/state.js';
import { PI, lerp, lerpAng, sm } from '../core/util.js';
import { P } from '../core/procedure.js';
import { EQ, EQ_ORDER } from '../core/equipment.js';

function prepPath(path,a0){let a=a0;
  for(let i=0;i<path.length-1;i++){const k0=path[i],k1=path[i+1];const dx=k1.x-k0.x,dz=k1.z-k0.z;const mv=Math.hypot(dx,dz)>0.05;
    k0.mv=mv;k0.rv=!!k1.rev;k0.ha=a;let tg;
    if(mv)tg=Math.atan2(-dz,dx)+(k1.rev?PI:0);else tg=(k1.a!==undefined)?k1.a:a;
    k0.hb=tg;a=tg}
  const L=path[path.length-1];L.ha=L.hb=a;return path}
export function pose(path,t){
  if(t<=path[0].t)return {x:path[0].x,z:path[0].z,a:path[0].ha,mv:false,rv:false};
  for(let i=0;i<path.length-1;i++){const k0=path[i],k1=path[i+1];
    if(t<k1.t){const u=(t-k0.t)/(k1.t-k0.t);const e=k1.lin?u:sm(u);
      const a=k0.mv?lerpAng(k0.ha,k0.hb,sm(u/0.2)):lerpAng(k0.ha,k0.hb,sm(u));
      return {x:lerp(k0.x,k1.x,e),z:lerp(k0.z,k1.z,e),a,mv:k0.mv,rv:k0.rv}}}
  const L=path[path.length-1];return {x:L.x,z:L.z,a:L.ha,mv:false,rv:false}}
const LANE=28;
function trip(k,t0,t1,work){const p=EQ[k].park;return [{t:t0,x:p.x,z:p.z},{t:t0+1.0,x:p.x,z:LANE},...work,{t:t1-1.0,x:p.x,z:LANE},{t:t1,x:p.x,z:p.z,rev:true}]}
export function buildPaths(){
  const {R,S}=app.SC;const Ps={};
  const start=k=>[{t:0,x:EQ[k].park.x,z:EQ[k].park.z}];
  const at=(i,u,x,z,o)=>Object.assign({t:P(i,u),x,z},o||{});
  Ps.eod=start('eod').concat(trip('eod',P(1,0),P(1,1),[at(1,.17,-S-11,5),at(1,.84,-S-11,5)]));
  const z1=-0.35*R,z2=0.35*R,xl=-S-7,xr=S+7;
  Ps.loader=start('loader').concat(trip('loader',P(2,0),P(2,1),[
    at(2,.10,xl,z1),at(2,.16,-R-3.4,z1),at(2,.23,xl,z2,{rev:true}),at(2,.29,-R-3.4,z2),at(2,.36,xl,0,{rev:true}),
    at(2,.42,xl,S+6),at(2,.48,xr,S+6),at(2,.54,xr,z1),at(2,.60,R+3.4,z1),at(2,.67,xr,z2,{rev:true}),at(2,.74,R+3.4,z2),at(2,.82,xr,0,{rev:true}),at(2,.86,xr,S+6)]),
    trip('loader',P(5,.48),P(5,1),[
    at(5,.54,-S-8,-S*0.4),at(5,.60,-S-4.4,-S*0.4),at(5,.66,-S-8,0,{rev:true}),at(5,.72,-S-4.4,0),at(5,.78,-S-8,S*0.4,{rev:true}),at(5,.84,-S-4.4,S*0.4),at(5,.9,-S-8,S*0.4,{rev:true})]),
    app.method==="ffm"?ffmTow():[]);
  // FFM: back up to the tow bar facing +x, tow the mat by D along the runway, unhook, leave
  function ffmTow(){const F=app.FFM;const xh=-S-2+0.15+2.0+3.95;const D=F.D;
    return trip("loader",P(7,.33),P(7,1),[at(7,.42,xh+8,F.W/2+4),at(7,.47,xh,0,{rev:true}),at(7,.49,xh,0,{a:0}),at(7,.50,xh,0),
      at(7,.84,xh+D,0,{lin:true}),at(7,.89,xh+D,0),at(7,.94,xh+D+6,F.W/2+5)])}
  const exZ=-(S+3.2),xA=-0.45*S,xB=0.45*S;
  Ps.dump=start('dump').concat(
    trip('dump',P(2,0),P(2,1),[at(2,.12,-S-12,-S-6),at(2,.88,-S-12,-S-6)]),
    trip('dump',P(4,0),P(4,1),[at(4,.08,xA-6.5,exZ),at(4,.48,xA-6.5,exZ),at(4,.53,xB-6.5,exZ),at(4,.92,xB-6.5,exZ)]),
    trip('dump',P(5,0),P(5,.56),[at(5,.08,-S-15,0),at(5,.15,-S-4.6,0,{rev:true}),at(5,.42,-S-4.6,0),at(5,.48,-S-12,-3)]));
  Ps.saw=start('saw').concat(trip('saw',P(3,0),P(3,1),[at(3,.09,-S-1.5,-S),at(3,.12,-S,-S),at(3,.31,S,-S,{lin:true}),at(3,.50,S,S,{lin:true}),at(3,.69,-S,S,{lin:true}),at(3,.88,-S,-S,{lin:true}),at(3,.92,-S-2,-S-2)]));
  Ps.excavator=start('excavator').concat(trip('excavator',P(4,0),P(4,1),[at(4,.06,xA,exZ),at(4,.08,xA,exZ,{a:-PI/2}),at(4,.47,xA,exZ),at(4,.49,xA,exZ,{a:0}),at(4,.52,xB,exZ),at(4,.54,xB,exZ,{a:-PI/2}),at(4,.92,xB,exZ)]));
  Ps.roller=start('roller').concat(trip('roller',P(6,0),P(6,1),[at(6,.1,-S-4,-S*0.55),at(6,.28,S-2,-S*0.55),at(6,.42,-S-4,0,{rev:true}),at(6,.58,S-2,0),at(6,.72,-S-4,S*0.55,{rev:true}),at(6,.88,S-2,S*0.55),at(6,.92,S+3,S+3)]));
  const mz=S+3.2;
  Ps.mixer=app.method==="ffm"?start('mixer'):start('mixer').concat(trip('mixer',P(7,0),P(7,1),[at(7,.09,-S+3,mz),at(7,.12,-S+3,mz,{a:0}),at(7,.88,S+3,mz,{lin:true}),at(7,.92,S+8,mz+2)]));
  const rows=[-S*0.75-1,-S*0.25,S*0.25,S*0.75+1],xs=-S-8,xe=S+8;const sw=[];
  rows.forEach((z,i)=>{const a=.08+i*.21,b=a+.17;const [p,q]=i%2?[xe,xs]:[xs,xe];sw.push(at(9,a,p,z),at(9,b,q,z,{lin:true}))});
  Ps.sweeper=start('sweeper').concat(trip('sweeper',P(9,0),P(9,1),sw));
  Ps.painter=start('painter').concat(trip('painter',P(10,0),P(10,.58),[at(10,.07,-S-6,0),at(10,.1,-S-3,0),at(10,.45,S+3,0,{lin:true}),at(10,.49,S+8,4)]));
  EQ_ORDER.forEach(k=>{EQ[k].path=prepPath(Ps[k],EQ[k].park.a);EQ[k].prev=null});
}
