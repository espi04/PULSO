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
    const manual=new Set(hands.filter(e=>['left','right'].includes(e.hand)).map(e=>e.hand));
    const used=new Set();
    // Preserve the usual snare/opposite-hand + charles/lead-hand pairing.
    hands.sort((a,b)=>(a.instrument==='snare'?-1:0)-(b.instrument==='snare'?-1:0)||a.id-b.id);
    for(const e of hands){
      let limb=['left','right'].includes(e.hand)?e.hand:preferred(e);
      const fixed=['left','right'].includes(e.hand);
      if(!fixed&&hands.length===1&&previousSolo&&previousSolo.instrument===e.instrument&&e.seconds-previousSolo.seconds<.34&&e.instrument!=='hihat'&&e.instrument!=='ride')limb=previousSolo.limb==='left'?'right':'left';
      if(!fixed&&(used.has(limb)||manual.has(limb)))limb=limb==='left'?'right':'left';
      if(!fixed&&manual.has(limb)){result.push({...e,limb:null});conflicts++;continue;}
      if(used.has(limb)){result.push({...e,limb:fixed?limb:null,conflict:true});conflicts++;continue;}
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
/** Remember only the most recent stroke of each hand, even in long silences. */
export function createStickMemory() {
  const latest=new Map();
  return {
    reset(){latest.clear();},
    sample(events,now){
      for(const [limb,event] of latest)if(event.at>now)latest.delete(limb);
      for(const event of events){
        if(!['left','right'].includes(event.limb)||event.at>now)continue;
        if(!latest.has(event.limb)||latest.get(event.limb).at<event.at)latest.set(event.limb,event);
      }
      const history=[...latest.values()].filter(old=>!events.some(e=>e.limb===old.limb&&e.at===old.at));
      return [...history,...events].sort((a,b)=>a.at-b.at);
    },
  };
}
/** Stay beside the last pad. Only transfer when a different pad is due soon. */
export function stickPose(events, limb, now, targetFor, rest, quiet=false) {
  const assigned=events.filter(e=>e.limb===limb);
  const previous=assigned.filter(e=>e.at<=now).at(-1);
  const next=assigned.find(e=>e.at>now);
  const age=previous?now-previous.at:Infinity;
  const hover=p=>({...p,y:p.y-8});
  if(quiet){const e=previous||next;return {...(e?targetFor(e.instrument):rest),instrument:e?.instrument||rest.instrument||null,striking:age<.1};}
  if(previous&&age<.1){const p=targetFor(previous.instrument);return {...p,y:p.y-8*smooth(age/.1),instrument:previous.instrument,striking:true};}
  if(next&&next.at-now<=.25){
    const destination=hover(targetFor(next.instrument));
    const start=previous?hover(targetFor(previous.instrument)):destination;
    const t=smooth(1-(next.at-now)/.25);
    const p=mix(start,destination,t);
    // Small dip into the surface, without a large preparatory arc.
    const dip=8*(1-smooth((next.at-now)/.08));
    return {...p,y:p.y+dip,instrument:next.instrument,striking:false};
  }
  if(previous)return {...hover(targetFor(previous.instrument)),instrument:previous.instrument,striking:false};
  if(next)return {...hover(targetFor(next.instrument)),instrument:next.instrument,striking:false};
  return {...rest,instrument:rest.instrument||null,striking:false};
}
