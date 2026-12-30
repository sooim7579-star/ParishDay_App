// 시험용 정적 서버(gzip, 실제 Pages와 비슷한 크기). node gz-server.js <폴더> <포트>
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib');const R=path.resolve(process.argv[2]),P=+process.argv[3];
const T={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.ico':'image/x-icon','.wasm':'application/wasm','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.json':'application/json'};
http.createServer((q,s)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(R,p);if(!f.startsWith(R)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end();}
const b=fs.readFileSync(f),e=path.extname(f);const h={'Content-Type':T[e]||'application/octet-stream','Cache-Control':'no-cache'};
if(/gzip/.test(q.headers['accept-encoding']||'')&&!/png|ico|wasm/.test(e)){h['Content-Encoding']='gzip';s.writeHead(200,h);s.end(zlib.gzipSync(b));}else{s.writeHead(200,h);s.end(b);}}).listen(P);
