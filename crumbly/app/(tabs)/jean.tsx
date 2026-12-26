import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { addDays, fmtLongDate, toDayString } from '../../src/domain/dates';
import { liveExtras } from '../../src/domain/extras';
import { peerName } from '../../src/domain/peers';
import { feedAmounts, parseFeedRatio } from '../../src/domain/ratios';
import { ageDays, liveFeeds, parseDay, peakSeries, readiness, thresholdFor } from '../../src/domain/starter';
import { useCrumbly } from '../../src/store/store';
import { Button, Card, Field, Gap, num, NumberField, Row, Screen, Segmented, str, Txt } from '../../src/ui/kit';
import { ExtraStarter } from '../../src/ui/ExtraStarter';
import { FeedRow } from '../../src/ui/FeedRow';
import { NieuweStarter } from '../../src/ui/NieuweStarter';
import { PeerView } from '../../src/ui/PeerView';
import { DefaultRatioControl, FeedButton, FeedOtherRatio, LocationControl, StarterLog, useFeedWithUndo } from '../../src/ui/StarterActions';
import { DEFAULT_FRIDGE_FEED_DAYS } from '../../src/domain/location';
import { colors, space } from '../../src/ui/theme';
import { VervangStarter } from '../../src/ui/VervangStarter';
import { Tiles } from '../../src/ui/Tiles';
import { PeakQuestion } from '../../src/ui/PeakQuestion';
import { HhmmStepper, PeakChart, TimeStepper, useNow } from '../../src/ui/widgets';
import { Toggle } from '../../src/ui/kit';

function MijnStarter({ top, nieuw }: { top: ReactNode; nieuw?: boolean }) {
  const now = useNow(30_000);
  const starter = useCrumbly((s) => s.starter);
  const feeds = useCrumbly((s) => s.feeds);
  const { feed, note: feedNote } = useFeedWithUndo();
  const [earlierAt, setEarlierAt] = useState<Date | null>(null);
  const markPeak = useCrumbly((s) => s.markPeak);
  const updateStarter = useCrumbly((s) => s.updateStarter);
  const [keepG, setKeepG] = useState('20');

  if (!starter) return <Screen title="Starter"><Txt>Even geduld...</Txt></Screen>;
  const r = readiness(starter, feeds, now);
  const series = peakSeries(feeds, 14);
  const lastFedAt = new Date(liveFeeds(feeds).slice(-1)[0]?.fedAt ?? Date.now()).getTime() + 30 * 60_000;
  const amounts = feedAmounts(starter.defaultRatio, num(keepG));

  return (
    <Screen folio="Starter" title={starter.name} sub={`Gestart op ${fmtLongDate(parseDay(starter.startedOn))}, dag ${ageDays(starter.startedOn, now)}.${starter.splitFrom ? ` Gesplitst van ${starter.splitFrom}${starter.splitOn ? ` op ${fmtLongDate(parseDay(starter.splitOn))}` : ''}.` : ''}`}>
      {top}
      <FeedButton label="Ik heb gevoed" starter={starter} feeds={feeds} small={false} />
      <Gap />
      <Button v="green" label="Staat dubbel zo hoog" onPress={() => markPeak()} disabled={!r.waitingForPeak} />
      <Txt v="note" style={st.hint}>
        {r.waitingForPeak ? `Staat ${starter.name} dubbel zo hoog als bij het voeden? Tik dan op "Staat dubbel zo hoog". Te laat getikt? Pas het uur aan in het logboek.` : `Na het voeden tik je op "Ik heb gevoed". Zo leert de app hoe snel ${starter.name} is.`}
      </Txt>

      {feedNote}
      <FeedOtherRatio feed={feed} feeds={feeds} starter={starter} />
      {r.waitingForPeak ? (
        <View style={st.earlier}>
          {earlierAt ? (
            <>
              <Txt v="label">Verdubbeld om</Txt>
              <TimeStepper value={earlierAt} onChange={setEarlierAt} />
              <Row>
                <Button small v="green" label="Bewaar" onPress={() => { markPeak(earlierAt); setEarlierAt(null); }} />
                <Button small v="ghost" label="Annuleer" onPress={() => setEarlierAt(null)} />
              </Row>
            </>
          ) : (
            <Button small v="ghost" label="Eerder verdubbeld? Kies het uur" onPress={() => setEarlierAt(new Date(Math.max(Date.now() - 60 * 60_000, lastFedAt)))} style={st.left} />
          )}
        </View>
      ) : null}

      <PeakQuestion now={now} />

      <Tiles
        items={[
          { key: 'logboek', title: 'Logboek', summary: `${liveFeeds(feeds).length} ${liveFeeds(feeds).length === 1 ? 'voeding' : 'voedingen'}`, node: (
      <Card>
        <Txt v="folio">Logboek</Txt>
        <StarterLog starter={starter} feeds={feeds} now={now} renderFeed={(f) => <FeedRow f={f} now={now} />} />
      </Card>

          ) },
          { key: 'plek', title: 'Waar staat hij?', summary: starter.location === 'koelkast' ? 'In de koelkast' : 'Op kamertemperatuur', node: (
      <Card>
        <Txt v="folio">Waar staat {starter.name}?</Txt>
        <Gap />
        <LocationControl starter={starter} now={now} />
        <Gap />
        {starter.location === 'koelkast' ? (
          <>
            <NumberField label="Voeden in de koelkast: om de hoeveel dagen?" value={starter.fridgeFeedDays ?? DEFAULT_FRIDGE_FEED_DAYS} min={1} integer onCommit={(n) => updateStarter({ fridgeFeedDays: n })} />
            <Txt v="note">In de koelkast komt de herinnering om te voeden niet elke dag maar om de zoveel dagen. Voedingen in de koelkast, en de eerste erna, tellen niet mee voor "klaar om te bakken".</Txt>
          </>
        ) : null}
      </Card>

          ) },
          { key: 'pot', title: 'Nieuwe pot', summary: 'Nieuwe pot of nieuwe starter', wide: true, node: (
      <NieuweStarter starter={starter} defaultOpen />
          ) },
          { key: 'voeden', title: 'Voeden', summary: `Standaard ${starter.defaultRatio}`, node: (
      <Card>
        <Txt v="folio">Voeden</Txt>
        <Toggle
          value={!!starter.autoFeedAt}
          onChange={(on) => updateStarter(on ? { autoFeedAt: starter.autoFeedAt ?? '18:00', autoFeedSince: toDayString(new Date()) } : { autoFeedAt: undefined, autoFeedSince: undefined })}
          label="Voeding zelf laten noteren"
          note={starter.autoFeedAt ? `Crumbly noteert elke dag om ${starter.autoFeedAt} dat je ${starter.name} voedde, behalve als je weg bent. Voedde je niet, tik dan "Niet gevoed" bij de vraag.` : 'Voed je elke dag rond hetzelfde uur? Dan hoef je niets meer te tikken bij het voeden. Enkel vanaf vandaag.'}
        />
        {starter.autoFeedAt ? (
          <Row style={st.mtSmall}>
            <Txt v="label">Om</Txt>
            <HhmmStepper value={starter.autoFeedAt} onChange={(v) => updateStarter({ autoFeedAt: v })} />
          </Row>
        ) : null}
        <DefaultRatioControl value={starter.defaultRatio} onPick={(r) => updateStarter({ defaultRatio: r })} />
        <Field label="Starter die je houdt (g)" value={keepG} onChange={setKeepG} numeric />
        <Txt>{amounts ? `Voeg ${str(amounts.flour)} g meel en ${str(amounts.water)} g water toe.` : parseFeedRatio(starter.defaultRatio) ? 'Vul de hoeveelheid starter in.' : 'Schrijf de verhouding als 1:5:5 (starter:meel:water).'}</Txt>
        <Txt v="note">Een starter op 1:5:5 piekt in een koele keuken pas na 10 tot 14 uur. Het bakboek (blz. 44) voedt 1:2:2 met warm water van 36 °C: dan is hij na ongeveer 2 uur aan. Kies de verhouding die bij jouw ritme past.</Txt>
      </Card>


          ) },
          { key: 'grafiek', title: 'Grafiek', summary: series.length >= 3 ? `${series.length} metingen` : `${series.length} van 3 metingen`, node: (
      <Card>
        <Txt v="folio">Uren tot verdubbeling</Txt>
        {series.length >= 3 ? (
          <>
            <PeakChart points={series} threshold={starter.thresholdHours} />
            <Txt v="note">Lager is sterker. Groen = binnen {starter.thresholdHours} uur.</Txt>
          </>
        ) : (
          <Txt style={st.mt}>De grafiek verschijnt na 3 metingen ({series.length} van 3). Ze toont of {starter.name} sneller verdubbelt, en dus sterker wordt.</Txt>
        )}
      </Card>

          ) },
          { key: 'over', title: `Over ${starter.name}`, summary: `Dag ${ageDays(starter.startedOn, now)}`, node: (
      <Card>
        <Txt v="folio">Over {starter.name}</Txt>
        <Gap />
        <Field label="Naam" value={starter.name} onChange={(v) => updateStarter({ name: v })} onBlur={() => { if (starter.name.trim() === '') updateStarter({ name: 'Jean' }); }} />
        <Txt v="label">Gestart op</Txt>
        <Row style={st.mtSmall}>
          <Button small v="outline" label="-1 dag" onPress={() => updateStarter({ startedOn: toDayString(addDays(parseDay(starter.startedOn), -1)) })} />
          <Txt v="bold" style={st.flexCenter}>{fmtLongDate(parseDay(starter.startedOn))}</Txt>
          <Button small v="outline" label="+1 dag" onPress={() => updateStarter({ startedOn: toDayString(addDays(parseDay(starter.startedOn), 1)) })} />
        </Row>
        <Gap />
        <Field label="Gesplitst van (naam, mag leeg)" value={starter.splitFrom ?? ''} onChange={(v) => updateStarter({ splitFrom: v.trim() === '' ? undefined : v, splitOn: v.trim() === '' ? undefined : starter.splitOn ?? toDayString(new Date()) })} placeholder="bv. Jean Flore" />
        {starter.splitFrom ? (
          <>
            <Txt v="label">Gesplitst op</Txt>
            <Row style={st.mtSmall}>
              <Button small v="outline" label="-1 dag" onPress={() => updateStarter({ splitOn: toDayString(addDays(parseDay(starter.splitOn ?? toDayString(new Date())), -1)) })} />
              <Txt v="bold" style={st.flexCenter}>{fmtLongDate(parseDay(starter.splitOn ?? toDayString(new Date())))}</Txt>
              <Button small v="outline" label="+1 dag" onPress={() => updateStarter({ splitOn: toDayString(addDays(parseDay(starter.splitOn ?? toDayString(new Date())), 1)) })} />
            </Row>
            <Txt v="note">De leeftijd telt door vanaf de oorspronkelijke startdatum hierboven.</Txt>
          </>
        ) : null}
        <Gap />
        <Row>
          <NumberField style={st.flex} label="Herinnering om te voeden: om de hoeveel uur?" value={starter.feedIntervalHours} min={1} onCommit={(n) => updateStarter({ feedIntervalHours: n })} />
          <NumberField style={st.flex} label="Klaar binnen (uur, bij je standaardverhouding)" value={starter.thresholdHours} min={1} onCommit={(n) => updateStarter({ thresholdHours: n })} />
        </Row>
        <NumberField label="Zoveel keer op rij" value={starter.streakNeeded} min={1} integer onCommit={(n) => updateStarter({ streakNeeded: n })} />
        <Toggle value={!!starter.alreadyStrong} onChange={(on) => updateStarter({ alreadyStrong: on || undefined })} label={`${starter.name} is al sterk`} note="Bak je er al lang mee? Dan hoeft hij niet eerst drie keer te bewijzen dat hij verdubbelt. Crumbly toont hem dan als klaar, tenzij zijn laatste voeding traag was." />
        <Txt v="note">"Klaar" is een schatting volgens bakkersbronnen: hij verdubbelt een paar keer op rij binnen enkele uren, en is minstens 14 dagen oud. Voed je met een andere verhouding dan je standaard, dan rekent Crumbly de drempel om: met 1:2:2 is dat ongeveer {str(thresholdFor(starter, '1:2:2'))} uur. Jij beslist.</Txt>
      </Card>
          ) },
        ]}
        initial={nieuw ? 'pot' : undefined}
      />

      <VervangStarter starter={starter} />
    </Screen>
  );
}

export default function Starter() {
  const peers = useCrumbly((s) => s.peers);
  const extras = useCrumbly((s) => s.extras);
  const ownName = useCrumbly((s) => s.starter?.name);
  const params = useLocalSearchParams<{ view?: string; nieuw?: string }>();
  const [view, setView] = useState<string>(params.view ?? 'mine');
  const nieuw = params.nieuw === '1';
  useEffect(() => { setView(params.view ?? 'mine'); }, [params.view]);
  const mine = liveExtras(extras);
  const peer = peers.find((p) => p.userId === view);
  const extra = mine.find((x) => x.id === view);
  if (peers.length === 0 && mine.length === 0) return <MijnStarter top={null} nieuw={nieuw} />;
  const top = (
    <Segmented
      options={[
        { value: 'mine', label: ownName ?? 'Mijn starter' },
        ...mine.map((x) => ({ value: x.id, label: x.name })),
        ...peers.map((p) => ({ value: p.userId, label: peerName(p, ownName) })),
      ]}
      value={peer || extra ? view : 'mine'}
      onChange={setView}
    />
  );
  if (extra) return <ExtraStarter id={extra.id} top={top} />;
  return peer ? <PeerView peer={peer} top={top} /> : <MijnStarter top={top} nieuw={nieuw} />;
}

const st = StyleSheet.create({
  flex: { flex: 1 },
  flexCenter: { flex: 1, textAlign: 'center' },
  buttons: { alignItems: 'flex-start' },
  hint: { marginBottom: space(2) },
  mt: { marginTop: space(1) },
  mtSmall: { marginTop: 4, marginBottom: 4, flexWrap: 'wrap' },
  earlier: { marginBottom: space(2) },
  left: { alignSelf: 'flex-start' },
  feed: { borderTopWidth: 1, borderTopColor: colors.line, marginTop: space(1) },
  feedHead: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingTop: space(1) },
  feedEdit: { paddingVertical: space(1) },
});
