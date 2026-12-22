import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, upgradePreset } from '../src/presets.js';
test('shipped presets use the three protagonist names',()=>{
 assert.deepEqual(PRESETS.map(p=>p.persona),['Rumi','Mira','Zoey']);
 for(const p of PRESETS)assert.ok(p.title.includes(p.persona));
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
