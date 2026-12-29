// 봉사자 여러 명이 동시에 찍기(12/29): 빠짐·덮어쓰기 없음, 같은 분 동시 → 1번, 끊겼다 이어지면 저장
const {chromium}=require('playwright');setTimeout(()=>{console.log('TIMEOUT');process.exit(2)},175000).unref();
const U='http://localhost:8766/index.html',G={code:'246810',pin:'1357'},S={code:'246810'};
const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)process.exitCode=1;};
(async()=>{const br=await chromium.launch();
const pg=async()=>{const c=await br.newContext();const p=await c.newPage();p.ctx=c;return p;};
const callOn=P=>(a,r)=>P.evaluate(([a,r])=>FBAPI.call(a,r).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[a,r]);
const A=await pg(),call=callOn(A);
await A.goto(U+'#/setup');await A.waitForTimeout(1500);await A.fill('#c1','246810');await A.fill('#c2','1357');await A.click('#ok');await A.waitForTimeout(5000);
await call('boot',G);await call('setSec',Object.assign({newSec:'908172'},G));
const N=400,rows=[];for(let i=0;i<N;i++)rows.push({id:String(2026000001000+i),name:'신자'+i,zone:(1+i%8)+'구역'});
ok((await call('saveRoster',Object.assign({rows},G))).ok,'roster '+N);
await call('savePrograms',Object.assign({programs:[{name:'사순 특강',points:10}]},G));
const pid=(await call('boot',S)).x.programs.filter(p=>p.active)[0].id;
const K=12,V=[];for(let k=0;k<K;k++){const p=await pg();await p.goto(U+'#/');await p.waitForTimeout(1500);await callOn(p)('boot',S);V.push(p);}
// 1) 봉사자 12명이 각자 다른 분 30명씩(=360명) 동시에
const t0=Date.now();
const res=await Promise.all(V.map((p,k)=>p.evaluate(([k,pid,S])=>Promise.all(Array.from({length:30},(_,j)=>FBAPI.call('check',Object.assign({pid,personId:String(2026000001000+k*30+j),method:'봉사자 바코드'},S)).then(r=>r.already?'dup':'ok',e=>'err:'+e.message))),[k,pid,S])));
const flat=res.flat();ok(flat.filter(x=>x==='ok').length===360,'12 staff × 30 at once: '+JSON.stringify(flat.reduce((a,x)=>(a[x]=(a[x]||0)+1,a),{}))+' '+(Date.now()-t0)+'ms');
// 2) 같은 분을 12명이 동시에
const same=await Promise.all(V.map(p=>p.evaluate(([pid,S])=>FBAPI.call('check',Object.assign({pid,personId:'2026000001395',method:'봉사자 바코드'},S)).then(r=>r.already?'dup':'ok',e=>'err:'+e.message),[pid,S])));
ok(same.filter(x=>x==='ok').length===1&&same.filter(x=>x==='dup').length===11,'same person by 12 staff → 1 saved: '+same.join(','));
// 3) 인터넷 끊김 → 접수 → 다시 이어지면 저장
const P0=V[0];await P0.ctx.setOffline(true);
const off=await P0.evaluate(([pid,S])=>Promise.race([FBAPI.call('check',Object.assign({pid,personId:'2026000001390',method:'봉사자 바코드'},S)).then(r=>r.queued?'queued':r.already?'dup':'ok',e=>'err:'+e.message),new Promise(r=>setTimeout(()=>r('no answer 8s'),8000))]),[pid,S]);
ok(off==='queued','offline check → '+off);
await P0.ctx.setOffline(false);await P0.waitForTimeout(6000);
// 집계로 확인
const st=(await call('stats',G)).x; const prog=(st.programs||[]).find(p=>p.id===pid)||{};
const cnt=prog.count??prog.n??prog.people; console.log('program stat',JSON.stringify(prog).slice(0,200));
ok(cnt===362,'total saved = 360 + 1 same + 1 offline = '+cnt);
await br.close();})();
