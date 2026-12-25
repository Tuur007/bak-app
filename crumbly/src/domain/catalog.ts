// Een kant-en-klaar recept dat de gebruiker zelf toevoegt (scherm Recepten). Bewust geen startgegeven: zo duikt het niet
// vanzelf op, en een verwijderd recept komt enkel terug als je het zelf opnieuw toevoegt. Toegevoegd is het een gewoon
// recept, dus later iets verbeteren in dit bestand verandert niets aan wat iemand al heeft. Getest in tests/catalog.test.ts.

import { newId } from './ids';
import type { ProcessStep, Recipe } from './types';

/** Vaste id: twee toestellen of twee gezinsleden die het allebei toevoegen, krijgen geen dubbel recept. */
export const PAN_BREAD_ID = '00000000-0000-4000-8000-0000000bab02';

/** Tekst met hoeveelheden bewaren we ook als sjabloon; `parts` zelf is altijd gewone, leesbare tekst. */
const texts = (parts: string[]): Pick<ProcessStep, 'parts' | 'partsTemplate'> => (parts.some((x) => x.includes('{')) ? { parts, partsTemplate: parts } : { parts });

const hand = (name: string, minutes: number, workMinutes: number, parts: string[], more: Partial<ProcessStep> = {}): ProcessStep => ({
  id: newId(), name, minutes, kind: 'hand', workMinutes, alarm: true, ...texts(parts), ...more,
});
const wait = (name: string, minutes: number, parts: string[], more: Partial<ProcessStep> = {}): ProcessStep => ({
  id: newId(), name, minutes, kind: 'wacht', alarm: false, ...texts(parts), ...more,
});

type Amounts = Pick<Recipe, 'flours' | 'waterG' | 'starterG' | 'saltG'>;

/** Een voeding 1:5:5 die genoeg geeft voor het deeg en minstens 10 g overhoudt, op 5 g afgerond. */
function feedText(starterG: number): string {
  const s = Math.max(5, Math.ceil((starterG + 10) / 11 / 5) * 5);
  return `${s} g starter, ${s * 5} g meel en ${s * 5} g water geeft ${s * 11} g`;
}

/** Zet de grammen van het recept in de staptekst, zodat ze kloppen na schalen of aanpassen. */
export function fillAmounts<T extends ProcessStep>(steps: T[], r: Amounts): T[] {
  const g = (n: number): string => `${Math.round(n)} g`;
  const amounts: Record<string, string> = { water: g(r.waterG), starter: g(r.starterG), zout: g(r.saltG), meel: g(r.flours.reduce((a, f) => a + f.grams, 0)), voeding: feedText(r.starterG) };
  return steps.map((s) => (s.partsTemplate ? { ...s, parts: s.partsTemplate.map((x) => x.replace(/\{(water|starter|zout|meel|voeding)\}/g, (_m, k: string) => amounts[k])) } : s));
}

/** 's Morgens voeden, 's avonds deeg maken, een nachtje rijzen op kamertemperatuur, 's ochtends bakken. */
export function panBreadProcess(): ProcessStep[] {
  return [
    hand('Starter voeden', 660, 5, ["Voed de starter 's morgens en laat hem tot 's avonds op kamertemperatuur staan. Je hebt straks {starter} nodig voor het deeg, en een beetje over als starter voor de volgende keer. Bijvoorbeeld: {voeding}."], { starterAction: 'voeden', feedRatio: '1:5:5', feedCold: true }),
    hand('Deeg mengen', 15, 15, [
      'Doe {water} water in een grote schaal en roer er {starter} starter door.',
      'Voeg {zout} zout toe en roer opnieuw.',
      'Voeg {meel} bloem toe en roer tot een deegbol. Een beetje plakkerig mag.',
      'Doe het laatste stukje met natte handen, dan plakt het minder.',
    ]),
    wait('Deeg laten rusten', 30, ['Laat het deeg in dezelfde schaal rusten, met een licht vochtige handdoek erover.']),
    hand('Vouwen', 5, 5, ['Rek een kant van het deeg uit en vouw ze over het deeg. Draai de schaal een kwartslag en herhaal tot je rond bent.']),
    wait('Een nachtje rijzen', 600, ["Laat het deeg een nachtje op kamertemperatuur staan, met een licht vochtige handdoek erover. Kijk 's ochtends naar het deeg, niet enkel naar het uur: is het ongeveer de helft tot driekwart groter, dan is het klaar. In een warme keuken gaat het sneller, in een koude trager."], { overnight: true, tempSensitive: true }),
    hand('Vouwen en in het rijsmandje', 15, 5, ['Vouw het deeg nog een keer rondom.', 'Leg het in het rijsmandje. Het rust daar samen ongeveer een uur, ook terwijl de oven opwarmt.']),
    hand('Oven voorverwarmen op 230 graden', 45, 2, ['Zet de oven op 230 graden en neem de gietijzeren pan uit de kast.']),
    hand('Insnijden en bakken met deksel', 30, 5, ['Leg het deeg op bakpapier en snijd het in met een scherp mesje.', 'Zet het in de gietijzeren pan, deksel erop, en bak 30 minuten.']),
    hand('Deksel eraf, verder bakken', 20, 1, ['Bak nog 20 minuten zonder deksel.']),
    hand('Uit de pan, op het rooster in de oven', 5, 2, ['Haal het brood uit de pan en bak het nog 5 minuten op het rooster in de oven.']),
    wait('Afkoelen', 60, ['Haal het brood uit de oven en laat het minstens een uur afkoelen.']),
  ];
}

export function panBreadRecipe(nowIso: string = new Date().toISOString()): Recipe {
  const amounts = { flours: [{ id: newId(), name: 'Bloem', grams: 500 }], waterG: 375, starterG: 60, saltG: 11 };
  return {
    id: PAN_BREAD_ID,
    name: 'Pannenbrood met nachtrust',
    ...amounts,
    starterHydration: 100,
    // Onze schatting, niet uit het recept: met zo weinig starter past een nachtje van 10 uur bij ongeveer 23 graden (één bron, thesourdoughjourney).
    refTempC: 23,
    process: fillAmounts(panBreadProcess(), amounts),
    notes: 'Het recept zegt "een nachtje". De 10 uur bij 23 graden is een schatting van Crumbly: pas ze aan als het bij jou anders gaat.',
    updatedAt: nowIso,
  };
}

/** Tonen we het aanbod? Enkel als het niet (meer) tussen je recepten staat. */
export function needsPanBread(live: Pick<Recipe, 'id'>[]): boolean {
  return !live.some((r) => r.id === PAN_BREAD_ID);
}
