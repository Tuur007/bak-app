// "Wat is er nieuw": één venster na een vernieuwing, in gewone taal. Pure logica; het onthouden gebeurt in `src/ui/WhatsNew.tsx`.
export interface Note { id: number; title: string; items: string[] }

/** Nieuwste bovenaan, met een hoger `id`. Schrijf er pas een bij als de verandering echt live staat. */
export const NOTES: Note[] = [
  {
    id: 2,
    title: 'Wat is er nieuw',
    items: [
      'Een nieuwe starter maken: op Vandaag tik je op "Nieuwe starter maken". Je geeft hem een naam, ziet hoeveel je nodig hebt (10 g van de oude) en volgt hem apart: voeden, koelkast, klaar.',
      'Voeden met een andere verhouding: bij "Met een andere verhouding voeden" kies je eerst wanneer je voedde en dan 1:1:1, 1:2:2, 1:5:5 of je eigen verhouding. Je ziet alles terug in het logboek van de starter.',
      'Recepten uit je boek omzetten gaat nu ook met Engelse recepten, cups en graden Fahrenheit. Kijk de uitkomst altijd even na.',
      'Een brood noteren zonder bakplan kan op Broden. Een lopende bak staat daar ook, met wanneer hij klaar is.',
      'Overal netter: de uurkiezer past op een kleine telefoon, de onderbalk heeft icoontjes, en lege schermen zeggen wat je als eerste doet.',
    ],
  },
];

/** Welke nota's heeft deze gebruiker nog niet gezien? Een nieuwe installatie (nog niet gestart) ziet er geen. */
export function unseenNotes(seenId: number | null, notes: Note[] = NOTES): Note[] {
  if (seenId === null) return [];
  return notes.filter((n) => n.id > seenId).sort((a, b) => b.id - a.id);
}

export function latestNoteId(notes: Note[] = NOTES): number {
  return notes.reduce((m, n) => Math.max(m, n.id), 0);
}
