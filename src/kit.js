import { INSTRUMENTS } from './midi.js';
import { stickPose, createStickMemory } from './sticking.js';
const NS = 'http://www.w3.org/2000/svg';
const layout = {
  crash: { x: 180, y: 120, r: 79, type: 'cymbal', entry: [55, 30] },
  ride: { x: 825, y: 135, r: 87, type: 'cymbal', entry: [950, 30] },
  hihat: { x: 155, y: 320, r: 73, type: 'cymbal', entry: [40, 210] },
  tom1: { x: 400, y: 175, r: 70, type: 'tom', entry: [360, 20] },
  tom2: { x: 575, y: 180, r: 75, type: 'tom', entry: [610, 20] },
  snare: { x: 350, y: 370, r: 88, type: 'drum', entry: [265, 245] },
  floor: { x: 775, y: 370, r: 88, type: 'drum', entry: [900, 260] },
  kick: { x: 550, y: 405, r: 100, type: 'kick', entry: [550, 265] },
};
function el(tag, attrs, parent) {
  const node = document.createElementNS(NS, tag);
  for (const [k,v] of Object.entries(attrs)) node.setAttribute(k, v);
  parent.append(node); return node;
}
export function createKit(svg, onHit) {
  const pads = {};
  for (const instrument of INSTRUMENTS) {
    const { id, label, short, color } = instrument, l = layout[id];
    const group = el('g', { class: 'drum', 'data-instrument': id, tabindex: '0', role: 'button', 'aria-label': `Escuchar ${label}`, style: `--pad-color:${color}` }, svg);
    const { x, y, r } = l, cymbal = l.type === 'cymbal';
    if (cymbal) {
      el('path', { d: `M${x} ${y}v85m0-7l-30 20m30-20l30 20`, class: 'stand' }, group);
      el('ellipse', { cx:x, cy:y+8, rx:r, ry:r*.59, class:'shell' }, group);
      el('ellipse', { cx:x, cy:y, rx:r, ry:r*.59, class:'head' }, group);
      for (const ratio of [.78, .5]) el('ellipse', { cx:x, cy:y, rx:r*ratio, ry:r*.59*ratio, class:'inner' }, group);
    } else {
      el('circle', { cx:x, cy:y+10, r, class:'shell' }, group);
      el('circle', { cx:x, cy:y, r, class:'head' }, group);
      el('circle', { cx:x, cy:y, r:r-12, class:'inner' }, group);
      for (let i=0;i<8;i++) { const a=i*Math.PI/4; el('circle',{cx:x+Math.cos(a)*(r-5),cy:y+Math.sin(a)*(r-5),r:2.6,fill:'#728471'},group); }
    }
    const rim = el(cymbal ? 'ellipse' : 'circle', { cx:x, cy:y, ...(cymbal ? {rx:r+3,ry:r*.59+3}:{r:r+3}), class:'rim' },group);
    const name = el('text', {x,y:y+3,class:'pad-label'},group); name.textContent=label.toUpperCase();
    const sub = el('text', {x,y:y+23,class:'pad-sub'},group); sub.textContent=short;

    const guide = el('path',{d:`M${l.entry[0]} ${l.entry[1]}L${x} ${y-30}`,class:'guide-line','pointer-events':'none'},group);
    const dots = el('g',{'pointer-events':'none'},group);
    const trigger = () => onHit(id);
    group.addEventListener('click',trigger);
    group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();trigger();}});
    pads[id]={group,rim,guide,dots,layout:l,manualUntil:0};
  }
  const overlay=el('g', {class:'limb-guide','pointer-events':'none','aria-hidden':'true'}, svg);
  const sticks={};
  for(const [limb,letter] of [['left','I'],['right','D']]){
    const g=el('g',{class:`drumstick stick-${limb}`,'data-limb':limb},overlay);
    el('line',{x1:0,y1:0,x2:0,y2:158,class:'stick-outline','stroke-linecap':'round'},g);
    el('line',{x1:0,y1:0,x2:0,y2:158,class:'stick-wood','stroke-linecap':'round'},g);
    el('line',{x1:0,y1:104,x2:0,y2:158,class:'stick-grip','stroke-linecap':'round'},g);
    el('ellipse',{cx:0,cy:1,rx:9,ry:14,class:'stick-tip'},g);
    const badge=el('g',{transform:'translate(0 133)'},g);
    el('circle',{r:17,class:'hand-badge'},badge);
    const text=el('text',{y:7,'text-anchor':'middle',class:'hand-letter'},badge);text.textContent=letter;
    sticks[limb]=g;
  }
  const pedal=el('g',{class:'pedal-guide','data-limb':'foot'},overlay);
  el('path',{d:'M-24-26 Q0-38 24-26 L30 37 Q0 50-30 37 Z',class:'pedal-base'},pedal);
  el('path',{d:'M-15-23 Q0-38 15-23 L18 9 Q18 18 10 18 L-10 18 Q-18 18-18 9 Z',class:'shoe-icon'},pedal);
  const footLabel=el('text',{y:35,'text-anchor':'middle',class:'foot-label'},pedal);footLabel.textContent='PIE';
  const stickMemory=createStickMemory();
  let initialHands={};
  let portrait = false;
  const portraitPositions = {crash:[145,120],ride:[555,120],tom1:[260,280],tom2:[440,280],hihat:[105,430],snare:[285,490],floor:[555,480],kick:[395,700]};
  return {
    resetSticks(initialEvents=[]){
      stickMemory.reset();
      initialHands=Object.fromEntries(['left','right'].map(limb=>[limb,initialEvents.find(e=>e.limb===limb)?.instrument]));
    },
    setPortrait(value) {
      if(value===portrait)return;
      portrait=value;
      svg.setAttribute('viewBox',value?'0 0 700 850':'0 0 1000 570');
      for(const [id,pad] of Object.entries(pads)){
        const [x,y]=portraitPositions[id];
        pad.group.setAttribute('transform',value?`translate(${x-pad.layout.x} ${y-pad.layout.y})`:'translate(0 0)');
      }
    },
    flash(id){pads[id].manualUntil=performance.now()+140;},
    render(events, now, ahead, enabled, quiet, showSticks=true) {
      const remembered=stickMemory.sample(events,now);
      overlay.style.display=showSticks?'':'none';
      if(showSticks){
        const center=id=>portrait?{x:portraitPositions[id][0],y:portraitPositions[id][1]}:layout[id];
        const target=id=>{const p=center(id);return {x:p.x,y:p.y-34};};
        for(const limb of ['left','right']){
          const seed=initialHands[limb];
          const rest=seed?{...target(seed),y:target(seed).y-8,instrument:seed}:(portrait?{x:limb==='left'?170:530,y:610}:{x:limb==='left'?260:730,y:400});
          const pose=stickPose(remembered,limb,now,target,rest,quiet),g=sticks[limb];
          g.setAttribute('transform',`translate(${pose.x} ${pose.y}) rotate(${limb==='left'?30:-30})`);
          g.setAttribute('data-target',pose.instrument||'rest');g.classList.toggle('is-striking',pose.striking);
        }
        const p=center('kick'),footHit=events.some(e=>e.limb==='foot'&&e.at<=now&&now-e.at<.18);
        pedal.setAttribute('transform',`translate(${p.x} ${p.y+82+(footHit&&!quiet?6:0)})`);
        pedal.classList.toggle('is-pressing',footHit);pedal.style.opacity=enabled.has('kick')?'1':'.25';
      }
      const byId=Object.fromEntries(INSTRUMENTS.map(x=>[x.id,[]]));
      for(const event of events) byId[event.instrument].push(event);
      for(const instrument of INSTRUMENTS){
        const pad=pads[instrument.id], l=pad.layout;
        pad.group.classList.toggle('muted-pad', !enabled.has(instrument.id));
        const hits=byId[instrument.id];
        const flashing=pad.manualUntil>performance.now() || hits.some(e=>e.at<=now&&e.at>now-.18);
        pad.group.classList.toggle('is-hit',flashing);
        const imminent=hits.some(e=>e.at>now&&e.at-now<.28);
        pad.rim.style.opacity=flashing?'1':imminent?'.85':'.45';
        pad.rim.style.strokeWidth=flashing?'13':imminent?'8':'5';
        pad.guide.style.display=quiet?'none':'';
        // Reuse SVG nodes: no per-frame DOM allocation after initial warm-up.
        const upcoming=quiet?[]:hits.filter(e=>e.at>now&&e.at-now<=ahead).slice(0,64);
        while(pad.dots.children.length<upcoming.length) el('circle',{class:'cue-dot',r:7},pad.dots);
        while(pad.dots.children.length>upcoming.length) pad.dots.lastChild.remove();
        upcoming.forEach((event,i)=>{
          const fraction=1-(event.at-now)/ahead;
          const node=pad.dots.children[i];
          node.setAttribute('cx', l.entry[0]+(l.x-l.entry[0])*fraction);
          node.setAttribute('cy', l.entry[1]+(l.y-30-l.entry[1])*fraction);
          node.setAttribute('r', 8+fraction*7);
        });
      }
    },
  };
}
