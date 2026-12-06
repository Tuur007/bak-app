const {open,txt,U}=require('./lib');
(async()=>{
 const {b,p,errs}=await open(320,568);
 await p.goto(U+'/'); await p.waitForTimeout(2000);
 console.log('URL',p.url()); console.log((await txt(p)).slice(0,1800));
 await p.screenshot({path:'p6/welkom.png',fullPage:true});
 await p.getByText('Eerst rondkijken').click(); await p.waitForTimeout(800);
 console.log('---HOME'); console.log(await txt(p));
 // posities
 for (const t of ['is gevoed','Ik ben weg of later thuis','Zet in de koelkast']) {
   const el=p.getByText(t).first(); const bb=await el.boundingBox().catch(()=>null);
   console.log(t, bb? Math.round(bb.y+ (await p.evaluate(()=>scrollY))):null,'viewport 568');
 }
 console.log('scrollHeight',await p.evaluate(()=>document.documentElement.scrollHeight), await p.evaluate(()=>document.body.scrollHeight));
 await p.screenshot({path:'p6/home320.png',fullPage:true});
 console.log(errs);
 await b.close();
})();
