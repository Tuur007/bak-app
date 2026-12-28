// Kleine bouwstenen rond de starter, gedeeld door het startscherm en het starterscherm:
// "Gevoed" met ongedaan maken, de plek (koelkast of kamertemperatuur) met één tik, en het logboek.
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { fmtDayTime, fmtTime } from '../domain/dates';
import { cleanFlour, flourChoices, MAX_FLOUR_LENGTH } from '../domain/flour';
import { feedIntervalHours, feedSummary, locationLabel, locationSince, starterLog } from '../domain/location';
import { FEED_RATIO_CHOICES, normalizeFeedRatio } from '../domain/ratios';
import { liveFeeds } from '../domain/starter';
import type { Feed, Starter } from '../domain/types';
import { useCrumbly } from '../store/store';
import { Button, Chip, Field, Row, Txt } from './kit';
import { colors, radius, space } from './theme';

/**
 * "Gevoed" met een bevestiging en "Ongedaan maken" (15 seconden). Zonder verhouding noteert hij de standaard van de
 * starter; met een verhouding enkel voor deze keer (de standaard verandert nooit, want de automatische voeding gebruikt die).
 * Twee tikken vlak na elkaar (dubbel getikt) noteren één voeding, niet twee.
 */
export function useFeedWithUndo(starterId?: string): { feed: (ratio?: string, minutesAgo?: number, flour?: string) => void; note: ReactNode } {
  const feedNow = useCrumbly((s) => s.feedNow);
  const deleteFeed = useCrumbly((s) => s.deleteFeed);
  const [last, setLast] = useState<{ id: string; at: Date; ratio?: string; flour?: string } | null>(null);
  useEffect(() => {
    if (!last) return;
    const t = setTimeout(() => setLast(null), 15_000);
    return () => clearTimeout(t);
  }, [last]);
  const feed = (ratio?: string, minutesAgo = 0, flour?: string): void => {
    const at = new Date(Date.now() - minutesAgo * 60_000);
    if (last && Date.now() - last.at.getTime() < 10_000 && last.ratio === ratio && last.flour === flour && minutesAgo === 0) return;
    setLast({ id: feedNow(at, ratio, starterId, flour), at, ratio, flour });
  };
  const current = useCrumbly((s) => (last ? s.feeds.find((f) => f.id === last.id) ?? s.extraFeeds.find((f) => f.id === last.id) : undefined));
  const live = last && current && !current.deletedAt ? current : null;
  const note = last && live ? (
    <View style={st.undo} accessibilityLiveRegion="polite">
      <Txt v="bold" style={st.undoText}>Voeding genoteerd om {fmtTime(new Date(live.fedAt))}{live.ratio ? ` met ${live.ratio}` : ''}{live.flour ? `, ${live.flour}` : ''}.</Txt>
      <Button small v="outline" light style={st.undoBtn} label="Ongedaan maken" onPress={() => { deleteFeed(last.id); setLast(null); }} />
    </View>
  ) : null;
  return { feed, note };
}

/**
 * Keuzeknoppen voor een voedingsverhouding (starter:meel:water) en een eigen verhouding. Wat gekozen is, staat altijd als
 * aangeduide knop, ook je eigen verhouding.
 * - Zonder `actionLabel` (een venster dat je zelf nog bevestigt): een getypte verhouding geldt meteen, terwijl je typt;
 *   `onPick(null)` zolang ze nog niet klopt.
 * - Met `actionLabel` (de keuze wordt meteen bewaard): enkel met die knop, zodat een halve tekst nooit bewaard wordt.
 */
export function RatioPicker({ value, onPick, extra, customLabel = 'Of typ je eigen verhouding', actionLabel }: { value?: string; extra?: string[]; customLabel?: string } & ({ onPick: (ratio: string | null) => void; actionLabel?: undefined } | { onPick: (ratio: string) => void; actionLabel: string })) {
  const [text, setText] = useState('');
  const [left, setLeft] = useState(false);
  const typed = normalizeFeedRatio(text);
  const current = value ? normalizeFeedRatio(value) : null;
  const choices = [...new Set([...FEED_RATIO_CHOICES, ...(extra ?? []), ...(current && !typed ? [current] : [])].map((r) => normalizeFeedRatio(r) ?? r))];
  const bad = left && text.trim() !== '' && !typed;
  const type = (v: string): void => {
    setText(v);
    setLeft(false);
    if (!actionLabel) (onPick as (r: string | null) => void)(normalizeFeedRatio(v));
  };
  const commit = (): void => {
    if (typed) { onPick(typed); setText(''); } else setLeft(true);
  };
  return (
    <View>
      <View style={st.chips}>
        {choices.map((r) => <Chip key={r} label={r} on={current === r} onPress={() => { setText(''); onPick(r); }} />)}
      </View>
      <Field label={customLabel} value={text} onChange={type} onBlur={() => setLeft(true)} placeholder="bv. 1:3:3 of 1 3 3" />
      {typed && !actionLabel ? <Txt v="bold" style={st.good}>Je verhouding is {typed}.</Txt> : null}
      {actionLabel ? <Button small v="green" label={typed ? `${actionLabel}: ${typed}` : actionLabel} onPress={commit} disabled={text.trim() === ''} /> : null}
      {bad ? <Txt v="note" style={st.bad}>Schrijf drie getallen: starter, meel en water, bv. 1:3:3 of 1 3 3. Elk getal tussen 0,1 en 100.</Txt> : null}
    </View>
  );
}

/** De standaardverhouding: eerst zien wat ze nu is, pas na "Standaard wijzigen" kiezen (zo verander je ze niet per ongeluk). */
export function DefaultRatioControl({ value, onPick }: { value: string; onPick: (ratio: string) => void }) {
  const [open, setOpen] = useState(false);
  const [changed, setChanged] = useState(false);
  return (
    <View style={st.mt}>
      <Txt v="label">Standaardverhouding: {value}</Txt>
      <Txt v="note">Voor elke voeding vanaf nu, ook de automatische. Voor één keer een andere verhouding? Gebruik "Met een andere verhouding voeden".</Txt>
      {open ? (
        <RatioPicker value={value} onPick={(r) => { onPick(r); setOpen(false); setChanged(true); }} actionLabel="Maak dit de standaard" />
      ) : (
        <Button small v="outline" label="Standaard wijzigen" onPress={() => { setOpen(true); setChanged(false); }} style={st.left} />
      )}
      {changed && !open ? <View accessibilityLiveRegion="polite"><Txt v="bold">De standaard is nu {value}.</Txt></View> : null}
    </View>
  );
}

/**
 * De knop om te noteren dat je voedde. Met "altijd de verhouding vragen" (standaard) kies je na de tik zelf wanneer en met welke
 * verhouding; er wordt niets automatisch genoteerd. Staat dat uit, dan noteert één tik de standaardverhouding.
 */
export function FeedButton({ label, starter, feeds, starterId, small = true, v = 'primary' }: { label: string; starter: Starter; feeds: Feed[]; starterId?: string; small?: boolean; v?: 'primary' | 'green' | 'outline' }) {
  const ask = useCrumbly((s) => s.settings.askRatio !== false);
  const { feed, note } = useFeedWithUndo(starterId);
  const [open, setOpen] = useState(false);
  const [ago, setAgo] = useState(0);
  const [ratio, setRatio] = useState<string | null>(null);
  const [flourPick, setFlourPick] = useState<string | null>(null);
  const [flourText, setFlourText] = useState('');
  const lastRatio = liveFeeds(feeds).slice(-1)[0]?.ratio;
  const reset = (): void => { setOpen(false); setAgo(0); setRatio(null); setFlourPick(null); setFlourText(''); };
  const flour = cleanFlour(flourText) ?? flourPick ?? undefined;
  return (
    <View>
      <Button small={small} v={v} label={open ? 'Toch niet voeden' : label} onPress={() => { if (ask) { if (open) reset(); else setOpen(true); } else feed(); }} />
      {open ? (
        <View style={st.mt}>
          <Txt v="label">Wanneer voedde je?</Txt>
          <Row style={st.wrapRow}>
            {[[0, 'Nu'], [60, '1 uur geleden'], [120, '2 uur geleden']].map(([m, l]) => <Chip key={String(m)} label={String(l)} on={ago === m} onPress={() => setAgo(Number(m))} />)}
          </Row>
          <Txt v="label">Met welke verhouding (starter:meel:water)?</Txt>
          <RatioPicker value={ratio ?? undefined} onPick={setRatio} extra={lastRatio ? [lastRatio] : []} />
          <Txt v="label">Welk meel? (mag leeg blijven)</Txt>
          <Row style={st.wrapRow}>
            {flourChoices(feeds, starter.defaultFlour).map((c) => <Chip key={c} label={c} on={flourText.trim() === '' && flourPick === c} onPress={() => { setFlourText(''); setFlourPick(flourPick === c ? null : c); }} />)}
          </Row>
          <Field label="Of typ een ander meel" value={flourText} onChange={(t) => setFlourText(t.slice(0, MAX_FLOUR_LENGTH))} placeholder="bv. T80 van de molenaar" />
          <Button small v="green" label={ratio ? `Noteer deze voeding met ${ratio}` : 'Noteer deze voeding'} onPress={() => { if (ratio) { feed(ratio, ago, flour); reset(); } }} disabled={!ratio} accessibilityLabel={ratio ? `Noteer deze voeding met ${ratio}${flour ? ` en ${flour}` : ''}` : 'Kies eerst een verhouding'} />
          {!ratio ? <Txt v="note">Kies eerst een verhouding.</Txt> : null}
        </View>
      ) : null}
      {note}
    </View>
  );
}

/** "Met een andere verhouding voeden": elke keuze noteert meteen een voeding met die verhouding, enkel voor deze keer. */
export function FeedOtherRatio({ feed, feeds, starter }: { feed: (ratio?: string, minutesAgo?: number) => void; feeds: Feed[]; starter: Starter }) {
  const ask = useCrumbly((s) => s.settings.askRatio !== false);
  const [open, setOpen] = useState(false);
  const [ago, setAgo] = useState(0);
  const lastRatio = liveFeeds(feeds).slice(-1)[0]?.ratio;
  if (ask) return null; // de knop "Ik heb gevoed" vraagt de verhouding zelf
  return (
    <View style={st.mt}>
      <Button small v="ghost" label={open ? 'Verhouding verbergen' : `Met een andere verhouding voeden (standaard ${starter.defaultRatio})`} onPress={() => setOpen(!open)} style={st.left} />
      {open ? (
        <>
          <Txt v="label">Wanneer voedde je?</Txt>
          <Row style={st.wrapRow}>
            {[[0, 'Nu'], [60, '1 uur geleden'], [120, '2 uur geleden']].map(([m, l]) => <Chip key={String(m)} label={String(l)} on={ago === m} onPress={() => setAgo(Number(m))} />)}
          </Row>
          <Txt v="note">Tik een verhouding en de voeding wordt meteen genoteerd, enkel voor deze keer. De standaard blijft {starter.defaultRatio}. Typ je zelf een verhouding, tik dan op de knop eronder.</Txt>
          <RatioPicker onPick={(r) => { feed(r, ago); setAgo(0); setOpen(false); }} extra={lastRatio ? [lastRatio] : []} actionLabel="Noteer mijn eigen verhouding" />
        </>
      ) : null}
    </View>
  );
}

/** Waar staat de starter, sinds wanneer, en één knop om hem te verplaatsen. */
export function LocationControl({ starter, now, compact }: { starter: Starter; now: Date; compact?: boolean }) {
  const moveStarterTo = useCrumbly((s) => s.moveStarterTo);
  const [justOut, setJustOut] = useState(false);
  const since = locationSince(starter);
  const fridge = starter.location === 'koelkast';
  const days = Math.round(feedIntervalHours(starter) / 24);
  return (
    <View>
      <Txt v={compact ? 'note' : 'body'}>
        Staat {locationLabel(starter.location)}{since ? ` sinds ${fmtDayTime(new Date(since), now)}` : ''}.
        {fridge ? ` Voeden om de ${days} dagen.` : ''}
      </Txt>
      <Row style={st.mt}>
        <Button
          small
          v={fridge ? 'green' : 'outline'}
          label={fridge ? 'Haal uit de koelkast' : 'Zet in de koelkast'}
          onPress={() => { moveStarterTo(fridge ? 'kamer' : 'koelkast', undefined, starter.id); setJustOut(fridge); }}
        />
      </Row>
      {justOut && !fridge ? (
        <Txt v="note">Voed {starter.name} nu en laat hem op kamertemperatuur komen. De eerste verdubbeling na de koelkast telt niet mee voor "klaar om te bakken".</Txt>
      ) : null}
    </View>
  );
}

/** Logboek: voedingen en verplaatsingen samen, nieuwste eerst. `renderFeed` laat het starterscherm een voeding aanpasbaar maken. */
export function StarterLog({ starter, feeds, now, renderFeed, limit = 14 }: { starter: Starter; feeds: Feed[]; now: Date; renderFeed?: (f: Feed) => ReactNode; limit?: number }) {
  const log = starterLog(starter, feeds, limit);
  if (log.length === 0) return <Txt style={st.mt}>Nog niets genoteerd.</Txt>;
  return (
    <>
      {log.map((e) =>
        e.kind === 'plek' ? (
          <View key={`plek-${e.at}`} style={st.row}>
            <Txt v="bold">{fmtDayTime(new Date(e.at), now)}</Txt>
            <Txt v="note">{e.location === 'koelkast' ? 'In de koelkast gezet' : 'Uit de koelkast gehaald'}</Txt>
          </View>
        ) : renderFeed ? (
          <View key={e.feed.id}>{renderFeed(e.feed)}</View>
        ) : (
          <View key={e.feed.id} style={st.row}>
            <Txt v="bold">{fmtDayTime(new Date(e.feed.fedAt), now)}</Txt>
            <Txt v="note">{feedSummary(e.feed)}</Txt>
            {e.feed.note ? <Txt v="note">{e.feed.note}</Txt> : null}
          </View>
        ),
      )}
    </>
  );
}

const st = StyleSheet.create({
  wrapRow: { flexWrap: 'wrap', gap: 0 },
  mt: { marginTop: space(1) },
  left: { alignSelf: 'flex-start' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginTop: space(1) },
  bad: { color: colors.bor },
  good: { color: colors.grn, marginBottom: space(1) },
  row: { borderTopWidth: 1, borderTopColor: colors.line, marginTop: space(1), paddingTop: space(1) },
  undo: { backgroundColor: colors.grn, borderRadius: radius.card, paddingHorizontal: space(2), paddingTop: space(1), marginBottom: space(2), flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space(1) },
  undoBtn: { borderColor: '#F6F0E6' },
  undoText: { color: '#F6F0E6', flex: 1, minWidth: 160, paddingBottom: space(1) },
});
