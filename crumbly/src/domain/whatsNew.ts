// "Wat is er nieuw": één venster na een vernieuwing, in gewone taal. Pure logica; het onthouden gebeurt in `src/ui/WhatsNew.tsx`.
export interface Note { id: number; title: string; items: string[] }

/** Nieuwste bovenaan, met een hoger `id`. Schrijf er pas een bij als de verandering echt live staat. */
export const NOTES: Note[] = [
  {
    id: 5,
    title: 'Een recept neemt nu alle tekst over',
    items: [
      'Een recept uit een link of geplakte tekst bewaart de volledige tekst. Onder het recept kun je ze altijd teruglezen.',
      'Elke stap toont zijn volledige tekst. Staan er meerdere handelingen in één stap, dan vink je ze elk apart af, in het bakplan en op Vandaag.',
    ],
  },
  {
    id: 4,
    title: 'Bakken met meerdere starters',
    items: [
      'Bij "Plan een bak" kies je nu met welke starter je bakt, ook met een nieuwe of gesplitste starter. De stappen met de starter (voeden, koelkast) gaan dan over die starter.',
      'Op Vandaag staat per extra starter of hij klaar lijkt om te bakken en wanneer de volgende voeding is.',
      'Bij een recept kies je of het voor een brood of voor een starter is.',
      'De knoppen Sluiten en Bewaar bij een recept werken weer na het typen in een veld.',
    ],
  },
  {
    id: 3,
    title: 'Nieuw in Crumbly',
    items: [
      'De starterpagina heeft tegels: Logboek, Waar staat hij, Nieuwe pot, Voeden, Grafiek en Over. Tik op een tegel om dat onderdeel te openen.',
      'Een nieuwe pot met 10 g van je starter blijft dezelfde starter: je noteert hem als voeding bij Jeanine of Jean. Alleen een starter die je met enkel bloem en water begint, is een aparte starter. Kreeg of splitste je een starter die al een tijd bestaat? Hou hem dan bij als gesplitste starter: je vertelt waarvan en van wie, hoe oud hij is en hoe hij gevoed wordt.',
      'Na "Ik heb gevoed" kies je zelf het uur en de verhouding, en je kunt erbij zetten welk meel je gebruikte. Er wordt niets meer automatisch genoteerd. Wil je liever één tik, zet het uit in Instellingen.',
      'Een recept toevoegen kan met een link of met geplakte tekst. Crumbly maakt er een bakschema van en jij kijkt het na.',
    ],
  },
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
