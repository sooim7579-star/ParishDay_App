// 대표님이 누르는 순서 그대로 전체 점검(12/29). 실제 크기 명단 파일 경로를 인자로(저장소에는 명단 없음)
// node tests/full-flow-firebase.js <명단.xls> <sample.json> <out>
const {chromium}=require('playwright');setTimeout(()=>{console.log('TIMEOUT');process.exit(2)},560000).unref();
const fs=require('fs');const [XLS,SJ,OUT]=process.argv.slice(2);const SM=JSON.parse(fs.readFileSync(SJ));
const U='http://localhost:8766/index.html',G={code:'246810',pin:'1357'},S={code:'246810'},SEC='908172';
let LAST=null;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m+(c||!LAST?'':' :: '+JSON.stringify(LAST).slice(0,300)));if(!c)process.exitCode=1;};
(async()=>{const br=await chromium.launch();
const pg=async(vp)=>{const p=await (await br.newContext({viewport:vp||{width:1366,height:900}})).newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));return p;};
const callOn=P=>(a,r)=>P.evaluate(([a,r])=>FBAPI.call(a,r).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[a,r]).then(x=>{LAST=x.ok?null:x;return x;});
const A=await pg(),call=callOn(A);
await A.goto(U+'#/setup');await A.waitForTimeout(1500);await A.fill('#c1','246810');await A.fill('#c2','1357');await A.click('#ok');await A.waitForTimeout(5000);
await call('boot',G);ok((await call('setSec',Object.assign({newSec:SEC},G))).ok,'보안 번호 정하기');
await A.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'));localStorage.setItem('pd_pin',JSON.stringify('1357'));localStorage.removeItem('pd_secAt')});
const raw=(P,path)=>P.evaluate(p=>{const {F,db}=window.__PDFB;return F.getDoc(F.doc(db,p)).then(s=>s.exists()?s.data():null)},path);
async function uploadUI(file,label,{wrongFirst}={}){
  await A.goto(U+'#/admin');await A.reload();await A.waitForSelector('#file',{timeout:20000});
  await A.setInputFiles('#file',file);await A.waitForSelector('#up',{timeout:20000});
  const t0=Date.now();await A.click('#up');await A.waitForTimeout(1500);
  if(await A.$('#secIn')){
    if(wrongFirst){await A.fill('#secIn','111111');await A.click('#secOk');await A.waitForTimeout(2500);const m=await A.innerText('#secRes').catch(()=>'');ok(/맞지 않아요/.test(m),label+': 틀린 보안 번호 → 맞지 않아요 안내');}
    await A.fill('#secIn',SEC);await A.click('#secOk');}
  for(let i=0;i<240;i++){await A.waitForTimeout(1000);const tx=await A.evaluate(()=>document.body.innerText);if(/성공: 명단 저장됨|실패: 명단 저장 안 됨/.test(tx)){const m=tx.match(/(성공: 명단 저장됨[^\n]*\n?[^\n]*|실패: 명단 저장 안 됨[^\n]*\n?[^\n]*)/);console.log('   ',label,((Date.now()-t0)/1000).toFixed(0)+'s',m&&m[0].replace(/\n/g,' '));return /성공/.test(tx);}}
  return false;}
// 0) 처음 관리자 화면: 꺼짐 안내
await A.goto(U+'#/admin');await A.reload();await A.waitForSelector('#rosterCard',{timeout:20000});
ok(/아직 꺼져 있어요/.test(await A.innerText('#rosterCard')),'관리자: 이름·생년월일 찾기 꺼짐 안내 보임');
await (await A.$('#rosterCard')).screenshot({path:OUT+'/관리자_찾기꺼짐안내.png'});
// 1) 원본 명단 올리기(틀린 보안 번호 먼저)
ok(await uploadUI(XLS,'원본 1차',{wrongFirst:true}),'원본 명단 올리기 성공');
let cfg=await raw(A,'pub/config');ok(cfg.fdOn===true,'원본 올린 뒤 이름·생년월일 찾기 켜짐');
await A.goto(U+'#/admin');await A.reload();await A.waitForSelector('#rosterCard');ok(/켜져 있어요/.test(await A.innerText('#rosterCard')),'관리자: 켜짐 표시');
let ro=(await raw(A,'priv/roster')).people;ok(Object.keys(ro).length===3999,'명단 3,999명');
ok(Object.values(ro).filter(p=>p.s).length>3500,'세례명 들어감 '+Object.values(ro).filter(p=>p.s).length);
ok(!JSON.stringify(ro).match(/\d{4}-\d{2}-\d{2}/),'명단에 생년월일 없음');
// 2) 382명 숨기기
let r=await call('hideMany',Object.assign({people:SM.hidIds.map(id=>({id})),why:'세례명·생년월일 없음'},G));ok(r.ok&&r.x.changed===382,'382명 숨기기');
// 3) 원본 다시 올리기 → 숨김 유지
ok(await uploadUI(XLS,'원본 2차'),'원본 다시 올리기');
ro=(await raw(A,'priv/roster')).people;ok(Object.values(ro).filter(p=>p.x).length===382,'다시 올려도 382명 숨김 그대로 '+Object.values(ro).filter(p=>p.x).length);
// 4) 테스트 신자, 체나콜로 올리기 → 다른 칸 유지
ok(await uploadUI('/tmp/gm/t.xlsx','테스트신자'),'테스트신자 올리기');
ok(await uploadUI('/tmp/gm/g.xlsx','체나콜로'),'체나콜로 올리기');
ro=(await raw(A,'priv/roster')).people;const tp=ro['9999000000001']||{};
ok(tp.n==='테스트'&&tp.z==='1구역'&&tp.b==='1반'&&(tp.g||[]).join()==='체나콜로','테스트 신자 1구역 1반 체나콜로');
ok(Object.values(ro).filter(p=>(p.g||[]).includes('체나콜로')).length===10,'체나콜로 10명(9명+테스트)');
ok(Object.values(ro).filter(p=>p.x).length===382&&Object.values(ro).filter(p=>p.s).length>3500,'숨김·세례명 그대로');
cfg=await raw(A,'pub/config');ok(cfg.fdOn===true,'찾기 계속 켜짐');
const zb=Object.values(ro).filter(p=>p.z&&p.b).length;
ok(await uploadUI(XLS,'원본 3차'),'원본 또 올리기(순서 바꿔)');
ro=(await raw(A,'priv/roster')).people;ok(Object.values(ro).filter(p=>(p.g||[]).includes('체나콜로')).length===10&&Object.values(ro).filter(p=>p.x).length===382&&ro['9999000000001'].z==='1구역','원본 또 올려도 단체·숨김·테스트 그대로');
ok(Object.values(ro).filter(p=>p.z&&p.b).length===zb,'구역·반 그대로');
// 5) 행사: 날짜 없는 시연 + 오늘 아닌 날짜 행사
const kst=d=>new Date(d.getTime()+9*3600e3).toISOString().slice(0,10);
r=await call('savePrograms',Object.assign({programs:[{name:'사순 특강',points:10,date:kst(new Date(Date.now()+30*864e5))},{name:'기념음악회(쁠레나 앙상블)',points:30,date:'2027-10-16'},{name:'시연',points:0}]},G));ok(r.ok,'시연 행사 추가(날짜 없음)');
await call('saveSettings',Object.assign({settings:{qrOn:true}},G));
r=await call('boot',G);const T={},P={};r.x.programs.filter(p=>p.active).forEach(p=>{T[p.name]=p.token;P[p.name]=p.id;});
const st0=JSON.stringify((await call('stats',G)).x.people||[]).length;
// 6) 신자 폰
const M=await pg({width:390,height:844}),mc=callOn(M);
const qr=async(P,name)=>{await P.goto(U+'#/me?p='+T[name]);await P.reload();await P.waitForTimeout(3500);};
const fillNB=async(P,n,b)=>{await P.fill('#pname',n);await P.fill('#pbirth','');await P.type('#pbirth',b.replace(/\D/g,''));};
const go2=async(P)=>{await P.click('#go');await P.waitForTimeout(600);if(await P.isVisible('#askph'))await P.click('#go');await P.waitForTimeout(4000);};
await qr(M,'시연');ok(await M.isVisible('#pbirth')&&await M.isVisible('#pphone'),'QR → 이름·생년월일·휴대폰 칸 바로');
await M.screenshot({path:OUT+'/신자_첫화면.png',fullPage:true});
// 빈 칸으로 누르면 무엇이 빠졌는지
await M.click('#go');await M.waitForTimeout(500);ok(/이름을 넣어 주세요/.test(await M.innerText('#fmsg')),'빈 칸 → 이름을 넣어 주세요');
await M.fill('#pname','홍');await M.click('#go');await M.waitForTimeout(400);if(await M.isVisible('#askph'))await M.click('#go');await M.waitForTimeout(400);ok(/생년월일 8자리/.test(await M.innerText('#fmsg')),'생년월일 없음 → 8자리 안내');
// 테스트 신자(생년월일 2000-01-01)
const TT=await pg({width:390,height:844});await qr(TT,'시연');await fillNB(TT,'테스트','20000101');await go2(TT);ok(/출석 완료/.test(await TT.innerText('.qa'))&&/테스트/.test(await TT.innerText('.qa')),'테스트 · 2000.01.01 로 출석 완료');await TT.screenshot({path:OUT+'/테스트_출석완료.png'});
// 틀린 생년월일
await fillNB(M,SM.ok[1],'19000101');await go2(M);ok(/찾지 못했어요/.test(await M.innerText('.qa')),'틀린 생년월일 → 찾지 못했어요');
// 띄어쓰기 섞은 이름 + 맞는 생년월일 + 연락처 동의
await fillNB(M,SM.ok[1].split('').join(' '),SM.ok[3]);await M.fill('#pphone','010-1111-2222');await M.click('.qa-ck');await M.click('#go');await M.waitForTimeout(5000);
let tx=await M.innerText('.qa');ok(/출석 완료/.test(tx)&&tx.includes(SM.ok[2]),'띄어쓴 이름으로 찾아 출석 완료 + 세례명');
await M.screenshot({path:OUT+'/신자_출석완료.png'});
await qr(M,'시연');ok(/이미 출석했어요/.test(await M.innerText('.qa')),'두 번째 → 이미 출석');
await qr(M,'사순 특강');ok(/오늘은 출석이/.test(await M.innerText('.qa')),'행사 날 아님');
await qr(M,'기념음악회(쁠레나 앙상블)');ok(/오늘은 출석이/.test(await M.innerText('.qa')),'다른 날 행사도 막힘');
// 동명이인
const D=await pg({width:390,height:844});await qr(D,'시연');await fillNB(D,SM.dup[1],SM.dup[3]);await go2(D);tx=await D.innerText('.qa');ok(/출석 완료/.test(tx),'같은 이름·생년월일 중 한 분이 숨긴 분이면 → 남은 한 분으로 출석');
// 숨긴 분
const H=await pg({width:390,height:844});await qr(H,'시연');await fillNB(H,SM.hid[1],SM.hid[3]);await go2(H);tx=await H.innerText('.qa');ok(/찾지 못했어요|봉사자에게/.test(tx)&&!/출석 완료/.test(tx),'숨긴 분 → 출석 안 됨');
// 명찰 바코드로
const B0=await pg({width:390,height:844});await qr(B0,'시연');await B0.click('#sw');await B0.waitForTimeout(800);await B0.fill('#pname','테스트');await B0.click('#go');await B0.waitForTimeout(500);ok(/바코드를 먼저 찍어/.test(await B0.innerText('#fmsg')),'바코드 모드에서 안 찍고 누르면 안내');
await B0.click('#sw');await B0.waitForTimeout(600);ok(await B0.isVisible('#pbirth'),'바코드 끄고 이름·생년월일로 돌아감');
const B=await pg({width:390,height:844});B.on('console',m=>{if(/verify/.test(m.text()))console.log('   B콘솔',m.text())});await qr(B,'시연');await B.click('#sw');await B.waitForTimeout(800);
await B.setInputFiles('#ph','/tmp/gm/tag.png');await B.waitForTimeout(3000);
ok(await B.isVisible('#okid'),'명찰 그림 읽음');await B.screenshot({path:OUT+'/신자_바코드모드.png',fullPage:true});await B.fill('#pname','테스트');await go2(B);tx=await B.innerText('.qa');ok(/이미 출석했어요|출석 완료/.test(tx),'명찰로 테스트 신자 → 이미 출석(앞에서 이름으로 함) | '+tx.replace(/\s+/g,' ').slice(0,300));await B.screenshot({path:OUT+'/신자_명찰후.png',fullPage:true});
// 인터넷 끊김
const O=await pg({width:390,height:844});await qr(O,'시연');await fillNB(O,SM.ok2[1],SM.ok2[3]);await O.context().setOffline(true);await go2(O);
tx=await O.innerText('.qa');ok(/인터넷이/.test(tx),'인터넷 끊김 → 인터넷 안내');console.log('   끊김 화면:',tx.replace(/\s+/g,' '));await O.screenshot({path:OUT+'/신자_인터넷끊김.png',fullPage:true});await O.context().setOffline(false);
// 7) 통계
r=await call('stats',G);const sx=r.x;const pr=(sx.programs||[]).find(p=>p.name==='시연');ok(pr&&pr.count===3,'통계: 시연 3명(신자·테스트 둘) '+(pr&&pr.count));
ok((sx.groups||[]).some(g=>/체나콜로/.test(g.name||g.group||JSON.stringify(g))),'통계: 단체 순위에 체나콜로');
const ppl=sx.people||[];ok(!ppl.some(p=>SM.hidIds.includes(p.id)),'통계: 숨긴 분 빠짐');
await A.goto(U+'#/board');await A.reload();await A.waitForTimeout(5000);await A.screenshot({path:OUT+'/현황판.png',fullPage:true});
// 8) 시연 기록 지우고 행사 빼기 → 되돌아옴
r=await call('records',G);const recs=(r.x.attendance||[]).filter(a=>a.pid===P['시연']);
for(const a of recs){const d=await call('delAtt',Object.assign({personId:a.id,pid:a.pid,date:a.date},G));if(!d.ok)console.log('delAtt',d.e);}
r=await call('savePrograms',Object.assign({programs:[{name:'사순 특강',points:10,date:kst(new Date(Date.now()+30*864e5))},{name:'기념음악회(쁠레나 앙상블)',points:30,date:'2027-10-16'}]},G));
r=await call('stats',G);ok(!(r.x.programs||[]).some(p=>p.name==='시연'&&p.active!==false&&p.count>0),'시연 지운 뒤 통계 되돌아옴');
console.log('errs',A.errs,M.errs,D.errs,H.errs,B.errs);await br.close();})();
