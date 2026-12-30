import { INSTRUMENTS } from './midi.js';
import { barTicks, notePad } from './patterns.js';
const handLabel={left:'I',right:'D',foot:'↓'};
export function renderGrid(root,ex,{bar,division,tool,plan,onEdit}){
  const width=barTicks(ex),a=(bar-1)*width,columns=Math.ceil(ex.beatsPerBar*division);
  root.replaceChildren();root.style.setProperty('--editor-columns',columns);
  const ruler=document.createElement('div');ruler.className='sequencer-ruler';
  const label=document.createElement('span');label.className='sequencer-label';label.textContent='Pieza / pulso';ruler.append(label);
  const times=document.createElement('div');times.className='sequencer-times';
  for(let i=0;i<columns;i++){const t=document.createElement('span');t.textContent=i%division===0?String(Math.floor(i/division)+1):'·';times.append(t);}ruler.append(times);root.append(ruler);
  for(const inst of INSTRUMENTS){
    const row=document.createElement('div');row.className='sequencer-row';row.style.setProperty('--pad-color',inst.color);
    const name=document.createElement('span');name.className='sequencer-label';name.textContent=inst.label;row.append(name);
    const lane=document.createElement('div');lane.className='sequencer-lane';lane.setAttribute('role','group');lane.setAttribute('aria-label',inst.label);
    for(let i=0;i<columns;i++){
      const t=a+i*ex.ppqn/division;if(t>=a+width)continue;
      const cell=document.createElement('button');cell.type='button';cell.className='grid-cell';cell.dataset.gridPad=inst.id;cell.dataset.gridTick=t;cell.dataset.beat=String(i%division===0);
      cell.setAttribute('aria-label',`Añadir ${inst.label}, pulso ${(i/division+1).toFixed(2)}`);cell.addEventListener('click',()=>onEdit(t,inst.id,tool,false));lane.append(cell);
    }
    const notes=ex.notes.filter(n=>n.tick>=a&&n.tick<a+width&&notePad(ex,n)===inst.id);
    for(const n of notes){
      const event=plan.events.find(e=>e.tick===n.tick&&e.instrument===inst.id),manual=n.hand&&n.hand!=='auto';
      const hit=document.createElement('button');hit.type='button';hit.className='grid-note';hit.dataset.notePad=inst.id;hit.dataset.noteTick=n.tick;hit.dataset.offGrid=String(Math.abs((n.tick-a)/ex.ppqn*division-Math.round((n.tick-a)/ex.ppqn*division))>1e-5);
      hit.style.left=`${(n.tick-a)/width*100}%`;hit.textContent=(handLabel[event?.limb]||'!')+(manual?'':'·');
      hit.setAttribute('aria-label',`${inst.label}, pulso ${((n.tick-a)/ex.ppqn+1).toFixed(3)}, ${manual?'mano elegida':'mano sugerida'} ${handLabel[event?.limb]||'revisar'}. Herramienta: ${tool}`);
      hit.addEventListener('click',()=>onEdit(n.tick,inst.id,tool,true));lane.append(hit);
    }
    row.append(lane);root.append(row);
  }
  const line=document.createElement('div');line.id='editor-playhead';line.className='editor-playhead';line.hidden=true;root.append(line);
}
