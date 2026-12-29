// 자료 고치기·관리자 기능을 화면에서 하나씩(12/30 대표님 "메뉴마다 다 시험해봐"). 두 번째 시험 서버(8768)
const {chromium}=require('playwright');setTimeout(()=>{console.log('TIMEOUT');process.exit(2)},580000).unref();
const U=process.env.PDU||'http://localhost:8768/index.html',G={code:'246810',pin:'1357'},S={code:'246810'},SEC='908172';
const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)process.exitCode=1;};
(async()=>{const br=await chromium.launch();
const pg=async(vp)=>{const c=await br.newContext({viewport:vp||{width:1366,height:900},acceptDownloads:true});const p=await c.newPage();p.ctx=c;p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('dialog',d=>{d.type()==='prompt'?d.accept('이사'):d.accept();});return p;};
const callOn=P=>(a,r)=>P.evaluate(([a,r])=>FBAPI.call(a,r).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[a,r]);
const A=await pg(process.env.PHONE?{width:390,height:844}:undefined),call=callOn(A);
await A.goto(U+'#/setup');await A.waitForTimeout(1500);await A.fill('#c1','246810');await A.fill('#c2','1357');await A.click('#ok');await A.waitForTimeout(5000);
await A.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'));localStorage.setItem('pd_pin',JSON.stringify('1357'))});
await A.goto(U+'#/admin');await A.reload();await A.waitForSelector('#saveP',{state:'attached',timeout:30000});
await call('boot',G);await call('setSec',Object.assign({newSec:SEC,sec:''},G));await call('unlockSec',Object.assign({sec:SEC},G));
const rows=[];for(let i=0;i<50;i++)rows.push({id:String(2026000002000+i),name:'신자'+i,zone:(1+i%8)+'구역'});
ok((await call('saveRoster',Object.assign({rows,has:{zone:true}},G))).ok,'명단 50명');
let b=(await call('boot',G)).x;const progs=b.programs.filter(p=>p.active&&!p.locked);const P0=progs[0],P1=progs[1];
for(let i=0;i<10;i++)await call('check',Object.assign({pid:P0.id,personId:rows[i].id,method:'봉사자 바코드'},S));
const toastOf=async(P,re,n)=>{for(let i=0;i<(n||30);i++){const t=await P.evaluate(()=>{const e=document.getElementById('toast');return e&&!e.classList.contains('hidden')?e.innerText.replace(/\s+/g,' '):''});if(re.test(t))return t;if(await P.isVisible('#secIn').catch(()=>false)){await P.fill('#secIn',SEC);await P.click('#secOk');}await P.waitForTimeout(500);}return 'none';};
const openAll=async()=>{await A.waitForTimeout(1500);let n=0;for(let i=0;i<30;i++){const l=A.locator('.card.fold:not(.open) > h2');if(!(await l.count()))break;await l.first().click({timeout:5000}).then(()=>n++).catch(()=>{});await A.waitForTimeout(150);}const left=await A.locator('.card.fold:not(.open)').count();console.log((left?'FAIL':'ok  ')+' 휴대폰 접힌 칸 '+n+'개 눌러 열기, 남은 것 '+left);};
const att=async()=>(await call('records',G)).x.attendance;
const fix=async(tab)=>{await A.evaluate(t=>localStorage.setItem('pd_fixTab',JSON.stringify(t)),tab);await A.goto(U+'#/fix');await A.reload();await A.waitForSelector('#fbody',{timeout:30000});await A.waitForTimeout(800);};
// 1) 신자 고치기(출석 기록 줄의 이름 → 신자 창)
await fix('att');await A.click('#alist [data-pe="'+rows[0].id+'"]');await A.waitForSelector('#en');await A.fill('#en','신자0고침');await A.click('#esave');
ok(/고쳤어요/.test(await toastOf(A,/고쳤어요|안 됐어요/)),'신자 이름 고치기');b=(await call('boot',G)).x;ok(b.roster.find(p=>p.id===rows[0].id).name==='신자0고침','명단에 고친 이름');
// 2) 신자 창에서 빠진 출석 추가 → 지우기 → 휴지통 복원
await fix('att');await A.click('#alist [data-pe="'+rows[1].id+'"]');await A.waitForSelector('#addR');await A.click('#addR');await A.waitForSelector('#mp');await A.selectOption('#mp',P1.id);await A.click('#mok');
ok(/넣었어요/.test(await toastOf(A,/넣었어요|안 됐어요/)),'빠진 출석 추가');let a=await att();ok(a.filter(x=>x.id===rows[1].id).length===2,'출석 2건');
await fix('att');await A.click('#alist [data-pe="'+rows[1].id+'"]');await A.waitForSelector('[data-rd]');await A.click('[data-rd="0"]');
ok(/지웠어요/.test(await toastOf(A,/지웠어요|안 됐어요/)),'신자 창에서 출석 지우기');a=await att();ok(a.filter(x=>x.id===rows[1].id).length===1,'1건 남음');
await fix('trash');await A.waitForSelector('[data-r]');await A.click('[data-r="0"]');ok(/복원했어요/.test(await toastOf(A,/복원했어요|안 됐어요|안 돼요/)),'휴지통에서 복원');a=await att();ok(a.filter(x=>x.id===rows[1].id).length===2,'복원 뒤 2건');
// 3) 출석 추가(이름으로 찾기)
await fix('att');await A.click('#addA');await A.waitForSelector('#mq');await A.fill('#mq','신자20');await A.waitForTimeout(300);await A.click('#mres [data-id="'+rows[20].id+'"]');await A.selectOption('#mp',P0.id);await A.click('#mok');
ok(/넣었어요/.test(await toastOf(A,/넣었어요|안 됐어요/)),'출석 추가(이름 찾기)');a=await att();ok(a.some(x=>x.id===rows[20].id),'추가됨');
// 4) 행사로 골라 지우기
await fix('att');await A.selectOption('#fp',P1.id);await A.waitForTimeout(300);await A.check('#all');await A.click('#delSel');ok(/지웠어요/.test(await toastOf(A,/지웠어요|안 됐어요/)),'행사로 골라 지우기');a=await att();ok(!a.some(x=>x.pid===P1.id),'그 행사 기록 없음');
// 5) 숨기기
await fix('att');await A.click('#alist [data-pe="'+rows[2].id+'"]');await A.waitForSelector('#edel');await A.click('#edel');ok(/숨겼어요/.test(await toastOf(A,/숨겼어요|안 됐어요/)),'한 분 숨기기');
b=(await call('boot',G)).x;ok(!b.roster.some(p=>p.id===rows[2].id),'숨긴 분은 명단에서 안 보임');
let st=(await call('stats',G)).x;ok(!(st.people||[]).some(p=>p.id===rows[2].id),'숨긴 분 통계에서 빠짐');
const sc=await call('check',Object.assign({pid:P0.id,personId:rows[2].id,method:'봉사자 바코드'},S));ok(!sc.ok||sc.x.hidden||/숨긴/.test(JSON.stringify(sc)),'숨긴 분 찍으면 안내 '+JSON.stringify(sc).slice(0,100));
// 6) 출석 모두 지우기 → 백업 → 복원
const n0=(await att()).length;await fix('att');await A.click('#wipe');await A.waitForSelector('#wb');const dl=A.waitForEvent('download',{timeout:30000});await A.click('#wb');const d1=await dl;const fp1=await d1.path();const hd=require('fs').readFileSync(fp1).slice(0,2).toString();ok(hd==='PK','지우기 전 엑셀 백업 받아짐 (이름:'+d1.suggestedFilename()+', 크기 '+require('fs').statSync(fp1).size+')');
await A.fill('#wp','1357');await A.waitForTimeout(300);await A.click('#wgo');ok(/지웠어요|모두/.test(await toastOf(A,/지웠어요|안 됐어요|모두/)),'출석 모두 지우기');ok((await att()).length===0,'0건');
await fix('trash');await A.waitForSelector('[data-r]');await A.click('[data-r="0"]');await toastOf(A,/복원했어요|안 됐어요|안 돼요/);ok((await att()).length===n0,'모두 지운 것 복원 '+(await att()).length+'/'+n0);
// 7) 행사 정보 저장
await A.goto(U+'#/admin');await A.reload();await A.waitForSelector('#pa',{state:'attached',timeout:30000});await openAll();await A.fill('#pa','시험본당');await A.click('#saveS');ok(/저장/.test(await toastOf(A,/저장|안 됨/)),'행사 정보 저장');ok((await call('boot',G)).x.settings.parishName==='시험본당','본당 이름 바뀜');
// 8) 코드·비밀번호 바꾸기 → 옛 코드 막힘 → 되돌리기
await A.goto(U+'#/admin');await A.reload();await A.waitForSelector('#nc',{state:'attached',timeout:30000});await openAll();await A.fill('#nc','135791');await A.fill('#np','2468');await A.click('#saveK');
for(let i=0;i<10;i++){if(await A.isVisible('#secIn').catch(()=>false)){await A.fill('#secIn',SEC);await A.click('#secOk');}await A.waitForTimeout(700);}
const kr=await A.innerText('#kres').catch(()=>'');ok(/바뀌|바꿨/.test(kr),'코드·비밀번호 바꾸기 '+kr.replace(/\s+/g,' ').slice(0,60));
const V=await pg();await V.goto(U+'#/');await V.waitForTimeout(2000);const vc=callOn(V);ok(!(await vc('boot',{code:'246810'})).ok&&(await vc('boot',{code:'135791'})).ok,'옛 코드 안 됨·새 코드 됨');
let back=await call('changeSecrets',{code:'135791',pin:'2468',newCode:'246810',newPin:'1357'});if(!back.ok){await call('unlockSec',{code:'135791',pin:'2468',sec:SEC});back=await call('changeSecrets',{code:'135791',pin:'2468',newCode:'246810',newPin:'1357'});}
ok((await vc('boot',{code:'246810'})).ok,'원래 코드로 되돌림 '+(back.e||''));
await A.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'));localStorage.setItem('pd_pin',JSON.stringify('1357'))});
// 9) 보안 번호 바꾸기 → 되돌리기
await A.goto(U+'#/admin');await A.reload();await A.waitForSelector('#saveSec',{state:'attached',timeout:30000});await openAll();await A.fill('#sc0',SEC);await A.fill('#sc1','11223344');await A.fill('#sc2','11223344');await A.click('#saveSec');await A.waitForTimeout(3000);
const sr=await A.innerText('#secres').catch(()=>'');ok(/바뀌|바꿨|정했/.test(sr),'보안 번호 바꾸기 '+sr.replace(/\s+/g,' ').slice(0,60));
await A.goto(U+'#/admin');await A.reload();await A.waitForSelector('#saveSec',{state:'attached',timeout:30000});await openAll();await A.fill('#sc0','11223344');await A.fill('#sc1',SEC);await A.fill('#sc2',SEC);await A.click('#saveSec');await A.waitForTimeout(3000);ok(/바뀌|바꿨|정했/.test(await A.innerText('#secres').catch(()=>'')),'보안 번호 되돌림');
// 10) 잠그기·풀기
await A.goto(U+'#/admin');await A.reload();await A.waitForSelector('#lockCard [data-lk]',{state:'attached',timeout:30000});await openAll();await A.locator('#lockCard [data-lk]').first().click();await A.waitForTimeout(400);await A.click('#saveL');await A.waitForTimeout(2500);
b=(await call('boot',G)).x;const lockedP=b.programs.filter(p=>p.active).find(p=>p.locked);ok(!!lockedP,'행사 잠그기 '+(lockedP&&lockedP.name));
if(lockedP){const lc=await call('check',Object.assign({pid:lockedP.id,personId:rows[30].id,method:'봉사자 바코드'},S));ok(!lc.ok,'잠근 행사는 찍기 안 됨: '+(lc.e||'').slice(0,40));
 await A.goto(U+'#/admin');await A.reload();await A.waitForSelector('#lockCard [data-lk]',{state:'attached',timeout:30000});await openAll();await A.evaluate(()=>localStorage.removeItem('pd_secAt'));await A.locator('#lockCard [data-lk="'+lockedP.id+'"]').click();await A.waitForTimeout(400);await A.click('#saveL');
 for(let i=0;i<10;i++){if(await A.isVisible('#secIn').catch(()=>false)){await A.fill('#secIn',SEC);await A.click('#secOk');}await A.waitForTimeout(700);}
 b=(await call('boot',G)).x;ok(!b.programs.find(p=>p.id===lockedP.id).locked,'잠금 풀기(보안 번호)');}
// 11) 추첨
await call('saveSettings',Object.assign({settings:{drawAll:false,drawPts:true,drawMin:1}},G));
const Bd=await pg();await Bd.goto(U+'#/');await Bd.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'));localStorage.setItem('pd_pin',JSON.stringify('1357'))});await Bd.goto(U+'#/board');await Bd.reload();await Bd.waitForTimeout(4000);
await Bd.click('#draw');await Bd.waitForTimeout(4000);const dr=(await call('records',G)).x.draws;ok(dr.length>=1,'추첨 1명 뽑힘 '+dr.length);
// 12) 엑셀 내려받기(현황판·개인별·연락처)
let d=Bd.waitForEvent('download',{timeout:30000});await Bd.click('#csv');ok(/xlsx$|download/.test((await d).suggestedFilename()),'현황판 엑셀 '+(await d).suggestedFilename());
await Bd.goto(U+'#/people');await Bd.reload();await Bd.waitForTimeout(4000);d=Bd.waitForEvent('download',{timeout:30000});await Bd.click('#xl');ok(/xlsx$|download/.test((await d).suggestedFilename()),'개인별 집계 엑셀 '+(await d).suggestedFilename());
await A.goto(U+'#/admin');await A.reload();await A.waitForSelector('#phDl',{state:'attached',timeout:30000});await openAll();d=A.waitForEvent('download',{timeout:30000});await A.click('#phDl');for(let i=0;i<6;i++){if(await A.isVisible('#secIn').catch(()=>false)){await A.fill('#secIn',SEC);await A.click('#secOk');}await A.waitForTimeout(500);}
const d3=await d.catch(()=>null);ok(!!d3,'연락처 엑셀 '+(d3?d3.suggestedFilename():'없음'));
// 13) 이름표·QR 인쇄 화면
await A.goto(U+'#/print/tags');await A.reload();await A.waitForTimeout(4000);ok((await A.$$('svg')).length>=40,'이름표 인쇄 화면 바코드 '+(await A.$$('svg')).length);
await A.goto(U+'#/print/qr');await A.reload();await A.waitForTimeout(4000);ok((await A.$$('.qrcard')).length>=14,'QR 인쇄 화면 '+(await A.$$('.qrcard')).length);
console.log('errs',A.errs,V.errs,Bd.errs);await br.close();})();
