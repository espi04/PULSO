import http from 'node:http';
import {readFile,stat}from'node:fs/promises';
import{resolve,extname,sep}from'node:path';
const root=resolve(process.env.PULSO_ROOT||'.'),port=Number(process.env.PORT||4173);
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.mid':'audio/midi','.webmanifest':'application/manifest+json'};
http.createServer(async(req,res)=>{
 try{const url=new URL(req.url,'http://localhost');let pathname=decodeURIComponent(url.pathname);if(pathname.endsWith('/'))pathname+='index.html';const file=resolve(root,'.'+pathname);
 if(!file.startsWith(root+sep)||pathname.split('/').some(s=>s.startsWith('.'))){res.writeHead(403);res.end();return;}
 if(!(await stat(file)).isFile())throw Error('not found');const data=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(data);
 }catch{res.writeHead(404);res.end('Not found');}
}).listen(port,'0.0.0.0',()=>console.log(`Pulso: http://localhost:${port}`));
