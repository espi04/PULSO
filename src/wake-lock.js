/** Keep only an active, visible practice session awake. All failures are optional. */
export function createScreenAwake({nav=globalThis.navigator,doc=globalThis.document,onStatus=()=>{}}={}) {
  let wanted=false,held=null,pending=null,generation=0;
  const report=state=>onStatus(state);
  const release=async lock=>{try{await lock?.release();}catch{/* Already released by the OS. */}};
  async function acquire(){
    if(!wanted||doc.visibilityState!=='visible'||held||pending)return;
    if(!nav?.wakeLock?.request){report('unsupported');return;}
    const revision=generation;
    pending=(async()=>{
      try{
        const lock=await nav.wakeLock.request('screen');
        if(revision!==generation||!wanted||doc.visibilityState!=='visible'){await release(lock);return;}
        held=lock;report('active');
        lock.addEventListener('release',()=>{if(held===lock){held=null;report(wanted?'released':'idle');}},{once:true});
      }catch{report(wanted?'unavailable':'idle');}
    })();
    await pending;pending=null;
    // A rapid pause/resume may invalidate an older request while a new one is wanted.
    if(revision!==generation&&wanted)await acquire();
  }
  function setPlaying(value){
    if(wanted===value){if(value)void acquire();return;}
    wanted=value;generation++;
    if(!value){const old=held;held=null;void release(old);report('idle');}
    else void acquire();
  }
  function visibility(){
    if(doc.visibilityState==='visible'){void acquire();return;}
    generation++;const old=held;held=null;void release(old);report('idle');
  }
  doc.addEventListener('visibilitychange',visibility);
  return {setPlaying,dispose(){setPlaying(false);doc.removeEventListener('visibilitychange',visibility);}};
}
