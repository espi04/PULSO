import test from 'node:test';
import assert from 'node:assert/strict';
import { planSticking, stickPose } from '../src/sticking.js';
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
test('preparation and rebound are clock-bound; quiet mode stays on the target',()=>{
 const events=[{at:1,limb:'left',instrument:'snare'}],target=()=>({x:350,y:336}),rest={x:250,y:500};
 const preparing=stickPose(events,'left',.8,target,rest);assert.notEqual(preparing.x,rest.x);assert.equal(preparing.striking,false);
 const rebound=stickPose(events,'left',1.04,target,rest);assert.ok(rebound.y<336);
 assert.equal(stickPose(events,'left',.8,target,rest,true).y,336);
 assert.deepEqual(stickPose(events,'left',2,target,rest),{...rest,instrument:null,striking:false});
});
