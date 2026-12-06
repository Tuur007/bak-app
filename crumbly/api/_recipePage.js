// Hulpfuncties voor api/recipe.js: een recept uit de JSON-LD van een webpagina halen, en geen interne adressen ophalen.
// Gewone CommonJS (package.json zet geen "type": "module"). Een bestand met een underscore is geen route.

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', egrave: 'è', euml: 'ë', ecirc: 'ê', agrave: 'à', ccedil: 'ç', ouml: 'ö', uuml: 'ü', deg: '°', frac12: '½' };

function decode(s) {
  return String(s)
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z0-9]+);/gi, (m, n) => (n.toLowerCase() in ENTITIES ? ENTITIES[n.toLowerCase()] : m));
}

const clean = (s) => decode(String(s).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

function isRecipeNode(n) {
  const t = n && n['@type'];
  return Array.isArray(t) ? t.includes('Recipe') : t === 'Recipe';
}

function findRecipe(node) {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const n of node) { const r = findRecipe(n); if (r) return r; }
    return null;
  }
  if (isRecipeNode(node)) return node;
  if (node['@graph']) return findRecipe(node['@graph']);
  return null;
}

function steps(instr) {
  if (!instr) return [];
  if (typeof instr === 'string') return instr.split(/\r?\n+/).map(clean).filter(Boolean);
  if (Array.isArray(instr)) return instr.flatMap(steps);
  if (typeof instr === 'object') {
    if (instr.itemListElement) return steps(instr.itemListElement);
    if (instr.text) return [clean(instr.text)];
    if (instr.name) return [clean(instr.name)];
  }
  return [];
}

/** Haalt naam, ingrediënten en stappen uit de eerste Recipe in de JSON-LD van de pagina. Null als er geen is. */
function extractRecipe(html) {
  const blocks = [...String(html).matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const b of blocks) {
    let data;
    try { data = JSON.parse(b[1].trim()); } catch { continue; }
    const r = findRecipe(data);
    if (!r) continue;
    const ingredients = (Array.isArray(r.recipeIngredient) ? r.recipeIngredient : []).map(clean).filter(Boolean);
    const st = steps(r.recipeInstructions);
    if (ingredients.length === 0 && st.length === 0) continue;
    return { name: clean(r.name || ''), ingredients, steps: st };
  }
  return null;
}

/** De tekst die de receptparser van Crumbly kent: kopjes Ingrediënten en Bereiding. */
function toText(r) {
  const lines = [];
  if (r.name) lines.push(r.name, '');
  lines.push('Ingrediënten', ...r.ingredients, '', 'Bereiding', ...r.steps.map((s, i) => `${i + 1}. ${s}`));
  return lines.join('\n');
}

/** Interne of lokale adressen: nooit ophalen (SSRF). */
function isPrivateIp(ip) {
  if (/^::1$|^fe80:|^fc|^fd/i.test(ip)) return true;
  const m = ip.match(/^(?:::ffff:)?(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

function isBlockedHostname(host) {
  const h = String(host).toLowerCase();
  return h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal') || !h.includes('.') && !/^[0-9a-f:]+$/.test(h);
}

module.exports = { extractRecipe, toText, isPrivateIp, isBlockedHostname, clean };
