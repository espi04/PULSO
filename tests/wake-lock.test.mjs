import test from 'node:test';
import assert from 'node:assert/strict';
import { createScreenAwake } from '../src/wake-lock.js';
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(request){
  const doc=new EventTarget();doc.visibilityState='visible';const locks=[],states=[];
  const nav={wakeLock:{request:request|| (async type=>{assert.equal(type,'screen');const lock=new EventTarget();lock.released=false;lock.release=async()=>{lock.released=true;lock.dispatchEvent(new Event('release'));};locks.push(lock);return lock;})}};
  const controller=createScreenAwake({nav,doc,onStatus:s=>states.push(s)});
  return {controller,doc,locks,states,nav};
}
test('one screen lock is held while playing and released on pause',async()=>{
 const {controller,locks,states}=fixture();controller.setPlaying(true);controller.setPlaying(true);await flush();assert.equal(locks.length,1);assert.equal(states.at(-1),'active');controller.setPlaying(false);await flush();assert.equal(locks[0].released,true);assert.equal(states.at(-1),'idle');controller.dispose();
});
test('late permission completion cannot keep a paused practice awake',async()=>{
 let finish;const lock={release:async()=>{lock.released=true;}};
 const {controller}=fixture(()=>new Promise(r=>finish=r));controller.setPlaying(true);controller.setPlaying(false);finish(lock);await flush();assert.equal(lock.released,true);controller.dispose();
});
test('rapid pause/resume releases stale request and acquires the current one',async()=>{
 let finish,calls=0;const first={release:async()=>{first.released=true;}},second=new EventTarget();second.release=async()=>{};
 const {controller}=fixture(()=>++calls===1?new Promise(r=>finish=r):Promise.resolve(second));controller.setPlaying(true);controller.setPlaying(false);controller.setPlaying(true);finish(first);await flush();assert.equal(first.released,true);assert.equal(calls,2);controller.dispose();
});
test('hidden documents release their lock, visible active practice reacquires',async()=>{
 const {controller,doc,locks}=fixture();controller.setPlaying(true);await flush();doc.visibilityState='hidden';doc.dispatchEvent(new Event('visibilitychange'));await flush();assert.equal(locks[0].released,true);doc.visibilityState='visible';doc.dispatchEvent(new Event('visibilitychange'));await flush();assert.equal(locks.length,2);controller.dispose();
});
test('unsupported and rejected wake locks never prevent playback',async()=>{
 const doc=new EventTarget();doc.visibilityState='visible';let status;
 const unsupported=createScreenAwake({nav:{},doc,onStatus:s=>status=s});unsupported.setPlaying(true);await flush();assert.equal(status,'unsupported');unsupported.dispose();
 const {controller,states}=fixture(async()=>{throw Error('battery policy');});controller.setPlaying(true);await flush();assert.equal(states.at(-1),'unavailable');controller.dispose();
});
test('OS release is reported without an automatic retry loop',async()=>{
 const {controller,locks,states}=fixture();controller.setPlaying(true);await flush();await locks[0].release();await flush();assert.equal(states.at(-1),'released');assert.equal(locks.length,1);controller.dispose();
});
