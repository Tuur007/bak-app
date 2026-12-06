// Overzicht bovenaan het startscherm: welke starters zijn er en van wie. Je eigen starter, en de
// gekoppelde starters (enkel kijken). Zonder koppeling een duidelijke weg naar het koppelen.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { fmtDayTime } from '../domain/dates';
import { peerName } from '../domain/peers';
import { ageDays, liveFeeds, readiness } from '../domain/starter';
import { locationLabel, locationSince } from '../domain/location';
import { feedsOfExtra, liveExtras } from '../domain/extras';
import type { Starter } from '../domain/types';
import { LocationControl, useFeedWithUndo } from './StarterActions';
import { useCrumbly } from '../store/store';
import { Button, Card, Field, Row, Txt } from './kit';
import { colors, radius, space } from './theme';

function Tag({ label, tone }: { label: string; tone: 'own' | 'peer' }) {
  return (
    <View style={[st.tag, tone === 'own' ? st.tagOwn : st.tagPeer]}>
      <Txt v="label" style={tone === 'own' ? st.tagOwnText : st.tagPeerText}>{label}</Txt>
    </View>
  );
}

/** Een extra starter op het startscherm: wanneer gevoed, en meteen "Gevoed" tikken. */
function ExtraRow({ x, now }: { x: Starter; now: Date }) {
  const router = useRouter();
  const household = useCrumbly((s) => s.household);
  const extraFeeds = useCrumbly((s) => s.extraFeeds);
  const feeds = feedsOfExtra(extraFeeds, x.id);
  const { feed, note } = useFeedWithUndo(x.id);
  const r = readiness(x, feeds, now);
  const last = liveFeeds(feeds).pop();
  return (
    <View>
      <View style={st.item}>
        <Pressable style={st.flex} onPress={() => router.navigate({ pathname: '/jean', params: { view: x.id } })} accessibilityRole="button" accessibilityHint={`Opent het scherm van ${x.name}`}>
          <Txt v="h3">{x.name}</Txt>
          <Txt v="note">Dag {r.ageDays}. {last ? `Laatst gevoed ${fmtDayTime(new Date(last.fedAt), now)}.` : 'Nog niet gevoed.'}{r.ready ? ' Lijkt klaar.' : ''} Staat {locationLabel(x.location)}.</Txt>
        </Pressable>
        <Tag label={household?.role === 'lid' || household?.role === 'eigenaar' ? 'Van het gezin' : 'Van jou'} tone="own" />
      </View>
      <Row style={st.mt}>
        <Button small label={`${x.name} is gevoed`} onPress={() => feed()} />
      </Row>
      {note}
      <View style={st.loc}>
        <LocationControl starter={x} now={now} compact />
      </View>
    </View>
  );
}

export function StarterOverview({ now }: { now: Date }) {
  const router = useRouter();
  const starter = useCrumbly((s) => s.starter);
  const feeds = useCrumbly((s) => s.feeds);
  const peers = useCrumbly((s) => s.peers);
  const extras = useCrumbly((s) => s.extras);
  const updateStarter = useCrumbly((s) => s.updateStarter);
  const household = useCrumbly((s) => s.household);
  const [naming, setNaming] = useState(false);
  const { feed: feedOwn, note: ownNote } = useFeedWithUndo();
  if (!starter) return null;

  const own = readiness(starter, feeds, now);
  const ownFed = liveFeeds(feeds).pop();
  const clash = peers.some((p) => p.starter?.name.trim().toLowerCase() === starter.name.trim().toLowerCase());
  const generic = starter.name.trim().toLowerCase() === 'jean';
  const shouldName = naming || clash || (generic && peers.length > 0);

  const mine = liveExtras(extras);
  return (
    <Card>
      <Txt v="folio">{peers.length > 0 ? 'Jullie starters' : mine.length > 0 ? 'Je starters' : 'Je starter'}</Txt>

      <Pressable style={st.item} onPress={() => router.navigate('/jean')} accessibilityRole="button" accessibilityHint={`Opent het scherm van ${starter.name}`}>
        <View style={st.flex}>
          <Txt v="h3">{starter.name}</Txt>
          <Txt v="note">Dag {own.ageDays}. {ownFed ? `Laatst gevoed ${fmtDayTime(new Date(ownFed.fedAt), now)}.` : 'Nog niet gevoed.'}{own.ready ? ' Lijkt klaar.' : ''}</Txt>
        </View>
        <Tag label={household?.role === 'lid' ? 'Van het gezin' : household?.role === 'eigenaar' ? 'Van het gezin' : 'Van jou'} tone="own" />
      </Pressable>
      <Row style={st.mt}>
        <Button small label={`${starter.name} is gevoed`} onPress={() => feedOwn()} />
      </Row>
      {ownNote}
      <View style={st.loc}>
        <LocationControl starter={starter} now={now} compact />
      </View>

      {mine.map((x) => <ExtraRow key={x.id} x={x} now={now} />)}

      {peers.map((p) => {
        const pr = p.starter ? readiness(p.starter, p.feeds, now) : null;
        const last = liveFeeds(p.feeds).pop();
        return (
          <Pressable key={p.userId} style={st.item} onPress={() => router.navigate({ pathname: '/jean', params: { view: p.userId } })} accessibilityRole="button" accessibilityHint={`Bekijkt de starter van ${peerName(p, starter.name)}`}>
            <View style={st.flex}>
              <Txt v="h3">{peerName(p, starter.name)}</Txt>
              <Txt v="note">
                {p.starter && pr
                  ? `Dag ${ageDays(p.starter.startedOn, now)}. ${last ? `Laatst gevoed ${fmtDayTime(new Date(last.fedAt), now)}.` : 'Nog niet gevoed.'}${pr.ready ? ' Lijkt klaar.' : ''} Staat ${locationLabel(p.starter.location)}${locationSince(p.starter) ? ` sinds ${fmtDayTime(new Date(locationSince(p.starter) as string), now)}` : ''}.`
                  : 'Nog geen gegevens, ze verschijnen na de volgende sync.'}
              </Txt>
            </View>
            <Tag label="Gekoppeld, enkel kijken" tone="peer" />
          </Pressable>
        );
      })}

      {shouldName ? (
        <View style={st.name}>
          <Txt v="note">{clash ? 'Jullie starters heten hetzelfde. Geef de jouwe een eigen naam, bv. Jean Tuur.' : 'Geef je starter een eigen naam zodat je hem kan onderscheiden, bv. Jean Tuur. Je kan dit later nog veranderen.'}</Txt>
          <Field label="Naam van jouw starter" value={starter.name} onChange={(v) => updateStarter({ name: v })} onBlur={() => { if (starter.name.trim() === '') updateStarter({ name: 'Jean' }); }} />
          {naming ? <Button small v="green" label="Klaar" onPress={() => setNaming(false)} /> : null}
        </View>
      ) : generic ? (
        <Row style={st.mt}>
          <Button small v="ghost" label="Eigen naam kiezen" onPress={() => setNaming(true)} />
        </Row>
      ) : null}

      <Row style={st.actions}>
        <Button small v="outline" label="Nieuwe starter maken" onPress={() => router.navigate({ pathname: '/jean', params: { nieuw: '1' } })} />
        {peers.length === 0 && (!household || household.role === 'geen') ? <Button small v="ghost" label="Delen of koppelen" onPress={() => router.push('/koppelen')} /> : null}
      </Row>
    </Card>
  );
}

const st = StyleSheet.create({
  flex: { flex: 1 },
  mt: { marginTop: 4 },
  item: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingVertical: space(1), borderTopWidth: 1, borderTopColor: colors.line, marginTop: space(1), gap: space(1) },
  tag: { borderRadius: radius.pill ?? 999, paddingHorizontal: space(1), paddingVertical: 4 },
  tagOwn: { backgroundColor: colors.grn },
  tagOwnText: { color: '#F6F0E6' },
  tagPeer: { backgroundColor: colors.blush },
  tagPeerText: { color: colors.ink },
  tagCol: { alignItems: 'flex-end', gap: 4 },
  actions: { flexWrap: 'wrap', marginTop: space(1), borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space(1) },
  loc: { paddingBottom: space(1) },
  name: { borderTopWidth: 1, borderTopColor: colors.line, marginTop: space(1), paddingTop: space(1) },
});
