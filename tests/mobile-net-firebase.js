// 느린 모바일 데이터·신호 오락가락(12/29 대표님 "모바일데이터 환경은?"). gzip 서버(8767)로 실제 Pages와 비슷한 크기
const {chromium}=require('playwright');setTimeout(()=>{console.log('TIMEOUT');process.exit(2)},560000).unref();
const U='http://localhost:8767/index.html',G={code:'246810',pin:'1357'},S={code:'246810'};
const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)process.exitCode=1;};
const NET={'느린 3G':{latency:400,downloadThroughput:400*1024/8,uploadThroughput:200*1024/8},'보통 3G':{latency:150,downloadThroughput:1600*1024/8,uploadThroughput:750*1024/8},'LTE':{latency:40,downloadThroughput:10000*1024/8,uploadThroughput:5000*1024/8}};
(async()=>{const br=await chromium.launch();
const pg=async(vp,net)=>{const c=await br.newContext({viewport:vp||{width:1366,height:900}});const p=await c.newPage();p.ctx=c;p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));if(net){const s=await c.newCDPSession(p);await s.send('Network.enable');p.cdp=s;await s.send('Network.emulateNetworkConditions',Object.assign({offline:false},NET[net]));}return p;};
const setNet=async(p,net,off)=>p.cdp.send('Network.emulateNetworkConditions',Object.assign({offline:!!off},NET[net]));
const callOn=P=>(a,r)=>P.evaluate(([a,r])=>FBAPI.call(a,r).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[a,r]);
const A=await pg(),call=callOn(A);
await A.goto(U+'#/setup');await A.waitForTimeout(1500);await A.fill('#c1','246810');await A.fill('#c2','1357');await A.click('#ok');await A.waitForTimeout(5000);
await call('boot',G);await call('setSec',Object.assign({newSec:'908172'},G));await call('unlockSec',Object.assign({sec:'908172'},G));
const rows=[{id:'9999000000001',name:'테스트',zone:'1구역',birth:'20000101'}];for(let i=0;i<120;i++)rows.push({id:String(2026000001000+i),name:'신자'+i,zone:(1+i%8)+'구역',birth:String(19700101+i)});
let r=await call('saveRoster',Object.assign({rows,has:{birth:true,zone:true}},G));ok(r.ok,'명단 121명 '+(r.e||''));
await call('savePrograms',Object.assign({programs:[{name:'시연',points:0}]},G));await call('saveSettings',Object.assign({settings:{qrOn:true}},G));
await A.goto(U+'#/admin');await A.reload();await A.waitForTimeout(4000);   // day 맵
r=await call('boot',G);const pr=r.x.programs.filter(p=>p.active)[0];const tok=pr.token,pid=pr.id;
const me=async(net,name,birth,opt={})=>{const M=await pg({width:390,height:844},net);const t0=Date.now();await M.goto(U+'#/me?p='+tok);await M.waitForSelector('#pname',{timeout:60000});const tForm=Date.now()-t0;
 await M.fill('#pname',name);await M.type('#pbirth',birth);await M.click('#go');await M.waitForTimeout(300);{const t1=Date.now();if(opt.dbl){await M.click('#go');await M.click('#go',{force:true}).catch(()=>{});}else await M.click('#go');
 if(opt.flaky){await setNet(M,net,true);await M.waitForTimeout(3000);await setNet(M,net,false);}
 await M.waitForFunction(()=>/출석 완료|이미 출석|찾지 못|인터넷|확인이 안/.test(document.querySelector('.qa').innerText),null,{timeout:60000}).catch(()=>{});return {M,tForm,tGo:Date.now()-t1,tx:(await M.innerText('.qa')).replace(/\s+/g,' ')};}};
for(const [i,net] of ['LTE','보통 3G','느린 3G'].entries()){const x=await me(net,'신자'+i,String(19700101+i));ok(/출석 완료/.test(x.tx),net+': 화면 '+(x.tForm/1000).toFixed(1)+'초, 출석하기→완료 '+(x.tGo/1000).toFixed(1)+'초');if(/접수/.test(x.tx))console.log('   (접수 안내 보임)');await x.M.screenshot({path:'/tmp/net/'+net+'.png'});await x.M.ctx.close();}
// 두 번 누르기
let x=await me('느린 3G','신자10','19700111',{dbl:true});ok(/출석 완료/.test(x.tx),'출석하기 빠르게 두 번 → '+x.tx.slice(-60));await x.M.ctx.close();
// 신호 끊겼다 붙음(누른 직후 3초 끊김)
x=await me('보통 3G','신자11','19700112',{flaky:true});await x.M.waitForFunction(()=>/출석 완료|접수/.test(document.querySelector('.qa').innerText),null,{timeout:30000}).catch(()=>{});x.tx=(await x.M.innerText('.qa')).replace(/\s+/g,' ');ok(/출석 완료|접수/.test(x.tx),'누른 뒤 3초 끊김 → '+x.tx.slice(-70)+' '+(x.tGo/1000).toFixed(1)+'초');await x.M.screenshot({path:'/tmp/net/끊김후.png'});await x.M.ctx.close();
// 처음부터 끊긴 채 QR → 화면
{const M=await pg({width:390,height:844},'보통 3G');await M.goto(U+'#/me?p='+tok);await M.waitForSelector('#pname',{timeout:60000});await setNet(M,'보통 3G',true);await M.fill('#pname','신자12');await M.type('#pbirth','19700113');await M.click('#go');await M.waitForTimeout(400);if(await M.isVisible('#askph'))await M.click('#go');await M.waitForTimeout(17000);const t=(await M.innerText('.qa')).replace(/\s+/g,' ');ok(/인터넷/.test(t),'끊긴 상태로 누름 → 인터넷 안내');
 await setNet(M,'보통 3G',false);await M.waitForTimeout(1000);await M.click('#go');await M.waitForFunction(()=>/출석 완료|이미 출석/.test(document.querySelector('.qa').innerText),null,{timeout:40000}).catch(()=>{});ok(/출석 완료|이미 출석/.test(await M.innerText('.qa')),'신호 돌아온 뒤 다시 누르면 출석');await M.ctx.close();}
// 봉사자 6명이 느린 데이터로 각자 10명씩 찍기(화면 그대로)
const V=[];for(let k=0;k<6;k++){const p=await pg(k<3?{width:390,height:844}:{width:1366,height:900},k%2?'느린 3G':'보통 3G');await p.goto(U+'#/');await p.evaluate(()=>localStorage.setItem('pd_code',JSON.stringify('246810')));await p.goto(U+'#/scan');await p.reload();await p.waitForTimeout(9000);if(k<3){await p.click('text=스캐너 기기');await p.waitForTimeout(1500);}V.push(p);}
const t0=Date.now();await Promise.all(V.map(async(p,k)=>{for(let j=0;j<10;j++){await p.keyboard.type(String(2026000001020+k*10+j));await p.keyboard.press('Enter');await p.waitForTimeout(700);}}));
await A.waitForTimeout(15000);
r=await call('stats',G);const c=(r.x.programs||[]).find(p=>p.name==='시연');const want=60+3+1+1+1;
ok(c&&c.count===want,'봉사자 6명×10명(느린 데이터) + 신자 6명 = '+want+'명 저장: '+(c&&c.count)+' ('+((Date.now()-t0)/1000).toFixed(0)+'초)');
await A.waitForTimeout(20000);r=await call('stats',G);const c2=(r.x.programs||[]).find(p=>p.name==='시연');console.log('   20초 더 뒤:',c2&&c2.count);
const have=new Set((r.x.people||[]).filter(p=>p.points!==undefined).map(p=>p.id));
for(const [k,p] of V.entries()){const miss=[];for(let j=0;j<10;j++){const id=String(2026000001020+k*10+j);if(!have.has(id))miss.push(id.slice(-3));}const rec=await p.evaluate(()=>document.querySelectorAll('#recent .it, #recent li, #recent > div').length);console.log('   봉사자',k,k<3?'폰':'PC',k%2?'느린':'보통','최근칸',rec,'빠진',miss.join(','));if(k<2||miss.length)await p.screenshot({path:'/tmp/net/봉사자'+k+'.png'});}
console.log('errs',[A,...V].map(p=>p.errs.length));await br.close();})();
