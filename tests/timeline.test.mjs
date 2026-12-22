import test from'node:test';
import assert from'node:assert/strict';
import{eventsInWindow,positionAt}from'../src/timeline.js';
const session={start:0,end:2,anchor:10,rate:1,offset:0,loop:true};
const events=[{id:0,seconds:0,instrument:'kick'},{id:1,seconds:.5,instrument:'hihat'},{id:2,seconds:.5,instrument:'snare'},{id:3,seconds:1.5,instrument:'snare'}];
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
test('simultaneous hits stay simultaneous across loop boundaries',()=>{
 const out=eventsInWindow(events,session,10,14);assert.equal(out.length,8);assert.equal(out[1].at,out[2].at);assert.equal(out[5].at,out[6].at);assert.equal(out[4].at,12);
});
test('adjacent scheduling windows never duplicate or lose a hit',()=>{
 const actual=[];for(let i=0;i<160;i++)actual.push(...eventsInWindow(events,session,10+i*.025,10+(i+1)*.025));
 assert.deepEqual(actual.map(e=>[e.id,e.at]),eventsInWindow(events,session,10,14).map(e=>[e.id,e.at]));
});
test('half speed doubles real time; source position stays musical',()=>{
 const s={...session,rate:.5};const out=eventsInWindow(events,s,10,18);assert.equal(out[1].at,11);assert.equal(out[4].at,14);approx(positionAt(11,s).position,.5);
});
test('pause offset resumes from source position and excludes earlier notes',()=>{
 const s={...session,offset:.7};assert.equal(positionAt(10,s).position,.7);
 const out=eventsInWindow(events,s,10,12);assert.equal(out[0].id,3);approx(out[0].at,10.8);approx(out[1].at,11.3);
});
test('fragment excludes outside hits and wraps to fragment start',()=>{
 const s={...session,start:.5,end:1.5};const out=eventsInWindow(events,s,10,12);
 assert.equal(out.length,4);assert.deepEqual(out.map(e=>e.id),[1,2,1,2]);
});
test('count-in holds position and does not show notes before the anchor',()=>{
 assert.equal(positionAt(8,session).counting,true);assert.equal(positionAt(8,session).position,0);assert.equal(eventsInWindow(events,session,8,9).length,0);
});
test('one-shot ends once and schedules no second cycle',()=>{
 const s={...session,loop:false};assert.equal(eventsInWindow(events,s,10,30).length,4);assert.equal(positionAt(12,s).ended,true);assert.equal(positionAt(12,s).position,2);
});
test('100000 loops use absolute clock without accumulated drift',()=>{
 const now=10+2*100000+.5;const s=positionAt(now,session);assert.equal(s.cycle,100000);approx(s.position,.5);
 const out=eventsInWindow(events,session,now,now+.001);assert.equal(out.length,2);assert.equal(out[0].cycle,100000);approx(out[0].at,now);
});
