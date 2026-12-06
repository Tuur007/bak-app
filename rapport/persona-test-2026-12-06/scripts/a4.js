const {open,txt,U}=require('./lib');
async function skip(p){ await p.goto(U+'/welkom'); await p.waitForTimeout(1200); await p.getByText('Eerst rondkijken').click(); await p.waitForTimeout(500);}
(async()=>{
 // A: oude starter via welkom
 let {b,p,errs}=await open(390,844);
 await p.goto(U+'/welkom'); await p.waitForTimeout(1200);
 await p.getByRole('button',{name:'-1 maand'}).click(); for(let i=0;i<5;i++) await p.getByRole('button',{name:'-1 maand'}).click();
 await p.getByText('Eerst rondkijken').click(); await p.waitForTimeout(600);
 let t=await txt(p); console.log('OUDE STARTER home:',t.split('\n').slice(0,3).join(' | '), '|', t.match(/KLAAR OM TE BAKKEN\?\n[^\n]*\n[^\n]*/)?.[0].replace(/\n/g,' | '));
 await p.goto(U+'/jean'); await p.waitForTimeout(600);
 await p.getByText('Jean is al sterk').click().catch(async()=>{ await p.getByRole('switch',{name:/al sterk/}).click()}); await p.waitForTimeout(400);
 await p.goto(U+'/'); await p.waitForTimeout(600); t=await txt(p);
 console.log('NA al sterk:',t.match(/KLAAR OM TE BAKKEN\?\n[^\n]*\n[^\n]*/)?.[0].replace(/\n/g,' | '));
 // B: brood noteren zonder bak
 await p.goto(U+'/broden'); await p.waitForTimeout(600); t=await txt(p); console.log('BRODEN leeg:',t.split('\n').slice(0,8).join(' | '));
 // C: weg
 await p.goto(U+'/weg'); await p.waitForTimeout(600); t=await txt(p); console.log('WEG:',t.slice(0,600).replace(/\n/g,' | '));
 await p.getByText('Meerdere dagen').click(); await p.waitForTimeout(400); t=await txt(p); console.log('WEG dagen:',t.slice(0,900).replace(/\n/g,' | '));
 await b.close();
 // D: plan with example recipe + nu
 ({b,p,errs}=await open(390,844)); await skip(p);
 await p.goto(U+'/plan'); await p.waitForTimeout(900); t=await txt(p); console.log('\nPLAN:',t.slice(0,2600).replace(/\n/g,' | '));
 await p.screenshot({path:'p6/plan.png',fullPage:true});
 await p.getByRole('button',{name:'Plan deze bak'}).click(); await p.waitForTimeout(700);
 t=await txt(p); console.log('\nACTIVE:',t.slice(0,2200).replace(/\n/g,' | '));
 // afvinken twee stappen snel
 const rows=p.getByRole('checkbox'); const n=await rows.count(); console.log('checkboxes',n);
 await b.close();
})();
