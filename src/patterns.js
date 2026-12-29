import { compileExercise, INSTRUMENTS } from './midi.js';
const pads=new Set(INSTRUMENTS.map(i=>i.id));
const gm={kick:36,snare:38,hihat:42,tom1:48,tom2:45,floor:41,crash:49,ride:51};
export const barTicks=ex=>ex.ppqn*ex.beatsPerBar;
export const notePad=(ex,n)=>pads.has(n.pad)?n.pad:ex.mapping[n.note];
export function blankExercise({title='Mi patrón',bars=4,bpm=80}={}){
  bars=Math.max(1,Math.min(64,Math.trunc(Number(bars))||1));bpm=Math.max(30,Math.min(240,Number(bpm)||80));
  return {id:crypto.randomUUID(),title,created:true,ppqn:480,signature:{numerator:4,denominator:4},beatsPerBar:4,bars,totalTicks:bars*1920,tempoMap:[{tick:0,us:60e6/bpm,seconds:0}],notes:[],mapping:{...Object.fromEntries(Object.entries(gm).map(([k,v])=>[v,k]))},hasChannel10:true};
}
export function setMoment(ex,tick,pad,present,hand='auto'){
  if(!pads.has(pad)||!Number.isFinite(tick)||tick<0||tick>=ex.totalTicks)throw Error('Golpe fuera del ejercicio.');
  const notes=ex.notes.filter(n=>!(Math.abs(n.tick-tick)<1e-6&&notePad(ex,n)===pad));
  if(present){const old=ex.notes.find(n=>Math.abs(n.tick-tick)<1e-6&&notePad(ex,n)===pad);notes.push({...old,tick,note:old?.note??gm[pad],velocity:old?.velocity??100,channel:9,track:0,pad,hand:pad==='kick'?'foot':hand});}
  return {...ex,notes:notes.sort((a,b)=>a.tick-b.tick)};
}
export function resetHands(ex,start=0,end=ex.totalTicks){return {...ex,notes:ex.notes.map(n=>n.tick>=start&&n.tick<end?{...n,hand:'auto'}:n)};}
/** Compare timing and instruments, deliberately ignoring hands and velocity. */
export function findPatterns(ex,start,count=1){
  if(start<1||count<1||start+count-1>ex.bars)throw Error('Fragmento fuera del ejercicio.');
  const width=barTicks(ex),buckets=new Map();
  for(const n of compileExercise(ex)){const bar=Math.floor(n.tick/width)+1;if(!buckets.has(bar))buckets.set(bar,[]);buckets.get(bar).push([n.tick-(bar-1)*width,n.instrument]);}
  const signature=from=>JSON.stringify(Array.from({length:count},(_,i)=>(buckets.get(from+i)||[]).map(([tick,pad])=>[Math.round((tick+i*width)/ex.ppqn*1e7),pad])).flat().sort((a,b)=>a[0]-b[0]||a[1].localeCompare(b[1])));
  const key=signature(start),matches=[start];
  for(let b=1;b+count-1<=ex.bars;b++){
    if(matches.some(m=>b<m+count&&b+count>m))continue;
    if(signature(b)===key)matches.push(b);
  }
  return matches.sort((a,b)=>a-b);
}
export function replacePatterns(original,draft,start,count,targets){
  const valid=new Set(findPatterns(original,start,count)),unique=[...new Set(targets)];
  if(unique.some(t=>!valid.has(t)))throw Error('Una repetición ya no coincide con el patrón original.');
  const length=count*barTicks(original),a=(start-1)*barTicks(original);
  const replacement=draft.notes.filter(n=>n.tick>=a&&n.tick<a+length&&pads.has(notePad(draft,n)));
  const notes=original.notes.filter(n=>!unique.some(t=>n.tick>=(t-1)*barTicks(original)&&n.tick<(t-1)*barTicks(original)+length&&pads.has(notePad(original,n))));
  for(const t of unique)for(const n of replacement)notes.push({...n,tick:n.tick-a+(t-1)*barTicks(original)});
  return {...original,title:draft.title,notes:notes.sort((a,b)=>a.tick-b.tick)};
}
