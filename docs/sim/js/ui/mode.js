// Learn / quiz / AI mode switching.
import { app, api } from '../core/state.js';
import { $, BODY, isOpen, jump, kick, setAuto, setPanel, syncBarH } from './controls.js';
import { renderLvl } from './progress.js';
import { quizIntro } from './quiz.js';

export function setMode(m){if(m===app.mode&&m!=='quiz')return;const was=app.mode;app.mode=m;
  document.querySelectorAll('#modeSeg button').forEach(b=>b.classList.toggle('on',b.dataset.mode===m));
  BODY.classList.toggle('mode-quiz',m==='quiz');BODY.classList.toggle('mode-ai',m==='ai');
  if(m==='quiz'){quizIntro()}
  else if(was==='quiz'){if(app.prevMethod&&app.prevMethod!==app.method)api.setMethod(app.prevMethod);app.QZ=null;app.reveal=null;app.selected=null;app.showLabels=app.prevLabels;jump(0);setAuto(true);app.camSnap=true}
  if(m==='ai')setPanel('ui',true);
  if(m==='learn')setPanel('info',true);
  $('tgInfo').classList.toggle('on',m==='learn'&&isOpen('info'));syncBarH();kick()}
document.querySelectorAll('#modeSeg button').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
renderLvl();

// late-bound for modules loaded earlier
Object.assign(api, { setMode });
