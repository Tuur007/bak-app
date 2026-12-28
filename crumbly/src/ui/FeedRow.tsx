// Eén voeding in het logboek, met aanpassen (uur, verdubbeling, verhouding, notitie) en verwijderen.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { fmtDayTime } from '../domain/dates';
import { MAX_FLOUR_LENGTH } from '../domain/flour';
import { feedSummary } from '../domain/location';
import type { Feed } from '../domain/types';
import { useCrumbly } from '../store/store';
import { RatioPicker } from './StarterActions';
import { Button, Field, Gap, Txt } from './kit';
import { colors, space } from './theme';
import { TimeStepper } from './widgets';

export function FeedRow({ f, now }: { f: Feed; now: Date }) {
  const [open, setOpen] = useState(false);
  const updateFeed = useCrumbly((s) => s.updateFeed);
  const deleteFeed = useCrumbly((s) => s.deleteFeed);
  return (
    <View style={st.feed}>
      <Pressable onPress={() => setOpen(!open)} style={st.feedHead} accessibilityRole="button" accessibilityHint="Past deze voeding aan">
        <View style={st.flex}>
          <Txt v="bold">{fmtDayTime(new Date(f.fedAt), now)}</Txt>
          <Txt v="note">{feedSummary(f)}</Txt>
          {f.note ? <Txt v="note">{f.note}</Txt> : null}
        </View>
        <Txt v="note">{open ? 'sluiten' : 'aanpassen'}</Txt>
      </Pressable>
      {open ? (
        <View style={st.feedEdit}>
          <Txt v="label">Gevoed om</Txt>
          <TimeStepper value={new Date(f.fedAt)} onChange={(d) => updateFeed(f.id, { fedAt: d.toISOString() })} />
          <Txt v="label">Verdubbeld om</Txt>
          {f.peakAt ? (
            <TimeStepper value={new Date(f.peakAt)} onChange={(d) => updateFeed(f.id, { peakAt: d.toISOString() })} />
          ) : (
            <Button small v="outline" label="Nu aanduiden" onPress={() => updateFeed(f.id, { peakAt: new Date().toISOString() })} />
          )}
          <Gap />
          <Txt v="label">Verhouding (nu {f.ratio})</Txt>
          <RatioPicker value={f.ratio} onPick={(r) => updateFeed(f.id, { ratio: r })} extra={[f.ratio]} actionLabel="Bewaar deze verhouding" />
          <Field label="Meelsoort" value={f.flour ?? ''} onChange={(v) => updateFeed(f.id, { flour: v.slice(0, MAX_FLOUR_LENGTH) })} placeholder="bv. roggemeel" />
          <Field label="Notitie" value={f.note ?? ''} onChange={(v) => updateFeed(f.id, { note: v })} placeholder="bv. rogge erbij, warm in de keuken" />
          <Button small v="danger" label="Voeding verwijderen" onPress={() => deleteFeed(f.id)} />
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  flex: { flex: 1 },
  feed: { borderTopWidth: 1, borderTopColor: colors.line, marginTop: space(1) },
  feedHead: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingTop: space(1) },
  feedEdit: { paddingVertical: space(1) },
});
