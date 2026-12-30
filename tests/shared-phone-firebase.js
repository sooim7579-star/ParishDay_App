// 한 폰을 가족이 같이 쓸 때: 기억된 분 → 이미 출석 → 내가 아니에요 → 다른 분 넣기(12/30)
const {chromium}=require('playwright');setTimeout(()=>{console.log('TIMEOUT');process.exit(2)},200000).unref();(async()=>{const br=await chromium.launch();const U='http://localhost:8768/index.html',G={code:'246810',pin:'1357'};
const c=await br.newContext();const A=await c.newPage();A.on('dialog',d=>d.accept());
await A.goto(U+'#/setup');await A.waitForTimeout(1500);await A.fill('#c1','246810');await A.fill('#c2','1357');await A.click('#ok');await A.waitForTimeout(5000);
await A.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'));localStorage.setItem('pd_pin',JSON.stringify('1357'))});
const call=(a,r)=>A.evaluate(([a,r])=>FBAPI.call(a,r).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[a,r]);
await call('boot',G);await call('setSec',Object.assign({newSec:'908172',sec:''},G));await call('unlockSec',Object.assign({sec:'908172'},G));
console.log('명단',(await call('saveRoster',Object.assign({rows:[{id:'9999000000001',name:'테스트',zone:'1구역',birth:'20000101'}],has:{zone:true,birth:true}},G))).ok);
let b=(await call('boot',G)).x;const keep=b.programs.filter(p=>p.active);keep.push({name:'시연',points:0});console.log('행사',(await call('savePrograms',Object.assign({programs:keep},G))).ok);
await call('saveSettings',Object.assign({settings:{qrOn:true}},G));await A.goto(U+'#/admin');await A.reload();await A.waitForTimeout(4000);
b=(await call('boot',G)).x;const pr=b.programs.find(p=>p.active&&p.name==='시연');
const M=await (await br.newContext({viewport:{width:390,height:844}})).newPage();
const go=async()=>{await M.goto(U+'#/me?p='+pr.token);await M.reload();await M.waitForTimeout(4000);return (await M.innerText('.qa')).replace(/\s+/g,' ').slice(0,120);};
let t=await go();console.log('1번째:',t);await M.fill('#pname','테스트');await M.type('#pbirth','20000101');await M.click('#go');await M.waitForTimeout(4000);
const nb=await M.$('#nophone, .qa-skip');t=(await M.innerText('.qa')).replace(/\s+/g,' ');console.log('누른 뒤:',t.slice(0,160));
for(let i=0;i<3&&!/출석 완료|이미/.test(t);i++){const b2=await M.$('text=번호 없이 출석하기');if(b2){await b2.click();}else{const g=await M.$('#go');if(g)await g.click();}await M.waitForTimeout(3000);t=(await M.innerText('.qa')).replace(/\s+/g,' ');}
console.log('완료화면:',t.slice(0,120));
t=await go();const t2x=t;console.log('2번째 찍기(기억):',t.slice(0,100));const hasOther=!!(await M.$('#other'));
await M.click('#other');await M.waitForTimeout(1500);const form2=!!(await M.$('#pname'));console.log('내가 아니에요 뒤:',(await M.innerText('.qa')).replace(/\s+/g,' ').slice(0,100),'| 이름칸',!!(await M.$('#pname')));
await M.fill('#pname','신자이름없음');console.log('다른 사람 넣기 가능');t=await go();console.log('3번째 찍기:',t.slice(0,100),'| 이름칸',!!(await M.$('#pname')));
console.log((/이미 출석/.test(t2x)&&hasOther&&form2?'ok  ':'FAIL')+' 이미 출석 화면에서 내가 아니에요 → 이름 칸');if(!(/이미 출석/.test(t2x)&&hasOther&&form2))process.exitCode=1;
await br.close();})();
