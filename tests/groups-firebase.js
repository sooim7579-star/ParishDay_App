// 단체(구역 다음): 단체 명단 엑셀(구역 칸 없음) 올리기 → 구역 그대로·단체 합치기, 현황판·개인별 집계·큰 화면·엑셀·자료 고치기, 숨긴 분은 총 신자 수에서 빠짐
const {chromium}=require('playwright');
setTimeout(()=>{console.log('TIMEOUT');process.exit(2)},200000).unref();
const U='http://localhost:8766/index.html', OUT=process.argv[2]||'/tmp/grp';
let LAST=null;const ok=(c,m)=>{ console.log((c?'ok  ':'FAIL')+' '+m+(c||!LAST?'':' :: '+JSON.stringify(LAST))); if(!c) process.exitCode=1; };
const G={code:'246810',pin:'1357'}, S={code:'246810'};
(async()=>{const br=await chromium.launch();
const A=await (await br.newContext({viewport:{width:1300,height:900},acceptDownloads:true})).newPage(); A.errs=[];A.on('pageerror',e=>A.errs.push(e.message));
const call=(a,r)=>A.evaluate(([a,r])=>FBAPI.call(a,r).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[a,r]).then(x=>{LAST=x.ok?null:x;return x;});
await A.goto(U+'#/setup');await A.waitForTimeout(1500);await A.fill('#c1','246810');await A.fill('#c2','1357');await A.click('#ok');await A.waitForTimeout(5000);
await call('boot',G); await call('setSec',Object.assign({newSec:'908172'},G));
const rows=[];for(let i=0;i<6;i++) rows.push({id:String(2026000000100+i),name:'신자'+i,zone:(1+i%3)+'구역',ban:'1반'});
ok((await call('saveRoster',Object.assign({rows},G))).ok,'roster 6');
await A.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'));localStorage.setItem('pd_pin',JSON.stringify('1357'))});
await A.goto(U+'#/admin');await A.reload();await A.waitForTimeout(5000);
let r=await call('boot',S); const ps=r.x.programs.filter(p=>p.active);
for(let i=0;i<6;i++) await call('check',Object.assign({pid:ps[i%3].id,personId:String(2026000000100+i),method:'봉사자 바코드'},S));
await A.goto(U+'#/board');await A.reload();await A.waitForTimeout(4000);
ok(/1월에 단체 명단을 넣으면/.test(await A.innerText('#bb')),'board placeholder before groups');
// 단체 명단 엑셀(구역 칸 없음, 같은 분 여러 줄)
await A.goto(U+'#/admin');await A.reload();await A.waitForTimeout(5000);
await A.setInputFiles('#file','/tmp/grp/groups.xlsx');await A.waitForTimeout(2500);
const pv=await A.innerText('#preview'); console.log('PREVIEW:',pv.replace(/\n/g,' / ')); ok(/단체/.test(pv)&&/구역은 그대로/.test(pv),'preview shows group column + keeps zone note');
await A.click('#up');await A.waitForTimeout(5000);
r=await call('boot',G); const by={}; r.x.roster.forEach(p=>by[p.id]=p);
ok(by['2026000000101'].zone==='2구역'&&JSON.stringify(by['2026000000101'].groups)==='["레지오","성가대"]','101 zone kept, groups merged: '+JSON.stringify(by['2026000000101']));
ok(by['2026000000104'].zone==='2구역'&&by['2026000000104'].groups.length===0,'104 untouched');
r=await call('stats',S); console.log('GROUPS',JSON.stringify(r.x.groups));
ok(r.x.groups.length===3&&r.x.groups.find(g=>g.group==='성가대').members===2,'stats groups');
await A.goto(U+'#/board');await A.reload();await A.waitForTimeout(4000);
ok(/단체 순위[\s\S]*레지오/.test(await A.innerText('#bb')),'board group ranking');
await A.screenshot({path:OUT+'/board_pc.png',fullPage:true});
// 엑셀
const [dl]=await Promise.all([A.waitForEvent('download',{timeout:20000}),A.click('#csv')]); await dl.saveAs(OUT+'/export.xlsx'); ok(true,'excel downloaded');
// 개인별 집계 단체 고르기
await A.goto(U+'#/people');await A.reload();await A.waitForTimeout(4000);
ok(!!(await A.$('#gr')),'people group filter');
await A.selectOption('#gr','성가대');await A.waitForTimeout(500); const pt=await A.innerText('#tb'); ok(/신자1/.test(pt)&&/신자2/.test(pt)&&!/신자0/.test(pt),'group filter works');
// 자료 고치기: 신자 단체 고치기
r=await call('unlockSec',Object.assign({sec:'908172'},G));
r=await call('savePerson',Object.assign({oldId:'2026000000104',id:'2026000000104',name:'신자4',zone:'2구역',ban:'1반',groups:'레지오, 청년회'},G)); ok(r.ok,'savePerson groups');
r=await call('boot',G); ok(JSON.stringify(r.x.roster.find(p=>p.id==='2026000000104').groups)==='["레지오","청년회"]','104 groups saved');
// 숨기면 총 신자 수·구역·단체에서 빠짐(출석 기록은 남음)
r=await call('stats',S); const before=r.x.totals.rosterCount, bp=r.x.totals.participants;
r=await call('hideMany',Object.assign({people:[{id:'2026000000100'}],why:'시험'},G)); ok(r.ok,'hide 100');
r=await call('stats',S); ok(r.x.totals.rosterCount===before-1&&r.x.totals.participants===bp-1,'rosterCount '+before+'→'+r.x.totals.rosterCount+', participants '+bp+'→'+r.x.totals.participants);
ok(r.x.groups.find(g=>g.group==='레지오').members===2,'레지오 members exclude hidden (101,104)');
r=await call('records',G); ok(r.x.attendance.some(a=>a.id==='2026000000100'),'hidden person record kept');
// 휴대폰
const M=await (await br.newContext({viewport:{width:360,height:780},isMobile:true})).newPage();
await M.goto(U+'#/');await M.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'));localStorage.setItem('pd_pin',JSON.stringify('1357'))});
for(const h of ['board','people','tv']){await M.goto(U+'#/'+h);await M.reload();await M.waitForTimeout(3500);
 if(h==='tv'){ await M.evaluate(()=>{}); }
 const sw=await M.evaluate(()=>document.documentElement.scrollWidth); ok(sw<=360,h+' no hscroll '+sw); await M.screenshot({path:OUT+'/m_'+h+'.png',fullPage:true});}
await M.goto(U+'#/fix');await M.reload();await M.waitForTimeout(4500);await M.click('[data-t=person]').catch(()=>{});await M.waitForTimeout(1500);
if(await M.$('#secGo')){await M.click('#secGo');await M.waitForSelector('#secIn');await M.fill('#secIn','908172');await M.click('#secOk');await M.waitForTimeout(3500);await M.click('[data-t=person]').catch(()=>{});await M.waitForTimeout(1500);}
await M.screenshot({path:OUT+'/m_fix_person.png'});
const pe=await M.$('#plist2 [data-pe]'); if(pe){await pe.click();await M.waitForTimeout(800);ok(!!(await M.$('#eg')),'person modal has 단체 input');await M.screenshot({path:OUT+'/m_fix_modal.png'});}
console.log('errs',A.errs); await br.close();})();
