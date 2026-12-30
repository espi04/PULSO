export const PART_BARS=8;
export function partsFor(ex){return Array.from({length:Math.ceil(ex.bars/PART_BARS)},(_,i)=>({index:i,from:i*PART_BARS+1,to:Math.min(ex.bars,(i+1)*PART_BARS)}));}
export function mergeCoverage(ranges=[],duration=Infinity){
  if(!Array.isArray(ranges))return [];
  const valid=ranges.filter(r=>Array.isArray(r)&&r.length===2&&r.every(Number.isFinite)).map(([a,b])=>[Math.max(0,a),Math.min(duration,b)]).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
  const out=[];for(const [a,b] of valid){const last=out.at(-1);if(last&&a<=last[1]+1e-6)last[1]=Math.max(last[1],b);else out.push([a,b]);}return out;
}
export function cleanProgress(value={},duration=Infinity){value=value&&typeof value==='object'?value:{};return {seconds:Number.isFinite(value.seconds)?Math.max(0,value.seconds):0,bestSpeed:Number.isFinite(value.bestSpeed)?Math.max(0,Math.min(150,value.bestSpeed)):0,covered:mergeCoverage(value.covered||[],duration)};}
export function summary(value,duration){
  const p=cleanProgress(value,duration),coveredSeconds=p.covered.reduce((n,[a,b])=>n+b-a,0),xp=Math.floor(p.seconds/10);
  return {...p,coveredSeconds,percent:duration>0?Math.min(100,Math.floor(100*coveredSeconds/duration+1e-6)):0,xp,level:xp>=60?'¡Toda una sesión!':xp>=30?'Con constancia':xp>=10?'En marcha':xp?'Primeros pulsos':'Vamos a empezar'};
}
export function coverageWithin(value,from,to){return mergeCoverage(value.covered||[],to).reduce((n,[a,b])=>n+Math.max(0,b-Math.max(a,from)),0);}
/** Source-time slices from audible playback, including wraps. Count-in and long gaps earn nothing. */
export function practiceAdvance(session,now,previous){
  const length=session.end-session.start;
  if(!(length>0)||!(session.rate>0)||!Number.isFinite(now))return {seconds:0,covered:[],bestSpeed:0};
  const a=Math.max(session.anchor,previous??session.anchor),b=session.loop?now:Math.min(now,session.anchor+(length-session.offset)/session.rate);
  const seconds=b-a;if(!(seconds>0)||seconds>1)return {seconds:0,covered:[],bestSpeed:0};
  const from=(a-session.anchor)*session.rate+session.offset,to=(b-session.anchor)*session.rate+session.offset,covered=[];
  for(let cycle=Math.floor(from/length);cycle<=Math.floor(to/length)&&covered.length<64;cycle++){
    const x=Math.max(from,cycle*length),y=Math.min(to,(cycle+1)*length);
    if(y>x)covered.push([session.start+x-cycle*length,session.start+y-cycle*length]);
  }
  return {seconds,covered,bestSpeed:Math.round(session.rate*100)};
}
export function addPractice(value,delta,duration){const a=cleanProgress(value,duration),b=cleanProgress(delta,duration);return {seconds:a.seconds+b.seconds,bestSpeed:Math.max(a.bestSpeed,b.bestSpeed),covered:mergeCoverage([...a.covered,...b.covered],duration)};}
