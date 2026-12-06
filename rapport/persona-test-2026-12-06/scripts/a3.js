const {open,txt,U}=require('./lib');
async function skip(p){ await p.goto(U+'/welkom'); await p.waitForTimeout(1200); await p.getByText('Eerst rondkijken').click(); await p.waitForTimeout(500);}
(async()=>{
 const {b,p,errs}=await open(390,844); await skip(p);
 await p.goto(U+'/'); await p.waitForTimeout(800);
 // dubbel tikken
 const btn=p.getByRole('button',{name:'Jean is gevoed'}).first();
 await btn.click(); await btn.click(); await p.waitForTimeout(300);
 let t=await txt(p); console.log('NA 2 tikken:', (t.match(/Voeding genoteerd[^\n]*/g)||[]).length, t.match(/Voeding genoteerd[^\n]*/)?.[0]);
 let st=await p.evaluate(()=>JSON.parse(localStorage.getItem('crumbly.v1')).state.feeds.length); console.log('feeds',st);
 // andere verhouding
 await p.getByText('Met een andere verhouding voeden').click(); await p.waitForTimeout(300);
 console.log(await p.locator('body').innerText().then(x=>x.split('\n').filter(l=>/verhouding|1:|Kies/i.test(l)).join(' | ')));
 await p.getByRole('button',{name:'1:2:2'}).first().click(); await p.waitForTimeout(400);
 t=await txt(p); console.log('NA 1:2:2:', t.match(/Voeding genoteerd[^\n]*/g));
 st=await p.evaluate(()=>JSON.parse(localStorage.getItem('crumbly.v1')).state.feeds.map(f=>f.ratio)); console.log('feed ratios',st);
 // eigen verhouding 1,5:3:3
 await p.getByText('Met een andere verhouding voeden').click();
 await p.getByLabel(/Andere verhouding/).fill('1,5:3:3'); await p.getByLabel(/Andere verhouding/).blur(); await p.waitForTimeout(400);
 st=await p.evaluate(()=>JSON.parse(localStorage.getItem('crumbly.v1')).state.feeds.map(f=>f.ratio)); console.log('na 1,5:3:3',st);
 await p.getByText('Met een andere verhouding voeden').click();
 await p.getByLabel(/Andere verhouding/).fill('abc'); await p.getByLabel(/Andere verhouding/).blur(); await p.waitForTimeout(300);
 console.log('abc ->',(await txt(p)).match(/Schrijf de verhouding[^\n]*/)?.[0]);
 // starterscherm: logboek aanpassen
 await p.goto(U+'/jean'); await p.waitForTimeout(900);
 t=await txt(p); console.log('--- JEAN'); console.log(t.slice(0,2500));
 await p.screenshot({path:'p6/jean.png',fullPage:true});
 // nieuwe starter
 await p.getByText('Toon wat je nodig hebt').click(); await p.waitForTimeout(300);
 t=await txt(p); console.log(t.slice(t.indexOf('NIEUWE STARTER')-50, t.indexOf('NIEUWE STARTER')+1400));
 console.log(errs); await b.close();
})();
