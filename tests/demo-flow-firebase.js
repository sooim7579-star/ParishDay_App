// 발표용: 오늘 날짜 '시연' 행사로 QR 출석 → 끝나면 기록 지우고 행사 빼기 → 집계는 그대로. QR 인쇄·연락처 엑셀 화면.
const {chromium}=require('playwright');
setTimeout(()=>{console.log('TIMEOUT');process.exit(2)},170000).unref();
const U='http://localhost:8766/index.html';
let LAST=null;const ok=(c,m)=>{ console.log((c?'ok  ':'FAIL')+' '+m+(c||!LAST?'':' :: '+JSON.stringify(LAST))); if(!c) process.exitCode=1; };
const G={code:'246810',pin:'1357'}, S={code:'246810'};
const TODAY=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
(async()=>{const br=await chromium.launch();
const page=async(vp)=>{const c=await br.newContext({viewport:vp||{width:1366,height:900},acceptDownloads:true});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));return p;};
const callOn=(P)=>(a,r)=>P.evaluate(([a,r])=>FBAPI.call(a,r).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[a,r]).then(x=>{LAST=x.ok?null:x;return x;});
const A=await page(); const call=callOn(A);
await A.goto(U+'#/setup');await A.waitForTimeout(1500);await A.fill('#c1','246810');await A.fill('#c2','1357');await A.click('#ok');await A.waitForTimeout(5000);
await call('boot',G); await call('setSec',Object.assign({newSec:'908172'},G));
await call('saveRoster',Object.assign({rows:[{id:'2026000000100',name:'김마리아',zone:'1구역'},{id:'2026000000101',name:'이요셉',zone:'2구역'}]},G));
await A.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'));localStorage.setItem('pd_pin',JSON.stringify('1357'))});
await A.goto(U+'#/admin');await A.reload();await A.waitForTimeout(6000);   // 50주년 목록 자동 저장 + 날짜 표
let r=await call('saveSettings',Object.assign({settings:{qrOn:true}},G));
r=await call('boot',G); const progs=r.x.programs.filter(p=>p.active); ok(progs.length>=14,'preset programs '+progs.length);
const V=await page(); const vc=callOn(V); await V.goto(U+'#/');await V.waitForTimeout(1500); await vc('boot',S);
r=await vc('check',Object.assign({pid:progs.find(p=>p.date&&!p.locked).id,personId:'2026000000101',method:'봉사자 바코드'},S)); ok(r.ok,'real record (control)');
let before; for(let i=0;i<20;i++){before=(await call('stats',G)).x.totals; if(before.totalChecks>=1)break; await A.waitForTimeout(500);}   // 다른 기기 출석이 현황판에 닿기까지 잠깐 기다림 console.log('before',JSON.stringify(before));
r=await call('savePrograms',Object.assign({programs:progs.concat([{name:'시연',points:0,date:TODAY}])},G)); ok(r.ok,'add 시연 program');
r=await call('boot',G); const demo=r.x.programs.find(p=>p.name==='시연'); ok(demo&&demo.token,'시연 has QR');
// QR 인쇄 화면
await A.goto(U+'#/print/qr');await A.reload();await A.waitForTimeout(4000); const nq=await A.$$eval('.qrcard',x=>x.length); ok(nq>=15,'QR print cards '+nq); await A.screenshot({path:'/tmp/qrself/print_qr.png'});
// 신자 폰
const M=await page({width:390,height:844}); await M.goto(U+'#/');await M.evaluate(()=>localStorage.setItem('pd_me',JSON.stringify({id:'2026000000100',name:'김마리아'})));
await M.goto(U+'#/me?p='+demo.token);await M.reload();await M.waitForTimeout(4000); ok(/출석 완료/.test(await M.innerText('.qa')),'시연 QR → 출석 완료'); await M.screenshot({path:'/tmp/qrself/demo_done.png'});
// 끝나면: 시연 기록 지우고 행사 빼기
r=await call('records',G); const keys=r.x.attendance.filter(a=>a.pid===demo.id).map(a=>a.key); ok(keys.length===1,'시연 record found');
r=await call('delAtt',Object.assign({keys},G)); ok(r.ok,'delete 시연 records');
r=await call('savePrograms',Object.assign({programs:progs},G)); ok(r.ok,'remove 시연 program');
const after=(await call('stats',G)).x.totals; console.log('after',JSON.stringify(after));
ok(after.participants===before.participants&&after.totalChecks===before.totalChecks,'stats same as before demo');
// 관리자 연락처 엑셀(화면 버튼)
await M.evaluate(()=>FBAPI.call('savePhone',{personId:'2026000000100',name:'김마리아',phone:'01011112222',consent:true}));
await A.goto(U+'#/admin');await A.reload();await A.waitForSelector('#phDl',{timeout:15000});
const dlP=A.waitForEvent('download',{timeout:20000}); await A.click('#phDl'); await A.waitForTimeout(1500);
if(await A.$('#secIn')){ await A.fill('#secIn','908172'); await A.click('#secOk'); console.log('asked 보안 번호'); }
const dl=await dlP; ok(/신자연락처|download/.test(dl.suggestedFilename()),'phone excel download '+dl.suggestedFilename());
await dl.saveAs('/tmp/qrself/phones.xlsx'); await A.waitForTimeout(800); await (await A.$('#phoneCard')).screenshot({path:'/tmp/qrself/admin_phone.png'});
console.log('errs',A.errs,V.errs,M.errs); await br.close();})();
