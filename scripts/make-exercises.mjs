import {writeFileSync,mkdirSync}from'node:fs';
import{makeMidi}from'./midi-fixture.mjs';
mkdirSync(new URL('../exercises/',import.meta.url),{recursive:true});
function groove(bars,hat){const notes=[];for(let bar=0;bar<bars;bar++){for(let beat=0;beat<4;beat++){const tick=(bar*4+beat)*480;notes.push({tick,note:beat%2===0?36:38});if(hat)notes.push({tick,note:42,velocity:75});if(hat===2)notes.push({tick:tick+240,note:42,velocity:58});}}return notes;}
for(const[file,bars,hat,us]of[['01-primer-pulso.mid',2,0,750000],['02-rock.mid',4,1,600000],['03-octavos.mid',4,2,600000]])writeFileSync(new URL('../exercises/'+file,import.meta.url),makeMidi({bars,notes:groove(bars,hat),tempos:[{tick:0,us}]}));
console.log('Tres ejercicios originales generados.');
