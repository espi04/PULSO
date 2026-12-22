import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync}from'node:fs';
import{parseMidi,compileExercise,ticksToSeconds,secondsToTicks,barRegion,gmInstrument}from'../src/midi.js';
import{makeMidi,midiFile}from'../scripts/midi-fixture.mjs';
const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('original demos import with exact counts and whole-bar lengths',()=>{
 for(const[file,count,bars,bpm]of[['01-primer-pulso.mid',8,2,80],['02-rock.mid',32,4,100],['03-octavos.mid',48,4,100]]){
  const ex=parseMidi(readFileSync(new URL('../exercises/'+file,import.meta.url)),file);
  assert.equal(compileExercise(ex).length,count);assert.equal(ex.bars,bars);assert.equal(ex.title,file.slice(0,-4));almost(60e6/ex.tempoMap[0].us,bpm);
 }
});
test('simultaneous notes and velocity are preserved',()=>{
 const ex=parseMidi(makeMidi({notes:[{tick:0,note:36,velocity:120},{tick:0,note:42,velocity:65},{tick:480,note:38}]}));
 const hits=compileExercise(ex);assert.equal(hits[0].seconds,hits[1].seconds);assert.equal(hits[0].velocity,120);assert.equal(hits[1].velocity,65);almost(hits[2].seconds,.5);
});
test('format 1 combines tempo track and channel-10 drum track, excluding melody',()=>{
 const tempo=[0,255,81,3,7,161,32,0,255,47,0];
 const drums=[0,153,36,100,0,144,60,90,0x83,0x60,153,38,100,0,255,47,0];
 const ex=parseMidi(midiFile([tempo,drums]));assert.equal(ex.notes.length,2);almost(compileExercise(ex)[1].seconds,.5);assert.equal(ex.hasChannel10,true);
});
test('running status and note-on zero-velocity do not add phantom hits',()=>{
 const track=[0,153,36,100,120,38,90,120,38,0,0,255,47,0];
 const ex=parseMidi(midiFile([track]));assert.equal(ex.notes.length,2);assert.equal(ex.notes[1].note,38);
});
test('channel 1 drum loops are accepted for explicit mapping review',()=>{
 const ex=parseMidi(makeMidi({channel:0,notes:[{tick:0,note:36}]}));assert.equal(ex.hasChannel10,false);assert.equal(compileExercise(ex)[0].instrument,'kick');
});
test('tempo changes map ticks to seconds and back without drift',()=>{
 const ex=parseMidi(makeMidi({bars:4,tempos:[{tick:0,us:500000},{tick:960,us:1000000}],notes:[{tick:0,note:36},{tick:1920,note:38}]}));
 almost(ticksToSeconds(ex,1920),3);almost(secondsToTicks(ex,3),1920);
 for(const tick of [0,240,960,1920,7679,7680])almost(secondsToTicks(ex,ticksToSeconds(ex,tick)),tick);
 almost(barRegion(ex,2,3).start,3);almost(barRegion(ex,2,3).end,11);
});
test('6/8 uses correct bar length and preserves silence to end of bar',()=>{
 const ex=parseMidi(makeMidi({numerator:6,denominator:8,bars:2,notes:[{tick:0,note:36}]}));
 assert.equal(ex.beatsPerBar,3);assert.equal(ex.bars,2);almost(barRegion(ex).end,3);
});
test('custom mappings and omitted notes compile correctly',()=>{
 const ex=parseMidi(makeMidi({notes:[{tick:0,note:36},{tick:240,note:80}]}));
 assert.equal(gmInstrument(80),null);assert.equal(compileExercise(ex).length,1);
 ex.mapping[80]='ride';ex.mapping[36]=null;assert.deepEqual(compileExercise(ex).map(e=>e.instrument),['ride']);
});
test('supported GM families map to the expected pad',()=>{
 for(const[note,id]of[[35,'kick'],[40,'snare'],[46,'hihat'],[50,'tom1'],[47,'tom2'],[43,'floor'],[57,'crash'],[59,'ride']])assert.equal(gmInstrument(note),id);
});
test('note on a bar boundary requires a new bar',()=>{
 const ex=parseMidi(makeMidi({bars:1,notes:[{tick:1920,note:38}]}));assert.equal(ex.bars,2);
});
test('every truncated prefix rejects cleanly',()=>{
 const midi=makeMidi({notes:[{tick:0,note:36}]});
 for(let i=0;i<midi.length;i++)assert.throws(()=>parseMidi(midi.slice(0,i)),Error);
 assert.throws(()=>parseMidi(new TextEncoder().encode('not a midi')),/MIDI/);
});
test('malformed VLQ, data bytes, unknown status, zero tempo, format 2, SMPTE rejected',()=>{
 assert.throws(()=>parseMidi(midiFile([[0,38,100]])),/inválidos/);
 assert.throws(()=>parseMidi(midiFile([[128,128,128,128,0]])),/inválidos/);
 assert.throws(()=>parseMidi(midiFile([[0,153,128,100]])),/inválidos/);
 assert.throws(()=>parseMidi(midiFile([[0,241,0]])),/inválidos/);
 assert.throws(()=>parseMidi(midiFile([[0,255,81,3,0,0,0]])),/inválidos/);
 assert.throws(()=>parseMidi(midiFile([[0,255,47,0]],{format:2})),/tipo 0 o 1/);
 assert.throws(()=>parseMidi(midiFile([[0,255,47,0]],{ppqn:0xe728})),/SMPTE/);
});
test('changing time signature rejects with a usable explanation',()=>{
 assert.throws(()=>parseMidi(midiFile([[0,255,88,4,4,2,24,8,0,153,36,100,120,255,88,4,3,2,24,8,0,255,47,0]])),/un solo compás/);
});
test('empty, oversized and overly long exercises reject before storage',()=>{
 assert.throws(()=>parseMidi(midiFile([[0,255,47,0]])),/no contiene golpes/);
 assert.throws(()=>parseMidi(new Uint8Array(5*1024*1024+1)),/5 MB/);
 assert.throws(()=>parseMidi(makeMidi({bars:1000,notes:[{tick:0,note:36}]})),/30 minutos/);
});
