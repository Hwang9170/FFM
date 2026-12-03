// Assessment: question sets, scoring and records.
import { app, api } from '../core/state.js';
import { clamp } from '../core/util.js';
import { P, PH } from '../core/procedure.js';
import { EQ, EQ_ORDER } from '../core/equipment.js';
import { setSection } from '../render/terrain.js';
import { sfx } from '../sim/audio.js';
import { $, camTo, jump, kick, setAuto, setPlay } from './controls.js';
import { BADGES, LV, LVT, addXP, award, learnKey, level, renderLvl, save, toast } from './progress.js';

const QBANK=[
 {c:'절차',q:'피해가 발생한 뒤 현장에서 가장 먼저 해야 하는 일은?',o:['불발탄(UXO) 확인과 피해평가','포장 절단','되메우기','콘크리트 타설'],ph:1,ex:'불발탄이 남아 있으면 모든 작업이 위험합니다. EOD팀이 먼저 확인하고 크레이터를 측정합니다.'},
 {c:'절차',q:'포장 절단이 끝나면 다음 단계는?',o:['파손부 굴착','양생','FOD 청소','표지 복구'],ph:4,sc:3,ex:'절단선 안쪽의 깨진 슬래브와 융기된 흙을 굴삭기로 걷어냅니다.'},
 {c:'절차',q:'되메우기 바로 다음에 하는 작업은?',o:['다짐','양생','포장 절단','파편 제거'],ph:6,sc:5,ex:'쇄석 골재를 채운 뒤 진동롤러로 다져야 항공기 하중에 침하하지 않습니다.'},
 {c:'절차',m:'conc',q:'급속경화 콘크리트를 타설한 다음 단계는?',o:['양생','다짐','굴착','피해평가'],ph:8,sc:7,ex:'강도가 나올 때까지 표면을 보호하며 양생합니다(예시: 약 60분).'},
 {c:'절차',q:'항공기 운용을 재개하기 직전의 마지막 작업은?',o:['중심선 표지 복구와 최종 점검','되메우기','포장 절단','피해평가'],ph:10,ex:'중심선을 다시 칠하고 최종 점검 후 관제에 보고한 뒤 운용을 재개합니다.'},
 {c:'절차',q:'다짐을 하는 가장 큰 이유는?',o:['항공기 하중에 의한 침하를 막기 위해','콘크리트를 빨리 굳히기 위해','불발탄을 찾기 위해','표지를 칠하기 쉽게 하려고'],ph:6,ex:'되메움 층의 빈틈을 없애야 반복되는 항공기 하중에도 표면이 내려앉지 않습니다.'},
 {c:'절차',q:'손상 포장 경계를 정사각형으로 자르는 이유는?',o:['깨끗한 수직면으로 새 콘크리트와 하중을 잘 주고받게 하려고','작업 시간을 늘리려고','배수를 좋게 하려고','미관을 좋게 하려고'],ph:3,ex:'불규칙한 깨진 면 대신 반듯한 수직 절단면을 만들어야 보수부와 기존 슬래브가 하중을 고르게 나눕니다.'},
 {c:'절차',q:'FOD 청소가 꼭 필요한 이유는?',o:['작은 이물질이 항공기 엔진에 빨려 들어갈 수 있어서','콘크리트 양생을 돕기 위해','표지 도색을 쉽게 하려고','다짐 효과를 높이려고'],ph:9,ex:'작은 돌 하나도 제트 엔진을 손상시킬 수 있어 청소차와 도보 점검으로 제거합니다.'},
 {c:'절차',q:'파편 제거 단계의 목적은?',o:['장비가 들어갈 공간과 진입로 확보','크레이터 깊이 측정','중심선 도색','콘크리트 배합'],ph:2,ex:'큰 콘크리트 파편을 치워야 이후 절단·굴착 장비가 접근할 수 있습니다.'},
 {c:'장비',q:'되메움 층을 진동으로 다지는 장비는?',o:['진동롤러','휠로더','굴삭기','노면청소차'],ph:6,ex:'진동롤러가 겹치게 왕복하며 골재 층을 다집니다.'},
 {c:'장비',m:'conc',q:'시멘트·골재·물을 따로 싣고 와 현장에서 배합하는 장비는?',o:['부피계량식 믹서트럭','덤프트럭','차선도색기','휠로더'],ph:7,ex:'부피계량식 믹서는 현장에서 연속 계량·배합하므로 급속경화 콘크리트에 적합합니다.'},
 {c:'장비',q:'절단선 안쪽의 깨진 슬래브를 파내는 장비는?',o:['굴삭기','진동롤러','콘크리트 절단기','노면청소차'],ph:4,ex:'굴삭기가 버킷(필요하면 유압 브레이커)으로 파쇄·제거하고 덤프트럭에 싣습니다.'},
 {c:'장비',q:'포장 경계를 습식 다이아몬드 블레이드로 자르는 장비는?',o:['콘크리트 절단기','굴삭기','휠로더','차선도색기'],ph:3,ex:'절단기는 물을 뿌리며 다이아몬드 블레이드로 슬래브 전체 두께를 자릅니다.'},
 {c:'장비',q:'큰 파편을 밀어내고 되메움 골재를 펴는 장비는?',o:['휠로더','진동롤러','믹서트럭','EOD 차량'],ph:2,ex:'휠로더는 파편 제거와 골재 펴기에 모두 쓰입니다.'},
 {c:'장비',q:'가장 먼저 현장에 들어가는 차량은?',o:['EOD·피해평가 차량','덤프트럭','진동롤러','노면청소차'],ph:1,ex:'불발탄 처리 요원과 측정 요원이 먼저 들어가 안전을 확보합니다.'},
 {c:'수치',m:'conc',q:'이 시뮬레이션에서 급속경화 콘크리트 층 두께는?',o:['0.30 m','0.05 m','0.90 m','1.50 m'],ph:7,ex:'되메움을 표면 아래 약 0.30 m까지 채우고 그 위를 콘크리트로 덮습니다(교육용 예시).'},
 {c:'수치',q:'절단선은 융기부 바깥 최소 몇 m에 설정하나요? (교육용 예시)',o:['0.4 m 이상','4 m 이상','0.04 m 이상','10 m 이상'],ph:3,ex:'융기·균열이 남지 않도록 융기부 바깥 0.4 m 이상에서 자릅니다(예시값).'},
 {c:'수치',q:'MOS(최소운영활주로) 예시 규격은?',o:['폭 15 m × 길이 1,525 m','폭 1.5 m × 길이 152 m','폭 150 m × 길이 15 m','폭 45 m × 길이 45 m'],ph:1,ex:'항공기가 이착륙할 수 있는 최소 구간을 먼저 정하고 그 안의 크레이터부터 복구합니다.'},
 {c:'수치',q:'기존 콘크리트 슬래브 두께(예시)는 약?',o:['0.45 m','4.5 m','0.045 m','1.2 m'],ph:4,ex:'굴착은 슬래브 두께(약 0.45 m)까지 걷어내는 것이 기준입니다(예시).'},
 {c:'수치',m:'conc',q:'이 시뮬레이션의 양생 시간(예시)은?',o:['약 60분','약 5분','약 6시간','약 3일'],ph:8,ex:'급속경화 재료는 종류에 따라 약 1~2시간 안에 운용 강도에 도달합니다(예시).'},
 {c:'용어',q:'MOS의 뜻은?',o:['최소운영활주로','주요 작전 시설','기동 장비 정비소','이동식 관측소'],ph:1,ex:'Minimum Operating Strip. 항공기 운용에 꼭 필요한 최소 활주 구간입니다.'},
 {c:'용어',q:'되메우기에 사용하는 재료는?',o:['쇄석 골재','아스팔트 유제','흙과 물','강철판'],ph:5,ex:'입도가 고른 쇄석 골재가 다짐 후 단단한 지지층이 됩니다.'},
 {c:'용어',q:'"융기부"란 무엇인가요?',o:['폭발로 크레이터 주변 포장이 솟아오른 부분','크레이터 바닥','새로 친 콘크리트','장비 대기 지역'],ph:1,ex:'융기부까지 손상된 것으로 보고 그 바깥에서 절단해야 합니다.'}
];
const QEN=[
 {c:'영어',q:'What does "FOD" stand for?',o:['Foreign Object Debris','Field Operation Duty','Fast Overlay Drying','Fuel Over Discharge'],ph:9,ex:'FOD = Foreign Object Debris(이물질). 엔진에 빨려 들어가 손상을 일으킬 수 있습니다.'},
 {c:'영어',q:'What does "UXO" mean?',o:['Unexploded Ordnance','Under eXcavation Operation','Unit eXchange Order','Upper eXit Opening'],ph:1,ex:'UXO = Unexploded Ordnance(불발탄).'},
 {c:'영어',q:'In airfield repair, "MOS" is the…',o:['Minimum Operating Strip','Main Operations Station','Mobile Overlay System','Maximum Operating Speed'],ph:1,ex:'MOS = Minimum Operating Strip(최소운영활주로).'},
 {c:'영어',q:'RADR stands for…',o:['Rapid Airfield Damage Repair','Runway Approach Defense Radar','Remote Aircraft Data Recorder','Rapid Air Defense Response'],ph:0,ex:'RADR = Rapid Airfield Damage Repair(활주로 급속 피해복구).'},
 {c:'영어',q:'EOD stands for…',o:['Explosive Ordnance Disposal','Emergency Operations Division','Equipment Overhaul Depot','Engineering Operations Duty'],ph:1,ex:'EOD = Explosive Ordnance Disposal(폭발물 처리).'},
 {c:'영어',q:'"되메우기"를 영어로 하면?',o:['Backfill','Overlay','Curing','Spall'],ph:5,ex:'Backfill = 되메우기.'},
 {c:'영어',q:'"다짐"을 영어로 하면?',o:['Compaction','Excavation','Saw cutting','Debris removal'],ph:6,ex:'Compaction = 다짐.'},
 {c:'영어',m:'conc',q:'"양생"을 영어로 하면?',o:['Curing','Mixing','Grading','Paving'],ph:8,ex:'Curing = 양생.'},
 {c:'영어',q:'"진동롤러"를 영어로 하면?',o:['Vibratory roller','Wheel loader','Line striper','Street sweeper'],ph:6,ex:'Vibratory roller = 진동롤러.'},
 {c:'영어',q:'Which machine digs out the broken slab?',o:['Excavator','Sweeper','Line striper','Volumetric mixer'],ph:4,ex:'Excavator = 굴삭기.'},
 {c:'영어',q:'"Upheaval"은 무엇을 뜻하나요?',o:['크레이터 주변 융기부','불발탄','배수로','중심선'],ph:1,ex:'Upheaval = 폭발로 포장이 솟아오른 융기부.'},
 {c:'영어',q:'"Saw cutting"은 어느 단계인가요?',o:['포장 절단','다짐','양생','파편 제거'],ph:3,ex:'Saw cutting = 포장 절단.'},
 {c:'영어',m:'conc',q:'"Rapid-setting concrete"의 뜻은?',o:['급속경화 콘크리트','아스팔트 혼합물','쇄석 골재','양생제'],ph:7,ex:'Rapid-setting concrete = 급속경화 콘크리트.'},
 {c:'영어',q:'"Damage assessment"의 뜻은?',o:['피해평가','피해복구','파편 제거','운용 재개'],ph:1,ex:'Damage assessment = 피해평가.'},
 {c:'영어',q:'"Centerline marking"은?',o:['중심선 표지','절단선','융기부','배수 경사'],ph:10,ex:'Centerline marking = 활주로 중심선 표지.'},
 {c:'영어',q:'Which step removes small debris that could be sucked into jet engines?',o:['FOD sweeping','Compaction','Backfilling','Curing'],ph:9,ex:'FOD sweeping = FOD 청소.'},
 {c:'영어',q:'"Wheel loader"는 우리말로?',o:['휠로더','굴삭기','덤프트럭','노면청소차'],ph:2,ex:'Wheel loader = 휠로더.'},
 {c:'영어',q:'"FFM" stands for…',o:['Folded Fiberglass Mat','Field Fill Material','Fast Forming Mortar','Flexible Foundation Membrane'],ph:7,m:'ffm',ex:'FFM = Folded Fiberglass Mat(접이식 유리섬유 매트).'},
 {c:'영어',q:'"Anchor bolt"는 FFM 작업에서 무엇을 하나요?',o:['매트 가장자리를 기존 포장에 고정','매트를 끌어 옮김','골재를 다짐','중심선을 칠함'],ph:8,m:'ffm',ex:'Anchor bolt = 앵커 볼트. Tow bar = 견인 빔.'},
 {c:'영어',q:'"Dump truck"이 하는 일은?',o:['파편 반출과 골재 운반','중심선 도색','포장 절단','다짐'],ph:2,ex:'Dump truck = 덤프트럭. 파편을 실어 나가고 쇄석을 실어 옵니다.'}
];
// FFM mat repair questions (shown with the FFM method); su = scene position within the step
const QFFM=[
 {c:'FFM',q:'FFM의 뜻은?',o:['접이식 유리섬유 매트 (Folded Fiberglass Mat)','급속 유동성 충전재','현장 성형 거푸집','섬유보강 몰탈'],ph:7,sc:7,su:.2,ex:'Folded Fiberglass Mat. 경첩으로 이어진 유리섬유 패널을 펼쳐 쇄석 보수면 위에 덮습니다.'},
 {c:'FFM',q:'FFM 방식에서 되메움 쇄석은 어디까지 채우나요?',o:['기존 포장 높이까지 (다짐 후 단차 없이)','표면 아래 0.30 m까지','크레이터 깊이의 절반까지','표면보다 0.5 m 높게'],ph:5,sc:5,su:.8,ex:'매트가 골재 바로 위에 놓이므로 다짐 후 기존 포장과 높이가 맞아야 합니다. 콘크리트 캡 방식은 0.30 m를 남겨 둡니다.'},
 {c:'FFM',q:'FFM 방식에서 다짐 후 단차를 꼭 확인하는 이유는?',o:['면이 낮거나 울퉁불퉁하면 매트가 처지고 들떠 손상·FOD 위험이 생겨서','매트 색을 맞추려고','앵커 수를 줄이려고','양생을 빠르게 하려고'],ph:6,sc:6,ex:'매트는 얇은 덮개라 스스로 하중을 버티지 못합니다. 받치는 골재 면이 평평해야 합니다.'},
 {c:'FFM',q:'조립한 FFM 매트를 보수 구역 위로 옮기는 방법은?',o:['앞쪽에 견인 빔을 달고 휠로더가 체인으로 끌어 이동','크레인으로 들어 올려 내려놓기','현장에서 콘크리트처럼 타설','패널을 사람이 한 장씩 들고 가서 깔기'],ph:7,sc:7,su:.65,ex:'보수 구역 옆에서 펼쳐 조립한 뒤 휠로더가 견인 빔을 끌어 정위치까지 이동합니다.'},
 {c:'FFM',q:'FFM 매트 조립 순서로 맞는 것은?',o:['묶음 하역 → 패널 펼침·연결 볼트 체결 → 견인 빔 장착 → 견인','견인 → 패널 펼침 → 묶음 하역 → 앵커','앵커 → 견인 → 패널 펼침 → 견인 빔 장착','견인 빔 장착 → 앵커 → 묶음 하역 → 견인'],ph:7,sc:7,su:.3,ex:'접힌 묶음을 내려 패널을 펼치며 연결하고, 앞쪽에 견인 빔을 달아 끌어 옮깁니다.'},
 {c:'FFM',q:'앵커 볼트는 어디에 박나요?',o:['보수 구역 바깥의 기존 포장','다짐한 되메움 쇄석','크레이터 중심부','매트 아래 흙'],ph:8,sc:8,su:.5,ex:'쇄석은 앵커를 붙잡지 못합니다. 매트를 보수 구역보다 사방으로 크게 덮어 가장자리가 기존 포장 위에 오게 하고 그곳에 고정합니다.'},
 {c:'FFM',q:'매트를 앵커 볼트로 고정하는 이유는?',o:['항공기 바퀴와 제트 후류에 매트가 밀리거나 들리지 않게','매트 색을 유지하려고','배수를 좋게 하려고','양생을 빠르게 하려고'],ph:8,sc:8,su:.5,ex:'고정이 풀리면 매트가 밀리거나 들려 항공기와 엔진에 위험합니다.'},
 {c:'FFM',q:'매트 견인이 끝난 직후 하는 일은?',o:['체인·견인 빔 분리 후 앵커 고정','바로 항공기 이륙','양생 60분 대기','매트를 다시 접기'],ph:8,sc:7,su:.9,ex:'정위치를 확인하고 체인과 견인 빔을 분리한 뒤 둘레를 앵커로 고정합니다.'},
 {c:'FFM',q:'콘크리트 캡 방식과 비교한 FFM 방식의 특징은?',o:['양생 대기가 없어 빠르지만, 운용 중 수시 점검이 필요하다','더 오래 견디고 점검이 필요 없다','장비가 전혀 필요 없다','크레이터 굴착과 되메우기가 필요 없다'],ph:7,ex:'양생을 기다리지 않아 빨리 운용할 수 있지만 임시 성격이 강해 볼트 풀림·들뜸·손상을 수시로 점검합니다(교육용 요약).'},
 {c:'FFM',q:'FFM 앵커 작업에서 확인할 것이 아닌 것은?',o:['콘크리트 압축강도 시험','볼트 머리가 튀어나오지 않았는지','가장자리 들뜸·주름','매트 찢어짐·이동'],ph:8,sc:8,su:.95,ex:'FFM 방식에는 새로 친 콘크리트가 없습니다. 볼트·가장자리·매트 상태를 봅니다.'}
];
export const QSETS=[{id:'general',n:'종합 평가',d:'절차·장비·수치·용어 10문항 · 합격선 70%',k:10},{id:'english',n:'영어 용어 퀴즈',d:'RADR 영어 용어 8문항',k:8},{id:'ffm',n:'FFM 매트 포설',d:'FFM 조립·견인·앵커 고정 6문항 · 장면과 함께',k:6,m:'ffm'},{id:'find',n:'장비 찾기 (3D)',d:'3D 화면에서 장비를 직접 찾아 탭 · 5문항',k:5}];
app.QZ=null;app.prevLabels=true;app.reveal=null;
export const shuffle=a=>{const r=a.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]]}return r};
function renderQSets(){$('qSets').innerHTML='';QSETS.forEach(s=>{const b=document.createElement('button');b.className='qset';const best=app.PG.best[s.id];
  b.innerHTML=`<b>${s.n}</b><span>${s.d}</span><em>${best!==undefined?'최고 '+best+'점':'NEW'}</em>`;b.onclick=()=>startQuiz(s.id);$('qSets').appendChild(b)})}
export function startQuiz(id){const set=QSETS.find(s=>s.id===id);let list;
  if(id==='general'){const by=c=>shuffle(QBANK.filter(q=>q.c===c));list=shuffle([...by('절차').slice(0,4),...by('장비').slice(0,3),...by('수치').slice(0,2),...by('용어').slice(0,1)])}
  else if(id==='english')list=shuffle(QEN).slice(0,set.k);
  else if(id==='ffm')list=shuffle(QFFM).slice(0,set.k).map(q=>Object.assign({m:'ffm'},q));
  else list=shuffle(EQ_ORDER).slice(0,set.k).map(k=>({c:'3D 식별',find:true,key:k,q:`대기 지역에 세워진 장비 중 「${EQ[k].name}」를 찾아 탭하세요.`,ph:PH.findIndex(p=>p.equip.includes(k)),ex:`${EQ[k].name}: ${EQ[k].role}`}));
  list=list.map(q=>{if(q.find)return q;const opts=shuffle(q.o.map((o,i)=>({o,ok:i===0})));return Object.assign({},q,{opts})});
  app.prevMethod=app.method;if(set.m&&set.m!==app.method)api.setMethod(set.m);
  app.QZ={id,set,list,i:0,score:0,streak:0,maxStreak:0,correct:0,wrong:[],t0:performance.now(),answered:false,fast:false};
  app.prevLabels=app.showLabels;app.showLabels=false;setPlay(false);if(app.sectionOn)setSection(false);
  $('qIntro').hidden=true;$('qPlay').hidden=false;$('qQuit').hidden=false;$('qHead').textContent=set.n;showQ()}
function showQ(){const q=app.QZ.list[app.QZ.i];app.QZ.answered=false;app.reveal=null;app.selected=null;
  $('qNum').textContent=`${app.QZ.i+1}/${app.QZ.list.length}`;$('qScore').textContent=app.QZ.score;$('qStreak').textContent=app.QZ.streak;$('qCat').textContent=q.c;
  $('qText').textContent=q.q;$('qFb').hidden=true;$('qFind').hidden=!q.find;const box=$('qOpts');box.innerHTML='';
  if(!q.find)q.opts.forEach((o,i)=>{const b=document.createElement('button');b.innerHTML=`<i>${i+1}</i><span></span>`;b.lastChild.textContent=o.o;b.onclick=()=>answer(i);box.appendChild(b)});
  if(q.find){app.t=0.5;app.lastKey='';camTo(0,34,94,0,0,38)}
  else if(q.sc!==undefined){if(q.m&&q.m!==app.method)api.setMethod(q.m);app.t=P(q.sc,q.su!==undefined?q.su:0.55);app.lastKey='';setAuto(true);app.camSnap=true}
  app.QZ.lim=q.find?30:25;app.QZ.qt=performance.now();$('quiz').scrollTop=0;kick()}
export function qTimer(){if(!app.QZ||app.QZ.answered||app.mode!=='quiz')return;const el=(performance.now()-app.QZ.qt)/1000;const left=app.QZ.lim-el;
  $('qTimer').firstChild.style.width=clamp(left/app.QZ.lim,0,1)*100+'%';$('qTimer').classList.toggle('low',left<6);
  const s=Math.ceil(left);if(left<5&&s!==app.QZ.lastTick){app.QZ.lastTick=s;sfx.tick()}
  if(left<=0)resolve(false,null,'시간 초과')}
function answer(i){if(app.QZ.answered)return;const q=app.QZ.list[app.QZ.i];const ok=q.opts[i].ok;
  [...$('qOpts').children].forEach((b,j)=>{b.disabled=true;if(q.opts[j].ok)b.classList.add('right');else if(j===i)b.classList.add('wrong')});
  resolve(ok,q.opts[i].o)}
function answerFind(k){const q=app.QZ.list[app.QZ.i];app.selected=k;resolve(k===q.key,EQ[k].name)}
function resolve(ok,given,why){const q=app.QZ.list[app.QZ.i];app.QZ.answered=true;const el=(performance.now()-app.QZ.qt)/1000;
  [...$('qOpts').children].forEach((b,j)=>{b.disabled=true;if(q.opts&&q.opts[j].ok)b.classList.add('right')});
  let gain=0;
  if(ok){app.QZ.correct++;app.QZ.streak++;app.QZ.maxStreak=Math.max(app.QZ.maxStreak,app.QZ.streak);const tb=Math.round(50*clamp((app.QZ.lim-el)/app.QZ.lim,0,1));const sb=Math.min(50,(app.QZ.streak-1)*10);gain=100+tb+sb;app.QZ.score+=gain;
    if(el<5)app.QZ.fast=true;sfx.ok()}
  else{app.QZ.streak=0;sfx.no();app.QZ.wrong.push({q,given:given||why||'무응답'})}
  if(q.find){app.reveal=q.key;app.selected=q.key}
  const ans=q.find?EQ[q.key].name:q.opts.find(o=>o.ok).o;
  const fb=$('qFb');fb.hidden=false;fb.className=ok?'ok':'no';
  fb.innerHTML=`<b></b><span class="ex"></span><div class="row"><button class="pri" id="qNext">${app.QZ.i+1<app.QZ.list.length?'다음 문제':'결과 보기'}</button></div>`;
  fb.firstChild.textContent=ok?`정답! +${gain}점${app.QZ.streak>1?` · ${app.QZ.streak}연속`:''}`:`${why?why+' · ':''}오답 — 정답: ${ans}`;
  fb.querySelector('.ex').textContent=q.ex;
  $('qNext').onclick=()=>{app.QZ.i++;if(app.QZ.i<app.QZ.list.length)showQ();else finishQuiz()};
  $('qScore').textContent=app.QZ.score;$('qStreak').textContent=app.QZ.streak;setTimeout(()=>{fb.scrollIntoView({block:'nearest',behavior:'smooth'})},30);kick()}
function gradeOf(acc){return acc>=.9?'S':acc>=.8?'A':acc>=.7?'B':acc>=.6?'C':'F'}
function finishQuiz(){const z=app.QZ;const n=z.list.length,acc=z.correct/n,g=gradeOf(acc),secs=Math.round((performance.now()-z.t0)/1000);const pass=acc>=0.7;
  const before=app.PG.badges.slice();sfx.done();
  const rec={d:new Date().toISOString(),m:z.set.n,s:z.score,a:Math.round(acc*100),g};app.PG.hist.unshift(rec);app.PG.hist=app.PG.hist.slice(0,30);
  const best=app.PG.best[z.id];const newBest=best===undefined||z.score>best;if(newBest)app.PG.best[z.id]=z.score;save();
  const xp=Math.round(z.score/10)+(pass?30:0);addXP(xp,`${z.set.n} 완료`);
  award('quiz');if(z.id==='general'&&pass)award('pass');if(acc===1)award('perfect');if(z.maxStreak>=5)award('streak');if(z.fast)award('fast');
  if(z.id==='english'&&acc>=0.8)award('english');if(z.id==='find'&&acc===1)award('eye');
  const nb=app.PG.badges.filter(b=>!before.includes(b));
  openModal(`<div class="phd"><h2>평가 결과 · ${z.set.n}</h2><button class="x" data-mclose aria-label="닫기">×</button></div>
   <div class="grade"><div class="g ${g}">${g}</div><div class="d"><b>${pass?'합격':'재교육 권장'}</b><span class="note">${pass?'잘했습니다. 틀린 문항을 다시 확인해 두세요.':'70% 미만입니다. 관련 단계를 다시 학습한 뒤 도전하세요.'}${newBest?' · 최고 기록 갱신':''}</span></div></div>
   <div class="stats"><div><span>점수</span><b>${z.score}</b></div><div><span>정답률</span><b>${Math.round(acc*100)}%</b></div><div><span>소요 시간</span><b>${Math.floor(secs/60)}:${String(secs%60).padStart(2,'0')}</b></div><div><span>최고 연속</span><b>${z.maxStreak}</b></div></div>
   <div class="note">획득 XP +${xp}${nb.length?' · 새 배지: '+nb.map(id=>BADGES.find(b=>b.id===id).n).join(', '):''}</div>
   ${z.wrong.length?`<section><div class="k">틀린 문항 다시 보기</div><div class="review" id="rv"></div></section>`:''}
   <section><div class="k">결과 제출용 (교관에게 복사해서 보내기)</div><div class="mrow"><input id="mName" placeholder="이름 / 군번" maxlength="40"><button id="mCopy">결과 복사</button></div></section>
   <div class="mrow"><button class="pri" id="mRetry">다시 풀기</button><button id="mOther">다른 평가 선택</button><button id="mLearn">학습으로 돌아가기</button></div>`);
  if(z.wrong.length){const rv=$('rv');z.wrong.forEach(w=>{const d=document.createElement('div');const ans=w.q.find?EQ[w.q.key].name:w.q.o[0];
    d.innerHTML='<p class="qq"></p><p class="you"></p><p class="ans"></p><p class="note ex"></p>';d.querySelector('.qq').textContent=w.q.q;d.querySelector('.you').textContent='내 답: '+w.given;d.querySelector('.ans').textContent='정답: '+ans;d.querySelector('.ex').textContent=w.q.ex;
    if(w.q.ph>=0){const b=document.createElement('button');b.textContent=`단계 ${String(w.q.ph).padStart(2,'0')} 다시 보기`;b.style.marginTop='6px';b.onclick=()=>{closeModal();api.setMode('learn');if(w.q.m&&w.q.m!==app.method)api.setMethod(w.q.m);jump(w.q.ph);setPlay(true)};d.appendChild(b)}rv.appendChild(d)})}
  $('mName').value=app.PG.name||'';$('mName').oninput=e=>{app.PG.name=e.target.value;save()};
  $('mCopy').onclick=()=>{const txt=`[RADR 활주로 피해복구 훈련 결과]\n이름: ${app.PG.name||'(미입력)'}\n일시: ${new Date().toLocaleString('ko-KR')}\n평가: ${z.set.n}\n점수: ${z.score}점 · 정답률 ${Math.round(acc*100)}% (${z.correct}/${n}) · 등급 ${g} · ${pass?'합격':'재교육 권장'}\n레벨: Lv.${level(app.PG.xp)+1} ${LVT[level(app.PG.xp)]} (${app.PG.xp} XP) · 학습 단계 ${PH.filter((p,i)=>app.PG.learned.includes(learnKey(i))).length}/${PH.length}`;
    copyText(txt)};
  $('mRetry').onclick=()=>{closeModal();startQuiz(z.id)};$('mOther').onclick=()=>{closeModal();quizIntro()};$('mLearn').onclick=()=>{closeModal();api.setMode('learn')};
  app.QZ=null;app.reveal=null;app.selected=null;
  $('qIntro').hidden=false;$('qPlay').hidden=true;$('qQuit').hidden=true;$('qHead').textContent='평가';renderQSets();
}
function copyText(txt){const ok=()=>toast('결과를 복사했습니다');if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(txt).then(ok,()=>fallback());else fallback();
  function fallback(){const ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');ok()}catch(e){toast('복사하지 못했습니다')}ta.remove()}}
export function quizIntro(){app.QZ=null;app.reveal=null;app.selected=null;$('qIntro').hidden=false;$('qPlay').hidden=true;$('qQuit').hidden=true;$('qHead').textContent='평가';renderQSets();
  app.showLabels=false;app.t=0.5;app.lastKey='';setPlay(false);camTo(-4,30,86,-4,0,30)}
$('qQuit').onclick=()=>{quizIntro()};
function openModal(html){$('modalBox').innerHTML=html;$('modal').hidden=false;$('modalBox').querySelectorAll('[data-mclose]').forEach(b=>b.onclick=closeModal);kick()}
function closeModal(){$('modal').hidden=true;kick()}
$('modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
function openRecords(){const l=level(app.PG.xp);const a=LV[l],b=LV[l+1];
  openModal(`<div class="phd"><h2>학습 기록</h2><button class="x" data-mclose aria-label="닫기">×</button></div>
   <div class="grade"><div class="g" style="font-size:40px">Lv.${l+1}</div><div class="d"><b>${LVT[l]}</b><span class="note">${app.PG.xp} XP${b?` · 다음 레벨까지 ${b-app.PG.xp} XP`:' · 최고 레벨'}</span><div class="xpb" style="width:220px"><i style="width:${b?clamp((app.PG.xp-a)/(b-a),0,1)*100:100}%"></i></div></div></div>
   <section><div class="k">학습한 단계 ${PH.filter((p,i)=>app.PG.learned.includes(learnKey(i))).length}/${PH.length} · 재생으로 단계를 80% 이상 보면 이수</div><div class="pgrid">${PH.map((p,i)=>`<i class="${app.PG.learned.includes(learnKey(i))?'on':''}" title="${p.title}">${String(i).padStart(2,'0')}</i>`).join('')}</div></section>
   <section><div class="k">배지 ${app.PG.badges.length}/${BADGES.length}</div><div class="badges">${BADGES.map(b=>`<div class="badge ${app.PG.badges.includes(b.id)?'got':''}"><span class="ic">${b.ic}</span><span><b>${b.n}</b><small>${b.d}</small></span></div>`).join('')}</div></section>
   <section><div class="k">최근 평가</div>${app.PG.hist.length?`<table>${app.PG.hist.slice(0,8).map(h=>`<tr><td>${new Date(h.d).toLocaleDateString('ko-KR')} · ${h.m}</td><td>${h.s}점 · ${h.a}% · ${h.g}</td></tr>`).join('')}</table>`:'<p class="note">아직 평가 기록이 없습니다. 상단의 「평가」를 눌러 시작하세요.</p>'}</section>
   <p class="note">기록은 이 기기 브라우저에만 저장됩니다.</p>
   <div class="mrow"><button class="pri" id="rQuiz">평가 시작</button><button id="rReset">기록 초기화</button></div>`);
  $('rQuiz').onclick=()=>{closeModal();api.setMode('quiz')};
  $('rReset').onclick=()=>{if(confirm('이 기기에 저장된 학습 기록을 모두 지울까요?')){app.PG={xp:0,learned:[],eq:[],badges:[],hist:[],name:'',ai:0,best:{}};save();renderLvl();closeModal();toast('기록을 초기화했습니다')}}}
$('lvl').onclick=openRecords;

// late-bound for modules loaded earlier
Object.assign(api, { answerFind, closeModal });
