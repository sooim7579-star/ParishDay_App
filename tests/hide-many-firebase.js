// 여러 명 한 번에 숨기기·다시 보이기(엑셀), 숨긴 분 찍으면 안내, 출석 기록 유지
const {chromium}=require('playwright');
setTimeout(()=>{console.log('TIMEOUT');process.exit(2)},150000).unref();
const U='http://localhost:8766/index.html'; const FILE=process.argv[2]||'/tmp/hide/test.xlsx';
const ok=(c,m)=>{ console.log((c?'ok  ':'FAIL')+' '+m); if(!c) process.exitCode=1; };
(async()=>{const b=await chromium.launch();
const A=await (await b.newContext({viewport:{width:1366,height:900}})).newPage(); A.errs=[];A.on('pageerror',e=>A.errs.push(e.message));
await A.goto(U+'#/setup');await A.waitForTimeout(1500);await A.fill('#c1','246810');await A.fill('#c2','1357');await A.click('#ok');await A.waitForTimeout(5000);
const call=(a,r)=>A.evaluate(([a,r])=>FBAPI.call(a,r).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[a,r]);
const G={code:'246810',pin:'1357'};
await call('boot',G); await call('setSec',Object.assign({newSec:'908172'},G));
const rows=[];for(let i=0;i<5;i++) rows.push({id:String(2026000000100+i),name:'신자'+i,zone:'1구역'});
let r=await call('saveRoster',Object.assign({rows},G)); ok(r.ok,'roster 5');
r=await call('savePrograms',Object.assign({programs:[{name:'특강',points:30}]},G)); const P=r.x.programs;
r=await call('check',Object.assign({pid:P[0].id,personId:'2026000000101',method:'스캐너'},{code:'246810'})); ok(r.ok,'101 has attendance');
await A.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'));localStorage.setItem('pd_pin',JSON.stringify('1357'))});
await A.goto(U+'#/fix');await A.reload();await A.waitForTimeout(4000);
await A.waitForSelector('[data-t=person]',{timeout:15000});await A.click('[data-t=person]');await A.waitForSelector('#secGo, #bulk',{timeout:15000});
if(await A.$('#secGo')){ await A.click('#secGo');await A.waitForSelector('#secIn',{timeout:5000}); await A.fill('#secIn','908172'); await A.click('#secOk'); await A.waitForTimeout(3500); console.log('SEC:', await A.evaluate(()=>{const r=document.getElementById('secRes');return (r&&r.innerText)||'(no secRes)'}), !!(await A.$('#secGo')));}
await A.click('[data-t=person]').catch(()=>{});await A.waitForTimeout(800);
await A.screenshot({path:'/tmp/hide/fix.png'});await A.click('#bulk summary',{timeout:5000});await A.setInputFiles('#bfile',FILE);await A.waitForTimeout(2500);
let t=await A.innerText('#bprev'); console.log(t.replace(/\n/g,' / '));
ok(/3명/.test(t)&&/보이는 분 2명/.test(t)&&/출석 기록이 있는 분 1명/.test(t)&&/없는 번호 1개/.test(t),'preview counts');
await A.screenshot({path:'/tmp/hide/preview.png'});
await A.click('#bhide');await A.waitForTimeout(4000);
r=await call('boot',G); ok(r.x.roster.length===3,'3 visible after hide: '+r.x.roster.length);
r=await call('records',{code:'246810',pin:'1357'}); ok(r.ok&&r.x.attendance.length===1,'attendance record kept: '+(r.x&&r.x.attendance.length));
r=await call('stats',{code:'246810'}); ok(r.ok&&r.x.totals.totalChecks===0,'hidden person not counted in stats');
const S=await (await b.newContext()).newPage();await S.goto(U+'#/');await S.waitForTimeout(1000);
const cs=(a,q)=>S.evaluate(([a,q])=>FBAPI.call(a,q).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[a,q]);
await cs('boot',{code:'246810'}); r=await cs('check',{code:'246810',pid:P[0].id,personId:'2026000000102',method:'스캐너'}); ok(!r.ok,'hidden person scan refused: '+r.e);
// UI scan message
await S.evaluate(()=>localStorage.setItem('pd_code',JSON.stringify('246810')));await S.setViewportSize({width:1366,height:768});await S.goto(U+'#/scan');await S.waitForTimeout(3500);
await S.keyboard.type('2026000000102');await S.keyboard.press('Enter');await S.waitForTimeout(2500); await S.screenshot({path:'/tmp/hide/scan_hidden.png'});
console.log('SCAN UI:',(await S.innerText('body')).match(/[^\n]*숨긴[^\n]*/g));
// unhide via same file
await A.goto(U+'#/fix');await A.reload();await A.waitForTimeout(4000);
await A.waitForSelector('[data-t=person]',{timeout:15000});await A.click('[data-t=person]');await A.waitForSelector('#secGo, #bulk',{timeout:15000});
if(await A.$('#secGo')){ await A.click('#secGo');await A.waitForSelector('#secIn',{timeout:5000}); await A.fill('#secIn','908172'); await A.click('#secOk'); await A.waitForTimeout(3500);}
await A.click('[data-t=person]').catch(()=>{});await A.waitForTimeout(800);
await A.screenshot({path:'/tmp/hide/fix.png'});await A.click('#bulk summary');await A.setInputFiles('#bfile',FILE);await A.waitForTimeout(2500);
t=await A.innerText('#bprev'); ok(/이미 숨긴 분 2명/.test(t)&&await A.$('#bshow'),'preview shows unhide');
await A.click('#bshow');await A.waitForTimeout(4000); r=await call('boot',G); ok(r.x.roster.length===5,'all back: '+r.x.roster.length);
console.log('errs',A.errs);await b.close()})();
