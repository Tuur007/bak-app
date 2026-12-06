const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const U = 'http://localhost:8096';
  const ok = (n, v) => console.log((v ? 'OK   ' : 'FOUT ') + n);
  await p.goto(U + '/welkom'); await p.waitForTimeout(1500);
  await p.getByText('Eerst rondkijken').click(); await p.waitForTimeout(800);
  await p.goto(U + '/jean'); await p.waitForTimeout(1000);
  await p.getByText('Toon wat je nodig hebt').click();
  await p.getByLabel('Naam van de nieuwe starter').fill('Jean Ben');
  await p.getByText('Voeg de nieuwe starter toe').click(); await p.waitForTimeout(800);
  let t = await p.locator('body').innerText();
  ok('extra starter scherm met titel en gemaakt van Jean', /Jean Ben/.test(t) && /Gemaakt van Jean/.test(t));
  ok('segmented toont beide starters', (await p.getByRole('button', { name: /^Jean$/ }).count()) + (await p.getByText('Jean', { exact: true }).count()) > 0);
  await p.getByText('Gevoed', { exact: true }).first().click(); await p.waitForTimeout(400);
  t = await p.locator('body').innerText();
  ok('voeding genoteerd', /Voeding genoteerd/.test(t));
  await p.getByText('Zet in de koelkast').click(); await p.waitForTimeout(300);
  t = await p.locator('body').innerText();
  ok('in de koelkast gezet', /Staat in de koelkast|koelkast sinds/.test(t));
  // terug naar Jean: heeft GEEN voeding van Ben
  await p.getByText('Jean', { exact: true }).first().click(); await p.waitForTimeout(500);
  t = await p.locator('body').innerText();
  ok('Jean heeft geen voeding van Ben (nog niets genoteerd)', /Nog niets genoteerd/.test(t));
  // startscherm
  await p.goto(U + '/'); await p.waitForTimeout(1000);
  t = await p.locator('body').innerText();
  ok('startscherm toont Je starters met Jean Ben', /Je starters/i.test(t) && /Jean Ben/.test(t));
  await p.screenshot({ path: '/tmp/claude-0/s/515046954621/scratchpad/check/extra-home.png', fullPage: true });
  // gevoed op home voor Ben
  await p.getByRole('button', { name: 'Gevoed' }).first().click(); await p.waitForTimeout(400);
  // persisteert na herladen
  await p.reload(); await p.waitForTimeout(1200);
  t = await p.locator('body').innerText();
  ok('na herladen nog Jean Ben', /Jean Ben/.test(t));
  const stored = await p.evaluate(() => JSON.parse(localStorage.getItem('crumbly.v1')).state);
  ok('state: 1 extra, 2 extra voedingen, 0 voedingen op de eerste', stored.extras.length === 1 && stored.extraFeeds.length === 2 && stored.feeds.length === 0);
  ok('dirty bevat starter_extra en feed_extra', stored.dirty.some((k) => k.startsWith('starter_extra:')) && stored.dirty.some((k) => k.startsWith('feed_extra:')));
  // verwijderen
  await p.goto(U + '/jean?view=' + stored.extras[0].id); await p.waitForTimeout(1000);
  await p.getByText('Jean Ben verwijderen').click();
  await p.getByText('Ja, verwijder').click(); await p.waitForTimeout(600);
  const after = await p.evaluate(() => JSON.parse(localStorage.getItem('crumbly.v1')).state);
  ok('verwijderd: deletedAt gezet, rij blijft', after.extras.length === 1 && !!after.extras[0].deletedAt);
  await p.goto(U + '/'); await p.waitForTimeout(800);
  t = await p.locator('body').innerText();
  ok('startscherm zonder Jean Ben', !/Jean Ben/.test(t));
  console.log('console-fouten:', errs.length ? errs : 'geen');
  await b.close();
})();
