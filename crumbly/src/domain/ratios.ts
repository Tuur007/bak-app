// Bakkerspercentages. Alles op het TOTALE meel: het meel in het recept plus het meel
// in de starter. Hydratatie telt het water uit de starter mee. Deterministisch, getest
// in tests/ratios.test.ts.

export interface Formula {
  flourG: number;
  waterG: number;
  starterG: number;
  /** Hydratatie van de starter in procent. */
  starterHydration: number;
  saltG: number;
}

export interface Ratios {
  totalFlour: number;
  totalWater: number;
  /** In procent. */
  hydration: number;
  starterPct: number;
  saltPct: number;
  doughWeight: number;
}

const safe = (n: number): number => (Number.isFinite(n) && n > 0 ? n : 0);

export function starterParts(starterG: number, starterHydration: number): { flour: number; water: number } {
  const s = safe(starterG);
  const h = Number.isFinite(starterHydration) && starterHydration >= 0 ? starterHydration : 100;
  const flour = s / (1 + h / 100);
  return { flour, water: s - flour };
}

export function computeRatios(f: Formula): Ratios {
  const sp = starterParts(f.starterG, f.starterHydration);
  const totalFlour = safe(f.flourG) + sp.flour;
  const totalWater = safe(f.waterG) + sp.water;
  const pct = (x: number): number => (totalFlour > 0 ? (x / totalFlour) * 100 : 0);
  return {
    totalFlour,
    totalWater,
    hydration: pct(totalWater),
    starterPct: pct(safe(f.starterG)),
    saltPct: pct(safe(f.saltG)),
    doughWeight: safe(f.flourG) + safe(f.waterG) + safe(f.starterG) + safe(f.saltG),
  };
}

/** Praktisch afronden: vanaf 20 g op hele grammen, daaronder op halve. */
export function roundGrams(g: number): number {
  if (!Number.isFinite(g) || g <= 0) return 0;
  return g >= 20 ? Math.round(g) : Math.round(g * 2) / 2;
}

export function scaleFormula(f: Formula, factor: number): Formula {
  const k = Number.isFinite(factor) && factor > 0 ? factor : 1;
  return {
    flourG: roundGrams(f.flourG * k),
    waterG: roundGrams(f.waterG * k),
    starterG: roundGrams(f.starterG * k),
    starterHydration: f.starterHydration,
    saltG: roundGrams(f.saltG * k),
  };
}

export function factorForDoughWeight(f: Formula, targetG: number): number {
  const w = computeRatios(f).doughWeight;
  return w > 0 && targetG > 0 ? targetG / w : 1;
}

/** "72,7%" */
export function formatPct(x: number): string {
  if (!Number.isFinite(x)) return '-';
  return `${(Math.round(x * 10) / 10).toString().replace('.', ',')}%`;
}

/** "1:5:5" -> [1,5,5]; ongeldig -> null */
export function parseFeedRatio(r: string): [number, number, number] | null {
  const parts = r.split(':').map((p) => Number(p.trim().replace(',', '.')));
  if (parts.length !== 3 || parts.some((p) => !Number.isFinite(p) || p <= 0)) return null;
  return [parts[0], parts[1], parts[2]];
}

/** De gangbare voedingsverhoudingen (starter:meel:water), voor de keuzeknoppen. */
export const FEED_RATIO_CHOICES = ['1:1:1', '1:2:2', '1:5:5', '1:10:10'] as const;

/** Elk deel van een verhouding moet tussen 0,1 en 100 liggen: 1:100:100 is al een extreme nachtvoeding. */
const MAX_RATIO_PART = 100;
const MIN_RATIO_PART = 0.1;

/**
 * Een verhouding zoals mensen ze typen: op een telefoon zit de dubbelepunt op een ander toetsenbord, dus "1 3 3", "1/3/3",
 * "1-3-3" en "1.3.3" mogen ook. Staat er wel een dubbelepunt in, dan blijft alles zoals getypt ("1,5:3:3").
 */
function withColons(r: string): string {
  const t = r.trim().replace(/[;\uFF1A]/g, ':');
  if (t.includes(':')) return t;
  if (/^\d+([.,])\d+\1\d+$/.test(t)) return t.replace(/[.,]/g, ':');
  return t.split(/\s*[-/x]\s*|\s+/i).join(':');
}

/**
 * Een getypte verhouding netjes maken ("1 : 2 : 2" -> "1:2:2", "1.5:3:3" -> "1,5:3:3"), of null als ze niet kan.
 * Onzin (0, negatief, 99999) wordt geweigerd, zodat een tikfout nooit een standaard of een voeding wordt.
 */
export function normalizeFeedRatio(r: string): string | null {
  const p = parseFeedRatio(withColons(r));
  if (!p || p.some((x) => x < MIN_RATIO_PART || x > MAX_RATIO_PART)) return null;
  return p.map((x) => String(Math.round(x * 100) / 100).replace('.', ',')).join(':');
}

/** Grammen meel en water voor een voeding bij een gegeven hoeveelheid starter. */
export function feedAmounts(ratio: string, starterG: number): { flour: number; water: number } | null {
  const p = parseFeedRatio(ratio);
  if (!p || !(starterG > 0)) return null;
  return { flour: roundGrams((starterG / p[0]) * p[1]), water: roundGrams((starterG / p[0]) * p[2]) };
}

/** Ratio's van een recept (alle meelsoorten samen). */
export function recipeRatios(r: { flours: { grams: number }[]; waterG: number; starterG: number; starterHydration: number; saltG: number }): Ratios {
  const flourG = r.flours.reduce((a, f) => a + (Number.isFinite(f.grams) ? f.grams : 0), 0);
  return computeRatios({ flourG, waterG: r.waterG, starterG: r.starterG, starterHydration: r.starterHydration, saltG: r.saltG });
}

/**
 * Een vriendelijke waarschuwing als de getallen van een recept er onwaarschijnlijk uitzien (een tikfout, een vergeten
 * eenheid). De app weigert niets: ze vraagt enkel "klopt dit?". Grenzen zijn ruim, voor gewoon brood (roggebrood tot
 * ciabatta), en dus geen advies.
 */
export function recipeSanityWarnings(r: Ratios): string[] {
  const w: string[] = [];
  if (r.totalFlour <= 0) { w.push('Er staat geen meel in het recept. Vul het meel in.'); return w; }
  if (r.hydration > 0 && (r.hydration < 40 || r.hydration > 120)) w.push(`Een hydratatie van ${formatPct(r.hydration)} is ongewoon voor brood. Klopt het water en het meel?`);
  if (r.saltPct > 4) w.push(`${formatPct(r.saltPct)} zout is veel (gewoon brood heeft ongeveer 2%). Staat het zout in gram?`);
  if (r.starterPct > 60) w.push(`${formatPct(r.starterPct)} starter is veel (meestal 10 tot 30%). Klopt het?`);
  return w;
}
