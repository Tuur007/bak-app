import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { extractRecipe, toText, isPrivateIp, isBlockedHostname } = require('../api/_recipePage.js');

const page = (json: unknown): string => `<html><head><script type="application/ld+json">${JSON.stringify(json)}</script></head><body></body></html>`;

test('haalt een recept uit JSON-LD, ook in een @graph, met secties en entiteiten', () => {
  const html = page({ '@context': 'https://schema.org', '@graph': [{ '@type': 'WebSite' }, { '@type': ['Recipe'], name: 'B&acirc;tard &amp; zo', recipeIngredient: ['500 g bloem', '350 g water'], recipeInstructions: [{ '@type': 'HowToSection', itemListElement: [{ '@type': 'HowToStep', text: 'Meng.' }, { '@type': 'HowToStep', text: 'Laat 30 minuten rusten.' }] }, 'Bak 45 minuten.'] }] });
  const r = extractRecipe(html);
  assert.ok(r);
  assert.equal(r.ingredients.length, 2);
  assert.deepEqual(r.steps, ['Meng.', 'Laat 30 minuten rusten.', 'Bak 45 minuten.']);
  const t = toText(r);
  assert.ok(t.includes('Ingrediënten\n500 g bloem'));
  assert.ok(t.includes('Bereiding\n1. Meng.'));
});

test('een pagina zonder recept of met kapotte JSON geeft null', () => {
  assert.equal(extractRecipe('<html></html>'), null);
  assert.equal(extractRecipe('<script type="application/ld+json">{kapot</script>'), null);
  assert.equal(extractRecipe(page({ '@type': 'Article' })), null);
});

test('interne adressen worden geweigerd', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.0.5', '172.16.0.1', '169.254.169.254', '::1', '::ffff:10.0.0.1', '0.0.0.0']) assert.ok(isPrivateIp(ip), ip);
  for (const ip of ['8.8.8.8', '93.184.216.34']) assert.ok(!isPrivateIp(ip), ip);
  for (const h of ['localhost', 'a.localhost', 'printer.local', 'db.internal', 'intranet']) assert.ok(isBlockedHostname(h), h);
  assert.ok(!isBlockedHostname('www.voorbeeld.be'));
});
