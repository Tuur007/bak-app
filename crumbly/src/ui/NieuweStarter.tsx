// Een nieuwe pot van je starter, of een echt nieuwe starter. Een beetje (10 g) van de oude in een nieuwe pot is dezelfde starter:
// je noteert het als voeding bij die starter. Alleen een starter die je met enkel bloem en water begint, is een aparte starter.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MAX_EXTRA_STARTERS, liveExtras } from '../domain/extras';
import { feedAmounts } from '../domain/ratios';
import type { Starter } from '../domain/types';
import { useCrumbly } from '../store/store';
import { Button, Card, Field, Gap, str, Txt } from './kit';
import { RatioPicker } from './StarterActions';
import { space } from './theme';

export function NieuweStarter({ starter, defaultOpen = false }: { starter: Starter; defaultOpen?: boolean }) {
  const router = useRouter();
  const extras = useCrumbly((s) => s.extras);
  const addExtraStarter = useCrumbly((s) => s.addExtraStarter);
  const feedNow = useCrumbly((s) => s.feedNow);
  const updateFeed = useCrumbly((s) => s.updateFeed);
  const [open, setOpen] = useState(defaultOpen);
  const [ratio, setRatio] = useState('1:10:10');
  const [name, setName] = useState('');
  const [done, setDone] = useState('');
  const a = feedAmounts(ratio, 10);
  const full = liveExtras(extras).length >= MAX_EXTRA_STARTERS;
  const newJar = (): void => {
    const id = feedNow(new Date(), ratio, starter.id === useCrumbly.getState().starter?.id ? undefined : starter.id);
    updateFeed(id, { note: `Nieuwe pot van 10 g ${starter.name}` });
    setDone(`Genoteerd: een nieuwe pot van ${starter.name}, gevoed met ${ratio}. ${starter.name} loopt gewoon door.`);
  };
  const fresh = (): void => {
    const id = addExtraStarter(name, undefined, true);
    if (id) router.navigate({ pathname: '/jean', params: { view: id } });
  };
  return (
    <Card>
      <Txt v="folio">Een nieuwe pot of een nieuwe starter</Txt>
      <Txt v="note" style={st.mt}>Maak je een nieuwe pot met 10 g van {starter.name}? Dan blijft het {starter.name}: je noteert het als voeding. Een nieuwe starter is er pas als je helemaal opnieuw begint, met enkel bloem en water.</Txt>
      <Gap />
      <Button small v="outline" label={open ? 'Verberg' : 'Nieuwe pot of nieuwe starter'} onPress={() => setOpen(!open)} />
      {open ? (
        <View>
          <Txt v="h3" style={st.mt}>Ik maak een nieuwe pot van {starter.name}</Txt>
          <Txt v="label">Verhouding (starter:meel:water)</Txt>
          <RatioPicker value={ratio} onPick={setRatio} customLabel="Andere verhouding, bv. 1:3:3" />
          <Txt v="bold">{a ? `10 g van ${starter.name}, ${str(a.flour)} g meel en ${str(a.water)} g water.` : 'Kies een verhouding.'}</Txt>
          <Txt style={st.mt}>Meng alles in een schone pot, met water van ongeveer 30 °C. Laat hem ongeveer 2 uur op kamertemperatuur tot hij "aan" is en zet hem daarna in de koelkast, met het deksel losjes op de pot.</Txt>
          <Gap />
          <Button small v="green" label="Noteer: nieuwe pot gemaakt" onPress={newJar} />
          {done ? <Txt v="bold" style={st.mt}>{done}</Txt> : null}

          <Gap />
          <Txt v="h3">Ik begin een echt nieuwe starter</Txt>
          <Txt v="note">Enkel bloem en water, zonder oude starter. Hij begint op dag 0 en moet eerst zelf bewijzen dat hij verdubbelt. Je houdt hem apart bij.</Txt>
          <Field label="Naam van de nieuwe starter" value={name} onChange={setName} placeholder="bv. Rosa" />
          <Button small v="green" label="Begin een nieuwe starter" onPress={fresh} disabled={full || name.trim() === ''} />
          {name.trim() === '' && !full ? <Txt v="note">Geef hem eerst een naam.</Txt> : null}
          {full ? <Txt v="note">Je hebt al {MAX_EXTRA_STARTERS} extra starters. Verwijder er eerst een.</Txt> : null}

          <Gap />
          <Txt v="h3">Ik geef hem aan iemand anders</Txt>
          <Txt style={st.mt}>Die maakt zelf een account in Crumbly, op haar eigen telefoon, en vult bij "Gesplitst van" de naam {starter.name} in. Willen jullie elkaars starter zien, koppel dan via Delen.</Txt>
        </View>
      ) : null}
    </Card>
  );
}

const st = StyleSheet.create({
  mt: { marginTop: space(1) },
});
