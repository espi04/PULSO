import test from'node:test';
import assert from'node:assert/strict';
import{Transport}from'../src/audio.js';
function fakeAudio(){return{context:{currentTime:0,state:'running'},calls:[],async unlock(){},hit(...args){this.calls.push(args);},cancel(){this.cancelled=true;}};}
const options={events:[{id:0,seconds:0,instrument:'kick',velocity:100,note:36},{id:1,seconds:0,instrument:'hihat',velocity:75,note:42},{id:2,seconds:.5,instrument:'snare',velocity:100,note:38}],start:0,end:2,rate:1,loop:true,countIn:false,beatSeconds:.5,enabled:['kick','hihat','snare']};
test('audio scheduler preserves simultaneous events and does not reschedule a window',async()=>{
 const audio=fakeAudio(),t=new Transport(audio);
 try{await t.play(options);assert.equal(audio.calls.length,2);assert.equal(audio.calls[0][1],audio.calls[1][1]);t.tick();assert.equal(audio.calls.length,2);
 audio.context.currentTime=.5;t.tick();assert.equal(audio.calls.length,3);assert.equal(audio.calls[2][0],'snare');}finally{t.stop();}
});
test('muted instruments are not scheduled and pause cancels queued audio',async()=>{
 const audio=fakeAudio(),t=new Transport(audio);
 await t.play({...options,enabled:['kick']});assert.equal(audio.calls.length,1);t.pause();assert.equal(audio.cancelled,true);assert.equal(t.session,null);assert.equal(t.timer,null);
});
test('one-shot stops scheduling after the end and calls completion once',async()=>{
 const audio=fakeAudio();let finished=0;const t=new Transport(audio,()=>finished++);
 await t.play({...options,loop:false});audio.context.currentTime=2.1;t.tick();t.tick();assert.equal(finished,1);assert.equal(t.timer,null);
});
test('stop while the browser is unlocking audio prevents delayed playback',async()=>{
 const audio=fakeAudio();let resolve;audio.unlock=()=>new Promise(r=>resolve=r);const t=new Transport(audio);
 const starting=t.play(options);t.stop();resolve();assert.equal(await starting,false);assert.equal(t.session,null);assert.equal(t.timer,null);assert.equal(audio.calls.length,0);
});
