// De eerste starter verwijderen en verder gaan met een extra starter. Enkel te zien als er een extra starter is.
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { feedsOfExtra, liveExtras } from '../domain/extras';
import { liveFeeds } from '../domain/starter';
import type { Starter } from '../domain/types';
import { plannedBakes, useCrumbly } from '../store/store';
import { Button, Card, Chip, Gap, Row, Txt } from './kit';
import { colors, space } from './theme';

const count = (n: number): string => `${n} ${n === 1 ? 'voeding' : 'voedingen'}`;

export function VervangStarter({ starter }: { starter: Starter }) {
  const extras = useCrumbly((s) => s.extras);
  const extraFeeds = useCrumbly((s) => s.extraFeeds);
  const feeds = useCrumbly((s) => s.feeds);
  const bakes = useCrumbly((s) => s.bakes);
  const shared = useCrumbly((s) => !!s.household && s.household.role !== 'geen');
  const replaceFirstStarter = useCrumbly((s) => s.replaceFirstStarter);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string | undefined>(undefined);
  const others = liveExtras(extras);
  const next = others.find((x) => x.id === picked) ?? others[0];
  if (!next) return null;
  const hasPlan = plannedBakes(bakes).some((b) => !b.starterId);

  return (
    <Card>
      <Txt v="folio">Verwijderen</Txt>
      {open ? (
        <>
          {others.length > 1 ? (
            <>
              <Txt v="label">Met welke starter ga je verder?</Txt>
              <Row style={st.wrap}>
                {others.map((x) => <Chip key={x.id} label={x.name} on={x.id === next.id} onPress={() => setPicked(x.id)} />)}
              </Row>
            </>
          ) : null}
          <Txt v="bold" style={st.warn}>{starter.name} en zijn {count(liveFeeds(feeds).length)} verdwijnen uit de app, {shared ? 'ook bij je gezin' : 'ook op je andere toestellen'}. Zeker?</Txt>
          <Txt style={st.mt}>{next.name} wordt je eerste starter en houdt zijn eigen leeftijd en {count(liveFeeds(feedsOfExtra(extraFeeds, next.id)).length)}. Je recepten en broden blijven staan.{starter.autoFeedAt ? ` De voeding van ${starter.autoFeedAt} die Crumbly zelf noteert, stopt. Bij "Voeden" kun je ze voor ${next.name} aanzetten.` : ''}{hasPlan ? ` De bak die gepland staat met ${starter.name} gaat verder met ${next.name}.` : ''}</Txt>
          <Gap />
          <Row style={st.wrap}>
            <Button small v="danger" label={`Ja, ga verder met ${next.name}`} onPress={() => { setOpen(false); replaceFirstStarter(next.id); }} />
            <Button small v="ghost" label="Nee" onPress={() => setOpen(false)} />
          </Row>
        </>
      ) : (
        <>
          <Txt style={st.mt}>Gebruik je {starter.name} niet meer? Dan neemt {others.length > 1 ? 'een andere starter' : next.name} zijn plaats in.</Txt>
          <Gap />
          <Button small v="danger" label={others.length > 1 ? `Verwijder ${starter.name}` : `Verwijder ${starter.name}, ga verder met ${next.name}`} onPress={() => setOpen(true)} style={st.left} />
        </>
      )}
    </Card>
  );
}

const st = StyleSheet.create({
  wrap: { flexWrap: 'wrap' },
  mt: { marginTop: space(1) },
  left: { alignSelf: 'flex-start' },
  warn: { color: colors.bor, marginTop: space(1) },
});
