// Repair procedure timeline built from the configured phases.
import { app } from './state.js';
import { clamp } from './util.js';

export const PH=[
 {title:'피해 발생·상황 전파',en:'Attack & alert',real:5,dur:7,equip:[],goal:'공습으로 활주로에 탄이 떨어졌다. 피해 위치를 파악해 활주로 운용을 멈추고 복구팀을 소집한다.',
  steps:['공습 경보 해제 확인','피해 신고 접수, 활주로 운용 중지','복구팀(공병)과 장비를 대기 지역에 집결'],m:'상황'},
 {title:'피해평가·불발탄 확인',en:'Damage assessment / UXO',real:20,dur:12,equip:['eod'],goal:'불발탄(UXO)이 없는지 확인한 뒤 크레이터 치수를 재고, 최소운영활주로(MOS)를 정한다.',
  steps:['EOD팀이 불발탄 탐지·처리','겉보기 직경·깊이·융기부 범위 측정','MOS 선정 (예: 폭 15 m × 길이 1,525 m)','절단 범위를 융기부 바깥까지 표시'],m:'측정'},
 {title:'파편 제거',en:'Debris removal',real:30,dur:14,equip:['loader','dump'],goal:'크레이터 주변의 큰 콘크리트 파편을 걷어내 장비가 들어갈 공간을 만든다.',
  steps:['휠로더로 큰 파편을 밀어내기','덤프트럭에 실어 반출','장비 진입로와 작업 공간 확보'],m:'파편 제거'},
 {title:'포장 절단',en:'Saw cutting',real:35,dur:14,equip:['saw'],goal:'손상된 포장의 경계를 정사각형으로 잘라 깨끗한 수직면을 만든다.',
  steps:['융기부 바깥 0.4 m 이상에 절단선 설정','네 변을 차례로 슬래브 전체 두께까지 절단','수직 절단면이 새 콘크리트와 하중을 잘 주고받는다'],m:'절단 길이'},
 {title:'파손부 굴착',en:'Excavation',real:45,dur:16,equip:['excavator','dump'],goal:'절단선 안쪽의 깨진 슬래브와 솟아오른 흙을 걷어낸다.',
  steps:['굴삭기로 파손 슬래브 파쇄·제거 (필요하면 브레이커 사용)','슬래브 두께(약 0.45 m)까지 걷어냄','덤프트럭으로 반출'],m:'굴착'},
 {title:'되메우기',en:'Backfill',real:30,dur:12,equip:['dump','loader'],goal:'크레이터를 쇄석 골재로 채워 콘크리트 아래 지지층을 만든다.',
  steps:['덤프트럭이 쇄석 골재를 투하','휠로더로 고르게 펴기','표면 아래 약 0.30 m(콘크리트 두께)까지 채움'],m:'되메움 높이'},
 {title:'다짐',en:'Compaction',real:20,dur:10,equip:['roller'],goal:'되메움 층을 다져 항공기 하중에 의한 침하를 막는다.',
  steps:['진동롤러로 겹치게 왕복 다짐','다짐 후 높이 확인, 부족분 보충'],m:'다짐 패스'},
 {title:'급속경화 콘크리트 타설',en:'Rapid-setting concrete cap',real:30,dur:14,equip:['mixer'],goal:'현장에서 배합한 급속경화 콘크리트로 보수 구역 표면을 덮는다.',
  steps:['부피계량식 믹서트럭이 현장에서 배합','한쪽 끝부터 타설하고 스크리드로 평탄화','기존 포장과 높이 차를 최소화'],m:'타설량'},
 {title:'양생',en:'Curing',real:60,dur:8,equip:[],goal:'항공기 하중을 견딜 강도가 나올 때까지 표면을 보호하며 기다린다.',
  steps:['양생제 살포, 표면 보호','강도 확인 (재료에 따라 약 1~2시간, 예시)'],m:'양생 경과'},
 {title:'FOD 청소',en:'FOD sweeping',real:15,dur:10,equip:['sweeper'],goal:'항공기 엔진에 빨려 들어갈 수 있는 작은 이물질(FOD)을 없앤다.',
  steps:['노면청소차로 보수 구역과 주변을 쓸기','도보로 FOD 최종 점검'],m:'FOD 수거'},
 {title:'표지 복구·운용 재개',en:'Marking & reopening',real:20,dur:14,equip:['painter'],goal:'중심선 표지를 다시 칠하고 관제에 보고한 뒤 항공기 운용을 재개한다.',
  steps:['중심선 도색 복구','최종 점검 후 복구 완료 보고','항공기 이륙 재개'],m:'중심선 도색'}
];
// Repair method. Both methods share steps 00–06 and 09–10. FFM (folded fiberglass
// mat) backfills to the pavement surface and replaces the concrete cap (07) and
// curing (08) with mat assembly/tow and anchoring.
export const METHODS={
  conc:{label:'콘크리트 캡',short:'급속경화'},
  ffm:{label:'FFM 매트',short:'쇄석+매트'}
};
const ALT={ffm:{
 5:{goal:'크레이터를 쇄석 골재로 기존 포장 높이까지 채운다. FFM 매트가 골재 바로 위에 놓이므로 이 면이 곧 매트를 받치는 바닥이 된다.',
  steps:['덤프트럭이 쇄석 골재를 투하','휠로더로 고르게 펴기','기존 포장보다 조금 높게 채워 다짐 여유 확보','날카로운 큰 돌이 표면에 남지 않게 정리 (매트 손상 방지)']},
 6:{goal:'되메움 층을 다져 기존 포장과 높이를 맞춘다. 낮거나 울퉁불퉁하면 매트가 처지고 가장자리가 들떠 손상과 FOD의 원인이 된다.',
  steps:['진동롤러로 겹치게 왕복 다짐','곧은자·줄로 기존 포장과의 단차 확인','낮은 곳은 골재를 보충하고 다시 다짐']},
 7:{title:'FFM 매트 조립·견인 포설',en:'FFM assembly & tow',real:30,dur:20,equip:['loader'],kit:true,m:'매트 포설',
  goal:'FFM(접이식 유리섬유 매트)을 보수 구역 옆 포장 위에서 펼쳐 조립한 뒤, 휠로더로 끌어 보수 구역 위에 덮는다.',
  steps:['접힌 매트 묶음을 보수 구역 진입 쪽 포장 위에 내려놓기','패널을 한 장씩 펼치며 패널 연결부(힌지) 볼트 체결','앞쪽 끝에 견인 빔(tow bar)을 달고 체인으로 휠로더와 연결','휠로더가 활주로 방향으로 천천히 끌어 보수 구역 위로 이동','유도요원 신호로 정지 · 매트가 보수 구역을 사방으로 덮었는지 확인 후 체인 분리']},
 8:{title:'앵커 볼트 고정·점검',en:'Anchoring & inspection',real:30,dur:12,equip:[],kit:true,m:'앵커 고정',
  noEq:'공병 앵커 고정조 4명 · 콘크리트 드릴 (수공구)',
  goal:'매트 가장자리를 보수 구역 바깥의 기존 포장에 앵커 볼트로 고정해, 항공기 바퀴와 제트 후류에 매트가 밀리거나 들리지 않게 한다.',
  steps:['견인 빔 분리·제거','매트 둘레 볼트 구멍 위치에 기존 포장 천공 (콘크리트 드릴)','앵커 볼트 삽입·체결 · 볼트 머리가 튀어나오지 않게 확인','가장자리 들뜸·주름·찢어짐 최종 점검']}
}};
PH.forEach(p=>{p.base={title:p.title,en:p.en,real:p.real,dur:p.dur,equip:p.equip,goal:p.goal,steps:p.steps,m:p.m,kit:false,noEq:null}});
function retime(){app.TT=0;app.RT=0;PH.forEach((p,i)=>{p.i=i;p.s=app.TT;app.TT+=p.dur;p.rs=app.RT;app.RT+=p.real;p.d=p.dur})}
app.method='conc';
export function applyMethod(m){if(!METHODS[m])m='conc';app.method=m;const alt=ALT[m]||{};PH.forEach((p,i)=>Object.assign(p,p.base,alt[i]||{}));retime()}
applyMethod('conc');
export const P=(i,u)=>PH[i].s+PH[i].d*u;
export const phU=(i,t)=>(t-PH[i].s)/PH[i].d;
export const winU=(i,t,a,b)=>clamp((phU(i,t)-a)/(b-a),0,1);
export function phaseAt(t){for(let i=PH.length-1;i>=0;i--)if(t>=PH[i].s)return i;return 0}
export const T_BLAST=P(0,0.35);
