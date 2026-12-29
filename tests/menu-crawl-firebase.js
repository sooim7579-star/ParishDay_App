// 메뉴마다 다 눌러 보기(12/30 대표님 "메뉴마다 다 시험해봐"). 따로 띄운 시험 서버(8768/8180)에서만
// node tests/menu-crawl-firebase.js setup <명단.xls> <out>
// node tests/menu-crawl-firebase.js crawl <out> <phone|pc> [routes]
const {chromium}=require('playwright');const fs=require('fs');
const U='http://localhost:8768/index.html',G={code:'246810',pin:'1357'},SEC='908172';
const [,,MODE,A1,A2,A3]=process.argv;
const SEL='button, a[href], [data-t], .chip, label.chk, input[type=checkbox]';
(async()=>{const br=await chromium.launch();
const pg=async(vp)=>{const c=await br.newContext({viewport:vp,acceptDownloads:true});const p=await c.newPage();p.ctx=c;p.errs=[];
  p.on('pageerror',e=>p.errs.push('JS '+e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/favicon|fonts\.g|ERR_|net::|Failed to load resource/.test(m.text()))p.errs.push('CON '+m.text().slice(0,160));});
  p.on('dialog',d=>{p.lastDialog=d.message().slice(0,80);d.accept();});return p;};
const call=(P,a,r)=>P.evaluate(([a,r])=>FBAPI.call(a,r).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[a,r]);
if(MODE==='setup'){const XLS=A1;const A=await pg({width:1366,height:900});
  await A.goto(U+'#/setup');await A.waitForTimeout(1500);await A.fill('#c1','246810');await A.fill('#c2','1357');await A.click('#ok');await A.waitForTimeout(5000);
  await A.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'));localStorage.setItem('pd_pin',JSON.stringify('1357'))});
  await A.goto(U+'#/admin');await A.reload();await A.waitForSelector('#saveP',{timeout:30000});
  await call(A,'boot',G);console.log('sec',(await call(A,'setSec',Object.assign({newSec:SEC},G))).ok);await call(A,'unlockSec',Object.assign({sec:SEC},G));
  await call(A,'saveSettings',Object.assign({settings:{qrOn:true}},G));
  await A.goto(U+'#/admin');await A.reload();await A.waitForSelector('#file',{timeout:30000});await A.setInputFiles('#file',XLS);await A.waitForSelector('#up',{timeout:30000});await A.click('#up');
  for(let i=0;i<120;i++){await A.waitForTimeout(1000);const t=await A.evaluate(()=>document.body.innerText);if(/명단 저장됨/.test(t))break;if(await A.isVisible('#secIn').catch(()=>false)){await A.fill('#secIn',SEC);await A.click('#secOk');}}
  const b=(await call(A,'boot',G)).x;console.log('roster',b.roster.length,'progs',b.programs.filter(p=>p.active).length);
  const ids=b.roster.slice(0,60).map(p=>p.id);const progs=b.programs.filter(p=>p.active&&!p.locked);let n=0;
  for(let i=0;i<60;i++){const r=await call(A,'check',{code:'246810',pid:progs[i%3].id,personId:ids[i],method:'봉사자 바코드'});if(r.ok)n++;}
  console.log('att',n);await br.close();return;}
const OUT=A1,VP=A2==='phone'?{width:390,height:844}:{width:1366,height:900};const res=[];
const routes=A3?A3.split(','):['#/','#/scan','#/board','#/people','#/tv','#/print/qr','#/print/tags','#/fix','#/admin','#/y','#/reset'];
for(const R of routes){
  const P=await pg(VP);await P.goto(U+'#/');await P.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'));localStorage.setItem('pd_pin',JSON.stringify('1357'))});
  const load=async()=>{await P.goto(U+R);await P.reload();await P.waitForTimeout(3500);};
  await load();const ov=await P.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);const e0=P.errs.splice(0);
  await P.screenshot({path:OUT+'/'+A2+'_'+R.replace(/[#/]/g,'_')+'.png',fullPage:!/print/.test(R)}).catch(()=>{});
  res.push({R,act:'열기',ov,errs:e0,h:await P.evaluate(()=>location.hash)});
  const items=await P.evaluate((SEL)=>{const out=[];document.querySelectorAll(SEL).forEach((e,i)=>{const r=e.getBoundingClientRect();if(!r.width||!r.height)return;if(getComputedStyle(e).visibility==='hidden')return;const tx=(e.innerText||e.value||e.getAttribute('aria-label')||e.id||'').trim().replace(/\s+/g,' ').slice(0,40);const href=e.getAttribute('href')||'';if(/^https?:|^mailto|^tel/.test(href))return;out.push({i,tx,tag:e.tagName,id:e.id||''});});return out;},SEL);
  for(const it of items.slice(0,70)){
    await load();P.lastDialog='';
    const all=await P.$$(SEL);const el=all[it.i];
    if(!el){res.push({R,act:it.tx,skip:'없어짐'});continue;}
    try{await el.scrollIntoViewIfNeeded({timeout:2000});await el.click({timeout:4000});}catch(e){res.push({R,act:it.tx,skip:'못 누름 '+String(e.message).slice(0,60)});continue;}
    await P.waitForTimeout(1500);
    if(await P.isVisible('#secIn').catch(()=>false)){await P.fill('#secIn',SEC);await P.click('#secOk');await P.waitForTimeout(2500);}
    const toast=await P.evaluate(()=>{const t=document.getElementById('toast');return t&&!t.classList.contains('hidden')?(t.classList.contains('bad')?'BAD ':'')+t.innerText.replace(/\s+/g,' ').slice(0,120):'';});
    const ov2=await P.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);
    res.push({R,act:it.tx||it.id||it.tag,id:it.id,h:await P.evaluate(()=>location.hash),toast,dialog:P.lastDialog,ov:ov2,errs:P.errs.splice(0)});
  }
  await P.ctx.close();fs.writeFileSync(OUT+'/'+A2+'.json',JSON.stringify(res,null,1));console.log(R,'눌러봄',Math.min(70,items.length),'/',items.length);
}
await br.close();})();
