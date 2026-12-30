var CUR=null;
// 내일 시연 순서를 실제와 같은 상태에서 여러 번(12/29 대표님 "몇백번이라도"). 결과는 한 줄씩 log.jsonl
// node tests/demo-loop-firebase.js setup <옛명단.xlsx> <시험파일.xlsx> <out>
// node tests/demo-loop-firebase.js run <from> <to> <시험파일.xlsx> <out>
const {chromium}=require('playwright');const fs=require('fs');
const U='http://localhost:8767/index.html',G={code:'246810',pin:'1357'},SEC='908172';
const NET={'LTE':{latency:40,downloadThroughput:10000*128,uploadThroughput:5000*128},'보통 3G':{latency:150,downloadThroughput:1600*128,uploadThroughput:750*128},'느린 3G':{latency:400,downloadThroughput:400*128,uploadThroughput:200*128}};
const kst=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const mode=process.argv[2];let OUT_='/tmp';
(async()=>{const br=await chromium.launch();
const pg=async(vp,net,st)=>{const c=await br.newContext(Object.assign({viewport:vp||{width:1366,height:900}},st?{storageState:st}:{}));const p=await c.newPage();p.ctx=c;p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('dialog',d=>d.accept());p.logs=[];p.on('console',m=>{p.logs.push(((Date.now()/1000)%10000).toFixed(1)+' '+m.type()+' '+m.text().slice(0,160));if(p.logs.length>60)p.logs.shift();});await p.addInitScript(()=>{setInterval(()=>{if(window.FBAPI&&!FBAPI.call.__w){const o=FBAPI.call;const f=function(a,r){const t=Date.now();console.log('CALL '+a);return o.call(this,a,r).then(x=>{console.log('DONE '+a+' '+(Date.now()-t)+'ms');return x},e=>{console.log('ERR '+a+' '+e.message);throw e})};f.__w=1;FBAPI.call=f}},1)});if(net){const s=await c.newCDPSession(p);await s.send('Network.enable');await s.send('Network.emulateNetworkConditions',Object.assign({offline:false},NET[net]));}return p;};
const callOn=P=>(a,r)=>P.evaluate(([a,r])=>FBAPI.call(a,r).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[a,r]);
const login=async(A)=>{await A.goto(U+'#/');await A.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'));localStorage.setItem('pd_pin',JSON.stringify('1357'))});};
const admin=async(A)=>{await A.goto(U+'#/admin');await A.reload();await A.waitForSelector('#saveP',{timeout:30000});await A.waitForTimeout(800);};
const sec=async(A,wrong,steps)=>{let seen=false;for(let k=0;k<20;k++){await A.waitForTimeout(500);if(await A.isVisible('#secIn').catch(()=>false)){seen=true;break;}if(/성공: 명단|프로그램 저장됨|지웠어요|실패|안 됐어요/.test(await A.evaluate(()=>document.body.innerText)))break;}if(seen){if(wrong){await A.fill('#secIn','111111');await A.click('#secOk');await A.waitForTimeout(2500);const m=await A.innerText('#secRes').catch(()=>'');steps.push('틀린보안번호:'+(/맞지 않아요/.test(m)?'안내':'?'+m.slice(0,40)));await A.waitForTimeout(3500);}await A.fill('#secIn',SEC);await A.click('#secOk');steps.push('보안번호');}};
const waitToast=async(A,re,ms)=>{for(let i=0;i<(ms||60);i++){const t=await A.evaluate(()=>{const e=document.getElementById('toast');return e&&!e.classList.contains('hidden')?e.innerText:'';});if(re.test(t))return t.match(re)[0];if(/실패|안 됨|안 됐어요/.test(t)){const m=t.match(/(실패[^\n]*\n?[^\n]*|저장 안 됨[^\n]*\n?[^\n]*|안 됐어요[^\n]*\n?[^\n]*)/);return 'ERR '+(m?m[0]:'');}await A.waitForTimeout(1000);}return 'TIMEOUT';};
const upload=async(A,file,wrong,steps)=>{await admin(A);await A.setInputFiles('#file',file);await A.waitForSelector('#up',{timeout:20000});await A.click('#up');await sec(A,wrong,steps);const r=await waitToast(A,/성공: 명단 저장됨[^\n]*/,90);steps.push('올리기:'+r.slice(0,40));if(!/성공/.test(r)){steps.push('버튼:'+(await A.innerText('#up').catch(()=>'없음'))+' 보안창:'+(await A.isVisible('#secIn').catch(()=>false))+' 해시:'+(await A.evaluate(()=>location.hash)));await A.screenshot({path:OUT_+'/upfail_'+Date.now()+'.png'}).catch(()=>{});}return /성공/.test(r);};
if(mode==='setup'){const [,,,OLD,TF,OUT]=process.argv;const A=await pg();CUR=A;const call=callOn(A);
 await A.goto(U+'#/setup');await A.waitForTimeout(1500);await A.fill('#c1','246810');await A.fill('#c2','1357');await A.click('#ok');await A.waitForTimeout(5000);
 await login(A);await admin(A);   // 처음 열면 50주년 14개 자동
 await call('boot',G);const r0=await call('setSec',Object.assign({newSec:SEC},G));console.log('setSec',r0.ok);
 await admin(A);   // 보안 번호 정한 뒤 열면 잠금 3개
 const st=[];await A.evaluate(()=>localStorage.removeItem('pd_secAt'));console.log('옛 명단(생년월일 없음)',await upload(A,OLD,false,st),st.join(' | '));
 const b=(await call('boot',G)).x;const cfg=await A.evaluate(()=>FBAPI.call('boot',{code:'246810',pin:'1357'}).then(x=>x.settings));
 console.log('명단',b.roster.length,'행사',b.programs.filter(p=>p.active).length,'fdOn',cfg.fdOn,'qrOn',cfg.qrOn,'잠금',JSON.stringify(Object.keys((await A.evaluate(()=>window.__PDFB&&window.__PDFB.F.getDoc(window.__PDFB.F.doc(window.__PDFB.db,'pub/config')).then(s=>s.data().lock||{})))||{})));
 await A.ctx.storageState({path:OUT+'/admin-state.json'});await br.close();return;}
// run
const [,,,FROM,TO,TF,OUT]=process.argv;OUT_=OUT;let shared=null;
for(let i=+FROM;i<+TO;i++){const t0=Date.now();const steps=[];clearTimeout(global.WD);global.WD=setTimeout(async()=>{let w='';try{if(CUR){await CUR.screenshot({path:OUT+'/hang_'+i+'.png',fullPage:true});w=await CUR.evaluate(()=>location.hash+' '+document.body.innerText.replace(/\s+/g,' ').slice(0,200));}}catch(e){w='화면 못 읽음 '+e.message}fs.appendFileSync(OUT+'/log.jsonl',JSON.stringify({i,ok:false,why:'8분 넘게 멈춤 | '+w,v:{},errs:[],steps})+'\n');console.log(i,'FAIL 멈춤');process.exit(3);},480000);global.WD_I=i;const v={fresh:i%2===0,wrong:i%3===0,order:i%4,today:i%5===0,input:i%6,net:['LTE','보통 3G','느린 3G'][i%3],back:i%7===0};let ok=false,why='';const pages=[];
 try{
  let A;CUR=null;if(v.fresh||!shared){A=await pg();await login(A);pages.push(A);}else A=shared;CUR=A;const call=callOn(A);
  if(v.fresh)await A.evaluate(()=>localStorage.removeItem('pd_secAt'));
  // 앞 회차가 실패해 남은 시연 행사·기록이 있으면 먼저 치움(시험 쪽 정리)
  {const rc=(await call('records',G)).x;const bb=(await call('boot',G)).x;const ds=bb.programs.filter(p=>p.name==='시연').map(p=>p.id);const keys=rc.attendance.filter(a=>ds.includes(a.pid)).map(a=>a.key);
   if(keys.length){await call('unlockSec',Object.assign({sec:SEC},G));const d=await call('delAtt',Object.assign({keys},G));steps.push('앞회차정리 기록'+keys.length+(d.ok?'':' '+d.e));}
   if(ds.length){const keep=bb.programs.filter(p=>p.active&&p.name!=='시연');const s2=await call('savePrograms',Object.assign({programs:keep},G));steps.push('앞회차정리 행사'+ds.length+(s2.ok?'':' '+s2.e));}
   await A.evaluate(()=>localStorage.removeItem('pd_secAt'));}
  const base=(await call('stats',G)).x.totals;
  const addDemo=async()=>{await admin(A);await A.click('#addP');await A.waitForTimeout(300);const n=await A.$$eval('#plist input.nm',x=>x.length);const last=(await A.$$('#plist input.nm'))[n-1];await last.fill('시연');await A.click('#plist [data-m="'+(n-1)+'"]');await A.waitForTimeout(200);if(v.today){await A.fill('#plist [data-d="'+(n-1)+'"]',kst());}await A.click('#saveP');await sec(A,false,steps);const r=await waitToast(A,/프로그램 저장됨/,40);steps.push('시연추가'+(v.today?'(오늘)':'')+':'+r.slice(0,30));if(!/저장됨/.test(r))throw new Error('시연 추가 실패 '+r);};
  const up=async()=>{if(!await upload(A,TF,v.wrong,steps))throw new Error('시험 파일 올리기 실패');};
  if(v.order===0){await up();await addDemo();}else if(v.order===1){await addDemo();await up();}else if(v.order===2){await up();await up();await addDemo();}else{await addDemo();await A.goto(U+'#/');await A.waitForTimeout(1500);await up();}
  // QR 인쇄 화면에 시연이 보이는지 + 주소
  await A.goto(U+'#/print/qr');await A.reload();await A.waitForTimeout(3500);const qrt=await A.innerText('body');if(!/시연/.test(qrt))throw new Error('QR 인쇄에 시연 없음');
  const bt=(await call('boot',G)).x;const dl=bt.programs.filter(p=>p.active&&p.name==='시연');if(dl.length!==1)throw new Error('시연이 '+dl.length+'개');const demo=dl[0];if(!demo)throw new Error('시연 행사 없음');const tok=demo.token;
  // 현황판을 먼저 열어 둠(대표님처럼 PC에 띄워 놓고 폰으로 찍기)
  const S=await pg();pages.push(S);await login(S);await S.goto(U+'#/board');await S.reload();await S.waitForTimeout(4000);
  // 신자 폰
  const M=await pg({width:390,height:844},v.net);pages.push(M);const tq=Date.now();await M.goto(U+'#/me?p='+tok);await M.waitForSelector('#pname',{timeout:60000});steps.push('QR화면 '+((Date.now()-tq)/1000).toFixed(1)+'s '+v.net);
  if(v.back){await M.fill('#pname','테스트');await M.goto('about:blank');await M.waitForTimeout(500);await M.goto(U+'#/me?p='+tok);await M.waitForSelector('#pname',{timeout:60000});steps.push('나갔다옴');}
  const press=async()=>{await M.click('#go');await M.waitForTimeout(400);if(await M.isVisible('#askph')&&!(await M.$eval('#go',b=>b.disabled))&&/번호 없이/.test(await M.innerText('#go')))await M.click('#go');};
  const waitRes=async()=>{await M.waitForFunction(()=>{const q=document.querySelector('.qa');const f=document.getElementById('fmsg');return /출석 완료|이미 출석|찾지 못/.test(q?q.innerText:'')||(f&&!f.hidden&&/넣어 주세요|인터넷|확인이 안/.test(f.innerText));},null,{timeout:60000}).catch(()=>{});return (await M.innerText('.qa')).replace(/\s+/g,' ');};
  const fill=async(n,b)=>{await M.fill('#pname',n);await M.fill('#pbirth','');await M.type('#pbirth',b);};
  let tx;
  if(v.input===0){await fill('테스트','20000101');await press();}
  else if(v.input===1){await fill(' 테 스 트 ','2000.01.01');await press();}
  else if(v.input===2){await fill('테스트','20000102');await press();tx=await waitRes();steps.push('틀린생년월일:'+(/찾지 못/.test(tx)?'찾지못함안내':'?'));await fill('테스트','20000101');await M.click('#go');}
  else if(v.input===3){await fill('테스트','20000101');await M.fill('#pphone','01099990000');await M.click('.qa-ck');await M.click('#go');}
  else if(v.input===4){await fill('테스트','20000101');await M.fill('#pphone','01099990000');await M.click('#go');await M.waitForTimeout(800);steps.push('동의안함:'+(/동의 칸/.test(await M.innerText('body'))?'안내':'?'));await M.click('.qa-ck');await M.click('#go');}
  else {await fill('테스트','2000-1-1');await M.click('#go');await M.waitForTimeout(500);const f=await M.innerText('#fmsg').catch(()=>'');steps.push('짧은생년월일:'+(/8자리/.test(f)?'8자리안내':'?'+f));await fill('테스트','20000101');await press();}
  tx=await waitRes();const tOk=Date.now();if(!/출석 완료/.test(tx))throw new Error('출석 안 됨: '+tx.slice(-120));steps.push('출석완료');
  await M.goto(U+'#/me?p='+tok);await M.reload();await M.waitForFunction(()=>/이미 출석|출석 완료/.test((document.querySelector('.qa')||{}).innerText||''),null,{timeout:60000}).catch(()=>{});if(!/이미 출석/.test(await M.innerText('.qa')))throw new Error('다시 찍기: '+(await M.innerText('.qa')).slice(0,80));steps.push('다시찍기=이미');
  // 현황판
  let bdOk=false;const tb=Date.now();for(let k=0;k<40;k++){const bdt=await S.innerText('body');if(/시연\s*\n\s*1\s*\n/.test(bdt)){bdOk=true;break;}await S.waitForTimeout(1000);}
  if(!bdOk)throw new Error('열어 둔 현황판에 시연 1명이 40초 안에 안 보임');steps.push('열어둔 현황판 시연 1명 '+((Date.now()-tb)/1000).toFixed(0)+'s');
  const F2=await pg();pages.push(F2);await login(F2);const st=(await callOn(F2)('stats',G)).x;const c=(st.programs||[]).find(p=>p.id===demo.id);if(!c||c.count!==1)throw new Error('새로 연 통계 시연 '+(c&&c.count));
  const ca=((await call('stats',G)).x.programs||[]).find(p=>p.id===demo.id);steps.push('관리자창 통계 '+(ca&&ca.count));
  // 시연 기록 지우기(자료 고치기 화면)
  await A.goto(U+'#/fix');await A.reload();await A.waitForSelector('#fp',{timeout:30000});await A.selectOption('#fp',demo.id);await A.waitForTimeout(500);await A.check('#all');await A.click('#delSel');await sec(A,false,steps);const dr=await waitToast(A,/출석 1건을 지웠어요/,40);steps.push('기록지움:'+dr.slice(0,20));if(!/지웠어요/.test(dr))throw new Error('기록 지우기 '+dr);
  // 시연 행사 빼기(관리자 프로그램)
  await admin(A);const names=await A.$$eval('#plist input.nm',x=>x.map(e=>e.value));const di=names.indexOf('시연');await A.click('#plist [data-x="'+di+'"]');await A.waitForTimeout(300);await A.click('#saveP');await sec(A,false,steps);const pr=await waitToast(A,/프로그램 저장됨/,40);steps.push('시연뺌:'+pr.slice(0,20));
  steps.push('…새창통계');const after=(await callOn(F2)('stats',G)).x;steps.push('…boot');if((await call('boot',G)).x.programs.some(p=>p.active&&p.name==='시연'))throw new Error('시연 남음');if(after.totals.totalChecks!==base.totalChecks||after.totals.participants!==base.participants)throw new Error('통계 되돌아오지 않음 '+JSON.stringify(after.totals)+' vs '+JSON.stringify(base));
  steps.push('…boot2');const b2=(await call('boot',G)).x;steps.push('…닫기');if(b2.programs.filter(p=>p.active).length!==14)throw new Error('행사 수 '+b2.programs.filter(p=>p.active).length);
  ok=true;if(!v.fresh)shared=A;else if(!shared)shared=A;
 }catch(e){why=String(e.message||e).slice(0,300);try{const P=pages[pages.length-1];if(P)await P.screenshot({path:OUT+'/fail_'+i+'.png',fullPage:true});if(CUR){await CUR.screenshot({path:OUT+'/fail_'+i+'_admin.png',fullPage:true});require('fs').writeFileSync(OUT+'/fail_'+i+'_admin_log.txt',(CUR.logs||[]).join('\n'));why+=' | 관리자창 '+(await CUR.evaluate(()=>location.hash+' code='+localStorage.getItem('pd_code')+' toast='+((document.getElementById('toast')||{}).innerText||'').replace(/\s+/g,' ').slice(0,80)));}}catch(_){}}
 const errs=pages.flatMap(p=>p.errs);for(const p of pages)if(p!==shared)await Promise.race([p.ctx.close().catch(()=>{}),new Promise(r=>setTimeout(()=>{steps.push('창닫기20초넘음');r()},20000))]);
 fs.appendFileSync(OUT+'/log.jsonl',JSON.stringify({i,ok,why,v,errs,s:((Date.now()-t0)/1000).toFixed(0),steps})+'\n');console.log(i,ok?'ok':'FAIL',why.slice(0,150));
 if(!ok&&shared){await shared.ctx.close().catch(()=>{});shared=null;}
}
clearTimeout(global.WD);await br.close();})();
