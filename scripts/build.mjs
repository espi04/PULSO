import {cp,mkdir,rm}from'node:fs/promises';
await rm('dist',{recursive:true,force:true});await mkdir('dist');
for(const path of ['index.html','styles.css','sw.js','manifest.webmanifest','icons','src','exercises','songs'])await cp(path,`dist/${path}`,{recursive:true});
console.log('Sitio estático preparado en dist/ (sin dependencias externas).');
