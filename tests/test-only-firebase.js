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

// 원본 없이 시험용 파일 하나만 올린 상태에서 시험(12/29 대표님 순서)
ok(await uploadUI('/tmp/gm/t.xlsx','테스트신자만'),'시험용 파일만 올리기');
let cfg=await raw(A,'pub/config');ok(cfg.fdOn!==true,'찾기 스위치는 꺼진 그대로(원본 전) '+cfg.fdOn);
let r=await call('savePrograms',Object.assign({programs:[{name:'시연',points:0}]},G));ok(r.ok,'시연 행사(날짜 없음)');
await call('saveSettings',Object.assign({settings:{qrOn:true}},G));
r=await call('boot',G);const T={};r.x.programs.filter(p=>p.active).forEach(p=>{T[p.name]=p.token;});
const qr=async(P)=>{await P.goto(U+'#/me?p='+T['시연']);await P.reload();await P.waitForTimeout(3500);};
const M=await pg({width:390,height:844});await qr(M);ok(await M.isVisible('#pbirth')&&await M.isVisible('#pphone'),'원본 전에도 이름·생년월일·휴대폰 칸이 먼저');
await M.fill('#pname','테스트');await M.type('#pbirth','20000101');await M.click('#go');await M.waitForTimeout(600);if(await M.isVisible('#askph'))await M.click('#go');await M.waitForTimeout(4500);
let tx=await M.innerText('.qa');ok(/출석 완료/.test(tx),'테스트 + 20000101 → 출석 완료');await M.screenshot({path:OUT+'/원본전_테스트_출석완료.png'});
await qr(M);ok(/이미 출석했어요/.test(await M.innerText('.qa')),'같은 폰 다시 찍기 → 이미 출석');
const N=await pg({width:390,height:844});await qr(N);await N.fill('#pname','홍길동');await N.type('#pbirth','19800101');await N.click('#go');await N.waitForTimeout(600);if(await N.isVisible('#askph'))await N.click('#go');await N.waitForTimeout(4000);
ok(/찾지 못했어요/.test(await N.innerText('.qa')),'명단에 없는 분 → 찾지 못했어요');
const B=await pg({width:390,height:844});await qr(B);await B.click('#sw');await B.waitForTimeout(800);await B.setInputFiles('#ph','/tmp/gm/tag.png');await B.waitForTimeout(3000);ok(await B.isVisible('#okid'),'새 시험용 이름표 읽힘');
r=await call('stats',G);const pr=(r.x.programs||[]).find(p=>p.name==='시연');ok(pr&&pr.count===1,'통계: 시연 1명 '+(pr&&pr.count));
console.log('errs',[A,M,N,B].map(p=>p.errs));await br.close();})();
