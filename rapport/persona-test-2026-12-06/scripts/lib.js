const { chromium } = require('playwright');
const U = 'http://localhost:8096';
async function open(w=390,h=844,opts={}){
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport:{width:w,height:h}, hasTouch:true, isMobile:true, ...opts });
  const p = await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push(String(e)));
  return {b,ctx,p,errs};
}
const txt = async p => (await p.locator('body').innerText());
module.exports={open,txt,U};
