// Graphics quality tier (auto/high/low).
import { store } from './util.js';

export const COARSE=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
const SMALL=Math.min(screen.width,screen.height)<760;
export const QPREF=store.get('radr.q','auto');
const QUAL=QPREF==='auto'?((COARSE||SMALL)?'low':'high'):QPREF;
export const HI=QUAL==='high';
