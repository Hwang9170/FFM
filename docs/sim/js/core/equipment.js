// Equipment roster and metadata, from config.
import { PI } from './util.js';

export const EQ_ORDER=['eod','loader','dump','saw','excavator','roller','mixer','sweeper','painter'];
export const EQ={
 eod:{name:'EOD·피해평가 차량',short:'EOD 차량',en:'EOD / assessment vehicle',role:'불발탄 탐지·처리 요원과 측정 요원을 태우고 가장 먼저 현장에 들어간다.',
  specs:[['구분','소형전술차량 (4×4)'],['전장','약 5.0 m'],['탑승','4명'],['탑재','탐지기, 측정 장비, 표지 깃발']]},
 loader:{name:'휠로더',short:'휠로더',en:'Wheel loader',role:'큰 파편을 밀어내고, 되메우기 골재를 크레이터 안으로 펴 넣는다.',
  specs:[['운전중량','약 17 t'],['버킷 용량','3.0 m³'],['전장','약 8.2 m'],['최고속도','약 38 km/h']]},
 dump:{name:'덤프트럭',short:'덤프트럭',en:'Dump truck',role:'파편과 굴착토를 실어 나가고, 되메우기용 쇄석 골재를 실어 온다.',
  specs:[['적재량','15 t (약 10 m³)'],['구동','6×4'],['전장','약 8.3 m'],['적재함 경사','약 50°']]},
 saw:{name:'콘크리트 절단기',short:'절단기',en:'Concrete saw',role:'손상 범위 바깥을 정사각형으로 잘라 수직 절단면을 만든다.',
  specs:[['블레이드 지름','Ø900 mm (36인치)'],['최대 절단 깊이','약 37 cm'],['출력','약 65 hp'],['방식','습식 다이아몬드 절단']]},
 excavator:{name:'굴삭기',short:'굴삭기',en:'Excavator',role:'절단선 안쪽의 깨진 슬래브와 융기된 흙을 파내 덤프트럭에 싣는다.',
  specs:[['운전중량','약 21 t'],['버킷 용량','0.8 m³'],['최대 굴착 깊이','약 6.6 m'],['부착물','버킷, 유압 브레이커']]},
 roller:{name:'진동롤러',short:'진동롤러',en:'Vibratory roller',role:'되메운 골재 층을 진동으로 다져 빈틈과 침하를 없앤다.',
  specs:[['운전중량','약 11 t'],['드럼 폭','2.1 m'],['드럼 지름','약 1.5 m'],['기진력','약 250 kN (고/저 진폭)']]},
 mixer:{name:'부피계량식 콘크리트 믹서트럭',short:'믹서트럭',en:'Volumetric concrete mixer',role:'시멘트·골재·물을 따로 싣고 와서 현장에서 바로 배합해 급속경화 콘크리트를 타설한다.',
  specs:[['적재','약 7.6 m³ (10 yd³)'],['최대 생산량','약 45 m³/h'],['배합','현장 연속 계량'],['슈트 길이','약 3 m']]},
 sweeper:{name:'노면청소차',short:'청소차',en:'Runway sweeper',role:'보수 구역과 주변의 작은 돌·파편(FOD)을 쓸어 담는다.',
  specs:[['청소 폭','약 3.0 m'],['호퍼 용량','약 6 m³'],['방식','회전 브러시 + 진공 흡입'],['작업 속도','약 5~15 km/h']]},
 painter:{name:'차선도색기',short:'도색기',en:'Line striper',role:'보수 구역을 지나는 중심선 표지를 다시 칠한다.',
  specs:[['도색 폭','15~90 cm'],['도료 탱크','약 400 L'],['작업 속도','약 5~10 km/h'],['도료','상온 경화형 도료']]}
};
EQ_ORDER.forEach((k,i)=>{EQ[k].park={x:-40+i*9,z:40,a:PI/2}});
