// Crater scenario geometry and quantities, from the method config.
import { app } from './state.js';
import { PI } from './util.js';

export const SIZES={
  small:{label:'소형',dia:4.5,depth:1.5,lip:0.30},
  medium:{label:'중형',dia:7.5,depth:2.2,lip:0.45},
  large:{label:'대형',dia:12,depth:3.2,lip:0.60}
};
app.SC=undefined;
export function makeScenario(key){
  const c=SIZES[key];const R=c.dia/2;const upR=R*1.6;
  const S=Math.ceil((upR+0.4)*2)/2; // half side, 0.5 m grid
  const slab=0.45,cap=0.30;
  const r0=R*Math.sqrt(Math.max(0,1-slab/c.depth));
  const fillVol=PI*r0*r0*(c.depth-slab)/2+(2*S)*(2*S)*(slab-cap);
  return {key,label:c.label,R,D:c.depth,L:c.lip,upR,S,slab,cap,
    concVol:(2*S)*(2*S)*cap, fillVol, fillVolFFM:fillVol+(2*S)*(2*S)*cap, removeVol:(2*S)*(2*S)*slab, perim:8*S,
    matL:2*S+3, matW:2*S+3, matN:Math.max(5,Math.round((2*S+3)/1.8))};
}
