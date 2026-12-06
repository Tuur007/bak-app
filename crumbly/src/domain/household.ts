// Gezin: meerdere accounts werken op de gegevens van één eigenaar (starter, voedingen, recepten, bakken).
// Wie lid is, leest en schrijft in de app de rijen van de eigenaar. Puur en getest (tests/household.test.ts).

export interface HouseholdMemberRow {
  owner: string;
  member: string;
  display_name: string;
  joined_at: string;
}

export interface HouseholdMember {
  userId: string;
  name: string;
  joinedAt: string;
}

export type HouseholdRole = 'geen' | 'eigenaar' | 'lid';

export interface HouseholdState {
  role: HouseholdRole;
  /** Van wie zijn de gegevens waarop ik werk: de eigenaar (als lid) of mijzelf. */
  dataId: string;
  members: HouseholdMember[];
  /** Mijn naam binnen het gezin (als lid). */
  myName: string | null;
}

export const NO_HOUSEHOLD = (me: string): HouseholdState => ({ role: 'geen', dataId: me, members: [], myName: null });

/** Bepaalt wie ik ben in het gezin, uit de rijen die ik mag zien (eigen lidmaatschap of leden van mijn gezin). */
export function buildHousehold(me: string, rows: HouseholdMemberRow[]): HouseholdState {
  const mine = rows.find((r) => r.member === me);
  if (mine) return { role: 'lid', dataId: mine.owner, members: [], myName: mine.display_name };
  const members = rows
    .filter((r) => r.owner === me)
    .map((r) => ({ userId: r.member, name: r.display_name, joinedAt: r.joined_at }))
    .sort((a, b) => a.joinedAt.localeCompare(b.joinedAt));
  return members.length > 0 ? { role: 'eigenaar', dataId: me, members, myName: null } : NO_HOUSEHOLD(me);
}

/**
 * Op wiens gegevens werk ik? Lukt het ophalen van het gezin niet (geen verbinding, migratie ontbreekt), dan
 * blijven we bij wat het toestel al had: een lid verspringt niet ineens naar zijn eigen, lege gegevens.
 */
export function resolveDataId(me: string, fetched: HouseholdState | null, lastDataId: string | null): string {
  if (fetched) return fetched.dataId;
  return lastDataId ?? me;
}

/**
 * Wat gebeurt er met nog niet verstuurde wijzigingen als dit toestel van gegevensbron wisselt (bv. je stapt in een gezin,
 * of een ander account meldt zich aan)? Wisselen wist de gegevens op het toestel, dus:
 * - 'gewoon': er is niets te verliezen of er verandert niets;
 * - 'eerst-versturen': het zijn mijn eigen wijzigingen: stuur ze eerst naar mijn eigen gegevens, en wissel pas als dat lukte;
 * - 'blokkeren': ze horen bij een ander account en kunnen niet door mij verstuurd worden: niet wissen, zeggen waarom.
 */
export function claimPlan(ownerId: string | null, me: string, dataId: string, unsent: number): 'gewoon' | 'eerst-versturen' | 'blokkeren' {
  if (ownerId === null || ownerId === dataId || unsent === 0) return 'gewoon';
  return ownerId === me ? 'eerst-versturen' : 'blokkeren';
}

export const UNSENT_OTHER_ACCOUNT_TEXT = 'Op dit toestel staan nog wijzigingen die niet zijn verstuurd voor een ander account. Ze blijven bewaard. Meld je opnieuw aan met dat account om ze te versturen, of bewaar eerst een reservekopie in Instellingen.';
export const UNSENT_FIRST_TEXT = 'Je wijzigingen op dit toestel konden niet worden verstuurd, dus je blijft voorlopig op je eigen gegevens. Probeer het opnieuw zodra je verbinding hebt.';

/** Naam waaronder iemand voedt: het lid zijn naam, de eigenaar zijn gekozen naam, en enkel als er een gezin is. */
export function feederName(h: HouseholdState | null, ownerName: string | null): string | undefined {
  if (!h || h.role === 'geen') return undefined;
  const name = h.role === 'lid' ? h.myName : ownerName;
  const trimmed = name?.trim();
  return trimmed ? trimmed.slice(0, 40) : undefined;
}

export function householdErrorText(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('klopt niet') || m.includes('verlopen')) return 'Deze code klopt niet of is verlopen. Vraag om een nieuwe.';
  if (m.includes('eigen code')) return 'Dit is je eigen code. Geef ze aan de ander.';
  if (m.includes('vul je naam')) return 'Vul je naam in.';
  if (m.includes('al in een gezin')) return 'Je zit al in een gezin. Verlaat dat eerst.';
  if (m.includes('leden in jouw gezin')) return 'Er zitten al leden in jouw gezin. Zet die eerst weg.';
  if (m.includes('zelf in het gezin')) return 'Je zit zelf in het gezin van iemand anders, dus je kan geen code maken.';
  if (m.includes('does not exist') || m.includes('could not find the function') || m.includes('schema cache')) return 'Gezin delen staat nog niet klaar in de databank.';
  return `Gezin delen mislukte: ${message}`;
}
