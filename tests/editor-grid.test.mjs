import test from 'node:test';
import assert from 'node:assert/strict';
import {blankExercise,setMoment,patternBlocks,findPatterns,replacePatterns,barTicks} from '../src/patterns.js';
test('block catalog factors identical rhythms while ignoring hands',()=>{
 let ex=blankExercise({bars:4});const w=barTicks(ex);
 for(let b=0;b<4;b++)ex=setMoment(ex,b*w,'snare',true,b%2?'left':'right');
 const c=patternBlocks(ex);assert.equal(c.groups.length,1);assert.deepEqual(c.groups[0].starts,[1,2,3,4]);assert.deepEqual(c.blocks.map(b=>b.label),['A','A','A','A']);
});
test('different simultaneous instruments remain different blocks',()=>{
 let ex=blankExercise({bars:2});ex=setMoment(ex,0,'kick',true);ex=setMoment(ex,barTicks(ex),'snare',true);
 assert.deepEqual(patternBlocks(ex).blocks.map(b=>b.label),['A','B']);
});
test('imported timing differences are grouped only with explicit tolerance',()=>{
 let ex=blankExercise({bars:2});ex=setMoment(ex,137,'snare',true);ex=setMoment(ex,barTicks(ex)+157,'snare',true);
 assert.deepEqual(findPatterns(ex,1),[1]);assert.deepEqual(findPatterns(ex,1,1,.1),[1,2]);assert.equal(patternBlocks(ex,1,.1).groups.length,1);
 assert.deepEqual(ex.notes.map(n=>n.tick),[137,2077]);
});
test('near-pattern application is opt-in and copies only chosen existing blocks',()=>{
 let ex=blankExercise({bars:3});const w=barTicks(ex);
 for(let b=0;b<3;b++)ex=setMoment(ex,b*w+137+b*10,'snare',true);
 const edited=setMoment(ex,137,'snare',true,'right');
 assert.throws(()=>replacePatterns(ex,edited,1,1,[1,2]));
 const result=replacePatterns(ex,edited,1,1,[1,2],.1);
 assert.deepEqual(result.notes.map(n=>n.tick),[137,2057,3997]);assert.equal(result.notes[0].hand,'right');assert.equal(result.notes[1].hand,'right');assert.equal(result.notes[2].hand,'auto');
});
test('block catalog handles an incomplete final block and rejects invalid sizes',()=>{
 const ex=blankExercise({bars:5});assert.deepEqual(patternBlocks(ex,2).blocks.map(b=>[b.start,b.count]),[[1,2],[3,2],[5,1]]);
 assert.throws(()=>patternBlocks(ex,0));assert.throws(()=>findPatterns(ex,1,1,-1));
});
