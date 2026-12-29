import test from 'node:test';
import assert from 'node:assert/strict';
import {backingSegment,BackingTrack} from '../src/backing.js';
const base={start:4,end:8,anchor:10,offset:0,rate:1,loop:true};
test('audio and MIDI share their anchor and selected fragment position',()=>{assert.deepEqual(backingSegment(base,0,20),{at:10,source:4,end:14,rate:1,duration:4});assert.equal(backingSegment(base,1,20).at,14);});
test('resume at half speed uses the saved source offset and doubles wall time',()=>{assert.deepEqual(backingSegment({...base,rate:.5,offset:1},0,20),{at:10,source:5,end:16,rate:.5,duration:3});});
test('alignment offset and source tempo ratio remain consistent across loops',()=>{const opts={offset:.2,ratio:1.04};for(let c=0;c<1000;c++){const s=backingSegment(base,c,20,opts);assert.ok(Math.abs(s.source-4.36)<1e-8);assert.ok(Math.abs(s.rate-1.04)<1e-8);assert.equal(s.at,10+c*4);}});
test('negative audio offset delays audio without playing during count-in',()=>{const part=backingSegment({...base,start:0,end:4,offset:0},0,20,{offset:-1});assert.equal(part.at,11);assert.equal(part.source,0);assert.equal(part.end,14);});
test('audio shorter than fragment clips safely; absent segment is silent',()=>{assert.equal(backingSegment(base,0,3),null);const s=backingSegment(base,0,6);assert.equal(s.end,12);});
test('the backing scheduler creates one source per loop and cancels all on pause',()=>{
 const nodes=[];const audio={backingOutput:{},context:{createGain(){return {gain:{},connect(){},disconnect(){}};},createBufferSource(){const node={playbackRate:{},connect(){},disconnect(){},start(...args){this.startArgs=args;},stop(at){this.stopAt=at;}};nodes.push(node);return node;}}};
 const b=new BackingTrack(audio);b.set({duration:20},{volume:.5});b.begin();b.schedule(base,9.95,10.1);b.schedule(base,10,10.12);assert.equal(nodes.length,1);assert.deepEqual(nodes[0].startArgs,[10,4,4]);b.schedule(base,13.95,14.1);assert.equal(nodes.length,2);b.cancel();assert.equal(b.sources.size,0);assert.equal(nodes[0].stopAt,undefined);
});
