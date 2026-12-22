import test from 'node:test';
import assert from 'node:assert/strict';
import { planSticking, stickPose, createStickMemory } from '../src/sticking.js';
const hit=(id,seconds,instrument)=>({id,seconds,instrument,velocity:90});
test('kick uses the foot and never occupies a hand',()=>{
 const p=planSticking([hit(0,0,'kick'),hit(1,0,'snare'),hit(2,0,'hihat')]);
 assert.deepEqual(p.events.map(e=>e.limb),['foot','left','right']);assert.equal(p.conflicts,0);
});
test('two simultaneous hand hits use distinct hands',()=>{
 const p=planSticking([hit(0,0,'tom1'),hit(1,0,'tom2')]);
 assert.equal(new Set(p.events.map(e=>e.limb)).size,2);
});
test('a fast single-pad roll alternates the two sticks',()=>{
 const p=planSticking([hit(0,0,'snare'),hit(1,.15,'snare'),hit(2,.3,'snare'),hit(3,.45,'snare')]);
 assert.deepEqual(p.events.map(e=>e.limb),['left','right','left','right']);
});
test('charles keeps the lead hand and left-hand preference mirrors suggestions',()=>{
 const p=planSticking([hit(0,0,'hihat'),hit(1,.15,'hihat'),hit(2,.3,'snare')],'left');
 assert.deepEqual(p.events.map(e=>e.limb),['left','left','right']);
});
test('layered notes collapse visually; impossible third hand is flagged',()=>{
 const p=planSticking([hit(0,0,'snare'),hit(1,0,'snare'),hit(2,0,'hihat'),hit(3,0,'crash'),hit(4,0,'kick')]);
 assert.equal(p.events.length,4);assert.equal(p.conflicts,1);assert.equal(p.events.filter(e=>['left','right'].includes(e.limb)).length,2);
});
test('planning never changes the audio source events',()=>{
 const source=Object.freeze([Object.freeze(hit(0,0,'snare')),Object.freeze(hit(1,.15,'snare'))]);
 planSticking(source);assert.equal(source[0].limb,undefined);assert.equal(source[0].velocity,90);
});
test('tip reaches the correct pad exactly at the scheduled beat',()=>{
 const target=id=>id==='snare'?{x:350,y:336}:{x:155,y:286};
 const events=[{at:1,limb:'left',instrument:'snare'},{at:1,limb:'right',instrument:'hihat'}];
 const a=stickPose(events,'left',1,target,{x:250,y:500});const b=stickPose(events,'right',1,target,{x:700,y:500});
 assert.equal(a.x,350);assert.equal(a.y,336);assert.equal(b.x,155);assert.equal(b.y,286);assert.equal(a.striking,true);assert.equal(b.striking,true);
});
test('a stick waits at its last pad indefinitely without returning to rest',()=>{
 const events=[{at:1,limb:'left',instrument:'snare'}],target=()=>({x:350,y:336}),rest={x:250,y:500};
 for(const now of [1.2,2,30,300])assert.deepEqual(stickPose(events,'left',now,target,rest),{x:350,y:328,instrument:'snare',striking:false});
});
test('repeated hits on the same drum use at most eight pixels of vertical movement',()=>{
 const events=[{at:1,limb:'left',instrument:'snare'},{at:2,limb:'left',instrument:'snare'}],target=()=>({x:350,y:336}),rest={x:250,y:500};
 for(let t=1;t<=2;t+=.01){const p=stickPose(events,'left',t,target,rest);assert.equal(p.x,350);assert.ok(p.y>=328-1e-8&&p.y<=336+1e-8);}
});
test('a different pad only starts a direct transfer in the last quarter-second',()=>{
 const events=[{at:1,limb:'left',instrument:'snare'},{at:10,limb:'left',instrument:'tom1'}],target=id=>id==='snare'?{x:350,y:336}:{x:400,y:140},rest={x:250,y:500};
 assert.equal(stickPose(events,'left',9,target,rest).x,350);
 const moving=stickPose(events,'left',9.9,target,rest);assert.ok(moving.x>350&&moving.x<400);assert.ok(moving.y>=132&&moving.y<=328);
 const exact=stickPose(events,'left',10,target,rest);assert.equal(exact.x,400);assert.equal(exact.y,140);
});
test('quiet mode stays at the last pad until the next beat',()=>{
 const events=[{at:1,limb:'left',instrument:'snare'},{at:2,limb:'left',instrument:'tom1'}],target=id=>id==='snare'?{x:350,y:336}:{x:400,y:140};
 assert.equal(stickPose(events,'left',1.99,target,{},true).instrument,'snare');
 assert.equal(stickPose(events,'left',2,target,{},true).instrument,'tom1');
});
test('bounded memory preserves both hands after events leave the visual window',()=>{
 const memory=createStickMemory();memory.sample([{at:1,limb:'left',instrument:'snare'},{at:1,limb:'right',instrument:'hihat'}],1);
 const remembered=memory.sample([],40);assert.equal(remembered.length,2);
 const p=stickPose(remembered,'left',40,()=>({x:350,y:336}),{x:250,y:500});assert.equal(p.instrument,'snare');assert.equal(p.x,350);
 memory.reset();assert.deepEqual(memory.sample([],41),[]);
});
