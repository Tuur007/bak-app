const {open,txt,U}=require('./lib');
async function skip(p){ await p.goto(U+'/welkom'); await p.waitForTimeout(1200); await p.getByText('Eerst rondkijken').click(); await p.waitForTimeout(500);}
(async()=>{
 let {b,p,errs}=await open(390,844); await skip(p);
 await p.goto(U+'/plan'); await p.waitForTimeout(800);
 await p.getByRole('button',{name:'Plan deze bak'}).click(); await p.waitForTimeout(600);
 const steps=async()=>p.evaluate(()=>JSON.parse(localStorage.getItem('crumbly.v1')).state.bakes[0].steps.map(s=>[s.name,s.startAt.slice(5,16),s.doneAt?'v':'']));
 console.log('now',new Date().toISOString());
 await p.getByText('Nu beginnen').first().click(); await p.waitForTimeout(500);
 let s=await steps(); console.log('NA Nu beginnen:',JSON.stringify(s.map(x=>x[0].slice(0,12)+' '+x[1])));
 let t=await txt(p); console.log(t.slice(0,700).replace(/\n/g,' | '));
 // afvinken 1e twee stappen
 const cb=p.getByRole('checkbox');
 await cb.nth(0).click(); await p.waitForTimeout(200); await cb.nth(1).click(); await p.waitForTimeout(300);
 s=await steps(); console.log('NA 2 afvinken:',JSON.stringify(s.map(x=>x[0].slice(0,10)+' '+x[1]+x[2])));
 t=await txt(p); console.log(t.slice(0,500).replace(/\n/g,' | '));
 await p.screenshot({path:'p6/after.png',fullPage:true});
 await b.close();
 // recept invoer extremen
 ({b,p,errs}=await open(390,844)); await skip(p);
 await p.goto(U+'/recept/nieuw'); await p.waitForTimeout(900); t=await txt(p); console.log('\nNIEUW RECEPT:',t.slice(0,1800).replace(/\n/g,' | '));
 await p.screenshot({path:'p6/nieuw.png',fullPage:true});
 await b.close();
})();
