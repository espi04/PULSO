import { INSTRUMENTS, compileExercise, secondsToTicks } from './midi.js';
import { renderGrid } from './editor-grid.js';
import { planSticking } from './sticking.js';
import { blankExercise, barTicks, notePad, setMoment, resetHands, findPatterns, replacePatterns, patternBlocks } from './patterns.js';
const $=id=>document.getElementById(id);
const cloneExercise=ex=>({...ex,notes:ex.notes.map(n=>({...n})),mapping:{...ex.mapping}});
function button(label,fn,cls='parent-button'){const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.addEventListener('click',fn);return b;}
export function createParents({getCurrent,save,preview,stopPreview,attachAudio,removeAudio,notify,getLead,prepareEditor,getPreviewState=()=>null,onModeChange=()=>{}}){
  let original,draft,start=1,count=1,bar=1,tick=0,history=[],matches=[],dirty=false,saving=false;
  let gridTool='toggle',previewFrame=null;
  const tolerance=()=>Number($('pattern-tolerance').value)||0;
  let active=false;try{active=sessionStorage.getItem('pulso-parent-mode')==='true';}catch{/* Session only. */}
  function mode(value){active=value;$('parent-mode').checked=value;document.body.classList.toggle('parent-mode',value);$('parent-tools').hidden=!value;try{sessionStorage.setItem('pulso-parent-mode',String(value));}catch{/* Optional. */}if(!value)$('pattern-dialog').close();onModeChange(value);}
  mode(active);$('parent-mode').addEventListener('change',()=>mode($('parent-mode').checked));
  function refresh(){
    const ex=getCurrent(),back=ex?.backing;
    $('open-pattern').disabled=!ex;$('add-audio').disabled=!ex;
    $('audio-settings').hidden=!back;
    $('audio-file-name').textContent=back?back.name:'Sin música de fondo';
    if(back){$('audio-offset').value=back.offset||0;$('audio-ratio').value=100*(back.ratio||1);$('audio-volume').value=Math.round((back.volume??.6)*100);$('audio-enabled').checked=back.enabled!==false;}
  }
  function message(value,error=false){$('editor-message').textContent=value;$('editor-message').classList.toggle('error',error);}
  function checkpoint(){history.push(draft);if(history.length>20)history.shift();draft=cloneExercise(draft);dirty=true;stopPreview();$('preview-pattern').textContent='Escuchar lento';}
  const fitCount=value=>Math.max(1,Math.min(8,Math.trunc(value)||1,draft.bars-start+1));
  function range(){const a=(start-1)*barTicks(draft);return [a,a+count*barTicks(draft)];}
  function rebuild(){
    matches=findPatterns(original,start,count,tolerance());$('pattern-matches').replaceChildren();
    for(const n of matches){const label=document.createElement('label');label.className='check-label repeat-block';const input=document.createElement('input');input.type='checkbox';input.value=n;input.checked=true;input.disabled=n===start;label.append(input,document.createTextNode(`Compás ${n}${count>1?`–${n+count-1}`:''}${n===start?' · este bloque':''}`));$('pattern-matches').append(label);}
    renderCatalog();
    render();
  }
  function chooseBlock(from,length){if(dirty)return;stopPreview();start=from;bar=start;count=fitCount(length);tick=(bar-1)*barTicks(draft);$('pattern-scope').value='this';rebuild();}
  function renderCatalog(){
    const catalog=patternBlocks(original,count,tolerance()),colors=['#b59aff','#ff79c7','#64eed6','#ffd96b','#95bbff'];
    for(const id of ['pattern-catalog','pattern-timeline'])$(id).replaceChildren();
    for(const g of catalog.groups){const b=button(`${g.label} × ${g.starts.length}`,()=>chooseBlock(g.start,g.count),'pattern-group');b.style.setProperty('--block-color',colors[g.index%colors.length]);b.title=`Patrón ${g.label}, ${g.starts.length} bloques, ${g.events.length} golpes`;$('pattern-catalog').append(b);}
    for(const p of catalog.blocks){const b=button(`${p.label} · ${p.start}${p.count>1?'–'+(p.start+p.count-1):''}`,()=>chooseBlock(p.start,p.count),'pattern-block');b.dataset.start=p.start;b.dataset.group=p.label;b.style.setProperty('--block-color',colors[p.index%colors.length]);b.setAttribute('aria-label',`Bloque ${p.label}, compás ${p.start}${p.count>1?' a '+(p.start+p.count-1):''}, ${p.hits} golpes`);$('pattern-timeline').append(b);}
  }
  function editGrid(at,pad,tool){
    const note=draft.notes.find(n=>Math.abs(n.tick-at)<1e-6&&notePad(draft,n)===pad);
    if(tool==='erase'&&!note)return;
    checkpoint();tick=at;
    draft=setMoment(draft,at,pad,tool==='erase'?false:tool==='toggle'?!note:true,['left','right'].includes(tool)?tool:'auto');render();
  }
  function animatePreview(){
    const state=getPreviewState();if(!state||!$('pattern-dialog').open)return;
    const at=secondsToTicks(draft,state.position),next=Math.floor(at/barTicks(draft))+1;
    if(next!==bar&&next>=start&&next<start+count){bar=next;render();}
    const line=document.getElementById('editor-playhead');if(line){line.hidden=state.counting;line.style.left=`calc(104px + ${(at-(bar-1)*barTicks(draft))/barTicks(draft)*Math.ceil(draft.beatsPerBar*Number($('grid-division').value))*44}px)`;}
    previewFrame=requestAnimationFrame(animatePreview);
  }
  function render(){
    $('pattern-name').value=draft.title;
    $('source-start').value=start;$('source-start').disabled=dirty;
    $('pattern-length').value=count;$('pattern-length').disabled=dirty;for(const option of $('pattern-length').options)option.disabled=Number(option.value)>draft.bars-start+1;
    $('pattern-tolerance').disabled=dirty;
    for(const b of document.querySelectorAll('.pattern-group,.pattern-block')){b.disabled=dirty;b.setAttribute('aria-pressed',String(Number(b.dataset.start)===start));}
    $('tolerance-note').textContent=(dirty?'Cambios pendientes: guarda o deshaz antes de elegir otro bloque. ':'')+(tolerance()?'Modo parecido: al aplicar cambios, las repeticiones adoptarán los tiempos y manos del bloque editado. Revisa y elige las apariciones.':'Los bloques con el mismo ritmo y piezas comparten letra. Las manos pueden ser diferentes.');
    $('editor-bar-label').textContent=`Compás ${bar} / ${draft.bars}`;
    $('editor-prev').disabled=bar<=start;$('editor-next').disabled=bar>=start+count-1;
    $('undo-pattern').disabled=!history.length;
    $('pattern-scope').disabled=matches.length===1;
    $('repeat-summary').textContent=`${matches.length} ${matches.length===1?'aparición':'apariciones'} con el mismo ritmo y piezas`;
    $('pattern-matches').hidden=$('pattern-scope').value!=='selected';
    const a=(bar-1)*barTicks(draft),b=a+barTicks(draft),moments=new Set();
    for(let i=0;i<draft.beatsPerBar*4;i++)moments.add(a+i*draft.ppqn/4);
    for(const n of draft.notes)if(n.tick>=a&&n.tick<b&&INSTRUMENTS.some(i=>i.id===notePad(draft,n)))moments.add(n.tick);
    if(tick<a||tick>=b)tick=a;
    $('moment-picker').replaceChildren();
    [...moments].sort((a,b)=>a-b).forEach(t=>{
      const beat=(t-a)/draft.ppqn,whole=Math.floor(beat)+1,part=beat%1,mark=Math.abs(part)<1e-6?'':Math.abs(part-.25)<1e-6?' e':Math.abs(part-.5)<1e-6?' &':Math.abs(part-.75)<1e-6?' a':` +${part.toFixed(2)}`;
      const hits=draft.notes.filter(n=>Math.abs(n.tick-t)<1e-6&&notePad(draft,n));
      const btn=button(`${whole}${mark}${hits.length?' ●':''}`,()=>{tick=t;render();},'moment-button');btn.dataset.tick=t;btn.setAttribute('aria-pressed',String(t===tick));btn.setAttribute('aria-label',`Momento ${whole}${mark}, ${hits.length} golpes`);$('moment-picker').append(btn);
    });
    $('moment-label').textContent=`Golpes juntos · pulso ${((tick-a)/draft.ppqn+1).toFixed(2).replace('.00','')}`;
    const plan=planSticking(compileExercise(draft),getLead());
    renderGrid($('sequencer'),draft,{bar,division:Number($('grid-division').value),tool:gridTool,plan,onEdit:editGrid});
    for(const b of $('grid-tools').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.tool===gridTool));
    $('moment-instruments').replaceChildren();
    for(const inst of INSTRUMENTS){
      const note=draft.notes.find(n=>Math.abs(n.tick-tick)<1e-6&&notePad(draft,n)===inst.id),row=document.createElement('div');row.className='moment-row';row.style.setProperty('--pad-color',inst.color);
      const toggle=button(inst.label,()=>{checkpoint();draft=setMoment(draft,tick,inst.id,!note);render();},'piece-toggle');toggle.dataset.pad=inst.id;toggle.setAttribute('aria-pressed',String(!!note));
      const hand=document.createElement('select');hand.setAttribute('aria-label',`Mano para ${inst.label}`);hand.dataset.handPad=inst.id;
      const opts=inst.id==='kick'?[['foot','Pie']]:[['auto','Automática'],['left','Izquierda'],['right','Derecha']];
      for(const [value,name]of opts){const o=document.createElement('option');o.value=value;o.textContent=name;hand.append(o);}
      hand.value=note?.hand|| (inst.id==='kick'?'foot':'auto');hand.disabled=!note||inst.id==='kick';
      hand.addEventListener('change',()=>{checkpoint();draft=setMoment(draft,tick,inst.id,true,hand.value);render();});
      const suggestion=document.createElement('small'),chosen=plan.events.find(e=>e.tick===tick&&e.instrument===inst.id)?.limb;suggestion.textContent=note?({left:'I',right:'D',foot:'Pie'}[chosen]||'Revisar'):'';
      row.append(toggle,hand,suggestion);$('moment-instruments').append(row);
    }
    const [low,high]=range();const conflicts=planSticking(compileExercise(draft).filter(e=>e.tick>=low&&e.tick<high),getLead()).conflicts;
    $('hand-conflict').hidden=!conflicts;$('hand-conflict').textContent=conflicts?'Hay golpes simultáneos asignados a la misma mano, o más de dos piezas de mano. Revisa las asignaciones.':'';
  }
  function open(ex){
    if(!active)return;
    if(ex.beatsPerBar>16){notify('Divide este ejercicio en compases de hasta 16 pulsos para editarlo.');return;}
    prepareEditor();stopPreview();original=cloneExercise(ex);draft=cloneExercise(ex);history=[];dirty=false;count=1;start=1;bar=1;tick=0;
    $('source-start').replaceChildren();for(let i=1;i<=ex.bars;i++){const o=document.createElement('option');o.value=i;o.textContent=`Compás ${i}`;$('source-start').append(o);}
    $('pattern-scope').value='this';$('pattern-tolerance').value='0';$('editor-settings').open=false;gridTool='toggle';message('Elige un bloque. Pinta golpes o manos en la cuadrícula y aplica los cambios a sus repeticiones.');rebuild();$('pattern-dialog').showModal();
  }
  $('open-pattern').addEventListener('click',()=>getCurrent()&&open(getCurrent()));
  $('create-pattern').addEventListener('click',()=>{if(active)$('create-dialog').showModal();});
  $('create-submit').addEventListener('click',()=>{
    const title=$('create-name').value.trim()||'Mi patrón';const ex=blankExercise({title,bars:$('create-bars').value,bpm:$('create-bpm').value});$('create-dialog').close();open(ex);
  });
  $('source-start').addEventListener('change',()=>{stopPreview();start=Number($('source-start').value);bar=start;count=fitCount(count);rebuild();});
  $('pattern-length').addEventListener('change',()=>{stopPreview();count=fitCount(Number($('pattern-length').value));bar=start;rebuild();});
  $('pattern-tolerance').addEventListener('change',()=>rebuild());
  $('editor-loop').addEventListener('change',()=>stopPreview());
  $('grid-division').addEventListener('change',()=>render());
  for(const b of $('grid-tools').querySelectorAll('button'))b.addEventListener('click',()=>{gridTool=b.dataset.tool;render();});
  $('editor-prev').addEventListener('click',()=>{stopPreview();bar--;render();});$('editor-next').addEventListener('click',()=>{stopPreview();bar++;render();});
  $('pattern-name').addEventListener('change',()=>{checkpoint();draft.title=$('pattern-name').value.trim().slice(0,100)||draft.title;render();});
  $('undo-pattern').addEventListener('click',()=>{if(history.length){stopPreview();draft=history.pop();dirty=history.length>0;render();message('Último cambio deshecho.');}});
  $('reset-hands').addEventListener('click',()=>{checkpoint();const [a,b]=range();draft=resetHands(draft,a,b);render();message('Manos del patrón restauradas a automáticas.');});
  $('pattern-scope').addEventListener('change',()=>render());
  $('preview-pattern').addEventListener('click',async()=>{
    try{if($('preview-pattern').dataset.playing==='true'){stopPreview();return;}const started=await preview(draft,start,count,$('editor-loop').checked);if(!started||!$('pattern-dialog').open)return;$('preview-pattern').textContent='Detener escucha';$('preview-pattern').dataset.playing='true';animatePreview();}
    catch(e){message(e?.message||'No se pudo completar la operación.',true);}
  });
  async function savePattern(keepOpen=false){
    if(saving)return;
    try{
      saving=true;$('pattern-save').disabled=true;$('pattern-save-continue').disabled=true;stopPreview();
      const scope=$('pattern-scope').value,targets=scope==='all'?matches:scope==='selected'?[...$('pattern-matches').querySelectorAll('input:checked')].map(e=>Number(e.value)):[start];
      if(!targets.includes(start))targets.push(start);
      const edited=replacePatterns(original,draft,start,count,targets,tolerance());
      if(!compileExercise(edited).length)throw Error('Añade al menos un golpe antes de guardar.');
      await save(edited);dirty=false;history=[];
      if(keepOpen){original=cloneExercise(edited);draft=cloneExercise(edited);rebuild();message(`Guardado · ${targets.length} bloques actualizados. Puedes elegir otro bloque.`);}else $('pattern-dialog').close();
      notify(`Ejercicio guardado · ${targets.length} ${targets.length===1?'aparición':'apariciones'} actualizadas.`);
    }catch(e){message(e?.message||'No se pudo completar la operación.',true);}finally{saving=false;$('pattern-save').disabled=false;$('pattern-save-continue').disabled=false;}
  }
  $('pattern-save').addEventListener('click',()=>savePattern(false));
  $('pattern-save-continue').addEventListener('click',()=>savePattern(true));
  $('pattern-dialog').addEventListener('close',()=>{stopPreview();dirty=false;});
  $('add-audio').addEventListener('click',()=>$('audio-file').click());
  $('audio-file').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{$('add-audio').disabled=true;await attachAudio(file);refresh();}catch(e){notify(e?.message||'No se pudo completar la operación.');}finally{$('add-audio').disabled=!getCurrent();}});
  $('save-audio').addEventListener('click',async()=>{const ex=getCurrent();if(!ex?.backing)return;
    const offset=Number($('audio-offset').value),ratio=Number($('audio-ratio').value)/100;
    if(!Number.isFinite(offset)||Math.abs(offset)>120||!Number.isFinite(ratio)||ratio<.5||ratio>2){notify('Usa un inicio entre −120 y 120 s y un ajuste de tempo entre 50 y 200 %.');return;}
    try{await save({...ex,backing:{...ex.backing,offset,ratio,volume:Number($('audio-volume').value)/100,enabled:$('audio-enabled').checked}});notify('Música y sincronización guardadas.');}catch(e){notify(e?.message||'No se pudo completar la operación.');}
  });
  $('remove-audio').addEventListener('click',async()=>{try{await removeAudio();refresh();notify('Música retirada del ejercicio.');}catch(e){notify(e?.message||'No se pudo completar la operación.');}});
  return {refresh,get active(){return active;},previewEnded(){cancelAnimationFrame(previewFrame);previewFrame=null;const line=document.getElementById('editor-playhead');if(line)line.hidden=true;const b=$('preview-pattern');b.textContent='Escuchar lento';b.dataset.playing='false';},get open(){return $('pattern-dialog').open;}};
}
