import { INSTRUMENTS } from './midi.js';
import { stickPose, createStickMemory } from './sticking.js';
const NS = 'http://www.w3.org/2000/svg';
const geometry = {
  crash: { r:100, ry:55, type:'cymbal' }, ride: { r:108, ry:58, type:'cymbal' },
  hihat: { r:96, ry:52, type:'cymbal' }, tom1: { r:94, ry:65, type:'tom' },
  tom2: { r:94, ry:65, type:'tom' }, snare: { r:108, ry:72, type:'drum' },
  floor: { r:108, ry:72, type:'drum' }, kick: { r:66, ry:83, type:'pedal' },
};
const photo = {crash:[500,95],ride:[850,170],hihat:[150,170],tom1:[390,270],tom2:[610,270],snare:[170,420],floor:[830,420],kick:[690,570]};
const photoPortrait = {crash:[350,100],ride:[585,215],hihat:[115,215],tom1:[245,360],tom2:[455,360],snare:[135,545],floor:[565,545],kick:[490,740]};
const learning = {crash:[500,100],ride:[830,100],hihat:[170,100],tom1:[170,280],tom2:[500,280],floor:[830,280],snare:[500,445],kick:[740,585]};
const learningPortrait = {crash:[350,115],ride:[585,115],hihat:[115,115],tom1:[115,315],tom2:[350,315],floor:[585,315],snare:[350,525],kick:[515,740]};
function el(tag, attrs, parent) {
  const node=document.createElementNS(NS,tag);
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
  parent.append(node);return node;
}
function text(parent,x,y,value,className){const n=el('text',{x,y,class:className},parent);n.textContent=value;return n;}
export function createKit(svg,onHit) {
  const defs=el('defs',{},svg);
  for(const [id,stops] of Object.entries({metal:['#14131e','#7c7c89','#30313e'],mesh:['#e8e4ef','#c6c2d4','#a8a1b9'],rubber:['#55515e','#24212e','#37323e'],pedal:['#777182','#d0cad7','#777182']})){
    const gradient=el('linearGradient',{id:`kit-${id}`,x1:'0',y1:'0',x2:id==='mesh'?'0':'1',y2:id==='mesh'?'1':'0'},defs);
    stops.forEach((color,i)=>el('stop',{offset:`${i*50}%`,'stop-color':color},gradient));
  }
  const mesh=el('pattern',{id:'kit-mesh-texture',width:5,height:5,patternUnits:'userSpaceOnUse'},defs);
  el('path',{d:'M0 0L5 5M5 0L0 5',stroke:'#50485e','stroke-width':.5,opacity:.22},mesh);
  const hardware=el('g',{class:'kit-hardware','aria-hidden':'true','pointer-events':'none'},svg);
  const rack=el('path',{class:'rack-tube'},hardware);
  const mounts=el('path',{class:'mount-tube'},hardware);
  const hhPedal=el('g',{class:'hihat-controller',role:'img','aria-label':'Pedal de charles: controla la apertura del plato'},svg);
  el('rect',{x:-55,y:-65,width:110,height:140,rx:23,class:'controller-shell'},hhPedal);
  el('rect',{x:-43,y:-56,width:86,height:112,rx:16,class:'controller-plate'},hhPedal);
  el('rect',{x:-37,y:20,width:74,height:42,rx:8,class:'pedal-grip'},hhPedal);
  text(hhPedal,0,-13,'CHARLES','controller-label');
  text(hhPedal,0,9,'PEDAL','controller-sub');
  const pads={};
  for(const instrument of INSTRUMENTS){
    const {id,label,color}=instrument,l=geometry[id],{r,ry,type}=l;
    const group=el('g',{class:`drum ${type==='cymbal'?'cymbal-pad':type==='pedal'?'kick-pad':'mesh-pad'}`,'data-instrument':id,tabindex:'0',role:'button','aria-label':`Escuchar ${label}`,style:`--pad-color:${color}`},svg);
    const surface=el('g',{class:'strike-surface'},group);
    if(type==='pedal'){
      el('rect',{x:-r-9,y:-ry-8,width:2*r+18,height:2*ry+22,rx:25,class:'shell'},surface);
      el('rect',{x:-r,y:-ry,width:2*r,height:2*ry,rx:20,class:'head kick-head'},surface);
      el('rect',{x:-r+10,y:15,width:2*r-20,height:48,rx:9,class:'pedal-grip'},surface);
      for(let y=23;y<60;y+=9)el('path',{d:`M${-r+18} ${y}H${r-18}`,class:'grip-line'},surface);
      el('rect',{x:-r-4,y:-ry-4,width:2*r+8,height:2*ry+8,rx:23,class:'rim'},surface);
      text(surface,0,-34,'BOMBO','pad-label');text(surface,0,-6,'PIE','pad-sub');
    }else{
      el('ellipse',{cx:0,cy:14,rx:r,ry,class:'shell'},surface);
      el('ellipse',{cx:0,cy:0,rx:r,ry,class:'head'},surface);
      if(type==='cymbal'){
        for(const ratio of [.86,.71,.55])el('ellipse',{cx:0,cy:0,rx:r*ratio,ry:ry*ratio,class:'inner'},surface);
        el('ellipse',{cx:0,cy:-8,rx:r*.19,ry:ry*.28,class:'cymbal-bell'},surface);
        el('rect',{x:-6,y:-29,width:12,height:16,rx:5,class:'cymbal-nut'},surface);
      }else{
        el('ellipse',{cx:0,cy:0,rx:r-10,ry:ry-9,class:'mesh-texture'},surface);
        el('ellipse',{cx:0,cy:0,rx:r-12,ry:ry-10,class:'inner'},surface);
        for(let i=0;i<6;i++){
          const a=i*Math.PI/3;
          el('circle',{cx:Math.cos(a)*(r-4),cy:Math.sin(a)*(ry-3),r:4,class:'rim-bolt'},surface);
        }
      }
      el('ellipse',{cx:0,cy:0,rx:r+3,ry:ry+3,class:'rim'},surface);
      text(surface,0,type==='cymbal'?29:7,label.toUpperCase(),'pad-label');
      if(type!=='cymbal')text(surface,0,31,instrument.short,'pad-sub');
    }
    const prehalo=el('ellipse',{cx:0,cy:0,rx:r+9,ry:ry+9,class:'pre-hit-halo','pointer-events':'none',opacity:0},group);
    const impact=el('ellipse',{cx:0,cy:0,rx:r,ry,class:'impact-ring','pointer-events':'none',opacity:0},group);
    const guide=el('path',{class:'guide-line','pointer-events':'none'},group);
    const dots=el('g',{'pointer-events':'none'},group);
    const trigger=()=>onHit(id);
    group.addEventListener('click',trigger);
    group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();trigger();}});
    pads[id]={group,surface,prehalo,rim:surface.querySelector('.rim'),impact,guide,dots,layout:l,manualAt:-Infinity};
  }
  const overlay=el('g',{class:'limb-guide','pointer-events':'none','aria-hidden':'true'},svg),sticks={};
  for(const [limb,letter] of [['left','I'],['right','D']]){
    const g=el('g',{class:`drumstick stick-${limb}`,'data-limb':limb},overlay);
    el('line',{x1:0,y1:0,x2:0,y2:136,class:'stick-outline','stroke-linecap':'round'},g);
    el('line',{x1:0,y1:0,x2:0,y2:136,class:'stick-wood','stroke-linecap':'round'},g);
    el('line',{x1:0,y1:90,x2:0,y2:136,class:'stick-grip','stroke-linecap':'round'},g);
    el('ellipse',{cx:0,cy:1,rx:8,ry:12,class:'stick-tip'},g);
    const badge=el('g',{transform:'translate(0 115)'},g);
    el('circle',{r:17,class:'hand-badge'},badge);text(badge,0,7,letter,'hand-letter');sticks[limb]=g;
  }
  const pedal=el('g',{class:'pedal-guide','data-limb':'foot'},overlay);
  el('path',{d:'M-16-24 Q0-36 16-24 L20 19 Q0 32-20 19 Z',class:'shoe-icon'},pedal);
  const stickMemory=createStickMemory();let initialHands={},portrait=false,mode='photo',mirror=false,positions=photo;
  function updateLayout(){
    const width=portrait?700:1000,base=mode==='learning'?(portrait?learningPortrait:learning):(portrait?photoPortrait:photo);
    positions=Object.fromEntries(Object.entries(base).map(([id,[x,y]])=>[id,[mirror?width-x:x,y]]));
    svg.setAttribute('viewBox',portrait?'0 0 700 850':'0 0 1000 700');
    svg.dataset.layout=mode;svg.classList.toggle('is-portrait',portrait);
    const center=id=>positions[id],left=portrait?205:285,right=width-left,rail=portrait?445:345,bottom=portrait?785:625;
    rack.setAttribute('d',`M${left} ${rail-100}V${bottom}l-40 35M${right} ${rail-100}V${bottom}l40 35M${left} ${rail}H${right}M${left} ${bottom}l40 35M${right} ${bottom}l-40 35`);
    mounts.setAttribute('d',Object.entries(positions).filter(([id])=>id!=='kick').map(([id,[x,y]])=>`M${x} ${y}V${rail}H${x<width/2?left:right}`).join(''));
    const footX=mirror?width-(portrait?210:300):(portrait?210:300);
    hhPedal.setAttribute('transform',`translate(${footX} ${center('kick')[1]})`);
    for(const [id,pad] of Object.entries(pads)){
      const [x,y]=positions[id];pad.group.setAttribute('transform',`translate(${x} ${y})`);
      pad.guide.setAttribute('d',`M0 ${-pad.layout.ry-120}L0 ${-pad.layout.ry}`);
    }
  }
  updateLayout();
  return {
    resetSticks(initialEvents=[]){stickMemory.reset();initialHands=Object.fromEntries(['left','right'].map(limb=>[limb,initialEvents.find(e=>e.limb===limb)?.instrument]));},
    setLayout(value,mirrored=false){value=value==='learning'?'learning':'photo';if(value===mode&&mirrored===mirror)return;mode=value;mirror=mirrored;updateLayout();},
    setPortrait(value){if(value===portrait)return;portrait=value;updateLayout();},
    flash(id){if(pads[id])pads[id].manualAt=performance.now()/1000;},
    render(events,now,ahead,enabled,quiet,showSticks=true,{before=.6,strength=.8}={}){
      const remembered=stickMemory.sample(events,now),wallNow=performance.now()/1000;
      svg.classList.toggle('quiet-kit',quiet);overlay.style.display=showSticks?'':'none';
      const target=id=>({x:positions[id][0],y:positions[id][1]-22});
      if(showSticks){
        for(const limb of ['left','right']){
          const seed=initialHands[limb],rest=seed?{...target(seed),y:target(seed).y-8,instrument:seed}:{x:limb==='left'?200:500,y:500};
          const pose=stickPose(remembered,limb,now,target,rest,quiet),g=sticks[limb];
          g.setAttribute('transform',`translate(${pose.x} ${pose.y}) rotate(${limb==='left'?30:-30})`);
          g.setAttribute('data-target',pose.instrument||'rest');g.classList.toggle('is-striking',pose.striking);
        }
        const [x,y]=positions.kick,footHit=events.some(e=>e.limb==='foot'&&e.at<=now&&now-e.at<.18);
        // Place the foot beside the pedal so it never hides the yellow surface.
        pedal.setAttribute('transform',`translate(${x+(mirror?-90:90)} ${y+20+(footHit&&!quiet?6:0)})`);
        pedal.classList.toggle('is-pressing',footHit);pedal.style.opacity=enabled.has('kick')?'1':'.25';
      }
      const byId=Object.fromEntries(INSTRUMENTS.map(x=>[x.id,[]]));
      for(const event of events)byId[event.instrument]?.push(event);
      for(const {id} of INSTRUMENTS){
        const pad=pads[id],l=pad.layout,hits=byId[id],active=enabled.has(id);
        pad.group.classList.toggle('muted-pad',!active);
        const last=hits.filter(e=>e.at<=now).at(-1),age=Math.min(active&&last?now-last.at:Infinity,wallNow-pad.manualAt);
        const next=active?hits.find(e=>e.at>now):null;
        const readiness=next?Math.max(0,1-(next.at-now)/before):0;
        const flashing=age>=0&&age<.2,imminent=readiness>0;
        pad.group.dataset.cue=readiness.toFixed(3);
        pad.prehalo.setAttribute('opacity',flashing?'0':String(readiness*(.18+.34*strength)));
        pad.prehalo.setAttribute('transform',quiet?'scale(1)':`scale(${1+(1-readiness)*.12})`);
        pad.group.classList.toggle('is-hit',flashing);pad.group.classList.toggle('is-ready',imminent);
        pad.rim.style.opacity=flashing?'1':imminent?'.95':id==='kick'?'.85':'.5';
        pad.rim.style.strokeWidth=flashing?'13':imminent?String(8+readiness*5*strength):'5';
        // Animation follows the audio clock; every repeated or simultaneous hit retriggers.
        const phase=age>=0&&age<.28?age/.28:1,pulse=Math.sin(Math.PI*phase);
        pad.surface.setAttribute('transform',quiet?'translate(0 0)':`translate(0 ${pulse*(id==='kick'?9:4)})${l.type==='cymbal'?` rotate(${pulse*2.5})`:''}`);
        pad.impact.setAttribute('opacity',quiet||phase>=1?'0':String((1-phase)*.85));
        pad.impact.setAttribute('transform',`scale(${1+phase*.18})`);
        pad.guide.style.display=quiet||!active?'none':'';
        const upcoming=quiet||!active?[]:hits.filter(e=>e.at>now&&e.at-now<=ahead).slice(0,64);
        while(pad.dots.children.length<upcoming.length)el('circle',{class:'cue-dot',r:7},pad.dots);
        while(pad.dots.children.length>upcoming.length)pad.dots.lastChild.remove();
        upcoming.forEach((event,i)=>{const fraction=1-(event.at-now)/ahead,node=pad.dots.children[i];node.setAttribute('cx',0);node.setAttribute('cy',-l.ry-120*(1-fraction));node.setAttribute('r',8+fraction*7);});
      }
    },
  };
}
