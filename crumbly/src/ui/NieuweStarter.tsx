// "Een nieuwe starter maken van deze": 10 g van de oude, meel en water (bakboek blz. 44), en de nieuwe starter meteen
// in Crumbly aanmaken om hem naast de eerste bij te houden.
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
  const [open, setOpen] = useState(defaultOpen);
  const [ratio, setRatio] = useState('1:10:10');
  const [name, setName] = useState('');
  const a = feedAmounts(ratio, 10);
  const full = liveExtras(extras).length >= MAX_EXTRA_STARTERS;
  const create = (): void => {
    const id = addExtraStarter(name, starter.id);
    if (id) {
      router.navigate({ pathname: '/jean', params: { view: id } });
    }
  };
  return (
    <Card>
      <Txt v="folio">Een nieuwe starter maken van {starter.name}</Txt>
      <Txt v="note" style={st.mt}>Je hebt maar een klein beetje nodig: ongeveer 10 g, een volle theelepel.</Txt>
      <Gap />
      <Button small v="outline" label={open ? 'Verberg de uitleg' : 'Toon wat je nodig hebt'} onPress={() => setOpen(!open)} />
      {open ? (
        <View>
          <Txt v="label" style={st.mt}>Verhouding voor het recept van de eerste keer (enkel voor de hoeveelheden hieronder)</Txt>
          <RatioPicker value={ratio} onPick={setRatio} customLabel="Andere verhouding, bv. 1:3:3" actionLabel="Gebruik deze verhouding" />
          <Txt v="bold">{a ? `10 g van ${starter.name}, ${str(a.flour)} g meel en ${str(a.water)} g water.` : 'Kies een verhouding.'}</Txt>
          <Txt style={st.mt}>Meng alles in een schone pot, met water van ongeveer 30 °C. Laat hem ongeveer 2 uur op kamertemperatuur tot hij "aan" is (zo staat het in het bakboek) en zet hem daarna in de koelkast, met het deksel losjes op de pot.</Txt>
          <Txt v="note" style={st.mt}>
            De eerste dagen verdubbelt een nieuwe starter trager.{' '}
            {starter.alreadyStrong
              ? `${starter.name} staat op "al sterk", dus de nieuwe starter ook: hij toont meteen als klaar. Wil je dat hij eerst zelf bewijst dat hij verdubbelt, zet dan op zijn scherm "al sterk" uit.`
              : 'In Crumbly begint hij vandaag opnieuw te tellen: hij staat op "nog niet klaar" tot hij drie keer op rij verdubbelt en 14 dagen oud is. Komt hij van een sterke starter en wil je dat overslaan, zet dan op zijn scherm "al sterk" aan.'}
          </Txt>
          <Gap />
          <Txt v="h3">Ik houd hem zelf bij</Txt>
          <Txt v="note">Hij krijgt dezelfde standaardverhouding en klaar-drempel als {starter.name}; je past ze op zijn scherm aan.</Txt>
          <Field label="Naam van de nieuwe starter" value={name} onChange={setName} placeholder={`bv. ${starter.name} 2`} />
          <Button small v="green" label="Voeg de nieuwe starter toe" onPress={create} disabled={full || name.trim() === ''} />
          {name.trim() === '' && !full ? <Txt v="note">Geef hem eerst een naam.</Txt> : null}
          {full ? <Txt v="note">Je hebt al {MAX_EXTRA_STARTERS} extra starters. Verwijder er eerst een.</Txt> : null}
          <Txt v="note" style={st.mt}>Hij krijgt zijn eigen voedingen, plek en klaar-schatting, en een herinnering om te voeden. Crumbly noteert zijn voeding niet zelf en vraagt niet naar zijn verdubbeling: tik zelf op "Gevoed". De gekoppelde ander ziet enkel je eerste starter.</Txt>
          <Gap />
          <Txt v="h3">Ik geef hem aan iemand anders</Txt>
          <Txt style={st.mt}> Die maakt zelf een account in Crumbly, op haar eigen telefoon, en vult bij "Gesplitst van" de naam {starter.name} in. Willen jullie elkaars starter zien, koppel dan via Delen.</Txt>
        </View>
      ) : null}
    </Card>
  );
}

const st = StyleSheet.create({
  mt: { marginTop: space(1) },
});
