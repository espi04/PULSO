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
function patternReader(ex){
  const width=barTicks(ex),buckets=new Map();
  for(const n of ex.notes){const pad=notePad(ex,n);if(!pads.has(pad))continue;const bar=Math.floor(n.tick/width)+1;if(!buckets.has(bar))buckets.set(bar,[]);buckets.get(bar).push({tick:n.tick,pad});}
  return (start,count=1)=>Array.from({length:count},(_,i)=>buckets.get(start+i)||[]).flat().map(n=>({beat:(n.tick-(start-1)*width)/ex.ppqn,pad:n.pad})).sort((a,b)=>a.pad.localeCompare(b.pad)||a.beat-b.beat);
}
export const patternEvents=(ex,start,count=1)=>patternReader(ex)(start,count);
const sameEvents=(a,b,tolerance)=>a.length===b.length&&a.every((e,i)=>e.pad===b[i].pad&&Math.abs(e.beat-b[i].beat)<=tolerance+1e-7);
const groupLabel=n=>{let s='';for(n++;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s;};
export function patternBlocks(ex,count=1,tolerance=0){
  if(!Number.isInteger(count)||count<1||count>8||!Number.isFinite(tolerance)||tolerance<0||tolerance>.25)throw Error('Bloques no válidos.');
  const groups=[],blocks=[],read=patternReader(ex);
  for(let start=1;start<=ex.bars;start+=count){
    const length=Math.min(count,ex.bars-start+1),events=read(start,length);
    let group=groups.find(g=>g.count===length&&sameEvents(events,g.events,tolerance));
    if(!group){group={index:groups.length,label:groupLabel(groups.length),start,count:length,events,starts:[]};groups.push(group);}
    group.starts.push(start);blocks.push({start,count:length,label:group.label,index:group.index,hits:events.length});
  }
  return {groups,blocks};
}
export function findPatterns(ex,start,count=1,tolerance=0){
  if(start<1||count<1||start+count-1>ex.bars)throw Error('Fragmento fuera del ejercicio.');
  if(!Number.isFinite(tolerance)||tolerance<0||tolerance>.25)throw Error('Tolerancia no válida.');
  const read=patternReader(ex),key=read(start,count),matches=[start];
  for(let b=1;b+count-1<=ex.bars;b++){
    if(matches.some(m=>b<m+count&&b+count>m))continue;
    if(sameEvents(read(b,count),key,tolerance))matches.push(b);
  }
  return matches.sort((a,b)=>a-b);
}
export function replacePatterns(original,draft,start,count,targets,tolerance=0){
  const valid=new Set(findPatterns(original,start,count,tolerance)),unique=[...new Set(targets)];
  if(unique.some(t=>!valid.has(t)))throw Error('Una repetición ya no coincide con el patrón original.');
  const length=count*barTicks(original),a=(start-1)*barTicks(original);
  const replacement=draft.notes.filter(n=>n.tick>=a&&n.tick<a+length&&pads.has(notePad(draft,n)));
  const notes=original.notes.filter(n=>!unique.some(t=>n.tick>=(t-1)*barTicks(original)&&n.tick<(t-1)*barTicks(original)+length&&pads.has(notePad(original,n))));
  for(const t of unique)for(const n of replacement)notes.push({...n,tick:n.tick-a+(t-1)*barTicks(original)});
  return {...original,title:draft.title,notes:notes.sort((a,b)=>a.tick-b.tick)};
}
