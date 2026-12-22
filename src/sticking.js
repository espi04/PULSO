/** Suggested visual sticking, not a reconstruction of a drummer's technique. */
export function planSticking(events, lead = 'right') {
  const other = lead === 'right' ? 'left' : 'right';
  const sorted = [...events].sort((a,b)=>a.seconds-b.seconds||a.id-b.id);
  const result = []; let previousSolo = null, conflicts = 0;
  for(let i=0;i<sorted.length;){
    let j=i+1;while(j<sorted.length&&Math.abs(sorted[j].seconds-sorted[i].seconds)<1e-7)j++;
    // Layered articulations on one pad need one visual stroke, not two hands.
    const group=[...new Map(sorted.slice(i,j).map(e=>[e.instrument,e])).values()];
    const hands=group.filter(e=>e.instrument!=='kick');
    for(const e of group.filter(e=>e.instrument==='kick'))result.push({...e,limb:'foot'});
    const preferred=e=>e.instrument==='snare'?other:lead;
    const used=new Set();
    // Preserve the usual snare/opposite-hand + charles/lead-hand pairing.
    hands.sort((a,b)=>(a.instrument==='snare'?-1:0)-(b.instrument==='snare'?-1:0)||a.id-b.id);
    for(const e of hands){
      let limb=preferred(e);
      if(hands.length===1&&previousSolo&&previousSolo.instrument===e.instrument&&e.seconds-previousSolo.seconds<.34&&e.instrument!=='hihat'&&e.instrument!=='ride')limb=previousSolo.limb==='left'?'right':'left';
      if(used.has(limb))limb=limb==='left'?'right':'left';
      if(used.has(limb)){result.push({...e,limb:null});conflicts++;continue;}
      used.add(limb);result.push({...e,limb});
      previousSolo=hands.length===1?{...e,limb}:null;
    }
    i=j;
  }
  return {events:result.sort((a,b)=>a.seconds-b.seconds||a.id-b.id),conflicts};
}
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
/** Sample two clock-bound strokes. At event time the tip is exactly on its target. */
export function stickPose(events, limb, now, targetFor, rest, quiet=false) {
  const assigned=events.filter(e=>e.limb===limb);
  const previous=assigned.filter(e=>e.at<=now).at(-1);
  const next=assigned.find(e=>e.at>now);
  if(quiet){const e=previous&&now-previous.at<.18?previous:next;return {...(e?targetFor(e.instrument):rest),instrument:e?.instrument||null,striking:!!previous&&now-previous.at<.18};}
  if(previous&&now-previous.at<.08){const t=(now-previous.at)/.08;const p=targetFor(previous.instrument);return {...p,y:p.y-Math.sin(t*Math.PI)*24,instrument:previous.instrument,striking:true};}
  if(next&&next.at-now<=.6){
    const start=previous&&next.at-previous.at<=.68?targetFor(previous.instrument):rest;
    const startAt=previous&&next.at-previous.at<=.68?previous.at+.08:next.at-.6;
    const t=clamp((now-startAt)/Math.max(.01,next.at-startAt));const p=mix(start,targetFor(next.instrument),smooth(t));
    return {...p,y:p.y-Math.sin(t*Math.PI)*65,instrument:next.instrument,striking:false};
  }
  if(previous&&now-previous.at<.6){const t=smooth((now-previous.at-.08)/.52);const p=mix(targetFor(previous.instrument),rest,t);return {...p,instrument:null,striking:false};}
  return {...rest,instrument:null,striking:false};
}
