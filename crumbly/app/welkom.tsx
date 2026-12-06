import { useRouter } from 'expo-router';
import { createElement, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { addDays, fmtLongDate, toDayString } from '../src/domain/dates';
import { GLOSSARY } from '../src/domain/glossary';
import { parseDay } from '../src/domain/starter';
import type { HomeWindow } from '../src/domain/types';
import { useSessionEmail } from '../src/services/auth';
import { supabase } from '../src/services/supabase';
import { GezinJoin } from '../src/ui/Gezin';
import { HhmmStepper } from '../src/ui/widgets';
import { useCrumbly } from '../src/store/store';
import { Button, Card, Chip, Field, Gap, Row, Screen, Txt } from '../src/ui/kit';
import { space } from '../src/ui/theme';

type Pattern = 'week-avond' | 'altijd' | 'later';

function windowsFor(p: Pattern): HomeWindow[] | null {
  if (p === 'later') return null;
  const days = [0, 1, 2, 3, 4, 5, 6];
  if (p === 'altijd') return days.map((day) => ({ day, from: '07:00', to: '23:00' }));
  return days.map((day) => ({ day, from: day === 0 || day === 6 ? '07:00' : '17:30', to: '23:30' }));
}

/** Eerste keer: drie vragen en uitleg. Alles kan later in de app nog aangepast worden. */
export default function Welkom() {
  const router = useRouter();
  const starter = useCrumbly((s) => s.starter);
  const updateStarter = useCrumbly((s) => s.updateStarter);
  const updateSettings = useCrumbly((s) => s.updateSettings);
  const onboarded = useCrumbly((s) => s.settings.onboarded);
  // null = niet aangeraakt: dan tonen we de naam zoals hij nu is (ook als die net uit de cloud binnenkwam)
  // en schrijven we hem niet terug. Zo zet het welkomscherm nooit een echte naam terug op "Jean".
  const [name, setName] = useState<string | null>(null);
  const household = useCrumbly((s) => s.household);
  const sessionEmail = useSessionEmail();
  // Met een account komt eerst één vraag: werk je samen met iemand aan dezelfde starter? Dan geef je geen starter een
  // naam en vul je geen startdatum in: je werkt op die van de ander.
  const canJoin = !!supabase && typeof sessionEmail === 'string';
  // Pas als je zelf kiest, onthouden we de route; tot dan volgt ze of er een account is (dat blijkt soms pas na het eerste tekenen).
  const [chosen, setRoute] = useState<'kiezen' | 'gezin' | 'zelf' | null>(null);
  const route = chosen ?? (canJoin ? 'kiezen' : 'zelf');
  const finishing = useRef(false);
  // Blijkt uit de cloud dat je al begonnen bent (bv. op een ander toestel), dan is dit scherm overbodig.
  useEffect(() => {
    if (onboarded && !finishing.current) router.replace('/');
  }, [onboarded, router]);
  // Zit je al in een gezin (bv. net bij een gezin gekomen), dan werk je op de gegevens van de ander: geen welkomvragen.
  useEffect(() => {
    if (household && household.role !== 'geen' && !finishing.current) {
      finishing.current = true;
      if (!useCrumbly.getState().settings.onboarded) updateSettings({ onboarded: true });
      router.replace('/');
    }
  }, [household, router, updateSettings]);
  const [pattern, setPattern] = useState<Pattern>('week-avond');
  const [feedAt, setFeedAt] = useState<string | null>(null);
  if (!starter) return <Screen title="Even geduld"><Txt>...</Txt></Screen>;
  const started = parseDay(starter.startedOn);
  const today = toDayString(new Date());
  const startedOnToday = starter.startedOn === today;

  const shownName = name ?? starter.name;
  const done = (target: '/recept/plakken' | '/recepten' | '/'): void => {
    finishing.current = true;
    const patch = {
      ...(name !== null && name.trim() && name.trim() !== starter.name ? { name: name.trim() } : {}),
      ...(feedAt ? { autoFeedAt: feedAt, autoFeedSince: toDayString(new Date()) } : {}),
    };
    // Enkel opslaan wat je echt veranderde: een lege wijziging zou een nieuwere tijd geven en de cloud overschrijven.
    if (Object.keys(patch).length > 0) updateStarter(patch);
    const w = windowsFor(pattern);
    updateSettings({ onboarded: true, ...(w ? { homeWindows: w } : {}) });
    router.replace(target);
  };

  if (route === 'kiezen') {
    return (
      <Screen folio="Welkom" title="Welkom bij Crumbly" sub="Eerst één vraag. Alles kan je later nog aanpassen.">
        <Card>
          <Txt v="folio">Werk je samen met iemand?</Txt>
          <Txt style={st.mt}>Zorgen jullie samen voor dezelfde starter en dezelfde broden? Dan ga je bij het gezin van de ander. Je geeft dan geen eigen starter een naam: je ziet en voedt dezelfde starter.</Txt>
          <Gap />
          <Button label="Ja, ik werk samen met iemand" onPress={() => setRoute('gezin')} />
          <Button v="outline" label="Nee, ik begin mijn eigen starter" onPress={() => setRoute('zelf')} />
          <Txt v="note">Je kan dit later nog doen in Instellingen, bij Delen.</Txt>
        </Card>
      </Screen>
    );
  }

  if (route === 'gezin') {
    return (
      <Screen folio="Welkom" title="Bij een gezin komen" sub="Je werkt op dezelfde starter als de ander." right={<Button small v="ghost" label="Terug" onPress={() => setRoute('kiezen')} />}>
        <Card tone="blush">
          <Txt v="folio">Eerst de code</Txt>
          <Txt style={st.mt}>De ander maakt een gezinscode: in Crumbly op Instellingen, bij Delen, "Maak een gezinscode". Die geeft ze aan jou. De code werkt één keer en één dag.</Txt>
        </Card>
        <Card>
          <GezinJoin onJoined={() => {
            finishing.current = true;
            if (!useCrumbly.getState().settings.onboarded) updateSettings({ onboarded: true });
            router.replace('/');
          }} />
        </Card>
        <Button v="ghost" label="Toch een eigen starter beginnen" onPress={() => setRoute('zelf')} />
      </Screen>
    );
  }

  return (
    <Screen folio="Welkom" title="Welkom bij Crumbly" sub="Vier korte vragen, dan kan je beginnen. Alles kan je later aanpassen." right={canJoin ? <Button small v="ghost" label="Terug" onPress={() => setRoute('kiezen')} /> : undefined}>
      <Card>
        <Txt v="folio">1. Je starter</Txt>
        <Field label="Hoe heet hij?" value={shownName} onChange={setName} placeholder="bv. Jean Tuur" />
        <Txt v="note">Heb je een eigen starter, los van de starter van een ander? Geef hem dan een eigen naam (bv. Jean van Louise). {canJoin ? 'Werken jullie samen aan één starter, ga dan terug en kies "Ja, ik werk samen met iemand". ' : 'Werken jullie samen aan één starter? Meld je later aan met een account en kies bij Instellingen, Delen. '}Je kan de naam later nog veranderen.</Txt>
        <Txt v="label">Wanneer ben je gestart?</Txt>
        <Row style={st.row}>
          <Button small v="outline" label="-1 dag" onPress={() => updateStarter({ startedOn: toDayString(addDays(started, -1)) })} />
          <Txt v="bold" style={st.mid}>{fmtLongDate(started)}</Txt>
          <Button small v="outline" label="+1 dag" onPress={() => updateStarter({ startedOn: toDayString(addDays(started, 1)) })} />
        </Row>
        <Row style={st.row}>
          <Button small v="outline" label="-1 week" onPress={() => updateStarter({ startedOn: toDayString(addDays(started, -7)) })} />
          <Button small v="outline" label="-1 maand" onPress={() => updateStarter({ startedOn: toDayString(addDays(started, -30)) })} />
          {startedOnToday ? null : <Button small v="green" label="Ik begin vandaag" onPress={() => updateStarter({ startedOn: today })} />}
          {Platform.OS === 'web'
            ? createElement('input', {
                type: 'date',
                value: starter.startedOn,
                max: today,
                'aria-label': 'Kies de dag waarop je startte',
                onChange: (e: { target: { value: string } }) => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) updateStarter({ startedOn: e.target.value }); },
                style: { minHeight: 44, fontSize: 16, padding: '0 12px', borderRadius: 14, border: '1.5px solid #857B72', background: '#FCF9F4', color: '#2A2522', fontFamily: 'Figtree_400Regular, sans-serif' },
              })
            : null}
        </Row>
        <Txt v="note">{startedOnToday ? 'Begon je vandaag, dan staat alles goed. ' : ''}Anders kies je de dag waarop je jouw starter maakte. Bak je er al lang mee? Dan kan je later bij je starter aanduiden dat hij al sterk is.</Txt>
      </Card>

      <Card>
        <Txt v="folio">2. Hoe laat voed je {shownName.trim() || starter.name}?</Txt>
        <Txt v="note" style={st.mt}>Voed je elke dag rond hetzelfde uur, dan noteert Crumbly de voedingen zelf. Dan hoef je niets te tikken, enkel af en toe één vraag: hoe snel verdubbelde hij?</Txt>
        <Gap />
        <View style={st.chips}>
          <Chip label="Elke dag rond hetzelfde uur" on={feedAt !== null} onPress={() => setFeedAt(feedAt ?? '18:00')} />
          <Chip label="Wisselend, ik tik zelf" on={feedAt === null} onPress={() => setFeedAt(null)} />
        </View>
        {feedAt !== null ? <Row style={st.row}><Txt v="label">Om</Txt><HhmmStepper value={feedAt} onChange={setFeedAt} /></Row> : null}
      </Card>

      <Card>
        <Txt v="folio">3. Wanneer ben je thuis?</Txt>
        <Txt v="note" style={st.mt}>Crumbly legt het handwerk (mengen, vouwen, vormen, bakken) op momenten dat je er bent.</Txt>
        <Gap />
        <View style={st.chips}>
          <Chip label="Weekdagen na 17:30, weekend de hele dag" on={pattern === 'week-avond'} onPress={() => setPattern('week-avond')} />
          <Chip label="Bijna altijd" on={pattern === 'altijd'} onPress={() => setPattern('altijd')} />
          <Chip label="Dat vul ik later in" on={pattern === 'later'} onPress={() => setPattern('later')} />
        </View>
      </Card>

      <Card>
        <Txt v="folio">4. Je eigen recept</Txt>
        <Txt style={st.mt}>Crumbly bevat een voorbeeld, maar de tijden daarin zijn een vertrekpunt. Zet het recept uit je boek om: plak de tekst of scan de bladzijde, en Crumbly maakt er een bakschema van.</Txt>
        <Gap />
        <Button label="Recept uit mijn boek omzetten" onPress={() => done('/recept/plakken')} />
        <Button v="outline" label="Zelf invullen" onPress={() => done('/recepten')} />
        <Button v="outline" label="Eerst rondkijken" onPress={() => done('/')} />
      </Card>

      <Card tone="blush">
        <Txt v="folio">Wat betekenen die woorden?</Txt>
        {GLOSSARY.map((g) => (
          <View key={g.term} style={st.term}>
            <Txt v="bold">{g.term}</Txt>
            <Txt>{g.text}</Txt>
          </View>
        ))}
        <Txt v="note" style={st.mt}>Deze uitleg staat ook in de instellingen.</Txt>
      </Card>
    </Screen>
  );
}

const st = StyleSheet.create({
  row: { marginTop: 4 },
  mid: { flex: 1, textAlign: 'center' },
  mt: { marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  term: { marginTop: space(1) },
});
