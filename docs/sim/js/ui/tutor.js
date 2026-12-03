// AI tutor (local knowledge base).
import { app, api } from '../core/state.js';
import { fmt, hm } from '../core/util.js';
import { PH, phaseAt } from '../core/procedure.js';
import { EQ, EQ_ORDER } from '../core/equipment.js';
import { $, jump, select, setPlay } from './controls.js';
import { addXP, award, save } from './progress.js';
import { shuffle } from './quiz.js';

const KB=[
 {k:['radr','급속','피해복구','전체','개요','순서','절차','과정','흐름'],a:()=>`RADR(Rapid Airfield Damage Repair)은 공습으로 파인 활주로를 빠르게 복구해 항공기 운용을 재개하는 절차입니다.\n\n${PH.map((p,i)=>`${String(i).padStart(2,'0')} ${p.title}`).join('\n')}\n\n이 시뮬레이션의 예시 총 소요 시간은 약 ${hm(app.RT)}입니다.`,ph:0},
 {k:['uxo','불발탄','eod','폭발물','안전'],a:'크레이터 주변에 불발탄(UXO)이 남아 있을 수 있어, 복구 작업 전에 EOD(폭발물 처리)팀이 먼저 탐지·처리합니다. 안전이 확인되기 전에는 장비를 투입하지 않습니다.',ph:1},
 {k:['mos','최소운영','최소 운영','활주구간'],a:'MOS(Minimum Operating Strip, 최소운영활주로)는 항공기가 이착륙할 수 있는 최소 구간입니다. 예시로 폭 15 m × 길이 1,525 m를 잡고, 그 안에 있는 크레이터부터 복구합니다.',ph:1},
 {k:['피해평가','측정','치수','직경','깊이','assessment'],a:()=>`피해평가 단계에서 겉보기 직경, 깊이, 융기부 범위를 측정합니다. 현재 선택한 ${app.SC.label} 크레이터는 직경 ${fmt(app.SC.R*2)} m, 깊이 ${fmt(app.SC.D)} m, 융기부 Ø${fmt(app.SC.upR*2)} m입니다.`,ph:1},
 {k:['융기','upheaval','솟아'],a:()=>`융기부(upheaval)는 폭발 압력으로 크레이터 주변 포장이 솟아오르고 금이 간 부분입니다. 겉보기 크레이터보다 넓으므로(현재 Ø${fmt(app.SC.upR*2)} m) 그 바깥 0.4 m 이상에서 절단합니다(예시).`,ph:1},
 {k:['파편','debris','잔해','치우'],a:'파편 제거 단계에서는 휠로더가 큰 콘크리트 덩어리를 밀어내고 덤프트럭이 반출합니다. 이후 절단·굴착 장비가 들어갈 공간과 진입로를 확보하는 것이 목적입니다.',ph:2},
 {k:['절단','자르','saw','cutting','정사각형','절단선','수직면'],a:()=>`포장 절단은 손상 범위 바깥을 정사각형(현재 ${fmt(2*app.SC.S)} × ${fmt(2*app.SC.S)} m)으로 자르는 작업입니다. 습식 다이아몬드 블레이드로 슬래브 전체 두께를 잘라 수직면을 만들면 새 콘크리트와 기존 슬래브가 하중을 고르게 주고받습니다.`,ph:3},
 {k:['굴착','파내','excavat','브레이커'],a:'굴착 단계에서는 굴삭기가 절단선 안쪽의 깨진 슬래브와 솟은 흙을 슬래브 두께(약 0.45 m)까지 걷어내 덤프트럭에 싣습니다. 단단한 부분은 유압 브레이커로 깹니다.',ph:4},
 {k:['되메우','backfill','쇄석','골재','채우'],a:()=>app.method==='ffm'?`FFM 방식의 되메우기는 크레이터를 쇄석 골재로 기존 포장 높이까지 채웁니다. 매트가 바로 위에 놓이므로 다짐 후 단차가 없어야 합니다. 현재 크레이터 기준 쇄석량은 약 ${fmt(app.SC.fillVolFFM)} m³입니다.`:`되메우기는 크레이터를 쇄석 골재로 채워 콘크리트 아래 지지층을 만드는 단계입니다. 표면 아래 약 0.30 m까지 채우며, 현재 크레이터 기준 골재량은 약 ${fmt(app.SC.fillVol)} m³입니다.`,ph:5},
 {k:['다짐','compact','롤러','침하'],a:'다짐은 진동롤러로 되메움 층을 겹치게 왕복하며 다지는 작업입니다. 빈틈이 남으면 항공기의 반복 하중에 보수부가 내려앉으므로, 다짐 후 높이를 확인하고 부족하면 보충합니다.',ph:6},
 {k:['콘크리트','타설','급속경화','믹서','rapid','concrete','스크리드'],a:()=>`부피계량식 믹서트럭이 시멘트·골재·물을 현장에서 배합해 급속경화 콘크리트를 한쪽 끝부터 타설하고, 스크리드로 평탄하게 고릅니다. 두께는 0.30 m, 현재 물량은 약 ${fmt(app.SC.concVol)} m³입니다(예시).`,ph:7,m:'conc'},
 {k:['양생','curing','굳','강도'],a:'양생은 콘크리트가 항공기 하중을 견딜 강도에 도달할 때까지 표면을 보호하며 기다리는 단계입니다. 급속경화 재료는 종류에 따라 약 1~2시간이 걸립니다(이 시뮬레이션 예시: 60분).',ph:8,m:'conc'},
 {k:['ffm','매트','유리섬유','fiberglass','접이식','포설'],w:2,a:()=>`FFM(Folded Fiberglass Mat, 접이식 유리섬유 매트) 방식은 크레이터를 쇄석으로 표면까지 채우고 다진 뒤, 그 위를 매트로 덮어 고정하는 방법입니다.

1) 접힌 매트 묶음을 보수 구역 옆 포장에 하역
2) 패널을 한 장씩 펼치며 힌지 연결 볼트 체결
3) 앞쪽에 견인 빔을 달고 체인으로 휠로더와 연결
4) 휠로더가 끌어 보수 구역 위로 이동, 유도요원 신호로 정지
5) 체인·견인 빔 분리 후 둘레를 기존 포장에 앵커 볼트로 고정
6) 들뜸·볼트 머리·찢어짐 점검 → FOD 청소 → 표지

현재 장면의 매트는 ${fmt(app.SC.matL)} × ${fmt(app.SC.matW)} m, 패널 ${app.SC.matN}장, 앵커 ${app.FFM.anchorN}개입니다(교육용 예시). 화면 왼쪽 위 「FFM 매트」를 누르면 바로 볼 수 있습니다.`,ph:7,m:'ffm'},
 {k:['앵커','anchor','볼트','고정','천공'],w:2,a:()=>`앵커 볼트는 매트 가장자리를 보수 구역 바깥의 기존 포장에 고정합니다. 쇄석은 볼트를 붙잡지 못하므로 매트를 보수 구역보다 사방 약 1.5 m 크게 덮습니다(예시). 콘크리트 드릴로 천공 → 볼트 삽입·체결 → 볼트 머리가 튀어나오지 않았는지 확인합니다. 이 장면에서는 4명이 한 변씩 맡아 ${app.FFM.anchorN}개를 박습니다.`,ph:8,m:'ffm'},
 {k:['견인','tow','끌어','체인','견인빔'],w:2,a:'조립한 매트 앞쪽 끝에 견인 빔(tow bar)을 달고 체인 두 줄로 휠로더 뒤쪽에 연결합니다. 휠로더가 활주로 방향으로 천천히 끌고, 공병이 양옆에서 함께 걸으며 매트가 접히거나 비틀리지 않는지 보고, 유도요원 신호로 정위치에 세웁니다.',ph:7,m:'ffm'},
 {k:['비교','차이','방식','어떤게','장단점'],a:'콘크리트 캡: 표면 아래 0.30 m까지 되메우고 급속경화 콘크리트를 타설 → 양생 대기가 필요하지만 내구성이 높습니다.\nFFM 매트: 쇄석을 표면까지 채우고 매트를 덮어 앵커로 고정 → 양생이 없어 빠르지만 임시 성격이 강해 운용 중 볼트·들뜸·손상을 수시로 점검합니다.\n화면 왼쪽 위 「복구 방식」에서 바꿔 볼 수 있습니다.',ph:7},
 {k:['fod','이물질','청소','sweep','스위퍼'],a:'FOD(Foreign Object Debris)는 엔진에 빨려 들어갈 수 있는 작은 돌·파편입니다. 노면청소차로 보수 구역과 주변을 쓸고, 마지막으로 사람이 걸으며 직접 확인합니다.',ph:9},
 {k:['도색','표지','중심선','marking','재개','이륙'],a:'마지막으로 보수 구역을 지나는 중심선 표지를 다시 칠하고, 최종 점검 후 관제에 복구 완료를 보고하면 항공기 운용을 재개합니다.',ph:10},
 {k:['시간','얼마나','소요','몇분','총'],a:()=>`단계별 예시 소요 시간입니다.\n${PH.map(p=>`· ${p.title} ${p.real}분`).join('\n')}\n합계 약 ${hm(app.RT)} (교육용 예시값).`},
 {k:['장비','차량','목록','equipment'],a:()=>`투입 장비는 ${EQ_ORDER.length}종입니다.\n${EQ_ORDER.map(k=>`· ${EQ[k].name} (${EQ[k].en})`).join('\n')}\n3D 화면에서 장비를 누르면 제원을 볼 수 있습니다.`},
 {k:['신호수','유도','안전요원'],a:'굴삭기와 덤프트럭이 함께 움직이는 굴착 단계에서는 신호수가 장비 사이 안전거리와 후진을 유도합니다. 장비 후진 경보음에도 주의하세요.',ph:4},
 {k:['영어','english','용어'],a:'자주 쓰는 영어 용어입니다.\n· Crater 크레이터 · Upheaval 융기부\n· UXO 불발탄 · EOD 폭발물 처리\n· MOS 최소운영활주로 · Saw cutting 포장 절단\n· Backfill 되메우기 · Compaction 다짐\n· Rapid-setting concrete 급속경화 콘크리트\n· Curing 양생 · FOD 이물질\n「평가 → 영어 용어 퀴즈」로 확인해 보세요.'},
 {k:['점수','레벨','xp','배지','평가','퀴즈','시험'],a:'단계를 끝까지 보면 +20 XP, 장비 제원을 처음 보면 +10 XP를 받습니다. 「평가」에서 종합 평가·영어 퀴즈·3D 장비 찾기를 풀 수 있고, 빨리·연속으로 맞힐수록 점수가 올라갑니다. 정답률 70% 이상이면 합격입니다.'}
];
EQ_ORDER.forEach(k=>{const e=EQ[k];KB.push({k:[e.short.replace(/\s/g,'').toLowerCase(),e.name.replace(/\s/g,'').toLowerCase(),e.en.toLowerCase().replace(/\s/g,'')],a:()=>`${e.name} (${e.en})\n${e.role}\n\n${e.specs.map(s=>`· ${s[0]}: ${s[1]}`).join('\n')}`,ph:PH.findIndex(p=>p.equip.includes(k)),eq:k,w:2})});
const AI_SUG=['전체 절차를 알려줘','FFM 매트 포설 순서는?','앵커 볼트는 어디에 박나요?','콘크리트 캡과 FFM 차이는?','지금 단계 설명해줘','다짐은 왜 하나요?','MOS가 뭐예요?','굴삭기 제원은?','FOD가 뭐예요?','영어 용어 알려줘'];
function localAnswer(q){const n=q.toLowerCase().replace(/\s+/g,'');
  if(/지금|현재|이단계|여기/.test(n)){const i=phaseAt(app.t);const p=PH[i];return {a:`지금은 단계 ${String(i).padStart(2,'0')} 「${p.title}」(${p.en})입니다.\n${p.goal}\n\n${p.steps.map(s=>'· '+s).join('\n')}`,ph:i}}
  let best=null,bs=0;KB.forEach(e=>{let s=0;e.k.forEach(k=>{if(k&&n.includes(k.replace(/\s/g,'')))s+=k.length*(e.w||1)});if(s>bs){bs=s;best=e}});
  if(!best)return {a:'아직 그 질문에는 준비된 답이 없습니다(PoC). 절차·장비·용어에 관해 물어보세요. 예: 「되메우기 재료는?」, 「절단기 제원」, 「양생 시간」.',miss:true};
  return {a:typeof best.a==='function'?best.a():best.a,ph:best.ph,eq:best.eq,m:best.m}}
async function askAI(q){/* PoC: 실서비스에서는 이 함수가 LLM API를 호출하도록 교체합니다. 지금은 네트워크를 쓰지 않습니다. */
  await new Promise(r=>setTimeout(r,450+Math.random()*450));return localAnswer(q)}
function aiMsg(cls,text){const d=document.createElement('div');d.className='msg '+cls;d.textContent=text;$('aiMsgs').appendChild(d);d.scrollIntoView({block:'end'});return d}
function aiSug(list){const s=$('aiSug');s.innerHTML='';list.forEach(q=>{const b=document.createElement('button');b.textContent=q;b.onclick=()=>aiAsk(q);s.appendChild(b)})}
app.aiBusy=false;
async function aiAsk(q){q=q.trim();if(!q||app.aiBusy)return;app.aiBusy=true;aiMsg('u',q);$('aiIn').value='';const tp=aiMsg('b typing','답변 작성 중…');
  const r=await askAI(q);tp.classList.remove('typing');tp.textContent='';let i=0;const txt=r.a;
  await new Promise(res=>{const iv=setInterval(()=>{i=Math.min(txt.length,i+4);tp.textContent=txt.slice(0,i);if(i>=txt.length){clearInterval(iv);res()}},16)});
  const src=document.createElement('div');src.className='src';
  if(r.ph!==undefined&&r.ph>=0){const b=document.createElement('button');b.textContent=`단계 ${String(r.ph).padStart(2,'0')} 장면 보기`;b.onclick=()=>{if(r.m&&r.m!==app.method)api.setMethod(r.m);jump(r.ph);setPlay(true)};src.appendChild(b)}
  if(r.eq){const b=document.createElement('button');b.textContent='3D에서 장비 보기';b.onclick=()=>{api.setMode('learn');select(r.eq,true)};src.appendChild(b)}
  if(src.children.length)tp.appendChild(src);tp.scrollIntoView({block:'end'});
  if(!r.miss){app.PG.ai=(app.PG.ai||0)+1;save();if(app.PG.ai<=3)addXP(5,'AI 교관에게 질문');if(app.PG.ai>=3)award('ai')}
  aiSug(shuffle(AI_SUG).slice(0,4));app.aiBusy=false}
$('aiForm').onsubmit=e=>{e.preventDefault();aiAsk($('aiIn').value)};
$('aiClear').onclick=()=>{$('aiMsgs').innerHTML='';aiGreet()};
function aiGreet(){aiMsg('b','안녕하세요, RADR 교관입니다. 활주로 피해복구 절차·장비·용어에 대해 물어보세요. 답변 아래 버튼으로 해당 장면을 바로 볼 수 있습니다.');aiSug(AI_SUG.slice(0,4))}
aiGreet();
