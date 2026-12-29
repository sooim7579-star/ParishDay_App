// 참여자 QR 출석(12/28): 이름표+이름 한 번, 출석 완료만, 행사 날에만, 밖에서 출석 기록·순위 못 읽음
const {chromium}=require('playwright');
setTimeout(()=>{console.log('TIMEOUT');process.exit(2)},170000).unref();
const U='http://localhost:8766/index.html', OUT=process.argv[2]||'/tmp/qrself';
let LAST=null;const ok=(c,m)=>{ console.log((c?'ok  ':'FAIL')+' '+m+(c||!LAST?'':' :: '+JSON.stringify(LAST))); if(!c) process.exitCode=1; };
const G={code:'246810',pin:'1357'}, S={code:'246810'};
const kst=d=>new Date(d.getTime()+9*3600e3).toISOString().slice(0,10);
const TODAY=kst(new Date()), OTHER=kst(new Date(Date.now()+20*86400e3));
(async()=>{const br=await chromium.launch();
const page=async(vp)=>{const p=await (await br.newContext({viewport:vp||{width:1366,height:900}})).newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));return p;};
const callOn=(P)=>(a,r)=>P.evaluate(([a,r])=>FBAPI.call(a,r).then(x=>({ok:1,x}),e=>({ok:0,e:e.message,badMe:!!e.badMe,notToday:e.notToday||''})),[a,r]).then(x=>{LAST=x.ok?null:x;return x;});
const A=await page(); const call=callOn(A);
await A.goto(U+'#/setup');await A.waitForTimeout(1500);await A.fill('#c1','246810');await A.fill('#c2','1357');await A.click('#ok');await A.waitForTimeout(5000);
await call('boot',G);
const rows=[];for(let i=0;i<5;i++) rows.push({id:String(2026000000100+i),name:['김마리아','이요셉','박안나','최베드로','정루치아'][i],zone:'1구역'});
let r=await call('setSec',Object.assign({newSec:'908172'},G)); ok(r.ok,'setSec');
r=await call('saveRoster',Object.assign({rows},G)); ok(r.ok,'roster');
r=await call('hideMany',Object.assign({people:[{id:'2026000000104'}],why:'시험'},G)); ok(r.ok&&r.x.changed===1,'hide one');
r=await call('savePrograms',Object.assign({programs:[{name:'사순 특강',points:10,date:TODAY},{name:'기념음악회(쁠레나 앙상블)',points:30,date:OTHER},{name:'WYD 홈스테이(개별)',points:40}]},G)); ok(r.ok,'programs');
r=await call('saveSettings',Object.assign({settings:{qrOn:true}},G)); ok(r.ok,'qr on');
// day 맵 없으면(관리자 화면 열기 전) 준비 중 안내
{const tk=(await call('boot',G)).x.programs.find(p=>p.name==='WYD 홈스테이(개별)').token;
 await A.evaluate(()=>{const {F,db}=window.__PDFB;return F.setDoc(F.doc(db,'pub/config'),{day:F.deleteField()},{merge:true})});
 const X=await page(); const xc=callOn(X); await X.goto(U+'#/me');await X.waitForTimeout(1500);
 let q=await xc('publicProgram',{token:tk}); ok(q.ok&&q.x.ready===false,'no day map → ready false');
 q=await xc('self',{token:tk,personId:'2026000000101',name:'이요셉'}); ok(!q.ok&&/준비/.test(q.e),'no day map → self says preparing'); await X.close();}
r=await call('boot',G); const P={},T={}; r.x.programs.filter(p=>p.active).forEach(p=>{P[p.name]=p.id;T[p.name]=p.token;});
ok(Object.values(T).every(Boolean),'tokens '+JSON.stringify(T));
const cfg=await A.evaluate(()=>{const {F,db}=window.__PDFB;return F.getDoc(F.doc(db,'pub/config')).then(s=>s.data().day)});
ok(cfg&&cfg[P['사순 특강']]===Number(TODAY.replace(/-/g,''))&&cfg[P['WYD 홈스테이(개별)']]===0,'day map '+JSON.stringify(cfg));
// 신자 폰(코드 없음)
const M=await page({width:390,height:844}); const mc=callOn(M); await M.goto(U+'#/me');await M.waitForTimeout(2000); await mc('secStatus',{});
const rawGet=(path)=>M.evaluate((path)=>{const {F,db}=window.__PDFB;return F.getDoc(F.doc(db,path)).then(()=>'read',e=>'denied:'+e.code)},path);
ok(/denied/.test(await rawGet('sc/s0')),'public cannot read attendance (QR on)');
ok(/denied/.test(await rawGet('pub/rank')),'public cannot read rank (QR on)');
ok(/denied/.test(await rawGet('priv/roster')),'public cannot read roster');
r=await mc('verifyMe',{personId:'2026000000100',name:'김마리아'}); ok(r.ok,'verify right person');
r=await mc('verifyMe',{personId:'2026000000100',name:'김마리'}); ok(!r.ok,'verify wrong name refused: '+(r.e||''));
r=await mc('verifyMe',{personId:'2026000000104',name:'정루치아'}); ok(!r.ok,'verify hidden person refused');
r=await mc('self',{token:T['사순 특강'],personId:'2026000000100',name:'김마리아'}); ok(r.ok&&!r.x.already,'self check today ok');
r=await mc('self',{token:T['사순 특강'],personId:'2026000000100',name:'김마리아'}); ok(r.ok&&r.x.already,'second time → already');
r=await mc('self',{token:T['사순 특강'],personId:'2026000000101',name:'박안나'}); ok(!r.ok&&r.badMe,'wrong name → badMe');
r=await mc('self',{token:T['기념음악회(쁠레나 앙상블)'],personId:'2026000000101',name:'이요셉'}); ok(!r.ok&&r.notToday===OTHER,'other day → notToday');
r=await mc('self',{token:T['WYD 홈스테이(개별)'],personId:'2026000000101',name:'이요셉'}); ok(r.ok&&!r.x.already,'undated program ok');
// 화면을 거치지 않고 직접 쓰기: 다른 날 행사, 숨긴 분
const raw=(tok,pid,person,name,day)=>M.evaluate(async([tok,pid,person,name])=>{const {F,db}=window.__PDFB;let h=0;for(const c of person)h=(h*31+c.charCodeAt(0))>>>0;const sh='s'+(h%64);const k=person+'__'+pid;
  const hex=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(person+'|'+name)))).map(b=>('0'+b.toString(16)).slice(-2)).join('');
  const b=F.writeBatch(db);b.update(F.doc(db,'sc/'+sh),new F.FieldPath(k),{p:person,g:pid,t:F.serverTimestamp(),b:'본인QR'},'last',k,'lh',hex,'lt',tok);
  return b.commit().then(()=>'written',e=>'denied:'+e.code);},[tok,pid,person,name]);
ok(/denied/.test(await raw(T['기념음악회(쁠레나 앙상블)'],P['기념음악회(쁠레나 앙상블)'],'2026000000102','박안나')),'raw self write other day denied');
ok(/denied/.test(await raw(T['사순 특강'],P['사순 특강'],'2026000000104','정루치아')),'raw self write hidden person denied');
ok((await raw(T['사순 특강'],P['사순 특강'],'2026000000102','박안나'))==='written','raw self write today allowed (control)');
// 봉사자 바코드는 그대로 + 봉사자가 먼저 찍은 분이 QR 찍으면 '이미'
const V=await page(); const vc=callOn(V); await V.goto(U+'#/');await V.waitForTimeout(1500); await vc('boot',S);
r=await vc('check',Object.assign({pid:P['사순 특강'],personId:'2026000000103',method:'봉사자 바코드'},S)); ok(r.ok&&!r.x.already,'staff barcode still works');
r=await mc('self',{token:T['사순 특강'],personId:'2026000000103',name:'최베드로'}); ok(r.ok&&r.x.already,'staff-scanned person → QR says already');
r=await call('stats',G); ok(r.ok,'stats ok'); const st=JSON.stringify(r.x||{}); 
r=await call('records',G); ok(r.ok,'records ok'); const recs=(r.x.attendance||r.x.records||[]); console.log('records',recs.length, recs.map(a=>a.method).join(','));
// 연락처
r=await mc('savePhone',{personId:'2026000000100',name:'김마리아',phone:'010-1234-5678',consent:true}); ok(r.ok,'savePhone with consent');
r=await mc('savePhone',{personId:'2026000000101',name:'이요셉',phone:'010-1234-5678',consent:false}); ok(!r.ok,'savePhone without consent refused');
r=await mc('savePhone',{personId:'2026000000101',name:'박안나',phone:'01012345678',consent:true}); ok(!r.ok,'savePhone wrong name denied');
r=await mc('savePhone',{personId:'2026000000104',name:'정루치아',phone:'01012345678',consent:true}); ok(!r.ok,'savePhone hidden denied');
ok(/denied/.test(await rawGet('ph/2026000000100')),'public cannot read phone');
const vRaw=await V.evaluate(()=>{const {F,db}=window.__PDFB;return F.getDoc(F.doc(db,'ph/2026000000100')).then(()=>'read',e=>'denied:'+e.code)}); ok(/denied/.test(vRaw),'staff cannot read phone');
const B=await page(); const bc=callOn(B); await B.goto(U+'#/');await B.waitForTimeout(1500); await bc('boot',G);
r=await B.evaluate(([G])=>FBAPI.call('phoneList',G).then(x=>'ok',e=>'err:'+!!e.needSec),[G]); ok(r==='err:true','admin without 보안 번호 → needSec');
r=await bc('unlockSec',Object.assign({sec:'908172'},G)); r=await bc('phoneList',G); ok(r.ok&&r.x.phones.length===1&&r.x.phones[0].phone==='01012345678','admin+sec sees 1 phone');
r=await bc('phoneWipe',G); ok(r.ok&&r.x.removed===1,'wipe'); r=await bc('phoneList',G); ok(r.ok&&r.x.phones.length===0,'empty after wipe');
// 화면
await M.evaluate(()=>localStorage.removeItem('pd_me'));
await M.goto(U+'#/me?p='+T['사순 특강']);await M.reload();await M.waitForTimeout(3500);
await M.screenshot({path:OUT+'/form_390.png',fullPage:true}); ok(await M.$('#pname')!==null,'form shown for new phone');
await M.click('#sw');await M.waitForTimeout(800);await M.setInputFiles('#ph',OUT+'/tag.png'); await M.waitForTimeout(2500); ok(await M.isVisible('#okid'),'name tag photo read');
await M.fill('#pname','김마리아'); await M.click('#go'); await M.waitForTimeout(900);
ok(await M.isVisible('#askph')&&(await M.innerText('#go'))==='번호 없이 출석하기','no phone → asked once'); await M.evaluate(()=>document.querySelector('.qa-more').open=true); await M.screenshot({path:OUT+'/form_ask_390.png',fullPage:true});
await M.fill('#pphone','010-2222-3333'); await M.click('#go'); await M.waitForTimeout(600); ok(!(await M.$('.qa-who')),'phone without consent → not sent');
await M.click('.qa-ck'); await M.click('#go'); await M.waitForTimeout(4000); ok(/김마리아/.test(await M.innerText('.qa')),'consent + phone → attendance screen');
r=await bc('phoneList',G); ok(r.ok&&r.x.phones.length===1&&r.x.phones[0].phone==='01022223333','phone saved via screen');
await M.evaluate(()=>localStorage.setItem('pd_me',JSON.stringify({id:'2026000000100',name:'김마리아'})));
await M.reload();await M.waitForTimeout(3500); let tx=await M.innerText('.qa'); ok(/이미 출석했어요/.test(tx)&&!/점/.test(tx.replace(/점점/,'')),'already screen, no points'); await M.screenshot({path:OUT+'/already_390.png'});
await M.evaluate(()=>localStorage.setItem('pd_me',JSON.stringify({id:'2026000000101',name:'이요셉'})));
await M.goto(U+'#/me?p='+T['기념음악회(쁠레나 앙상블)']);await M.reload();await M.waitForTimeout(3500); tx=await M.innerText('.qa'); ok(/오늘은 출석이/.test(tx),'not today screen'); await M.screenshot({path:OUT+'/nottoday_390.png'});
const S2=await page({width:360,height:740}); await S2.goto(U+'#/');await S2.evaluate(()=>localStorage.setItem('pd_me',JSON.stringify({id:'2026000000101',name:'이요셉'})));
await S2.goto(U+'#/me?p='+T['사순 특강']);await S2.reload();await S2.waitForTimeout(3500); tx=await S2.innerText('.qa'); ok(/출석 완료/.test(tx)&&/이요셉/.test(tx),'done screen 360'); await S2.screenshot({path:OUT+'/done_360.png'});
const L=await page({width:390,height:844}); await L.goto(U+'#/');await L.evaluate(()=>localStorage.setItem('pd_me',JSON.stringify({id:'2026000000102',name:'박안나'})));
await L.goto(U+'#/me?p='+T['WYD 홈스테이(개별)']);await L.reload();await L.waitForTimeout(3500); await L.screenshot({path:OUT+'/done_390.png'});
const ov=await L.evaluate(()=>document.documentElement.scrollHeight>innerHeight+1||document.documentElement.scrollWidth>innerWidth+1); ok(!ov,'no overflow 390');
// QR 끄면 안 됨
r=await call('saveSettings',Object.assign({settings:{qrOn:false}},G));
r=await mc('self',{token:T['WYD 홈스테이(개별)'],personId:'2026000000100',name:'김마리아'}); ok(!r.ok,'qr off → refused');
console.log('errs',A.errs,M.errs,V.errs,S2.errs,L.errs); await br.close();})();
