// Synthesized engine sounds and effects.
import { app, api } from '../core/state.js';
import { clamp, store } from '../core/util.js';
import { T_BLAST, phaseAt } from '../core/procedure.js';
import { EQ, EQ_ORDER } from '../core/equipment.js';
import { camera } from '../render/stage.js';
import { jet } from '../render/models.js';

export const SND={on:store.get('radr.snd',true),ctx:null,eng:{}};
export function audioInit(){
  if(SND.ctx){if(SND.ctx.state==='suspended')SND.ctx.resume();return}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  let ctx;try{ctx=new AC()}catch(e){return}SND.ctx=ctx;
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(ctx.destination);
  const master=ctx.createGain();master.gain.value=SND.on?0.8:0;master.connect(comp);SND.master=master;
  const sfx=ctx.createGain();sfx.gain.value=1;sfx.connect(master);SND.sfx=sfx;
  const len=ctx.sampleRate*2;const nb=ctx.createBuffer(1,len,ctx.sampleRate);const d=nb.getChannelData(0);let b=0;
  for(let i=0;i<len;i++)d[i]=Math.random()*2-1;SND.noise=nb;
  const bb=ctx.createBuffer(1,len,ctx.sampleRate);const e=bb.getChannelData(0);for(let i=0;i<len;i++){b=(b+0.02*(Math.random()*2-1))/1.02;e[i]=b*3.5}SND.brown=bb;
  const loop=(buf,f,type,q)=>{const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;const fl=ctx.createBiquadFilter();fl.type=type||'lowpass';fl.frequency.value=f;if(q)fl.Q.value=q;const g=ctx.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);s.start();return {s,fl,g}};
  // ambient wind
  const wind=loop(SND.brown,420);wind.g.gain.value=0.05;wind.g.connect(master);SND.wind=wind;
  // one engine voice per vehicle: sawtooth + sub + filtered rumble, stereo panned
  EQ_ORDER.forEach(k=>{const o1=ctx.createOscillator();o1.type='sawtooth';const o2=ctx.createOscillator();o2.type='square';
    const base={eod:70,loader:44,dump:40,saw:95,excavator:42,roller:38,mixer:41,sweeper:55,painter:85}[k];o1.frequency.value=base;o2.frequency.value=base*0.5;
    const r=loop(SND.brown,300);const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=480;lp.Q.value=1.5;
    const g1=ctx.createGain();g1.gain.value=0.35;const g2=ctx.createGain();g2.gain.value=0.2;r.g.gain.value=1;
    o1.connect(g1);o2.connect(g2);g1.connect(lp);g2.connect(lp);r.g.connect(lp);
    const out=ctx.createGain();out.gain.value=0;const pan=ctx.createStereoPanner?ctx.createStereoPanner():null;lp.connect(out);if(pan){out.connect(pan);pan.connect(master)}else out.connect(master);
    o1.start();o2.start();SND.eng[k]={o1,o2,lp,out,pan,base}});
  // saw blade whine
  const sw=loop(SND.noise,3200,'bandpass',4);const so=ctx.createOscillator();so.type='triangle';so.frequency.value=2650;const sg=ctx.createGain();sg.gain.value=0.15;so.connect(sg);sg.connect(sw.g);so.start();sw.g.connect(master);SND.saw=sw;
  // roller vibration
  const vb=ctx.createOscillator();vb.frequency.value=31;const vg=ctx.createGain();vg.gain.value=0;vb.connect(vg);vg.connect(master);vb.start();SND.vib=vg;
  // jet roar
  const jt=loop(SND.noise,900);const jw=ctx.createOscillator();jw.type='sawtooth';jw.frequency.value=180;const jwg=ctx.createGain();jwg.gain.value=0.05;jw.connect(jwg);jwg.connect(jt.g);jw.start();jt.g.connect(master);SND.jet=jt;SND.jetW=jw;
  // air-raid siren
  const si=ctx.createOscillator();si.type='sine';si.frequency.value=500;const sig=ctx.createGain();sig.gain.value=0;si.connect(sig);sig.connect(master);si.start();SND.siren={o:si,g:sig};
  // reverse alarm
  const bp=ctx.createOscillator();bp.type='square';bp.frequency.value=1150;const bpf=ctx.createBiquadFilter();bpf.type='bandpass';bpf.frequency.value=1150;const bg=ctx.createGain();bg.gain.value=0;bp.connect(bpf);bpf.connect(bg);bg.connect(master);bp.start();SND.beep=bg;
}
export function setSound(on){SND.on=on;store.set('radr.snd',on);api.$('tgSound').classList.toggle('on',on);if(SND.master)SND.master.gain.setTargetAtTime(on?0.8:0,SND.ctx.currentTime,0.05)}
function tone(f,dur,type,gain,when,slideTo){if(!SND.ctx||!SND.on)return;const c=SND.ctx,t0=c.currentTime+(when||0);const o=c.createOscillator();o.type=type||'sine';o.frequency.setValueAtTime(f,t0);if(slideTo)o.frequency.exponentialRampToValueAtTime(slideTo,t0+dur);
  const g=c.createGain();g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(gain||0.2,t0+0.012);g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);o.connect(g);g.connect(SND.sfx);o.start(t0);o.stop(t0+dur+0.05)}
export const sfx={
  click(){tone(1400,0.04,'square',0.04)},
  ok(){tone(660,0.12,'triangle',0.22);tone(880,0.12,'triangle',0.22,0.09);tone(1320,0.22,'triangle',0.2,0.18)},
  no(){tone(180,0.32,'sawtooth',0.14);tone(150,0.35,'sawtooth',0.12,0.05)},
  tick(){tone(900,0.05,'square',0.05)},
  level(){[523,659,784,1046,1318].forEach((f,i)=>tone(f,0.25,'triangle',0.18,i*0.08))},
  badge(){[784,988,1175].forEach((f,i)=>tone(f,0.3,'sine',0.2,i*0.1))},
  done(){[392,523,659,784].forEach((f,i)=>tone(f,0.4,'triangle',0.2,i*0.14))},
  boom(dist){if(!SND.ctx||!SND.on)return;const c=SND.ctx,t0=c.currentTime;const att=1/(1+dist/120);
    const s=c.createBufferSource();s.buffer=SND.noise;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(4000,t0);f.frequency.exponentialRampToValueAtTime(90,t0+2.8);
    const g=c.createGain();g.gain.setValueAtTime(1.0*att,t0);g.gain.exponentialRampToValueAtTime(0.001,t0+3.5);s.connect(f);f.connect(g);g.connect(SND.sfx);s.start(t0);s.stop(t0+3.6);
    const o=c.createOscillator();o.frequency.setValueAtTime(70,t0);o.frequency.exponentialRampToValueAtTime(24,t0+1.4);const g2=c.createGain();g2.gain.setValueAtTime(1.2*att,t0);g2.gain.exponentialRampToValueAtTime(0.001,t0+1.6);o.connect(g2);g2.connect(SND.sfx);o.start(t0);o.stop(t0+1.7);
    for(let i=0;i<14;i++){const tt=0.3+Math.random()*1.6;tone(300+Math.random()*900,0.05,'square',0.03*att,tt)}}
};
const _cv=new THREE.Vector3();
export function updateAudio(dt){if(!SND.ctx||!SND.on)return;const c=SND.ctx,now=c.currentTime;const live=app.playing&&!app.scrubbing;const i=phaseAt(app.t);
  const camR=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0);let beepNeed=0;
  EQ_ORDER.forEach(k=>{const e=EQ[k],v=SND.eng[k];if(!v)return;const parked=Math.abs(e.pos.z-e.park.z)<0.5&&Math.abs(e.pos.x-e.park.x)<0.5;
    const work=e.work||0;let lvl=parked?0:0.35+Math.min(1,e.spd/4)*0.45+work*0.4;if(!live)lvl*=0.0;
    _cv.copy(e.g.position);const d=_cv.distanceTo(camera.position);const att=1/(1+d/18);
    v.out.gain.setTargetAtTime(lvl*att*0.32,now,0.15);const f=v.base*(1+Math.min(1,e.spd/5)*0.35+work*0.25)*(0.85+0.15*Math.min(app.speed,2));
    v.o1.frequency.setTargetAtTime(f,now,0.2);v.o2.frequency.setTargetAtTime(f*0.5,now,0.2);v.lp.frequency.setTargetAtTime(380+lvl*600,now,0.2);
    if(v.pan){_cv.sub(camera.position).normalize();v.pan.pan.setTargetAtTime(clamp(_cv.dot(camR),-0.9,0.9),now,0.1)}
    if(live&&e.pos.rv&&e.spd>0.3)beepNeed=Math.max(beepNeed,att)});
  const sawOn=live&&EQ.saw.work>0;const sd=EQ.saw.g.position.distanceTo(camera.position);SND.saw.g.gain.setTargetAtTime(sawOn?0.16/(1+sd/15):0,now,0.08);
  const vibOn=live&&EQ.roller.work>0;SND.vib.gain.setTargetAtTime(vibOn?0.22/(1+EQ.roller.g.position.distanceTo(camera.position)/15):0,now,0.1);
  const jOn=live&&jet.g.visible;const jd=jet.g.position.distanceTo(camera.position);SND.jet.g.gain.setTargetAtTime(jOn?0.9/(1+jd/40):0,now,0.2);SND.jetW.frequency.setTargetAtTime(150+clamp(jet.g.position.x+170,0,380)*0.6,now,0.3);
  const sOn=live&&app.t<T_BLAST;SND.siren.g.gain.setTargetAtTime(sOn?0.045:0,now,0.2);SND.siren.o.frequency.setTargetAtTime(520+260*Math.sin(app.t*1.3),now,0.05);
  SND.beep.gain.setTargetAtTime(beepNeed>0&&(performance.now()%1000)<480?0.05*Math.min(1,beepNeed*3):0,now,0.008);
  SND.wind.g.gain.setTargetAtTime(0.04+0.02*Math.sin(performance.now()/3000),now,0.5);
}
