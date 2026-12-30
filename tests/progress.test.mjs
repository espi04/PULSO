import test from 'node:test';
import assert from 'node:assert/strict';
import {partsFor,mergeCoverage,summary,practiceAdvance,addPractice,coverageWithin} from '../src/progress.js';
const session={start:4,end:8,offset:0,anchor:10,rate:1,loop:false};
test('parts cover the whole song including the short last part',()=>assert.deepEqual(partsFor({bars:19}).map(p=>[p.from,p.to]),[[1,8],[9,16],[17,19]]));
test('merge ranges without counting overlaps twice or allowing invalid input',()=>assert.deepEqual(mergeCoverage([[0,3],[2,5],[8,20],[NaN,7]],10),[[0,5],[8,10]]));
test('count-in and stopped or stalled audio clocks earn no practice',()=>{
 assert.equal(practiceAdvance(session,9.9,9.8).seconds,0);
 assert.equal(practiceAdvance(session,11,11).seconds,0);
 assert.equal(practiceAdvance(session,20,11).seconds,0);
});
test('playback rate changes coverage, not wall-clock XP time',()=>{
 const p=practiceAdvance({...session,rate:.5},10.8,10);
 assert.ok(Math.abs(p.seconds-.8)<1e-8);assert.ok(Math.abs(p.covered[0][1]-4.4)<1e-8);
});
test('loop wrap splits coverage across the source boundaries',()=>{
 const p=practiceAdvance({...session,loop:true},14.2,13.8);
 assert.deepEqual(p.covered.map(r=>r.map(n=>Math.round(n*10)/10)),[[7.8,8],[4,4.2]]);
});
test('natural end cannot earn practice after the region ends',()=>{
 const p=practiceAdvance(session,14.4,13.8);assert.ok(Math.abs(p.seconds-.2)<1e-8);assert.deepEqual(p.covered,[[7.800000000000001,8]]);
});
test('repetitions add XP but cannot complete unplayed parts',()=>{
 let p={};for(let i=0;i<30;i++)p=addPractice(p,{seconds:1,covered:[[0,1]],bestSpeed:50},10);
 const s=summary(p,10);assert.equal(s.xp,3);assert.equal(s.percent,10);assert.equal(s.bestSpeed,50);assert.equal(coverageWithin(p,5,10),0);
});
test('full coverage is a completed route, with no accuracy or mastery score',()=>{
 const s=summary({seconds:100,covered:[[0,10]]},10);assert.equal(s.percent,100);assert.equal(s.xp,10);assert.equal('accuracy' in s,false);
});
test('corrupt persisted coverage is tolerated',()=>{assert.equal(summary({covered:'bad',seconds:-10},10).percent,0);assert.equal(summary(null,10).xp,0);});
