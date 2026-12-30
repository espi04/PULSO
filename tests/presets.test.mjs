import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, upgradePreset } from '../src/presets.js';
test('four supplied songs replace the default exercises and each has a matching backing track',()=>{
 assert.deepEqual(PRESETS.map(p=>p.title),['We Will Rock You','Billie Jean','Believer','Golden']);
 for(const p of PRESETS)assert.equal(p.file.replace('.mid',''),p.audio.replace('.mp3',''));
});
test('upgrading a V1 default name preserves custom drum mappings and data',()=>{
 const original={id:'demo-pulse',title:'Primer pulso',bundled:true,mapping:{36:'ride'},notes:[{tick:0,note:36}]};
 const migrated=upgradePreset(original);
 assert.equal(migrated.title,'Primer pulso de Rumi');
 assert.equal(migrated.mapping,original.mapping);assert.equal(migrated.notes,original.notes);assert.equal(original.title,'Primer pulso');
});
test('personal names and imported exercises are never renamed',()=>{
 assert.equal(upgradePreset({id:'demo-rock',title:'Mi rock',bundled:true}).title,'Mi rock');
 const imported={id:'own',title:'Primer pulso',bundled:false};assert.equal(upgradePreset(imported),imported);
});
