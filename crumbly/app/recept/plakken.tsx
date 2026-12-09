import { useRouter } from 'expo-router';
import { useSafeBack } from '../../src/ui/navigation';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { fmtDuration } from '../../src/domain/dates';
import { newId } from '../../src/domain/ids';
import { formatPct, recipeRatios } from '../../src/domain/ratios';
import { parseRecipeText } from '../../src/domain/recipeText';
import { setRecipeDraft } from '../../src/domain/recipeDraft';
import { totalMinutes } from '../../src/domain/schedule';
import { asLink, fetchRecipeText } from '../../src/services/recipeLink';
import { Button, Card, Field, Gap, Screen, Txt } from '../../src/ui/kit';
import { colors, space } from '../../src/ui/theme';

/** Een recept plakken (of scannen) en er een bakschema van laten maken. */
export default function ReceptPlakken() {
  const router = useRouter();
  const goBack = useSafeBack('/recepten');
  const [text, setText] = useState('');
  const [source, setSource] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const link = asLink(text);
  const fetchLink = async (): Promise<void> => {
    if (!link) return;
    setBusy(true);
    setErr('');
    try {
      const r = await fetchRecipeText(link);
      setText(r.text);
      setSource(link);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Ophalen is niet gelukt. Plak de tekst van het recept.');
    } finally {
      setBusy(false);
    }
  };
  const parsed = useMemo(() => (text.trim().length > 20 ? parseRecipeText(text) : null), [text]);

  // Niet bewaren: eerst nakijken en verbeteren in de editor. Pas daar bewaar je het recept.
  const review = (): void => {
    if (!parsed) return;
    setRecipeDraft({
      recipe: {
        id: newId(),
        name: parsed.name || 'Nieuw recept',
        source: source ?? 'Uit tekst gemaakt',
        flours: parsed.flours.length > 0 ? parsed.flours : [{ id: newId(), name: 'Bloem', grams: 0 }],
        waterG: parsed.waterG,
        starterG: parsed.starterG,
        starterHydration: parsed.starterHydration,
        saltG: parsed.saltG,
        process: parsed.process,
        sourceText: parsed.sourceText,
        ...(parsed.refTempC !== undefined ? { refTempC: parsed.refTempC } : {}),
        ...(parsed.notes.length > 0 ? { notes: parsed.notes.join('\n') } : {}),
        updatedAt: new Date().toISOString(),
      },
      warnings: parsed.warnings,
      ignored: parsed.ignored,
    });
    router.push('/recept/nieuw');
  };

  const q = parsed ? recipeRatios({ flours: parsed.flours, waterG: parsed.waterG, starterG: parsed.starterG, starterHydration: parsed.starterHydration, saltG: parsed.saltG }) : null;

  return (
    <Screen folio="Recept" title="Recept toevoegen" sub="Plak een link of de tekst van een recept, uit een boek, een website of een bericht. Crumbly maakt er een bakschema van. Jij kijkt het na." right={<Button small v="ghost" label="Sluiten" onPress={() => goBack()} />}>
      <Card tone="blush">
        <Txt v="bold">Foto van een bladzijde of een scherm?</Txt>
        <Txt style={st.mt}>Tik in het vak hieronder en kies "Tekst scannen" (het cameraicoon), of houd je vinger in het vak. Richt je iPhone op de bladzijde en tik op "Voeg in". Lukt dat niet: kopieer de tekst uit een foto in de Foto's-app (houd je vinger op de tekst), en plak ze hier.</Txt>
      </Card>
      <Field label="Een link, of de tekst van het recept" value={text} onChange={(v) => { setText(v); setSource(null); setErr(''); }} multiline placeholder={'Klassieke bâtard\n\nIngrediënten\n500 g bloem\n350 g water\n100 g starter\n10 g zout\n\nBereiding\n1. Meng ... en laat 30 minuten rusten.'} />

      {link ? (
        <>
          <Button label={busy ? 'Even geduld...' : 'Haal het recept op'} onPress={() => void fetchLink()} disabled={busy} />
          <Txt v="note">Crumbly leest de ingrediënten en de bereiding van de pagina. Lukt dat niet (sommige websites laten dat niet toe), plak dan de tekst van het recept.</Txt>
        </>
      ) : null}
      {err ? <Card tone="blush"><Txt>{err}</Txt></Card> : null}

      {parsed && q ? (
        <>
          <Card>
            <Txt v="folio">Dit heb ik gevonden</Txt>
            <Txt v="h2" style={st.mt}>{parsed.name || 'Recept zonder naam'}</Txt>
            <Txt style={st.mt}>Meel {parsed.flours.map((f) => `${f.name.toLowerCase()} ${f.grams} g`).join(', ') || 'niet gevonden'}</Txt>
            <Txt>Water {parsed.waterG || '?'} g · starter {parsed.starterG || '?'} g · zout {parsed.saltG || '?'} g</Txt>
            {q.totalFlour > 0 && parsed.waterG > 0 ? <Txt v="note" style={st.mt}>Hydratatie {formatPct(q.hydration)} · starter {formatPct(q.starterPct)} · zout {formatPct(q.saltPct)}</Txt> : null}
            {parsed.ignored.length > 0 ? <Txt v="note">Niet herkend: {parsed.ignored.join('; ')}</Txt> : null}
            {parsed.refTempC !== undefined ? <Txt v="note">De tijden gelden bij {parsed.refTempC} graden. Crumbly past de rijstijd aan je keuken aan.</Txt> : null}
          </Card>

          <Card>
            <Txt v="folio">Het bakschema ({fmtDuration(totalMinutes(parsed.process))} in totaal)</Txt>
            {parsed.process.map((s) => (
              <View key={s.id} style={st.step}>
                <Txt v="bold" style={st.min}>{fmtDuration(s.minutes)}</Txt>
                <View style={st.flex}>
                  <Txt>{s.name}</Txt>
                  <Txt v="note">{s.kind === 'wacht' ? 'wachten' : 'handwerk'}{s.tempSensitive ? ', gevoelig voor temperatuur' : ''}</Txt>
                  {s.check ? <Txt v="note" style={st.check}>Nakijken: {s.check}</Txt> : null}
                </View>
              </View>
            ))}
          </Card>

          {parsed.notes.length > 0 ? (
            <Card>
              <Txt v="folio">Uitleg uit het recept</Txt>
              {parsed.notes.map((n) => <Txt key={n} style={st.mt}>{n}</Txt>)}
              <Txt v="note" style={st.mt}>Dit zijn geen stappen. Het komt bij de notities van je recept.</Txt>
            </Card>
          ) : null}

          <Card tone="blush">
            <Txt v="folio">Kijk dit na</Txt>
            {parsed.warnings.map((w) => <Txt key={w} style={st.mt}>{w}</Txt>)}
          </Card>

          <Button label="Nakijken en verbeteren" onPress={review} />
          <Txt v="note" style={st.center}>Er wordt nog niets bewaard. In het volgende scherm pas je ingrediënten, tijden, volgorde en wekkers aan, en bewaar je het recept zelf.</Txt>
        </>
      ) : link ? null : (
        <Txt v="note">Plak een link of de tekst van je recept (minstens een paar regels).</Txt>
      )}
      <Gap />
    </Screen>
  );
}

const st = StyleSheet.create({
  mt: { marginTop: 4 },
  flex: { flex: 1 },
  step: { flexDirection: 'row', gap: space(2), paddingVertical: space(1), borderTopWidth: 1, borderTopColor: colors.line, marginTop: space(1) },
  min: { width: 72 },
  center: { textAlign: 'center' },
  check: { color: colors.bor },
});
