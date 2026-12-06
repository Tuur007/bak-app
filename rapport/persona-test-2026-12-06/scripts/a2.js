const {open,txt,U}=require('./lib');
const R={}; 
async function skip(p){ await p.goto(U+'/welkom'); await p.waitForTimeout(1200); await p.getByText('Eerst rondkijken').click(); await p.waitForTimeout(500);}
async function parse(p,text){ await p.goto(U+'/recept/plakken'); await p.waitForTimeout(900); await p.locator('textarea').first().fill(text); await p.waitForTimeout(700); return txt(p);}
(async()=>{
 const {b,p,errs}=await open(390,844); await skip(p);
 // y positions at 390x844
 const y=async t=>{const bb=await p.getByText(t).first().boundingBox(); return bb?Math.round(bb.y+await p.evaluate(()=>scrollY)):null};
 await p.goto(U+'/'); await p.waitForTimeout(800);
 console.log('390: gevoed y',await y('is gevoed'),'weg y',await y('Ik ben weg of later thuis'));
 const T={
 nl:`Klassieke bâtard\n\nIngrediënten\n500 g bloem\n350 g water\n100 g starter\n10 g zout\n\nBereiding\n1. Meng bloem en water en laat 30 minuten rusten.\n2. Voeg starter en zout toe en kneed 5 minuten.\n3. Laat 4 uur rijzen en vouw elk half uur.\n4. Vorm en laat 12 uur rijzen in de koelkast.\n5. Bak 45 minuten op 240 graden.`,
 oneline:`Mama's brood\n500 gr bloem, 350 ml water, 2 el desem, 1 el zout\nMeng alles, laat 2 uur rijzen, vorm, laat nog 1 uur rijzen en bak 40 minuten.`,
 en:`Overnight Country Loaf\n\nIngredients\n450 g bread flour\n50 g whole wheat flour\n375 g water\n100 g levain\n10 g salt\n\nMethod\nMix flour and water and let rest for 1 hour. Add levain and salt. Fold every 30 minutes for 3 hours. Shape and retard overnight. Preheat oven to 230 C and bake 40 minutes.`,
 pct:`Bakkerspercentages\nBloem 100%\nWater 75%\nStarter 20%\nZout 2%\nMeng alles, bulk 5 uur, bak 45 min.`,
 cups:`Simple bread\n3 cups flour\n1 cup water\n1/2 cup starter\n1 tsp salt\nMix and bake 40 minutes.`,
 };
 for (const [k,v] of Object.entries(T)){ const t=await parse(p,v); const i=t.indexOf('DIT HEB IK GEVONDEN'); console.log('\n=== PARSE',k,'\n',t.slice(i>0?i:0,(i>0?i:0)+1100)); }
 console.log(errs); await b.close();
})();
