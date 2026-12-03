// XP, levels, badges and learning progress.
import { app, api } from '../core/state.js';
import { clamp, store } from '../core/util.js';
import { PH, phaseAt } from '../core/procedure.js';
import { sfx } from '../sim/audio.js';
import { $ } from './controls.js';

export const LV=[0,100,250,450,700,1000,1400,1900];
export const LVT=['훈련병','이등 복구요원','일등 복구요원','복구 분대원','복구 반장','복구 전문가','RADR 교관','RADR 마스터'];
export const BADGES=[
 {id:'first',ic:'①',n:'첫 단계 이수',d:'한 단계를 끝까지 학습'},{id:'all',ic:'★',n:'전 과정 이수',d:'11단계 모두 학습'},
 {id:'eq',ic:'⚙',n:'장비 박사',d:'장비 9종 제원 모두 확인'},{id:'quiz',ic:'✎',n:'첫 평가',d:'평가를 한 번 완료'},
 {id:'pass',ic:'✓',n:'종합 평가 합격',d:'종합 평가 70% 이상'},{id:'perfect',ic:'◆',n:'만점',d:'평가에서 모두 정답'},
 {id:'streak',ic:'⚡',n:'5연속 정답',d:'한 번에 5문제 연속 정답'},{id:'fast',ic:'⏱',n:'빠른 판단',d:'5초 안에 정답'},
 {id:'english',ic:'A',n:'영어 용어 마스터',d:'영어 퀴즈 80% 이상'},{id:'eye',ic:'◎',n:'매의 눈',d:'장비 찾기 모두 정답'},
 {id:'ai',ic:'?',n:'질문하는 학습자',d:'AI 교관에게 3번 질문'},
 {id:'ffm',ic:'▦',n:'FFM 포설 이수',d:'FFM 매트 조립·견인·앵커 고정 단계 학습'}];
app.PG=Object.assign({xp:0,learned:[],eq:[],badges:[],hist:[],name:'',ai:0,best:{}},store.get('radr.pg',{}));
// FFM steps 07–08 are separate lessons from the concrete-cap steps with the same number
export const learnKey=i=>app.method==='ffm'&&(i===7||i===8)?'ffm'+i:i;
const watched={};
export function save(){store.set('radr.pg',app.PG)}
export function level(x){let l=0;for(let i=0;i<LV.length;i++)if(x>=LV[i])l=i;return l}
export function renderLvl(){const l=level(app.PG.xp);const a=LV[l],b=LV[l+1];$('lvN').textContent='Lv.'+(l+1);$('lvT').textContent=LVT[l];$('lvX').textContent=app.PG.xp+' XP';
  $('lvB').style.width=(b?clamp((app.PG.xp-a)/(b-a),0,1)*100:100)+'%';PH.forEach((p,i)=>p.li.classList.toggle('learned',app.PG.learned.includes(learnKey(i))))}
export function toast(html){const d=document.createElement('div');d.className='toast';d.innerHTML=html;$('toasts').appendChild(d);while($('toasts').children.length>3)$('toasts').firstChild.remove();
  setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),400)},2600)}
export function addXP(n,why){const l0=level(app.PG.xp);app.PG.xp+=n;save();toast(`<b>+${n} XP</b> · ${why}`);const l1=level(app.PG.xp);if(l1>l0){sfx.level();toast(`레벨 업! <b>Lv.${l1+1} ${LVT[l1]}</b>`)}renderLvl()}
export function award(id){if(app.PG.badges.includes(id))return false;app.PG.badges.push(id);save();const b=BADGES.find(x=>x.id===id);sfx.badge();toast(`배지 획득 · <b>${b.n}</b>`);return true}
export function trackLearning(dt){if(app.mode==='quiz'||!app.playing||app.scrubbing)return;const i=phaseAt(app.t);const key=learnKey(i);if(app.PG.learned.includes(key))return;watched[key]=(watched[key]||0)+dt*app.speed;
  if(watched[key]>=PH[i].dur*0.8){app.PG.learned.push(key);save();addXP(20,`${PH[i].title} 학습`);award('first');
    if(PH.every((p,j)=>app.PG.learned.includes(learnKey(j)))&&award('all'))addXP(50,'전 과정 이수');
    if(app.PG.learned.includes('ffm7')&&app.PG.learned.includes('ffm8')&&award('ffm'))addXP(30,'FFM 매트 포설 이수')}}

// late-bound for modules loaded earlier
Object.assign(api, { addXP, award, save, renderLvl, toast });
