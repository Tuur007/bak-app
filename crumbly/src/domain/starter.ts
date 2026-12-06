// Starter: leeftijd, uren tot verdubbeling en een EERLIJKE schatting of hij klaar is om
// mee te bakken. Regel (uit bakkersbronnen, zie rapport): verdubbelt betrouwbaar binnen
// een paar uur na het voeden, meerdere keren op rij; een jonge starter heeft vaak minstens
// 14 dagen nodig. De drempel en het aantal keer zijn instelbaar. Getest in tests/starter.test.ts.

import { countsForReadiness, feedIntervalHours, locationAt } from './location';
import { parseFeedRatio } from './ratios';
import { isAwayAt } from './schedule';
import type { AwayPeriod, Feed, Starter } from './types';

const HOUR = 3_600_000;
const DAY = 86_400_000;
export const MIN_AGE_DAYS = 14;

function dayStart(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** "2026-10-16" -> lokale middernacht */
export function parseDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Dag 17 als je op 16 oktober startte en het 2 november is. */
export function ageDays(startedOn: string, now: Date): number {
  return Math.max(0, Math.round((dayStart(now) - parseDay(startedOn).getTime()) / DAY));
}

/** Sneller dan dit kan een starter niet verdubbelen: zo'n meting is een vergissing. */
export const MIN_PEAK_HOURS = 0.5;

export function hoursToPeak(feed: Feed): number | null {
  if (!feed.peakAt) return null;
  const h = (new Date(feed.peakAt).getTime() - new Date(feed.fedAt).getTime()) / HOUR;
  return Number.isFinite(h) && h >= MIN_PEAK_HOURS ? h : null;
}

/**
 * Grove schatting van na hoeveel uur een gezonde starter op kamertemperatuur zijn piek haalt, naar hoeveel meel er per deel
 * starter bijkomt (1:1:1 = 1, 1:5:5 = 5). Gebaseerd op wat bakkersbronnen noemen (1:1:1 vier tot zes uur, 1:2:2 vijf tot
 * acht, 1:5:5 acht tot veertien, 1:10:10 twaalf tot zeventien); de bronnen verschillen tot een factor twee, dus dit is
 * enkel om feitelijk verschillende voedingen eerlijk te vergelijken, niet om iets te voorspellen.
 */
const PEAK_BY_DILUTION: [number, number][] = [[1, 5], [2, 6.5], [5, 11], [10, 14.5], [20, 18]];

function expectedPeakHours(ratio: string): number | null {
  const p = parseFeedRatio(ratio);
  if (!p) return null;
  const d = Math.min(20, Math.max(1, p[1] / p[0]));
  for (let i = 1; i < PEAK_BY_DILUTION.length; i++) {
    const [d0, h0] = PEAK_BY_DILUTION[i - 1];
    const [d1, h1] = PEAK_BY_DILUTION[i];
    if (d <= d1) return h0 + ((d - d0) / (d1 - d0)) * (h1 - h0);
  }
  return PEAK_BY_DILUTION[PEAK_BY_DILUTION.length - 1][1];
}

/**
 * "Klaar binnen zoveel uur" geldt bij de standaardverhouding van de starter. Een voeding met een andere verhouding
 * (bv. 1:2:2 terwijl de standaard 1:5:5 is) heeft een andere drempel: een rijkere voeding piekt later, een armere vroeger.
 * Bij de standaardverhouding zelf, of een onleesbare verhouding, blijft de drempel gewoon `thresholdHours`.
 */
export function thresholdFor(starter: Starter, ratio: string): number {
  const mine = expectedPeakHours(ratio);
  const base = expectedPeakHours(starter.defaultRatio);
  if (mine === null || base === null) return starter.thresholdHours;
  return Math.round(((starter.thresholdHours * mine) / base) * 10) / 10;
}

export function liveFeeds(feeds: Feed[]): Feed[] {
  return feeds.filter((f) => !f.deletedAt).sort((a, b) => a.fedAt.localeCompare(b.fedAt));
}

export interface Readiness {
  /** Aantal laatste gemeten voedingen op rij binnen de drempel. */
  streak: number;
  needed: number;
  ready: boolean;
  /** Uren tot piek bij de laatste meting. */
  lastHours: number | null;
  measured: number;
  /** De laatste voeding wacht nog op "piek bereikt". */
  waitingForPeak: boolean;
  ageDays: number;
  tooYoung: boolean;
}

export function readiness(starter: Starter, feeds: Feed[], now: Date): Readiness {
  const list = liveFeeds(feeds);
  const last = list[list.length - 1];
  // Voedingen in de koelkast en de eerste na het uithalen tellen niet mee (zie location.ts).
  const measuredList = list.filter((f) => hoursToPeak(f) !== null && countsForReadiness(starter, f, list));
  let streak = 0;
  for (let i = measuredList.length - 1; i >= 0; i--) {
    const h = hoursToPeak(measuredList[i]);
    if (h !== null && h <= thresholdFor(starter, measuredList[i].ratio)) streak++;
    else break;
  }
  const age = ageDays(starter.startedOn, now);
  const lastMeasured = measuredList[measuredList.length - 1];
  // "Mijn starter is al sterk": de leeftijd en de reeks metingen tellen niet, tenzij de laatste meting traag was.
  const lastH = lastMeasured ? hoursToPeak(lastMeasured) : null;
  const strong = !!starter.alreadyStrong && !(lastH !== null && lastMeasured && lastH > thresholdFor(starter, lastMeasured.ratio));
  return {
    streak,
    needed: starter.streakNeeded,
    ready: strong || (streak >= starter.streakNeeded && age >= MIN_AGE_DAYS),
    lastHours: lastMeasured ? hoursToPeak(lastMeasured) : null,
    measured: measuredList.length,
    // In de koelkast verdubbelt hij niet echt: daar wachten we niet op.
    waitingForPeak: !!last && !last.peakAt && locationAt(starter, last.fedAt) !== 'koelkast',
    ageDays: age,
    tooYoung: age < MIN_AGE_DAYS && !strong,
  };
}

/**
 * Vroegst mogelijke bakdag (schatting): niet voor dag 14, en nog minstens zoveel
 * voedingen als er op rij ontbreken. Null als hij al klaar lijkt.
 */
export function earliestBakeDay(starter: Starter, feeds: Feed[], now: Date): Date | null {
  const r = readiness(starter, feeds, now);
  if (r.ready) return null;
  const minDay = parseDay(starter.startedOn).getTime() + MIN_AGE_DAYS * DAY;
  const missing = Math.max(0, r.needed - r.streak);
  // Bakken doe je met een starter op kamertemperatuur: reken met dat ritme, ook als hij nu in de koelkast staat.
  const intervalDays = Math.max(1, Math.round(starter.feedIntervalHours / 24));
  const byStreak = dayStart(now) + missing * intervalDays * DAY;
  return new Date(Math.max(minDay, byStreak, dayStart(now)));
}

export function nextFeedDue(starter: Starter, feeds: Feed[]): Date | null {
  const list = liveFeeds(feeds);
  const last = list[list.length - 1];
  if (!last) return null;
  return new Date(new Date(last.fedAt).getTime() + feedIntervalHours(starter) * HOUR);
}

/** Punten voor de grafiek: de laatste n gemeten voedingen. */
export function peakSeries(feeds: Feed[], n = 10): { at: string; hours: number }[] {
  return liveFeeds(feeds)
    .map((f) => ({ at: f.fedAt, hours: hoursToPeak(f) }))
    .filter((p): p is { at: string; hours: number } => p.hours !== null)
    .slice(-n);
}

/** 6,5 uur -> "6 u 30" */
export function formatHours(h: number): string {
  const total = Math.round(h * 60);
  const hh = Math.floor(total / 60);
  const mm = total % 60;
  if (hh === 0) return `${mm} min`;
  return mm === 0 ? `${hh} u` : `${hh} u ${String(mm).padStart(2, '0')}`;
}

// ---------------------------------------------------------------- minder werk

/**
 * Voedingen die Crumbly zelf moet noteren: elke dag op het vaste uur, vanaf `autoFeedSince`, niet
 * terwijl je weg bent en niet als er al een voeding (ook een verwijderde) binnen 4 uur van dat uur staat.
 * Zo komt een voeding die je zelf wegdeed ("niet gevoed") niet terug.
 */
export function dueAutoFeeds(starter: Starter, feeds: Feed[], away: AwayPeriod[], now: Date): string[] {
  if (!starter.autoFeedAt || !starter.autoFeedSince || starter.location === 'koelkast') return [];
  const [h, m] = starter.autoFeedAt.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return [];
  const earliest = Math.max(parseDay(starter.autoFeedSince).getTime(), dayStart(now) - 14 * DAY);
  const out: string[] = [];
  for (let t = earliest; t <= dayStart(now); t += DAY) {
    const d = new Date(t);
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
    if (at.getTime() > now.getTime()) continue;
    if (isAwayAt(away, at)) continue;
    if (locationAt(starter, at) === 'koelkast') continue;
    if (feeds.some((f) => Math.abs(new Date(f.fedAt).getTime() - at.getTime()) < 4 * HOUR)) continue;
    out.push(at.toISOString());
  }
  return out;
}

/** Over welke voeding stellen we de ene vraag van de dag: de laatste die 3 tot 30 uur geleden is en nog geen antwoord heeft. */
export function feedToAsk(feeds: Feed[], now: Date, starter?: Starter): Feed | null {
  const list = liveFeeds(feeds).filter((f) => {
    if (starter && locationAt(starter, f.fedAt) === 'koelkast') return false;
    const age = (now.getTime() - new Date(f.fedAt).getTime()) / HOUR;
    return !f.peakAt && !f.peakSkipped && age >= 3 && age <= 30;
  });
  return list[list.length - 1] ?? null;
}

/**
 * Antwoorden op "hoe snel verdubbelde hij?": het bovenste uur van het gekozen bereik. De keuzes volgen de drempel van
 * die voeding (`thresholdFor`): het tweede antwoord valt altijd binnen de drempel, anders kon bij 1:2:2 of 1:10:10 geen
 * enkel antwoord ooit meetellen voor "klaar". Bij een drempel van 6 uur: 4, 6, 8 en "trager dan 8".
 */
export function peakAnswersFor(thresholdH: number): { hours: number; label: string }[] {
  const w = Math.max(2, Math.floor(thresholdH));
  const hours = Array.from(new Set([Math.max(1, Math.round((w * 2) / 3)), w, Math.round((w * 4) / 3)]));
  const slow = hours[hours.length - 1];
  return [...hours.map((h) => ({ hours: h, label: `Binnen ${h} u` })), { hours: slow + 2, label: `Trager dan ${slow} u` }];
}
