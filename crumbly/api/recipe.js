// api/recipe.js — Vercel Function: haalt een receptpagina op en geeft de tekst terug (ingrediënten en bereiding),
// zodat Crumbly er een bakschema van kan maken. Alleen voor aangemelde gebruikers (Supabase-sessie), enkel https,
// geen interne adressen, hoogstens 1,5 MB en 8 seconden. Geen sleutels in de code.

const dns = require('node:dns').promises;
const { extractRecipe, toText, isPrivateIp, isBlockedHostname } = require('./_recipePage');

const MAX_BYTES = 1_500_000;

async function signedIn(req) {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  const auth = String(req.headers.authorization || '');
  if (!url || !key || !auth.startsWith('Bearer ')) return false;
  try {
    const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, authorization: auth }, signal: AbortSignal.timeout(5000) });
    return r.ok;
  } catch {
    return false;
  }
}

async function safeUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { return null; }
  if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443')) return null;
  if (isBlockedHostname(u.hostname)) return null;
  try {
    const addrs = await dns.lookup(u.hostname, { all: true });
    if (addrs.length === 0 || addrs.some((a) => isPrivateIp(a.address))) return null;
  } catch {
    return null;
  }
  return u;
}

async function readLimited(res) {
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > MAX_BYTES) { await reader.cancel(); break; }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Enkel POST' });
  if (!(await signedIn(req))) return res.status(401).json({ error: 'Meld je eerst aan.' });
  const raw = req.body && typeof req.body.url === 'string' ? req.body.url.trim() : '';
  if (!raw || raw.length > 2000) return res.status(400).json({ error: 'Geef een link naar een recept.' });

  let url = await safeUrl(raw);
  if (!url) return res.status(400).json({ error: 'Deze link kan ik niet openen. Plak liever de tekst van het recept.' });
  try {
    for (let hop = 0; hop < 4; hop++) {
      const r = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; Crumbly)', accept: 'text/html,application/xhtml+xml' } });
      if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
        const next = await safeUrl(new URL(r.headers.get('location'), url).toString());
        if (!next) return res.status(400).json({ error: 'Deze link stuurt naar een adres dat ik niet kan openen.' });
        url = next;
        continue;
      }
      if (!r.ok) return res.status(502).json({ error: r.status === 403 || r.status === 429 ? 'Die website laat Crumbly niet binnen. Plak de tekst van het recept.' : 'De pagina is niet te openen. Plak de tekst van het recept.' });
      const type = String(r.headers.get('content-type') || '');
      if (!/text\/html|application\/xhtml/.test(type)) return res.status(400).json({ error: 'Dit is geen webpagina. Plak de tekst van het recept.' });
      const recipe = extractRecipe(await readLimited(r));
      if (!recipe) return res.status(422).json({ error: 'Ik vind geen recept op deze pagina. Plak de tekst van het recept.' });
      return res.status(200).json({ name: recipe.name, text: toText(recipe) });
    }
    return res.status(400).json({ error: 'Te veel doorverwijzingen. Plak de tekst van het recept.' });
  } catch {
    return res.status(502).json({ error: 'Ophalen is niet gelukt. Plak de tekst van het recept.' });
  }
};
