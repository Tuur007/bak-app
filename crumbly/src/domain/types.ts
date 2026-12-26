// Gegevensmodel van Crumbly. Alle tijden zijn ISO-strings (UTC); tonen gebeurt in de
// tijdzone van het toestel.

export type Id = string;

export type StarterLocation = 'kamer' | 'koelkast';

export interface LocationMove {
  at: string;
  location: StarterLocation;
}

export interface Starter {
  id: Id;
  name: string;
  /** Startdatum, als YYYY-MM-DD. */
  startedOn: string;
  /** Standaardverhouding starter:meel:water, bv. "1:5:5". */
  defaultRatio: string;
  /** Om de hoeveel uur je voedt (voor "volgende voeding"). */
  feedIntervalHours: number;
  /** Klaar-drempel: verdubbeld binnen zoveel uur. */
  thresholdHours: number;
  /** Zoveel keer op rij binnen de drempel = klaar om te bakken. */
  streakNeeded: number;
  location: StarterLocation;
  /** Wanneer de starter verplaatst werd (oudste eerst). Leeg = altijd op `location` geweest. */
  locationLog?: LocationMove[];
  /** In de koelkast: om de hoeveel dagen voeden (standaard 7). */
  fridgeFeedDays?: number;
  /** Vast voeduur ("18:00"): Crumbly noteert de voeding dan zelf. */
  autoFeedAt?: string;
  /** Vanaf welke dag (YYYY-MM-DD) automatisch genoteerd wordt; nooit met terugwerkende kracht daarvoor. */
  autoFeedSince?: string;
  /** De gebruiker zegt dat de starter al sterk is (ze bakt er al lang mee): dan telt de leeftijd en de reeks metingen niet. */
  alreadyStrong?: boolean;
  /** Welk meel deze starter gewoonlijk krijgt (vrije tekst), bv. bij een gesplitste starter die je kreeg. */
  defaultFlour?: string;
  /** Van wie deze starter afgesplitst is (bv. "Jean Flore"), enkel ter herinnering. */
  splitFrom?: string;
  /** Dag van het splitsen (YYYY-MM-DD). De leeftijd blijft tellen vanaf `startedOn`. */
  splitOn?: string;
  /** Alleen bij een extra starter: de starter waarvan hij gemaakt is (de eerste starter of een andere extra). */
  parentId?: string;
  /** Alleen bij een extra starter: verwijderd (de rij blijft, zodat een ander toestel het ook merkt). */
  deletedAt?: string;
  /** Alleen bij een extra starter: hij nam de plaats van de eerste starter in (domain/promote.ts). Deze rij is dan verwijderd. */
  becameFirst?: boolean;
  updatedAt: string;
}

export interface Feed {
  id: Id;
  /** Alleen bij een voeding van een extra starter: welke. Zonder = de eerste starter. */
  starterId?: Id;
  fedAt: string;
  /** Moment dat de starter op zijn piek was (verdubbeld), als je dat aanduidde. */
  peakAt?: string;
  ratio: string;
  /** Welk meel je gebruikte (vrije tekst, bv. "Roggemeel"). Leeg = niet genoteerd. */
  flour?: string;
  note?: string;
  /** Door Crumbly genoteerd op het vaste voeduur. */
  auto?: boolean;
  /** Wie voedde (naam binnen het gezin), enkel als er een gezin is. */
  by?: string;
  /** De verdubbeltijd is een schatting uit een antwoord ("binnen 6 u"). */
  peakApprox?: boolean;
  /** De gebruiker zei: niet bekeken. */
  peakSkipped?: boolean;
  updatedAt: string;
  deletedAt?: string;
}

export interface Flour {
  id: Id;
  name: string;
  grams: number;
}

export type StepKind = 'hand' | 'wacht';

export interface ProcessStep {
  id: Id;
  name: string;
  /** Duur tot de volgende stap begint, in minuten. */
  minutes: number;
  kind: StepKind;
  /** Handwerk in minuten (enkel voor kind 'hand'); de rest van `minutes` is wachten. */
  workMinutes?: number;
  /** Duurt langer als het koeler is (bv. bulk op de aanrecht). */
  tempSensitive?: boolean;
  alarm: boolean;
  /** Uit een tekst afgeleid en onzeker: wat de gebruiker moet nakijken. Verdwijnt zodra hij de stap aanpast. */
  check?: string;
  /**
   * Een stap die iets met de starter doet. Afvinken in het bakplan noteert het meteen: uit of in de koelkast
   * (`locationLog`) of een voeding (met `feedRatio`). Zo hoeft de gebruiker het niet nog eens apart te tikken.
   */
  starterAction?: 'uit-koelkast' | 'voeden' | 'in-koelkast';
  feedRatio?: string;
  /** "Een nachtje": deze stap hoort van de avond tot de ochtend te lopen. De planner zoekt daar een uur voor. */
  overnight?: boolean;
  /** Deze voeding mag met een koude starter: staat hij in de koelkast, dan komt er geen 2 uur opwarmen voor. */
  feedCold?: boolean;
  /** De volledige tekst van deze stap uit het recept, één regel per handeling (de naam is ingekort). Elke handeling vink je apart af. */
  parts?: string[];
  /** Zelfde tekst als `parts`, met {water}, {starter}, {zout}, {meel} en {voeding} in de plaats van de hoeveelheden (zie `fillAmounts`). */
  partsTemplate?: string[];
}

export interface Recipe {
  id: Id;
  name: string;
  source?: string;
  flours: Flour[];
  waterG: number;
  starterG: number;
  /** Hydratatie van de starter in procent (100 = evenveel meel als water). */
  starterHydration: number;
  saltG: number;
  /** De tijden gelden bij zoveel graden in de keuken (leeg = niet aanpassen aan de temperatuur). */
  refTempC?: number;
  process: ProcessStep[];
  notes?: string;
  isExample?: boolean;
  /** Een recept voor een brood (standaard) of voor een starter (bv. een nieuwe starter maken). */
  kind?: 'brood' | 'starter';
  /** De tekst waaruit dit recept gemaakt is, volledig en ongewijzigd. */
  sourceText?: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface PlannedStep extends ProcessStep {
  /** Welke handelingen uit `parts` al afgevinkt zijn (hun nummer). */
  partsDone?: number[];
  startAt: string;
  doneAt?: string;
  /** Zoveel minuten schoof het schema vroeger toen je deze stap afvinkte voor de geplande tijd (voor ongedaan maken). */
  shiftedEarlier?: number;
}

export type CrumbKind = 'dicht' | 'gelijkmatig' | 'open';

export interface BakeResult {
  /** 0 = bleek ... 3 = donker. */
  crust: number;
  crumb: CrumbKind;
  nextTime: string;
  /** Kleine JPEG als data-URL (zie src/services/photo.ts). */
  photo?: string;
  at: string;
}

export interface Bake {
  id: Id;
  recipeId: Id;
  recipeName: string;
  /** Alleen als je met een extra starter bakt: welke. Zonder = de eerste starter. */
  starterId?: Id;
  /** Momentopname van de ratio's op het moment van plannen. */
  hydration: number;
  /** Keukentemperatuur waarmee de tijden zijn berekend, als het recept daar rekening mee houdt. */
  kitchenTempC?: number;
  steps: PlannedStep[];
  /** Moment dat het brood klaar is (einde van de laatste stap). */
  endAt: string;
  status: 'gepland' | 'klaar' | 'geannuleerd';
  result?: BakeResult;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface HomeWindow {
  /** 0 = zondag ... 6 = zaterdag (zoals Date.getDay()). */
  day: number;
  /** "HH:MM" */
  from: string;
  /** "HH:MM"; "24:00" mag. */
  to: string;
}

export interface AwayPeriod {
  id: Id;
  from: string;
  to: string;
  starterInFridge: boolean;
  muteFeedReminders: boolean;
  updatedAt: string;
  deletedAt?: string;
}

export interface Settings {
  homeWindows: HomeWindow[];
  feedReminder: boolean;
  /** Bij het voeden altijd zelf de verhouding kiezen (standaard aan: leeg telt als aan). */
  askRatio?: boolean;
  /** Eerste-keer-hulp is gezien. */
  onboarded?: boolean;
  /** Laatst gebruikte keukentemperatuur. */
  kitchenTempC?: number;
  /** Hoeveel keer langer het duurt per 10 graden koeler (grove vuistregel, aanpasbaar). */
  tempDoubling?: number;
  updatedAt: string;
}
