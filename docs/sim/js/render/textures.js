// Procedural textures.
import { PI, clamp, lerp, mulberry32, sm } from '../core/util.js';
import { HI } from '../core/quality.js';
import { renderer } from './stage.js';

const MAXANI=renderer.capabilities.getMaxAnisotropy();
function tnoise(size,cells,oct,seed,persist){persist=persist||0.5;
  const out=new Float32Array(size*size);let amp=1,tot=0;const r=mulberry32(seed);
  for(let o=0;o<oct;o++){const c=cells<<o;if(c>size)break;const g=new Float32Array(c*c);for(let i=0;i<g.length;i++)g[i]=r();
    const s=c/size;
    for(let y=0;y<size;y++){const fy=y*s,yi=Math.floor(fy),yf=fy-yi,v=yf*yf*(3-2*yf),y0=(yi%c)*c,y1=((yi+1)%c)*c;
      for(let x=0;x<size;x++){const fx=x*s,xi=Math.floor(fx),xf=fx-xi,u=xf*xf*(3-2*xf),x1=(xi+1)%c;
        const a=g[y0+xi],b=g[y0+x1],cc=g[y1+xi],d=g[y1+x1];
        out[y*size+x]+=amp*(a+(b-a)*u+(cc-a)*v+(a-b-cc+d)*u*v)}}
    tot+=amp;amp*=persist}
  for(let i=0;i<out.length;i++)out[i]/=tot;return out}
function finishTex(t,srgb){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(HI?8:4,MAXANI);if(srgb)t.encoding=THREE.sRGBEncoding;return t}
function texFrom(size,fn,srgb,alpha){const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');const im=x.createImageData(size,size);const d=im.data;const col=[0,0,0,1];
  for(let i=0;i<size*size;i++){col[3]=1;fn(i,col);d[i*4]=clamp(col[0],0,1)*255;d[i*4+1]=clamp(col[1],0,1)*255;d[i*4+2]=clamp(col[2],0,1)*255;d[i*4+3]=alpha?clamp(col[3],0,1)*255:255}
  x.putImageData(im,0,0);return finishTex(new THREE.CanvasTexture(c),srgb)}
function normalTex(h,size,str){return texFrom(size,(i,c)=>{const x=i%size,y=(i/size)|0;
  const l=h[y*size+(x-1+size)%size],r=h[y*size+(x+1)%size],u=h[((y-1+size)%size)*size+x],d=h[((y+1)%size)*size+x];
  const nx=(l-r)*str,ny=(d-u)*str;const k=1/Math.sqrt(nx*nx+ny*ny+1);c[0]=nx*k*.5+.5;c[1]=ny*k*.5+.5;c[2]=k*.5+.5},false)}
export function canvasTex(draw,w,h,srgb){const c=document.createElement('canvas');c.width=w;c.height=h||w;const x=c.getContext('2d');draw(x,w,h||w);return finishTex(new THREE.CanvasTexture(c),srgb)}
export const TEX={};
(function buildTextures(){
  const SZ=HI?1024:512;
  { // runway concrete: one tile = 10 m × 10 m = 2 × 2 slabs
    const n1=tnoise(SZ,8,6,11),n2=tnoise(SZ,3,3,12),n3=tnoise(SZ,64,2,15),r=mulberry32(13);
    const sp=new Float32Array(SZ*SZ);for(let i=0;i<SZ*SZ*0.05;i++)sp[(r()*SZ*SZ)|0]=r()<.55?-1:1;
    const broom=new Float32Array(SZ);{let v=0;for(let i=0;i<SZ;i++){v=v*0.6+(r()-.5);broom[i]=v}}
    const half=SZ/2,jw=Math.max(1.2,SZ/700);const h=new Float32Array(SZ*SZ);const col=new Float32Array(SZ*SZ);const jt=new Uint8Array(SZ*SZ);
    for(let y=0;y<SZ;y++)for(let x=0;x<SZ;x++){const i=y*SZ+x;
      const dx=Math.min((x+.5)%half,half-(x+.5)%half),dy=Math.min((y+.5)%half,half-(y+.5)%half);const dj=Math.min(dx,dy);
      const chip=jw+1.2+n3[i]*2.2;
      let v=0.60+(n1[i]-.5)*0.12+(n2[i]-.5)*0.10+sp[i]*0.05+broom[x]*0.008;
      let hh=n1[i]*0.5+sp[i]*0.25+broom[x]*0.06;
      if(dj<jw){v=0.17+n3[i]*0.05;hh=-2;jt[i]=1}else if(dj<chip){v*=0.86;hh-=0.5}
      col[i]=v;h[i]=hh}
    TEX.conc=texFrom(SZ,(i,c)=>{const v=col[i];c[0]=v*1.0;c[1]=v*0.995;c[2]=v*0.965},true);
    TEX.concN=normalTex(h,SZ,HI?1.6:1.0);
  }
  { // soil (4 m tile)
    const S=512,n=tnoise(S,6,6,21),n3=tnoise(S,32,3,22),r=mulberry32(23);const h=new Float32Array(S*S);const peb=new Float32Array(S*S);
    for(let k=0;k<1800;k++){const cx=r()*S,cy=r()*S,rr=1+r()*2.6,lum=0.5+r()*0.35;
      for(let y=-3;y<=3;y++)for(let x=-3;x<=3;x++){const q=(x*x+y*y)/(rr*rr);if(q<1){const i=(((cy+y)|0)+S)%S*S+((((cx+x)|0)+S)%S);peb[i]=lum;h[i]+=Math.sqrt(1-q)*1.2}}}
    for(let i=0;i<S*S;i++)h[i]+=n3[i]*1.5+n[i];
    TEX.soil=texFrom(S,(i,c)=>{const m=0.72+0.55*n[i]+(n3[i]-.5)*0.2;if(peb[i]){c[0]=c[1]=peb[i];c[2]=peb[i]*0.94;return}c[0]=0.47*m;c[1]=0.36*m;c[2]=0.25*m},true);
    TEX.soilN=normalTex(h,S,1.4);
  }
  { // crushed stone (2 m tile)
    const S=512,r=mulberry32(31);const H=new Float32Array(S*S).fill(-1),col=new Float32Array(S*S*3);const fines=tnoise(S,16,4,32);
    for(let i=0;i<S*S;i++){const v=0.22+fines[i]*0.12;col[i*3]=v*1.05;col[i*3+1]=v;col[i*3+2]=v*0.92}
    const N=HI?4200:3200;
    for(let k=0;k<N;k++){const cx=r()*S,cy=r()*S,rx=2.5+r()*5.5,ry=rx*(0.55+r()*0.45),an=r()*PI,ca=Math.cos(an),sa=Math.sin(an);
      const g=0.42+r()*0.36,tint=r();const cr=g*(tint<.3?1.06:1),cg=g,cb=g*(tint<.3?0.88:tint>.8?1.04:0.95);const z0=r()*0.6;const R=Math.ceil(rx);
      for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){const u=x*ca+y*sa,v=-x*sa+y*ca;const q=(u*u)/(rx*rx)+(v*v)/(ry*ry);if(q>=1)continue;
        const z=Math.sqrt(1-q)*(0.7+z0);const i=(((cy+y)|0)+S)%S*S+((((cx+x)|0)+S)%S);
        if(z>H[i]){H[i]=z;const sh=0.72+0.38*Math.sqrt(1-q)+(u-v)/(rx*6);col[i*3]=cr*sh;col[i*3+1]=cg*sh;col[i*3+2]=cb*sh}}}
    for(let i=0;i<S*S;i++)if(H[i]<0)H[i]=-0.4;
    TEX.gravel=texFrom(S,(i,c)=>{c[0]=col[i*3];c[1]=col[i*3+1];c[2]=col[i*3+2]},true);
    TEX.gravelN=normalTex(H,S,4.5);
  }
  { // fresh concrete (4 m tile) — no joints, used for new cap and broken chunks
    const S=512,n=tnoise(S,4,5,41),n2=tnoise(S,48,2,42),r=mulberry32(43);const h=new Float32Array(S*S);const pore=new Uint8Array(S*S);
    for(let i=0;i<S*S*0.012;i++)pore[(r()*S*S)|0]=1;
    for(let i=0;i<S*S;i++)h[i]=n[i]*0.4+n2[i]*0.4-pore[i]*0.8;
    TEX.fresh=texFrom(S,(i,c)=>{const v=0.66+(n[i]-.5)*0.08+(n2[i]-.5)*0.05-pore[i]*0.15;c[0]=v;c[1]=v*0.995;c[2]=v*0.97},true);
    TEX.freshN=normalTex(h,S,0.9);
  }
  { // grass (8 m tile)
    const S=HI?1024:512,n=tnoise(S,4,5,51),n2=tnoise(S,24,3,52),n3=tnoise(S,128,1,53),r=mulberry32(54);const h=new Float32Array(S*S);
    const bl=new Float32Array(S*S);for(let k=0;k<S*S*0.08;k++){const i=(r()*S*S)|0;const L=2+r()*4|0;const v=r()*0.5-0.2;for(let j=0;j<L;j++){const ii=(i+j*S)%(S*S);bl[ii]+=v}}
    for(let i=0;i<S*S;i++)h[i]=bl[i]*1.4+n3[i]*0.8+n2[i]*0.5;
    TEX.grass=texFrom(S,(i,c)=>{const dry=sm((n[i]-0.5)*2.2)*0.45;const m=0.78+n2[i]*0.4+bl[i]*0.5+(n3[i]-.5)*0.25;
      c[0]=lerp(0.29,0.50,dry)*m;c[1]=lerp(0.37,0.46,dry)*m;c[2]=lerp(0.16,0.27,dry)*m},true);
    TEX.grassN=normalTex(h,S,1.6);
  }
  { // asphalt shoulder (4 m tile)
    const S=512,n=tnoise(S,6,5,61),r=mulberry32(62);const h=new Float32Array(S*S);const ag=new Float32Array(S*S);
    for(let i=0;i<S*S*0.18;i++){const k=(r()*S*S)|0;ag[k]=r()*0.25+0.05}
    for(let i=0;i<S*S;i++)h[i]=n[i]*0.6+ag[i]*3;
    TEX.asph=texFrom(S,(i,c)=>{const v=0.27+(n[i]-.5)*0.09+ag[i];c[0]=v;c[1]=v;c[2]=v*1.02},true);
    TEX.asphN=normalTex(h,S,1.5);
  }
  { // macro variation (R: very large, G: medium, B: fine streaks)
    const S=256,a=tnoise(S,4,5,71),b=tnoise(S,16,4,72),c2=tnoise(S,64,2,73);
    TEX.macro=texFrom(S,(i,c)=>{c[0]=a[i];c[1]=b[i];c[2]=c2[i]},false);
  }
  { // vehicle grime: white = clean; darker toward bottom of each face, a few rain streaks
    const S=256,n=tnoise(S,8,5,81),n2=tnoise(S,32,2,82),r=mulberry32(83);const st=new Float32Array(S);for(let i=0;i<S;i++)st[i]=r()<.08?r()*0.12:0;
    TEX.grime=texFrom(S,(i,c)=>{const x=i%S,y=(i/S)|0;const v=y/S;const mud=sm((v-0.62)/0.38)*(0.45+n[i]*0.5);const g=1-mud*0.55-(n2[i]-.5)*0.08-st[x]*(1-v)-sm((n[i]-.62)*4)*0.12;
      c[0]=g;c[1]=g*0.985-mud*0.03;c[2]=g*0.95-mud*0.06},true);
  }
  // tyre tread (normal)
  { const W=256,Hh=64;const h=new Float32Array(W*W);for(let y=0;y<W;y++)for(let x=0;x<W;x++){const u=x/W*24%1;const v=y/W;const ch=Math.abs(v-0.5)*0.6;h[y*W+x]=((u+ch)%1)<0.45?1:0}
    TEX.tread=normalTex(h,W,2.5); }
  // soft smoke / dust puffs
  TEX.puff=(()=>{const S=128,n=tnoise(S,4,5,91);return texFrom(S,(i,c)=>{const x=i%S,y=(i/S)|0;const dx=(x-S/2)/(S/2),dy=(y-S/2)/(S/2);const d=Math.sqrt(dx*dx+dy*dy);
    c[0]=c[1]=c[2]=1;c[3]=clamp((1-d)*1.6,0,1)*(0.35+n[i]*0.9)},false,true)})();
  TEX.fire=(()=>{const S=128,n=tnoise(S,4,4,95);return texFrom(S,(i,c)=>{const x=i%S,y=(i/S)|0;const dx=(x-S/2)/(S/2),dy=(y-S/2)/(S/2);const d=Math.sqrt(dx*dx+dy*dy);
    const a=clamp(1-d,0,1);c[0]=1;c[1]=0.55+a*0.4;c[2]=0.2+a*a*0.6;c[3]=a*a*(0.5+n[i])},false,true)})();
  TEX.grassTuft=canvasTex((x,w,h)=>{x.fillStyle='rgba(96,112,58,0)';x.fillRect(0,0,w,h);const r=mulberry32(97);for(let k=0;k<26;k++){const bx=w*0.15+r()*w*0.7,bh=h*(0.45+r()*0.5),lean=(r()-.5)*w*0.35;
      const g=90+r()*60|0;x.strokeStyle=`rgb(${g*0.75|0},${g},${g*0.45|0})`;x.lineWidth=1.5+r()*2;x.beginPath();x.moveTo(bx,h);x.quadraticCurveTo(bx+lean*0.3,h-bh*0.6,bx+lean,h-bh);x.stroke()}},128,128,true);
  TEX.chevron=canvasTex((x,w,h)=>{x.fillStyle='#d9d4c8';x.fillRect(0,0,w,h);x.fillStyle='#c0262a';for(let i=-4;i<8;i++){x.beginPath();x.moveTo(i*24,0);x.lineTo(i*24+12,0);x.lineTo(i*24+12+h,h);x.lineTo(i*24+h,h);x.fill()}},128,64,true);
  TEX.rubber=canvasTex((x,w,h)=>{x.clearRect(0,0,w,h);const r=mulberry32(99);for(let k=0;k<420;k++){const y=h*(0.5+(r()-.5)*(r()<.5?0.3:0.75));const x0=r()*w,len=20+r()*160;
      x.strokeStyle=`rgba(20,20,20,${0.04+r()*0.12})`;x.lineWidth=1+r()*4;x.beginPath();x.moveTo(x0,y);x.lineTo(x0+len,y+(r()-.5)*3);x.stroke()}},512,128,true);
  TEX.windows=canvasTex((x,w,h)=>{x.fillStyle='#bdb7aa';x.fillRect(0,0,w,h);for(let r=0;r<4;r++)for(let c=0;c<8;c++){x.fillStyle=(r+c)%3?'#2a3540':'#3d4a55';x.fillRect(c*32+6,r*32+9,20,14)}},256,128,true);
  TEX.sock=canvasTex((x,w,h)=>{for(let i=0;i<5;i++){x.fillStyle=i%2?'#f2f0ea':'#e8622a';x.fillRect(i*w/5,0,w/5,h)}},128,32,true);
})();
