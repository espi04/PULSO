import { INSTRUMENTS, parseMidi, compileExercise, barRegion, secondsToTicks, ticksToSeconds } from './midi.js';
import { loadExercises, saveExercise, deleteExercise } from './storage.js';
import { DrumAudio, Transport } from './audio.js';
import { eventsInWindow } from './timeline.js';
import { createKit } from './kit.js';
import { createFocusMode } from './focus.js';
import { PRESETS, LEGACY_PRESETS, upgradePreset, retiredDefault } from './presets.js';
import { partsFor, cleanProgress, summary, practiceAdvance, addPractice, coverageWithin } from './progress.js';
import { planSticking } from './sticking.js';
import { createScreenAwake } from './wake-lock.js';
import { createParents } from './parents.js';
const $ = id => document.getElementById(id);
const audio = new DrumAudio();
let exercises=[], current=null, events=[], visualEvents=[], pending=null, editingId=null, busy=false, frameId=null, reloadPending=false;
let parentEditor;
let decodedAudio={stored:null,buffer:null};
let enabled=new Set(INSTRUMENTS.map(x=>x.id));
let preferences={speed:100,lookahead:1.5,volume:65,cueBefore:.6,cueStrength:80,visualOffset:0,countIn:true,loop:true,autoFocus:true,showSticks:true,lead:'right',kitLayout:'photo',mirrorKit:false,quiet:matchMedia('(prefers-reduced-motion: reduce)').matches};
try {const saved=JSON.parse(localStorage.getItem('pulso-preferences')||'null'); if(saved){
  for(const [key,min,max] of [['speed',25,150],['lookahead',.5,3],['volume',0,100],['visualOffset',-300,300],['cueBefore',.15,1.5],['cueStrength',20,100]]) if(Number.isFinite(saved[key])) preferences[key]=Math.max(min,Math.min(max,saved[key]));
  for(const key of ['countIn','loop','quiet','autoFocus','showSticks','mirrorKit']) if(typeof saved[key]==='boolean') preferences[key]=saved[key];
  if(['left','right'].includes(saved.lead))preferences.lead=saved.lead;
  if(['photo','learning'].includes(saved.kitLayout))preferences.kitLayout=saved.kitLayout;
}}catch{/* Defaults if storage is unavailable. */}
const persistPreferences=()=>{try{localStorage.setItem('pulso-preferences',JSON.stringify(preferences));}catch{/* Practice still works without preferences. */}};
let toastTimer;
function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,5000);}
const focusMode=createFocusMode(document.querySelector('.practice'),{onExit:()=>stop(),returnTo:$('play-button')});
const screenAwake=createScreenAwake({onStatus:state=>{
  const messages={active:'Pantalla encendida durante la práctica',idle:'',unsupported:'Si la pantalla se apaga, amplía el tiempo de bloqueo en los ajustes del teléfono.',unavailable:'No se pudo mantener la pantalla encendida. Revisa el ahorro de batería.',released:'El sistema ha liberado la pantalla. Revisa el ahorro de batería.'};
  $('wake-status').textContent=messages[state]||'';$('wake-status').hidden=!messages[state];
}});
const progressCache=new Map();let practiceSession=null,lastPracticeClock=null,lastPracticeSave=0,progressWarning=false;
const progressKey=id=>'pulso-practice-v1:'+id;
const exerciseDuration=ex=>ticksToSeconds(ex,ex.totalTicks);
function readProgress(ex){try{return cleanProgress(JSON.parse(localStorage.getItem(progressKey(ex.id))||'{}'),exerciseDuration(ex));}catch{return cleanProgress({},exerciseDuration(ex));}}
function progressFor(ex){if(!progressCache.has(ex.id))progressCache.set(ex.id,{saved:readProgress(ex),pending:cleanProgress()});const p=progressCache.get(ex.id);return addPractice(p.saved,p.pending,exerciseDuration(ex));}
function flushPractice(){
  if(!current)return;const p=progressCache.get(current.id);if(!p||!p.pending.seconds)return;
  const merged=addPractice(readProgress(current),p.pending,exerciseDuration(current));
  try{localStorage.setItem(progressKey(current.id),JSON.stringify(merged));p.saved=merged;p.pending=cleanProgress();}catch{if(!progressWarning){progressWarning=true;toast('No se pudo guardar el progreso. Revisa el almacenamiento del navegador.');}}
  renderLearning();renderLibrary();
}
const transport=new Transport(audio,()=>{flushPractice();updatePlayButton();renderFrame();},(now,session)=>{
  if(!current||document.hidden)return;
  if(practiceSession!==session){practiceSession=session;lastPracticeClock=session.anchor;lastPracticeSave=now;}
  const delta=practiceAdvance(session,now,lastPracticeClock);lastPracticeClock=now;
  if(!delta.seconds)return;
  progressFor(current);const p=progressCache.get(current.id);p.pending=addPractice(p.pending,delta,exerciseDuration(current));
  if(now-lastPracticeSave>=5){lastPracticeSave=now;flushPractice();}
});
const kit=createKit($('drum-kit'),async id=>{try{await audio.unlock();audio.hit(id,audio.context.currentTime+.005);kit.flash(id);if(!frameId)renderFrame();}catch(e){toast(e?.message||'No se pudo iniciar el audio. Vuelve a pulsar Reproducir.');}});
function applyUpdateWhenIdle(){if(reloadPending&&!transport.session&&!previewTransport.session&&!busy&&!focusMode.active&&!parentEditor?.active&&!document.querySelector('dialog[open]'))location.reload();}
function stop(){flushPractice();stopPreview();transport.stop();kit.resetSticks(visualEvents);updatePlayButton();renderFrame();applyUpdateWhenIdle();}
function pause(message){flushPractice();stopPreview();transport.pause();updatePlayButton();renderFrame();if(message)toast(message);applyUpdateWhenIdle();}
function updatePlayButton(){const playing=!!transport.session;screenAwake.setPlaying(playing);$('focus-play').textContent=playing?'Pausar':'Reproducir';$('focus-play').disabled=busy;$('play-label').textContent=playing?'Pausar':'Reproducir';$('play-symbol').textContent=playing?'Ⅱ':'▶';$('play-button').setAttribute('aria-label',playing?'Pausar ejercicio':'Reproducir ejercicio');}
function metadata(ex){const bpm=Math.round(60e6/ex.tempoMap[0].us);return `${ex.bars} ${ex.bars===1?'compás':'compases'} · ${ex.signature.numerator}/${ex.signature.denominator} · ${bpm} BPM${ex.tempoMap.length>1?' variable':''}`;}
function renderLibrary(){
  $('exercise-list').replaceChildren();$('exercise-count').textContent=String(exercises.length).padStart(2,'0');
  exercises.forEach((ex,index)=>{
    const btn=document.createElement('button');btn.className='exercise-card';btn.setAttribute('aria-pressed',String(ex.id===current?.id));
    const preset=ex.bundled?PRESETS.find(p=>p.id===ex.id):null;
    if(preset){btn.style.setProperty('--card-accent',preset.accent);btn.dataset.persona=preset.persona;}
    const number=document.createElement('span');number.className='exercise-number';number.textContent=String(index+1).padStart(2,'0');
    const copy=document.createElement('span'),title=document.createElement('strong'),meta=document.createElement('small');
    title.textContent=ex.title;meta.textContent=(preset?preset.persona.toUpperCase()+' · ':'')+metadata(ex);copy.append(title,meta);
    const earned=summary(progressFor(ex),exerciseDuration(ex)),mini=document.createElement('span');mini.className='card-learning';mini.textContent=`${earned.percent} % recorrido · ${earned.xp} XP`;copy.append(mini);
    const arrow=document.createElement('span');arrow.className='exercise-arrow';arrow.textContent='↗';arrow.setAttribute('aria-hidden','true');
    btn.append(number,copy,arrow);btn.addEventListener('click',()=>select(ex));$('exercise-list').append(btn);
  });
}
function select(ex){
  stop();current=ex;events=compileExercise(ex);
  const preset=ex.bundled?PRESETS.find(p=>p.id===ex.id):null;
  document.documentElement.style.setProperty('--accent',preset?.accent||'#b59aff');
  $('focus-title').textContent=ex.title;
  enabled=new Set(events.map(e=>e.instrument));
  $('exercise-title').textContent=ex.title;$('exercise-detail').textContent=metadata(ex);
  $('exercise-kind').textContent=preset?.audio?`CANCIÓN INCLUIDA · ${preset.artist}`:ex.bundled?'EJERCICIO INCLUIDO · ORIGINAL PULSO':ex.created?'TU EJERCICIO · CREADO EN PULSO':'TU EJERCICIO · MIDI IMPORTADO';
  for(const id of ['play-button','restart-button','edit-button'])$(id).disabled=false;
  for(const id of ['from-bar','to-bar']){
    $(id).replaceChildren();for(let i=1;i<=ex.bars;i++){const o=document.createElement('option');o.value=i;o.textContent=i;$(id).append(o);}
  }
  $('from-bar').value=1;$('to-bar').value=ex.bars;
  renderLibrary();renderToggles();updateSettings();parentEditor?.refresh();renderLearning();renderFrame();
}
function renderLearning(){
  if(!current)return;
  const value=progressFor(current),earned=summary(value,exerciseDuration(current));
  $('learning-level').textContent=earned.level;$('mastery-percent').textContent=`${earned.percent} %`;
  $('mastery-track').setAttribute('aria-valuenow',earned.percent);$('mastery-fill').style.width=`${earned.percent}%`;
  $('learning-stats').textContent=`${earned.xp} XP · ${Math.floor(earned.seconds/60)} min en práctica · ${earned.percent===100?'Recorrido completo':'Paso a paso'}`;
  $('song-parts').replaceChildren();
  for(const part of partsFor(current)){
    const r=barRegion(current,part.from,part.to),percent=Math.min(100,Math.floor(100*coverageWithin(value,r.start,r.end)/(r.end-r.start)+1e-6));
    const b=document.createElement('button');b.type='button';b.className='song-part';b.textContent=`${part.index+1} · ${percent}%`;b.title=`Compases ${part.from}–${part.to}`;b.setAttribute('aria-label',`Fragmento ${part.index+1}, compases ${part.from} a ${part.to}, ${percent} por ciento recorrido`);b.dataset.complete=percent===100;b.setAttribute('aria-pressed',String(Number($('from-bar').value)===part.from&&Number($('to-bar').value)===part.to));
    b.addEventListener('click',()=>{stop();$('from-bar').value=part.from;$('to-bar').value=part.to;renderLearning();renderFrame();});$('song-parts').append(b);
  }
}
$('whole-song').addEventListener('click',()=>{if(!current)return;stop();$('from-bar').value=1;$('to-bar').value=current.bars;renderLearning();renderFrame();});
function updateSticking(){
  const plan=planSticking(events.filter(e=>enabled.has(e.instrument)),preferences.lead);visualEvents=plan.events;kit.resetSticks(visualEvents);
  $('sticking-note').hidden=!plan.conflicts;
  $('sticking-note').textContent=plan.conflicts?'Hay golpes simultáneos con la misma mano, o más de dos piezas de mano. Revisa las manos en Modo padres o silencia un instrumento.':'';
}
function renderToggles(){
  updateSticking();
  const used=new Set(events.map(e=>e.instrument));$('instrument-toggles').replaceChildren();
  for(const instrument of INSTRUMENTS.filter(x=>used.has(x.id))){
    const btn=document.createElement('button');btn.className='instrument-chip';btn.style.setProperty('--pad-color',instrument.color);
    btn.setAttribute('aria-pressed',String(enabled.has(instrument.id)));btn.dataset.instrument=instrument.id;
    const dot=document.createElement('i');dot.setAttribute('aria-hidden','true');btn.append(dot,document.createTextNode(instrument.label));
    btn.addEventListener('click',()=>{if(enabled.has(instrument.id))enabled.delete(instrument.id);else enabled.add(instrument.id);
      if(transport.session)pause('Instrumentos actualizados. Pulsa Reproducir para continuar.');
      renderToggles();renderFrame();});$('instrument-toggles').append(btn);
  }
}
function region(){return barRegion(current,Number($('from-bar').value),Number($('to-bar').value));}
function updateSettings(){
  $('cue-before').value=preferences.cueBefore;$('cue-before-value').textContent=preferences.cueBefore.toFixed(2).replace('.',',')+' s';
  $('cue-strength').value=preferences.cueStrength;$('cue-strength-value').textContent=preferences.cueStrength+' %';
  $('kit-layout').value=preferences.kitLayout;$('mirror-kit').checked=preferences.mirrorKit;kit.setLayout(preferences.kitLayout,preferences.mirrorKit);
  $('speed').value=preferences.speed;$('speed-value').textContent=`${preferences.speed}%`;
  $('lookahead').value=preferences.lookahead;$('lookahead-value').textContent=`${preferences.lookahead.toFixed(1).replace('.',',')} s`;
  $('volume').value=preferences.volume;audio.setVolume(preferences.volume/100);
  $('visual-offset').value=preferences.visualOffset;$('visual-offset-value').textContent=`${preferences.visualOffset>0?'+':''}${preferences.visualOffset} ms`;
  $('show-sticks').checked=preferences.showSticks;$('lead-hand').value=preferences.lead;
  $('stick-legend').hidden=!preferences.showSticks;
  $('auto-focus').checked=preferences.autoFocus;$('count-in').checked=preferences.countIn;$('loop').checked=preferences.loop;$('quiet-motion').checked=preferences.quiet;
  if(current){const bpm=Math.round(60e6/current.tempoMap[0].us*preferences.speed/100);$('tempo-value').textContent=`${bpm} BPM${current.tempoMap.length>1?' variable':''}`;}
}
function timeLabel(seconds){seconds=Math.max(0,Math.floor(seconds));return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;}
function renderFrame(){
  if(frameId)cancelAnimationFrame(frameId);frameId=null;
  const state=transport.state;
  let hits=[],now=audio.context?.currentTime||0;
  const visualNow=now+preferences.visualOffset/1000;
  if(transport.session) hits=eventsInWindow(visualEvents,transport.session,visualNow-.7,visualNow+Math.max(preferences.lookahead,preferences.cueBefore)).filter(e=>enabled.has(e.instrument));
  kit.setPortrait(focusMode.active&&innerWidth<600&&innerHeight>innerWidth);
  kit.render(hits,visualNow,preferences.lookahead,enabled,preferences.quiet,preferences.showSticks,{before:preferences.cueBefore,strength:preferences.cueStrength/100});
  $('countdown').hidden=!state?.counting;
  if(state?.counting){const beat=transport.countClicks.filter(c=>c.at<=now).at(-1);$('count-number').textContent=String(beat?.number??4);}
  if(current){
    const r=region(),pos=state?.position??r.start+transport.offset;
    const bar=Math.min(current.bars,Math.floor((secondsToTicks(current,pos)+1e-6)/(current.ppqn*current.beatsPerBar))+1);
    $('bar-position').textContent=`Compás ${bar} / ${current.bars}`;
    const progress=Math.min(100,Math.max(0,(pos-r.start)/(r.end-r.start)*100));
    $('progress-fill').style.width=`${progress}%`;document.querySelector('.progress-track').setAttribute('aria-valuenow',String(Math.round(progress)));
    $('elapsed').textContent=`${timeLabel((pos-r.start)/(preferences.speed/100))} / ${timeLabel((r.end-r.start)/(preferences.speed/100))}`;
    $('playback-status').textContent=state?(state.counting?'Cuenta de entrada':'Sigue tu ritmo'):transport.offset?'En pausa':'Listo para empezar';
  }
  // Idle animation ends once a manual pad preview has faded.
  if(transport.session || manualActiveUntil>performance.now())frameId=requestAnimationFrame(renderFrame);
}
let manualActiveUntil=0;
$('drum-kit').addEventListener('click',()=>{manualActiveUntil=performance.now()+400;renderFrame();});
$('drum-kit').addEventListener('keydown',()=>{manualActiveUntil=performance.now()+400;renderFrame();});
$('play-button').addEventListener('click',async()=>{
  if(busy||!current)return;
  if(transport.session){pause();return;}
  if(!enabled.size){toast('Activa al menos un instrumento para practicar.');return;}
  busy=true;$('play-button').disabled=true;
  try{
    const attempt=transport.revision;
    const preparing=prepareBacking(current);
    if(preferences.autoFocus)focusMode.enter();
    await preparing;
    if(transport.revision!==attempt)return;
    const r=region();const tick=secondsToTicks(current,r.start+transport.offset);
    const tempo=[...current.tempoMap].reverse().find(t=>t.tick<=tick)||current.tempoMap[0];
    const starting=transport.play({events,...r,rate:preferences.speed/100,loop:preferences.loop,countIn:preferences.countIn,
      beatSeconds:tempo.us/1e6*4/current.signature.denominator,enabled});
    await starting;
    audio.context.onstatechange=()=>{if(audio.context.state!=='running'&&transport.session)pause('Audio interrumpido. Pulsa Reproducir para continuar.');};
    updatePlayButton();renderFrame();
  }catch(e){focusMode.exit();toast(e?.message||'No se pudo iniciar el audio. Vuelve a pulsar Reproducir.');}finally{busy=false;$('play-button').disabled=false;updatePlayButton();applyUpdateWhenIdle();}
});
$('restart-button').addEventListener('click',stop);
$('focus-play').addEventListener('click',()=>$('play-button').click());
$('focus-restart').addEventListener('click',stop);
$('exit-focus').addEventListener('click',()=>focusMode.exit());
for(const [id,key] of [['cue-before','cueBefore'],['cue-strength','cueStrength'],['speed','speed'],['lookahead','lookahead'],['volume','volume'],['visual-offset','visualOffset']]){
  $(id).addEventListener('input',()=>{if(key==='speed'&&transport.session)pause('Velocidad actualizada. Pulsa Reproducir para continuar.');preferences[key]=Number($(id).value);updateSettings();persistPreferences();renderFrame();});
}
for(const [id,key] of [['mirror-kit','mirrorKit'],['show-sticks','showSticks'],['auto-focus','autoFocus'],['loop','loop'],['count-in','countIn'],['quiet-motion','quiet']]){
  $(id).addEventListener('change',()=>{if(key==='loop'&&transport.session)pause();preferences[key]=$(id).checked;persistPreferences();updateSettings();renderFrame();});
}
$('lead-hand').addEventListener('change',()=>{if(transport.session)pause();preferences.lead=$('lead-hand').value;updateSticking();persistPreferences();renderFrame();});
$('kit-layout').addEventListener('change',()=>{preferences.kitLayout=$('kit-layout').value;updateSettings();persistPreferences();renderFrame();});
for(const id of ['from-bar','to-bar'])$(id).addEventListener('change',()=>{
  stop();if(Number($('from-bar').value)>Number($('to-bar').value)){if(id==='from-bar')$('to-bar').value=$('from-bar').value;else $('from-bar').value=$('to-bar').value;}renderLearning();renderFrame();
});
$('help-button').addEventListener('click',()=>$('help-dialog').showModal());
$('import-button').addEventListener('click',()=>$('midi-file').click());
$('midi-file').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  pause();
  try{
    if(file.size>5*1024*1024)throw Error('Elige un MIDI de hasta 5 MB.');
    if(!file.size)throw Error('El archivo está vacío. Vuelve a descargarlo.');
    const buffer=await file.arrayBuffer(),bytes=new Uint8Array(buffer);
    const prefix=new TextDecoder().decode(bytes.subarray(0,256)).trimStart();
    if(bytes[0]===0x50&&bytes[1]===0x4b)throw Error('Este archivo es un ZIP. Descomprímelo y selecciona el archivo .mid o .midi que contiene.');
    if(prefix.startsWith('%PDF'))throw Error('Este archivo es un PDF de partitura. Necesitas descargar el archivo MIDI (.mid o .midi).');
    if(/^(?:<!doctype\s+html|<html|<head|<body)/i.test(prefix))throw Error('Has seleccionado una página web. Descarga el archivo MIDI desde la página de origen.');
    const parsed=parseMidi(buffer,file.name);openMapping(parsed,null);
  }
  catch(err){toast(err.message);}
});
function openMapping(ex,id){
  pause();pending=structuredClone(ex);editingId=id;
  $('import-name').value=ex.title;$('import-info').textContent=metadata(ex);
  $('import-warning').hidden=ex.hasChannel10;
  $('import-warning').textContent='No hay notas en el canal 10 de percusión. Se muestran todos los canales: comprueba que este archivo sea un ejercicio de batería.';
  $('import-error').hidden=true;$('mapping-list').replaceChildren();
  const counts=new Map();for(const n of ex.notes)counts.set(n.note,(counts.get(n.note)||0)+1);
  for(const [note,count] of [...counts].sort((a,b)=>a[0]-b[0])){
    const row=document.createElement('div');row.className='mapping-row';const label=document.createElement('label');label.htmlFor=`map-${note}`;label.textContent=`Nota ${note}`;
    const total=document.createElement('small');total.textContent=`${count} ${count===1?'golpe':'golpes'}`;label.append(total);
    const select=document.createElement('select');select.id=`map-${note}`;select.dataset.note=note;
    for(const instrument of [{id:'',label:'Omitir'},...INSTRUMENTS]){const opt=document.createElement('option');opt.value=instrument.id;opt.textContent=instrument.label;select.append(opt);}
    select.value=ex.mapping[note]||'';row.append(label,select);$('mapping-list').append(row);
  }
  $('delete-button').hidden=!id||ex.bundled;$('import-dialog').showModal();
}
$('edit-button').addEventListener('click',()=>current&&openMapping(current,current.id));
$('save-import').addEventListener('click',async()=>{
  if(!pending)return;
  $('save-import').disabled=true;
  try{
    const mapping={};for(const select of $('mapping-list').querySelectorAll('select'))mapping[select.dataset.note]=select.value||null;
    const ex={...pending,id:editingId||crypto.randomUUID(),title:$('import-name').value.trim().slice(0,100)||pending.title,mapping};
    if(!compileExercise(ex).length)throw Error('Asigna al menos una nota a un instrumento antes de guardar.');
    await saveExercise(ex);
    const index=exercises.findIndex(e=>e.id===ex.id);if(index>=0)exercises[index]=ex;else exercises.push(ex);
    $('import-dialog').close();select(ex);toast('Ejercicio guardado en este dispositivo.');
  }catch(e){$('import-error').textContent=e.name==='QuotaExceededError'?'No hay espacio disponible. Libera espacio y vuelve a importar.':e.message;$('import-error').hidden=false;}
  finally{$('save-import').disabled=false;}
});
$('delete-button').addEventListener('click',async()=>{
  if(!editingId||pending?.bundled)return;
  if(!confirm('¿Eliminar este ejercicio del dispositivo? El archivo MIDI original no se modifica.'))return;
  try{await deleteExercise(editingId);exercises=exercises.filter(e=>e.id!==editingId);$('import-dialog').close();select(exercises[0]);toast('Ejercicio eliminado.');}catch{toast('No se pudo eliminar el ejercicio.');}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(transport.session||previewTransport.session||busy))pause('Práctica pausada al salir de la app.');});
window.addEventListener('resize',()=>renderFrame());
window.addEventListener('pagehide',()=>pause());
async function registerOffline(){
  if(!('serviceWorker'in navigator)){ $('offline-status').textContent='Navegador sin modo offline';return; }
  try{
    let hadController=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      if(!hadController){hadController=true;return;}
      reloadPending=true;applyUpdateWhenIdle();
    });
    await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;
    $('offline-status').textContent='Disponible sin conexión';
  }catch{$('offline-status').textContent='Modo online';}
}
async function init(){
  updateSettings();
  try{exercises=await loadExercises();}catch{toast('No se pudo acceder al almacenamiento. Puedes probar los ejercicios incluidos, pero no guardar importaciones.');}
  exercises=exercises.map(upgradePreset);
  for(const p of LEGACY_PRESETS){
    const old=exercises.find(e=>e.id===p.id);if(!old)continue;
    try{const response=await fetch(`./exercises/${p.file}`);if(response.ok&&retiredDefault(old,parseMidi(await response.arrayBuffer(),p.title)))exercises=exercises.filter(e=>e!==old);}catch{/* Keep personal data if comparison is unavailable. */}
  }
  for(const preset of PRESETS){const {id,title,file}=preset;if(exercises.some(e=>e.id===id))continue;
    try{const response=await fetch(`./${preset.audio?'songs':'exercises'}/${file}`);if(!response.ok)throw Error('No se pudo cargar el ejercicio');const ex={...parseMidi(await response.arrayBuffer(),title),id,bundled:true,...(preset.audio?{backing:{url:`./songs/${preset.audio}`,name:preset.audio,offset:0,ratio:1,volume:.6,enabled:true}}:{})};exercises.push(ex);}
    catch{toast('Falta un ejercicio incluido. Recarga cuando tengas conexión.');}
  }
  exercises.sort((a,b)=>Number(!!b.bundled)-Number(!!a.bundled));
  if(exercises.length)select(exercises[0]);else{$('exercise-title').textContent='Importa tu primer ejercicio';$('exercise-detail').textContent='Elige un archivo MIDI de batería para empezar.';}
  registerOffline();
}
const previewTransport=new Transport(audio,()=>stopPreview());
function stopPreview(){previewTransport.stop();parentEditor?.previewEnded();screenAwake.setPlaying(!!transport.session);}
async function prepareBacking(ex){
  await audio.unlock();
  const back=ex?.backing;
  if(!(back?.bytes||back?.blob||back?.url)||back.enabled===false){audio.backing.set(null);decodedAudio={stored:null,buffer:null};return;}
  const stored=back.bytes||back.blob||back.url;
  let buffer=decodedAudio.stored===stored?decodedAudio.buffer:null;
  if(!buffer){try{let bytes=stored;if(typeof stored==='string'){const response=await fetch(stored);if(!response.ok)throw Error('Audio no disponible');bytes=await response.arrayBuffer();}buffer=await audio.context.decodeAudioData(bytes instanceof Blob?await bytes.arrayBuffer():bytes.slice(0));}catch{throw Error('No se pudo cargar el audio. Vuelve a intentarlo con conexión o elige otro archivo.');}decodedAudio={stored,buffer};}
  audio.backing.set(buffer,back);
}
async function savePrepared(ex){
  pause();await saveExercise(ex);const index=exercises.findIndex(e=>e.id===ex.id);if(index>=0)exercises[index]=ex;else exercises.push(ex);select(ex);
}
parentEditor=createParents({getCurrent:()=>current,getLead:()=>preferences.lead,getPreviewState:()=>previewTransport.state,notify:toast,save:savePrepared,stopPreview,prepareEditor:()=>pause(),onModeChange:value=>{if(!value)applyUpdateWhenIdle();},
  async preview(ex,start,count,loop=false){
    pause();const attempt=previewTransport.revision;await prepareBacking(ex);if(document.hidden||previewTransport.revision!==attempt)return false;
    const started=await previewTransport.play({events:compileExercise(ex),...barRegion(ex,start,start+count-1),rate:.5,loop,countIn:false,beatSeconds:ex.tempoMap[0].us/1e6,enabled:INSTRUMENTS.map(i=>i.id)});screenAwake.setPlaying(!!started);return started;
  },
  async attachAudio(file){
    if(!current)return;pause();const id=current.id;
    if(!file.size||file.size>25*1024*1024)throw Error('Elige un audio de hasta 25 MB.');
    audio.prepare();const bytes=await file.arrayBuffer();let buffer;try{buffer=await audio.context.decodeAudioData(bytes.slice(0));}catch{throw Error('Este archivo no se reconoce como audio. Prueba con MP3 o WAV.');}
    if(!Number.isFinite(buffer.duration)||buffer.duration>600)throw Error('Elige un audio de hasta 10 minutos.');
    if(current?.id!==id)throw Error('El ejercicio ha cambiado. Selecciona de nuevo el audio.');
    decodedAudio={stored:bytes,buffer};
    await savePrepared({...current,backing:{bytes,name:file.name,offset:0,ratio:1,volume:.6,enabled:true}});toast('Música guardada. Comprueba el inicio y ajusta la sincronización.');
  },
  async removeAudio(){if(!current)return;const ex={...current};delete ex.backing;audio.backing.set(null);decodedAudio={stored:null,buffer:null};await savePrepared(ex);},
});
init();
