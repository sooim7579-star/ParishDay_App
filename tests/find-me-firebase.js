// 이름·생년월일로 본인 찾기 + 이름·세례명 한 줄 (12/29). 가짜 명단만 씀
const {chromium}=require('playwright');
setTimeout(()=>{console.log('TIMEOUT');process.exit(2)},170000).unref();
const U='http://localhost:8766/index.html', OUT=process.argv[2]||'/tmp/fm';
let LAST=null;const ok=(c,m)=>{ console.log((c?'ok  ':'FAIL')+' '+m+(c||!LAST?'':' :: '+JSON.stringify(LAST))); if(!c) process.exitCode=1; };
const G={code:'246810',pin:'1357'}, S={code:'246810'};
const kst=d=>new Date(d.getTime()+9*3600e3).toISOString().slice(0,10); const TODAY=kst(new Date());
(async()=>{const br=await chromium.launch();
const page=async(vp)=>{const p=await (await br.newContext({viewport:vp||{width:1366,height:900}})).newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));return p;};
const callOn=(P)=>(a,r)=>P.evaluate(([a,r])=>FBAPI.call(a,r).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[a,r]).then(x=>{LAST=x.ok?null:x;return x;});
const A=await page(); const call=callOn(A);
await A.goto(U+'#/setup');await A.waitForTimeout(1500);await A.fill('#c1','246810');await A.fill('#c2','1357');await A.click('#ok');await A.waitForTimeout(5000);
await call('boot',G);
let r=await call('setSec',Object.assign({newSec:'908172'},G)); ok(r.ok,'setSec');
r=await call('savePrograms',Object.assign({programs:[{name:'사순 특강',points:10,date:TODAY},{name:'WYD 홈스테이(개별)',points:40}]},G)); ok(r.ok,'programs');
r=await call('saveSettings',Object.assign({settings:{qrOn:true}},G));
// 관리자 화면에서 엑셀 올리기(실제 화면 길)
await A.goto(U+'#/admin');await A.reload();await A.waitForSelector('#file',{timeout:15000});
await A.setInputFiles('#file',OUT+'/fake.xlsx'); await A.waitForSelector('#up',{timeout:10000});
const pv=await A.innerText('#preview'); ok(/세례명/.test(pv)&&/생년월일/.test(pv)&&/홍길동 마리아/.test(pv),'preview shows 세례명·생년월일 칸: '+pv.split('\n')[0]);
await (await A.$('#rosterCard')).screenshot({path:OUT+'/admin_preview.png'});
await A.click('#up'); await A.waitForTimeout(1500);
if(await A.$('#secIn')){ await A.fill('#secIn','908172'); await A.click('#secOk'); console.log('asked 보안 번호'); }
await A.waitForTimeout(6000);
r=await call('hideMany',Object.assign({people:[{id:'2026000000205'}],why:'시험'},G)); ok(r.ok,'hide one');
const ros=await A.evaluate(()=>{const {F,db}=window.__PDFB;return F.getDoc(F.doc(db,'priv/roster')).then(s=>s.data().people)});
ok(ros['2026000000200']&&ros['2026000000200'].s==='마리아'&&ros['2026000000203'].s==='요한 마리아 비안네','roster has 세례명');
ok(!JSON.stringify(ros).match(/1985|19850314|1962/),'roster has no 생년월일');
r=await call('boot',G); const T={},P={}; r.x.programs.filter(p=>p.active).forEach(p=>{T[p.name]=p.token;P[p.name]=p.id;});
// 신자 폰
const M=await page({width:390,height:844}); const mc=callOn(M); await M.goto(U+'#/me');await M.waitForTimeout(2000); await mc('secStatus',{});
r=await mc('publicProgram',{token:T['사순 특강']}); ok(r.ok&&r.x.fd===true,'publicProgram fd on');
r=await mc('findMe',{name:'홍길동',birth:'1985.03.14'}); ok(r.ok&&r.x.ids.length===1&&r.x.ids[0]==='2026000000200'&&r.x.bap[0]==='마리아','find 홍길동');
r=await mc('findMe',{name:'홍 길동',birth:'19850314'}); ok(r.ok&&r.x.ids.length===1,'find with space in name');
r=await mc('findMe',{name:'김요셉',birth:'19620701'}); ok(r.ok&&r.x.ids.length===2,'same name+birth → 2');
r=await mc('findMe',{name:'홍길동',birth:'19850315'}); ok(r.ok&&r.x.ids.length===0,'wrong birth → none');
r=await mc('findMe',{name:'숨김분',birth:'19500101'}); r=await mc('verifyMe',{personId:'2026000000205',name:'숨김분'}); ok(!r.ok,'hidden person found by key but verify refused');
r=await mc('bapOf',{personId:'2026000000203',name:'황보선우'}); ok(r.ok&&r.x.bap==='요한 마리아 비안네','bapOf');
r=await mc('bapOf',{personId:'2026000000203',name:'황보'}); ok(r.ok&&r.x.bap==='','bapOf wrong name → empty');
const rawList=(c)=>M.evaluate((c)=>{const {F,db}=window.__PDFB;return F.getDocs(F.collection(db,c)).then(q=>'listed '+q.size,e=>'denied:'+e.code)},c);
ok(/denied/.test(await rawList('fd')),'cannot list fd'); ok(/denied/.test(await rawList('pn')),'cannot list pn');
const rawW=await M.evaluate(()=>{const {F,db}=window.__PDFB;return F.setDoc(F.doc(db,'fd/abc'),{p:['1']}).then(()=>'written',e=>'denied:'+e.code)}); ok(/denied/.test(rawW),'public cannot write fd');
// 화면: 바로 뜨는 이름·생년월일
await M.goto(U+'#/me?p='+T['사순 특강']);await M.reload();await M.waitForTimeout(3500);
ok(await M.isVisible('#pbirth')&&/처음 한 번만/.test(await M.innerText('.qa-first')),'form opens with name+birth and first-time note');
await M.fill('#pname','홍길동'); await M.type('#pbirth','19850314'); ok((await M.inputValue('#pbirth'))==='1985 . 03 . 14','birth formatted');
await M.screenshot({path:OUT+'/form_nb_390.png',fullPage:true});
await M.click('#go'); await M.waitForTimeout(500); await M.click('#go'); await M.waitForTimeout(4500);
let tx=await M.innerText('.qa'); ok(/출석 완료/.test(tx)&&/홍길동 마리아/.test(tx),'done with 이름+세례명'); await M.screenshot({path:OUT+'/done_bap_390.png'});
// 같은 이름·생년월일
const D2=await page({width:390,height:844}); await D2.goto(U+'#/me?p='+T['사순 특강']);await D2.waitForTimeout(3500);
await D2.fill('#pname','김요셉'); await D2.type('#pbirth','19620701'); await D2.click('#go'); await D2.waitForTimeout(500); await D2.click('#go'); await D2.waitForTimeout(3000);
ok(/같은 분이 계세요/.test(await D2.innerText('#dupw')),'dup → warning'); await D2.screenshot({path:OUT+'/dup_390.png',fullPage:true});
await D2.click('#totag'); await D2.waitForTimeout(1500); ok(await D2.$('#vf')!==null&&(await D2.inputValue('#pname'))==='김요셉','dup → tag mode keeps name');
await D2.setInputFiles('#ph',OUT+'/tag.png').catch(()=>{});
// 긴 이름 한 줄
const L=await page({width:360,height:740}); await L.goto(U+'#/me?p='+T['WYD 홈스테이(개별)']);await L.waitForTimeout(3000);
await L.fill('#pname','황보선우'); await L.type('#pbirth','19901225'); await L.click('#go'); await L.waitForTimeout(500); await L.click('#go'); await L.waitForTimeout(4500);
const w=await L.evaluate(()=>{const e=document.querySelector('.qa-who');return {h:e.getBoundingClientRect().height,fs:getComputedStyle(e).fontSize,t:e.innerText}});
ok(/요한 마리아 비안네/.test(w.t)&&w.h<70,'long name one line '+JSON.stringify(w)); await L.screenshot({path:OUT+'/done_long_360.png'});
// 예전 폰(세례명 없이 기억) → 세례명 채움
await L.evaluate(()=>localStorage.setItem('pd_me',JSON.stringify({id:'2026000000200',name:'홍길동'})));
await L.reload(); await L.waitForTimeout(3500); tx=await L.innerText('.qa'); ok(/홍길동 마리아/.test(tx),'remembered phone gets 세례명'); 
// 봉사자 넓은 화면
const V=await page({width:1366,height:900}); const vc=callOn(V); await V.goto(U+'#/');await V.waitForTimeout(1500); await vc('boot',S);
r=await vc('check',Object.assign({pid:P['사순 특강'],personId:'2026000000203',method:'봉사자 바코드'},S)); ok(r.ok&&r.x.person.bap==='요한 마리아 비안네','staff check returns 세례명');

await V.evaluate(()=>localStorage.setItem('pd_code',JSON.stringify('246810'))); await V.goto(U+'#/scan'); await V.reload(); await V.waitForTimeout(4000);
await V.keyboard.type('2026000000203'); await V.keyboard.press('Enter'); await V.waitForTimeout(3000);
const bn=await V.evaluate(()=>{const e=document.querySelector('#big .bn');return e?{t:e.innerText,h:e.getBoundingClientRect().height,fs:getComputedStyle(e).fontSize}:null});
ok(bn&&/황보선우 요한 마리아 비안네/.test(bn.t)&&bn.h<110,'staff big result one line '+JSON.stringify(bn)); await V.screenshot({path:OUT+'/staff_long.png'});
console.log('errs',A.errs,M.errs,D2.errs,L.errs,V.errs); await br.close();})();
