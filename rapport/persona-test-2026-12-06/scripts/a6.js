const {open,txt,U}=require('./lib');
async function skip(p){ await p.goto(U+'/welkom'); await p.waitForTimeout(1200); await p.getByText('Eerst rondkijken').click(); await p.waitForTimeout(500);}
(async()=>{
 let {b,p,errs}=await open(390,844); await skip(p);
 const audit=async(path)=>{ await p.goto(U+path); await p.waitForTimeout(800);
  return p.evaluate(()=>{
   const h=[...document.querySelectorAll('[role=heading],h1,h2,h3')].length;
   const small=[...document.querySelectorAll('button,[role=button],[role=switch],[role=checkbox],[role=radio],a,input,textarea')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.height<43.5||r.width<43.5)}).map(e=>(e.getAttribute('aria-label')||e.innerText||e.tagName).slice(0,25)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height));
   const unnamed=[...document.querySelectorAll('button,[role=button],[role=switch],[role=checkbox],[role=radio],input')].filter(e=>!(e.getAttribute('aria-label')||e.innerText||e.getAttribute('placeholder')||'').trim()).length;
   const sw=[...document.querySelectorAll('[role=switch]')].map(e=>e.getAttribute('aria-label')+':'+e.getAttribute('aria-checked'));
   const chipsel=[...document.querySelectorAll('[role=button][aria-selected],[aria-pressed],[aria-checked]')].length;
   return {h,small,unnamed,sw,chipsel};});};
 for (const pth of ['/','/jean','/plan','/recepten','/broden','/instellingen']) console.log(pth, JSON.stringify(await audit(pth)));
 // chips selected state: Chip aria?
 await p.goto(U+'/jean'); await p.waitForTimeout(500);
 console.log('chip html', await p.evaluate(()=>{const e=[...document.querySelectorAll('[role=button],button')].find(x=>x.innerText==='1:2:2'); return e? e.outerHTML.slice(0,300):null}));
 await b.close();
 // grote letters: tekstzoom 200%
 ({b,p,errs}=await open(390,844,{})); await skip(p);
 await p.goto(U+'/plan'); await p.waitForTimeout(500);
 await p.addStyleTag({content:'html{font-size:32px!important} *{font-size:revert-layer}'}).catch(()=>{});
 await p.getByRole('button',{name:'Plan deze bak'}).click().catch(()=>{});
 await b.close();
 // koude keuken
 ({b,p,errs}=await open(390,844)); await skip(p);
 await p.goto(U+'/recept/plakken'); await p.waitForTimeout(600);
 await p.locator('textarea').first().fill(`Zomerbrood (bij 24 °C)\n500 g bloem\n350 g water\n100 g starter\n10 g zout\n1. Meng bloem en water en laat 30 minuten rusten.\n2. Voeg starter en zout toe en kneed 5 minuten.\n3. Laat 4 uur rijzen bij 24 graden.\n4. Vorm en bak 45 minuten.`);
 await p.waitForTimeout(500); t=await txt(p); console.log('\nTEMP parse:', t.match(/De tijden gelden bij[^\n]*/)?.[0]);
 await p.getByRole('button',{name:'Nakijken en verbeteren'}).click(); await p.waitForTimeout(800);
 await p.getByRole('button',{name:/Bewaar en plan/}).click(); await p.waitForTimeout(900);
 t=await txt(p); console.log(p.url()); console.log(t.slice(0,900).replace(/\n/g,' | '));
 const tempMinus=p.getByRole('button',{name:'-1'}).first();
 for(let i=0;i<8;i++) await tempMinus.click().catch(()=>{});
 await p.waitForTimeout(300); t=await txt(p); console.log('\nKOUD:',t.match(/TEMPERATUUR IN JE KEUKEN[\s\S]{0,420}/)?.[0].replace(/\n/g,' | '));
 console.log(errs); await b.close();
})();
