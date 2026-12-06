// Het scherm van een extra starter (een tweede, derde, ... starter in hetzelfde account): voeden, plek, logboek en instellingen.
// Bewust eenvoudiger dan de eerste starter: geen automatische voeding en geen vraag naar de verdubbeling.
import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { addDays, fmtLongDate, toDayString } from '../domain/dates';
import { feedsOfExtra } from '../domain/extras';
import { DEFAULT_FRIDGE_FEED_DAYS } from '../domain/location';
import { ageDays, liveFeeds, parseDay, readiness } from '../domain/starter';
import { useCrumbly } from '../store/store';
import { Tiles } from './Tiles';
import { FeedRow } from './FeedRow';
import { Button, Card, Field, Gap, NumberField, Row, Screen, Toggle, Txt } from './kit';
import { NieuweStarter } from './NieuweStarter';
import { DefaultRatioControl, FeedButton, FeedOtherRatio, LocationControl, StarterLog, useFeedWithUndo } from './StarterActions';
import { colors, space } from './theme';
import { TimeStepper, useNow } from './widgets';

export function ExtraStarter({ id, top }: { id: string; top: ReactNode }) {
  const now = useNow(30_000);
  const x = useCrumbly((s) => s.extras.find((e) => e.id === id && !e.deletedAt));
  const parent = useCrumbly((s) => (x?.parentId ? (s.starter?.id === x.parentId ? s.starter : s.extras.find((e) => e.id === x.parentId)) : null));
  const extraFeeds = useCrumbly((s) => s.extraFeeds);
  const feeds = useMemo(() => feedsOfExtra(extraFeeds, id), [extraFeeds, id]);
  const { feed, note: feedNote } = useFeedWithUndo(id);
  const markPeak = useCrumbly((s) => s.markPeak);
  const updateStarter = useCrumbly((s) => s.updateStarter);
  const deleteExtraStarter = useCrumbly((s) => s.deleteExtraStarter);
  const [earlierAt, setEarlierAt] = useState<Date | null>(null);
  const [confirm, setConfirm] = useState(false);

  if (!x) return <Screen title="Starter">{top}<Txt>Deze starter bestaat niet meer.</Txt></Screen>;
  const r = readiness(x, feeds, now);
  const last = liveFeeds(feeds).slice(-1)[0];
  const lastFedAt = new Date(last?.fedAt ?? Date.now()).getTime() + 30 * 60_000;
  const patch = (p: Parameters<typeof updateStarter>[0]): void => updateStarter(p, id);

  return (
    <Screen folio="Starter" title={x.name} sub={`Gestart op ${fmtLongDate(parseDay(x.startedOn))}, dag ${ageDays(x.startedOn, now)}.${parent ? ` Gemaakt van ${parent.name}.` : x.splitFrom ? ` Gesplitst van ${x.splitFrom}.` : ''}`}>
      {top}
      <FeedButton label="Ik heb gevoed" starter={x} feeds={feeds} starterId={id} small={false} />
      <Gap />
      <Button v="green" label="Staat dubbel zo hoog" onPress={() => markPeak(undefined, id)} disabled={!r.waitingForPeak} />
      <Txt v="note" style={st.hint}>
        {r.waitingForPeak ? `Staat ${x.name} dubbel zo hoog als bij het voeden? Tik dan op "Staat dubbel zo hoog". Te laat getikt? Pas het uur aan in het logboek.` : `Na het voeden tik je op "Ik heb gevoed". Crumbly noteert de voeding van ${x.name} niet zelf.`}
      </Txt>
      {feedNote}
      <FeedOtherRatio feed={feed} feeds={feeds} starter={x} />
      {r.waitingForPeak ? (
        earlierAt ? (
          <>
            <Txt v="label">Verdubbeld om</Txt>
            <TimeStepper value={earlierAt} onChange={setEarlierAt} />
            <Row>
              <Button small v="green" label="Bewaar" onPress={() => { markPeak(earlierAt, id); setEarlierAt(null); }} />
              <Button small v="ghost" label="Annuleer" onPress={() => setEarlierAt(null)} />
            </Row>
          </>
        ) : (
          <Button small v="ghost" label="Eerder verdubbeld? Kies het uur" onPress={() => setEarlierAt(new Date(Math.max(Date.now() - 60 * 60_000, lastFedAt)))} style={st.left} />
        )
      ) : null}

      <Card>
        <Txt v="folio">Klaar om mee te bakken?</Txt>
        <Txt style={st.mt}>
          {r.ready
            ? `${x.name} lijkt klaar.`
            : `Nog niet: ${r.streak} van ${r.needed} keer binnen ${x.thresholdHours} uur verdubbeld${r.tooYoung ? ' en minstens 14 dagen oud' : ''}. Meet je ${x.name} niet, tik dan "Verdubbeld" bij elke voeding.`}
        </Txt>
      </Card>

      <Tiles
        items={[
          { key: 'logboek', title: 'Logboek', summary: `${feeds.filter((f) => !f.deletedAt).length} voedingen`, node: (
      <Card>
        <Txt v="folio">Logboek</Txt>
        <StarterLog starter={x} feeds={feeds} now={now} renderFeed={(f) => <FeedRow f={f} now={now} />} />
      </Card>

          ) },
          { key: 'plek', title: 'Waar staat hij?', summary: x.location === 'koelkast' ? 'In de koelkast' : 'Op kamertemperatuur', node: (
      <Card>
        <Txt v="folio">Waar staat {x.name}?</Txt>
        <Gap />
        <LocationControl starter={x} now={now} />
        <Gap />
        {x.location === 'koelkast' ? <NumberField label="Voeden in de koelkast: om de hoeveel dagen?" value={x.fridgeFeedDays ?? DEFAULT_FRIDGE_FEED_DAYS} min={1} integer onCommit={(n) => patch({ fridgeFeedDays: n })} /> : null}
      </Card>

          ) },
          { key: 'pot', title: 'Nieuwe pot', summary: 'Nieuwe pot of nieuwe starter', wide: true, node: (
      <NieuweStarter starter={x} defaultOpen />
          ) },
          { key: 'voeden', title: 'Voeden', summary: `Standaard ${x.defaultRatio}`, node: (
      <Card>
        <Txt v="folio">Voeden</Txt>
        <DefaultRatioControl value={x.defaultRatio} onPick={(rr) => patch({ defaultRatio: rr })} />
        <Row>
          <NumberField style={st.flex} label="Herinnering om te voeden: om de hoeveel uur?" value={x.feedIntervalHours} min={1} onCommit={(n) => patch({ feedIntervalHours: n })} />
          <NumberField style={st.flex} label="Klaar binnen (uur)" value={x.thresholdHours} min={1} onCommit={(n) => patch({ thresholdHours: n })} />
        </Row>
        <NumberField label="Zoveel keer op rij" value={x.streakNeeded} min={1} integer onCommit={(n) => patch({ streakNeeded: n })} />
        <Toggle value={!!x.alreadyStrong} onChange={(on) => patch({ alreadyStrong: on || undefined })} label={`${x.name} is al sterk`} note="Alleen als hij echt al sterk is. Een nieuwe starter van 10 g toont dan meteen als klaar, tenzij zijn laatste voeding traag was." />
      </Card>

          ) },
          { key: 'over', title: `Over ${x.name}`, summary: `Dag ${ageDays(x.startedOn, now)}`, node: (
      <Card>
        <Txt v="folio">Over {x.name}</Txt>
        <Gap />
        <Field label="Naam" value={x.name} onChange={(v) => patch({ name: v })} onBlur={() => { if (x.name.trim() === '') patch({ name: 'Nieuwe starter' }); }} />
        <Txt v="label">Gestart op</Txt>
        <Row style={st.mtSmall}>
          <Button small v="outline" label="-1 dag" onPress={() => patch({ startedOn: toDayString(addDays(parseDay(x.startedOn), -1)) })} />
          <Txt v="bold" style={st.flexCenter}>{fmtLongDate(parseDay(x.startedOn))}</Txt>
          <Button small v="outline" label="+1 dag" onPress={() => patch({ startedOn: toDayString(addDays(parseDay(x.startedOn), 1)) })} />
        </Row>
      </Card>

          ) },
        ]}
      />

      <Card>
        <Txt v="folio">Verwijderen</Txt>
        {confirm ? (
          <>
            <Txt v="bold" style={st.warn}>{x.name} en zijn voedingen worden verwijderd, ook op je andere toestellen. Zeker?</Txt>
            <Row style={st.mt}>
              <Button small v="danger" label="Ja, verwijder" onPress={() => deleteExtraStarter(id)} />
              <Button small v="ghost" label="Nee" onPress={() => setConfirm(false)} />
            </Row>
          </>
        ) : (
          <Button small v="danger" label={`${x.name} verwijderen`} onPress={() => setConfirm(true)} style={st.left} />
        )}
      </Card>
    </Screen>
  );
}

const st = StyleSheet.create({
  flex: { flex: 1 },
  flexCenter: { flex: 1, textAlign: 'center' },
  buttons: { alignItems: 'flex-start' },
  hint: { marginBottom: space(2) },
  mt: { marginTop: space(1) },
  mtSmall: { marginTop: 4, marginBottom: 4, flexWrap: 'wrap' },
  left: { alignSelf: 'flex-start' },
  warn: { color: colors.bor },
});
