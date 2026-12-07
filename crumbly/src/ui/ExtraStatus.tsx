// Op Vandaag: per extra starter dezelfde vragen als bij de eerste: is hij klaar om te bakken, wanneer is de volgende voeding.
import { StyleSheet, View } from 'react-native';
import { fmtDay, fmtTime } from '../domain/dates';
import { feedsOfExtra, liveExtras } from '../domain/extras';
import { earliestBakeDay, formatHours, nextFeedDue, readiness } from '../domain/starter';
import type { Starter } from '../domain/types';
import { useCrumbly } from '../store/store';
import { Button, Card, Gap, Row, Txt } from './kit';
import { fmtLongDate } from '../domain/dates';
import { space } from './theme';

function Status({ x, now }: { x: Starter; now: Date }) {
  const allFeeds = useCrumbly((s) => s.extraFeeds);
  const markPeak = useCrumbly((s) => s.markPeak);
  const feeds = feedsOfExtra(allFeeds, x.id);
  const r = readiness(x, feeds, now);
  const next = nextFeedDue(x, feeds);
  const earliest = earliestBakeDay(x, feeds, now);
  const title = r.ready ? 'Lijkt klaar om te bakken' : r.tooYoung && r.streak >= r.needed ? 'Bijna, nog even jong' : 'Nog niet helemaal klaar';
  const text = r.ready
    ? `${r.streak} keer op rij verdubbeld binnen ${x.thresholdHours} uur. Jij beslist: ruikt en ziet hij er goed uit, dan kan je bakken.`
    : r.measured === 0
      ? `Duid na het voeden aan wanneer ${x.name} verdubbeld is. Na ${r.needed} keer op rij binnen ${x.thresholdHours} uur is hij klaar.`
      : `${r.streak} van ${r.needed} keer op rij verdubbeld binnen ${x.thresholdHours} uur.${r.lastHours ? ` Laatste keer: ${formatHours(r.lastHours)}.` : ''}${earliest ? ` Op zijn vroegst rond ${fmtLongDate(earliest)}.` : ''}`;
  return (
    <Card>
      <Txt v="folio">{x.name}</Txt>
      <Txt v="h2" style={st.mt}>{title}</Txt>
      <Txt style={st.mt}>{text}</Txt>
      <Txt v="bold" style={st.mt}>Volgende voeding: {next ? `${fmtDay(next, now)} ${fmtTime(next)}` : 'wanneer het je past'}</Txt>
      {r.waitingForPeak ? (
        <>
          <Gap />
          <Row><Button small v="green" label={`${x.name} staat dubbel zo hoog`} onPress={() => markPeak(undefined, x.id)} /></Row>
        </>
      ) : null}
    </Card>
  );
}

export function ExtraStatus({ now }: { now: Date }) {
  const extras = useCrumbly((s) => s.extras);
  const list = liveExtras(extras);
  if (list.length === 0) return null;
  return (
    <View>
      {list.map((x) => <Status key={x.id} x={x} now={now} />)}
    </View>
  );
}

const st = StyleSheet.create({
  mt: { marginTop: space(0.5) },
});
