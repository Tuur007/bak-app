const {open,txt,U}=require('./lib');
async function skip(p){ await p.goto(U+'/welkom'); await p.waitForTimeout(1200); await p.getByText('Eerst rondkijken').click(); await p.waitForTimeout(500);}
(async()=>{
 let {b,p,errs}=await open(390,844); await skip(p);
 await p.goto(U+'/jean'); await p.waitForTimeout(600);
 console.log(await p.evaluate(()=>[...document.querySelectorAll('[role=switch]')].map(e=>e.outerHTML.slice(0,260)+' || parent:'+(e.closest('label')?.innerText||e.parentElement.parentElement.innerText).slice(0,60))));
 await p.goto(U+'/recept/plakken'); await p.waitForTimeout(600);
 await p.locator('textarea').first().fill(`Zomerbrood (bij 24 °C)\n500 g bloem\n350 g water\n100 g starter\n10 g zout\n1. Meng bloem en water en laat 30 minuten rusten.\n2. Voeg starter en zout toe en kneed 5 minuten.\n3. Laat 4 uur rijzen bij 24 graden.\n4. Vorm en bak 45 minuten.`);
 await p.waitForTimeout(500);
 await p.getByRole('button',{name:'Nakijken en verbeteren'}).click(); await p.waitForTimeout(800);
 await p.getByRole('button',{name:/Bewaar en plan/}).click(); await p.waitForTimeout(900);
 const m=p.getByRole('button',{name:'-1',exact:true}); console.log('minknoppen',await m.count());
 for(let i=0;i<8;i++) await m.first().click(); await p.waitForTimeout(300);
 let t=await txt(p); console.log(t.match(/Temperatuur in je keuken[\s\S]{0,420}/i)?.[0].replace(/\n/g,' | '));
 console.log(t.match(/duurt [^\n]*/)?.[0]);
 await p.screenshot({path:'p6/koud.png'});
 await b.close();
 // grote letters via browser zoom emulatie: textZoom niet beschikbaar; test 1.6x zoom via CSS zoom
 ({b,p}=await open(390,844)); await skip(p); await p.goto(U+'/plan'); await p.waitForTimeout(500);
 await p.getByRole('button',{name:'Plan deze bak'}).click(); await p.waitForTimeout(500);
 await p.evaluate(()=>{document.documentElement.style.zoom='1.6'}); await p.waitForTimeout(300);
 console.log('overflowX bij zoom 1.6:', await p.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2), await p.evaluate(()=>document.documentElement.scrollWidth));
 await b.close();
})();
