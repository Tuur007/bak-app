import { fillAmounts } from '../../src/domain/catalog';
import { hasStepText } from '../../src/ui/StepParts';
import { RecipeView } from '../../src/ui/RecipeView';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeBack } from '../../src/ui/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { batardProcess } from '../../src/domain/defaults';
import { fmtDuration } from '../../src/domain/dates';
import { newId } from '../../src/domain/ids';
import { clearRecipeDraft, peekRecipeDraft, stepsToCheck } from '../../src/domain/recipeDraft';
import { computeRatios, factorForDoughWeight, formatPct, recipeSanityWarnings, roundGrams } from '../../src/domain/ratios';
import { totalMinutes } from '../../src/domain/schedule';
import type { ProcessStep, Recipe } from '../../src/domain/types';
import { useCrumbly } from '../../src/store/store';
import { Button, Card, Chip, Field, Gap, num, Row, Screen, str, Txt } from '../../src/ui/kit';
import { colors, fonts, space } from '../../src/ui/theme';
import { Bell } from '../../src/ui/widgets';

function blank(): Recipe {
  return {
    id: newId(), name: '', source: '', flours: [{ id: newId(), name: 'Bloem', grams: 500 }], waterG: 350, starterG: 100,
    starterHydration: 100, saltG: 10, process: batardProcess(), updatedAt: new Date().toISOString(),
  };
}

function StepEditor({ step, onChange, onMove, onDelete }: { step: ProcessStep; onChange: (p: Partial<ProcessStep>) => void; onMove: (d: -1 | 1) => void; onDelete: () => void }) {
  return (
    <View style={s.step}>
      {step.check ? <Txt v="bold" style={s.check}>Nakijken: {step.check}</Txt> : null}
      <Row>
        <Field style={s.flex} label="Stap" value={step.name} onChange={(v) => onChange({ name: v })} />
        <Bell on={step.alarm} onPress={() => onChange({ alarm: !step.alarm })} />
      </Row>
      <Row style={s.wrap}>
        <Chip label="Gevoelig voor temperatuur" on={!!step.tempSensitive} onPress={() => onChange({ tempSensitive: !step.tempSensitive })} />
      </Row>
      <Row style={s.wrap}>
        <Chip label="Handwerk" on={step.kind === 'hand'} onPress={() => onChange({ kind: 'hand', workMinutes: step.workMinutes ?? 5 })} />
        <Chip label="Wachten" on={step.kind === 'wacht'} onPress={() => onChange({ kind: 'wacht', alarm: false })} />
      </Row>
      <Row>
        <Field style={s.flex} label="Tot volgende stap (min)" value={str(step.minutes)} onChange={(v) => onChange({ minutes: Math.max(0, Math.round(num(v))) })} numeric />
        {step.kind === 'hand' ? <Field style={s.flex} label="Handwerk (min)" value={str(step.workMinutes ?? 5)} onChange={(v) => onChange({ workMinutes: Math.max(0, Math.round(num(v))) })} numeric /> : <View style={s.flex} />}
      </Row>
      <Row style={s.wrap}>
        <Button small v="outline" label="Omhoog" onPress={() => onMove(-1)} />
        <Button small v="outline" label="Omlaag" onPress={() => onMove(1)} />
        <Button small v="ghost" label="Verwijderen" onPress={onDelete} />
      </Row>
    </View>
  );
}

/** Een bewaard recept open je om te lezen; bewerken pas na de knop (of rechtstreeks met `?bewerk=1`, vanuit de planner). */
export default function ReceptScherm() {
  const { id, bewerk } = useLocalSearchParams<{ id: string; bewerk?: string }>();
  const goBack = useSafeBack('/recepten');
  const router = useRouter();
  const existing = useCrumbly((s) => s.recipes.find((r) => r.id === id));
  const direct = bewerk === '1';
  const [editing, setEditing] = useState(direct);
  if (existing && !editing) return <RecipeView recipe={existing} onEdit={() => setEditing(true)} onClose={() => router.dismissTo('/recepten')} />;
  return <ReceptBewerken key={id} id={id} onDone={existing && !direct ? () => setEditing(false) : goBack} />;
}

function ReceptBewerken({ id, onDone }: { id: string; onDone: () => void }) {
  const router = useRouter();
  const goBack = useSafeBack('/recepten');
  const existing = useCrumbly((s) => s.recipes.find((r) => r.id === id));
  const saveRecipe = useCrumbly((s) => s.saveRecipe);
  const deleteRecipe = useCrumbly((s) => s.deleteRecipe);
  // Een uit tekst gemaakt recept komt hier als concept binnen: nog niet bewaard, met wat nagekeken moet worden.
  const draft = !existing && id === 'nieuw' ? peekRecipeDraft() : null;
  const [r, setR] = useState<Recipe>(() => (existing ? JSON.parse(JSON.stringify(existing)) as Recipe : draft ? JSON.parse(JSON.stringify(draft.recipe)) as Recipe : blank()));
  const [target, setTarget] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showSteps, setShowSteps] = useState(!!draft);
  const [showSource, setShowSource] = useState(false);
  const [showText, setShowText] = useState(false);
  const [draftInfo] = useState(() => (draft ? { warnings: draft.warnings, ignored: draft.ignored } : null));
  // Het concept is overgenomen: wissen zodat een volgend "nieuw recept" niet opnieuw het concept toont.
  useEffect(() => () => clearRecipeDraft(), []);

  const flourG = r.flours.reduce((a, f) => a + (f.grams || 0), 0);
  const q = useMemo(() => computeRatios({ flourG, waterG: r.waterG, starterG: r.starterG, starterHydration: r.starterHydration, saltG: r.saltG }), [flourG, r]);
  const patch = (p: Partial<Recipe>): void => setR((x) => ({ ...x, ...p }));
  // Past de gebruiker de tijd, de soort of de naam van een onzekere stap aan, dan is die nagekeken.
  const patchStep = (i: number, p: Partial<ProcessStep>): void =>
    setR((x) => ({ ...x, process: x.process.map((s2, j) => (j === i ? { ...s2, ...p, ...('minutes' in p || 'kind' in p || 'name' in p ? { check: undefined } : {}) } : s2)) }));
  const moveStep = (i: number, d: -1 | 1): void =>
    setR((x) => {
      const j = i + d;
      if (j < 0 || j >= x.process.length) return x;
      const p = [...x.process];
      [p[i], p[j]] = [p[j], p[i]];
      return { ...x, process: p };
    });

  const scale = (): void => {
    const k = factorForDoughWeight({ flourG, waterG: r.waterG, starterG: r.starterG, starterHydration: r.starterHydration, saltG: r.saltG }, num(target));
    setR((x) => ({
      ...x,
      flours: x.flours.map((f) => ({ ...f, grams: roundGrams(f.grams * k) })),
      waterG: roundGrams(x.waterG * k), starterG: roundGrams(x.starterG * k), saltG: roundGrams(x.saltG * k),
    }));
    setTarget('');
  };

  const save = (thenPlan: boolean): void => {
    saveRecipe({ ...r, name: r.name.trim() || 'Naamloos recept' });
    if (thenPlan) router.replace(`/plan?recept=${r.id}`);
    else if (existing) onDone();
    // Net ingevoerd: toon het meteen zoals je het later leest.
    else router.replace(`/recept/${r.id}`);
  };

  return (
    <Screen folio={existing ? 'Recept bewerken' : 'Nieuw recept'} title={r.name || 'Recept'} right={<Button small v="ghost" label={existing ? 'Annuleer' : 'Sluiten'} onPress={onDone} />}>
      {draftInfo ? (
        <Card tone="blush">
          <Txt v="folio">Nog niet bewaard: kijk dit na</Txt>
          <Txt style={s.mtNote}>Dit recept is uit je tekst gemaakt. Controleer de ingrediënten en de werkwijze hieronder en verbeter wat niet klopt. Het staat pas in je recepten als je op "Bewaar" tikt.</Txt>
          {draftInfo.warnings.map((w) => <Txt key={w} v="note" style={s.mtNote}>{w}</Txt>)}
          {draftInfo.ignored.length > 0 ? <Txt v="note" style={s.mtNote}>Niet herkend: {draftInfo.ignored.join('; ')}</Txt> : null}
        </Card>
      ) : null}
      {!draftInfo && stepsToCheck(r) > 0 ? (
        <Card tone="blush">
          <Txt v="folio">Nog nakijken</Txt>
          <Txt style={s.mtNote}>{stepsToCheck(r)} {stepsToCheck(r) === 1 ? 'stap komt' : 'stappen komen'} uit een tekst en {stepsToCheck(r) === 1 ? 'is' : 'zijn'} nog niet nagekeken. Open "Werkwijze en tijden" en pas de tijd aan, dan verdwijnt de markering.</Txt>
        </Card>
      ) : null}
      {existing?.isExample ? (
        <Card tone="blush"><Txt>Dit is een voorbeeld. Vul je eigen recept in (bijvoorbeeld uit Kometen Brood) en bewaar.</Txt></Card>
      ) : null}
      <Txt v="label">Dit recept is voor</Txt>
      <Row style={s.wrap}>
        <Chip label="Een brood" on={r.kind !== 'starter'} onPress={() => patch({ kind: 'brood' })} />
        <Chip label="Een starter" on={r.kind === 'starter'} onPress={() => patch({ kind: 'starter' })} />
      </Row>
      <Field label="Naam" value={r.name} onChange={(v) => patch({ name: v })} placeholder="bv. Klassieke bâtard" />
      <Field label="Bron" value={r.source ?? ''} onChange={(v) => patch({ source: v })} placeholder="bv. Kometen Brood, blz. 42" />

      <Card>
        <Txt v="folio">Ingrediënten</Txt>
        <Gap />
        {r.flours.map((f, i) => (
          <Row key={f.id}>
            <Field style={s.flex2} label={i === 0 ? 'Meelsoort' : ' '} value={f.name} onChange={(v) => patch({ flours: r.flours.map((x) => (x.id === f.id ? { ...x, name: v } : x)) })} />
            <Field style={s.flex} label={i === 0 ? 'Gram' : ' '} value={str(f.grams)} onChange={(v) => patch({ flours: r.flours.map((x) => (x.id === f.id ? { ...x, grams: num(v) } : x)) })} numeric />
            {r.flours.length > 1 ? <Pressable onPress={() => patch({ flours: r.flours.filter((x) => x.id !== f.id) })} style={s.x} accessibilityLabel="meelsoort weghalen"><Txt v="bold">x</Txt></Pressable> : null}
          </Row>
        ))}
        <Button small v="ghost" label="Meelsoort toevoegen" onPress={() => patch({ flours: [...r.flours, { id: newId(), name: '', grams: 0 }] })} />
        <Row>
          <Field style={s.flex} label="Water (g)" value={str(r.waterG)} onChange={(v) => patch({ waterG: num(v) })} numeric />
          <Field style={s.flex} label="Zout (g)" value={str(r.saltG)} onChange={(v) => patch({ saltG: num(v) })} numeric />
        </Row>
        <Row>
          <Field style={s.flex} label="Starter (g)" value={str(r.starterG)} onChange={(v) => patch({ starterG: num(v) })} numeric />
          <Field style={s.flex} label="Starter hydratatie (%)" value={str(r.starterHydration)} onChange={(v) => patch({ starterHydration: num(v) })} numeric />
        </Row>
        <View style={s.res}>
          <View style={s.resBox}><Txt style={s.resNum}>{formatPct(q.hydration)}</Txt><Txt v="label">Hydratatie</Txt></View>
          <View style={s.resBox}><Txt style={s.resNum}>{formatPct(q.starterPct)}</Txt><Txt v="label">Starter</Txt></View>
          <View style={s.resBox}><Txt style={s.resNum}>{formatPct(q.saltPct)}</Txt><Txt v="label">Zout</Txt></View>
        </View>
        {recipeSanityWarnings(q).map((w) => <Txt key={w} v="bold" style={s.sanity}>{w}</Txt>)}
        <Txt v="note">Totaal {Math.round(q.doughWeight)} g deeg, {Math.round(q.totalFlour)} g meel. Alles op het totale meel, het meel en water uit de starter tellen mee.</Txt>
        <Gap />
        <Row>
          <Field style={s.flex} label="Schalen naar deeggewicht (g)" value={target} onChange={setTarget} numeric placeholder={`bv. ${Math.round(q.doughWeight * 2)}`} />
          <Button small v="outline" label="Schaal" onPress={scale} disabled={!(num(target) > 0)} style={s.scaleBtn} />
        </Row>
        {!(num(target) > 0) ? <Txt v="note">Typ eerst het deeggewicht dat je wil, dan kan je op "Schaal" tikken.</Txt> : null}
      </Card>

      <Card>
        <Field label="Tijden gelden bij (graden in de keuken)" value={r.refTempC === undefined ? '' : str(r.refTempC)} onChange={(v) => patch({ refTempC: v.trim() === '' ? undefined : num(v) })} numeric placeholder="leeg = niet aanpassen aan de temperatuur" />
        <Txt v="note" style={s.mbNote}>Vul dit in als je recept zegt bij hoeveel graden het rijst. Dan past Crumbly de rijstijd aan als je keuken warmer of koeler is. Duid bij de stappen aan welke gevoelig zijn (bv. de bulk). Het is een grove schatting: bij 10 graden koeler duurt het ongeveer dubbel zo lang.</Txt>
        <Pressable onPress={() => setShowSteps(!showSteps)} style={s.stepsHead} accessibilityRole="button">
          <View style={s.flex}>
            <Txt v="folio">Werkwijze en tijden</Txt>
            <Txt v="note">{r.process.length} stappen, samen {fmtDuration(totalMinutes(r.process))}</Txt>
          </View>
          <Txt v="bold" style={s.link}>{showSteps ? 'Sluiten' : 'Aanpassen'}</Txt>
        </Pressable>
        {showSteps ? (
          <>
            <Txt v="note">De tijden zijn een vertrekpunt; pas ze aan aan je recept en je keuken. De bel zet standaard een wekker bij die stap.</Txt>
            {r.process.map((st, i) => (
              <StepEditor key={st.id} step={st} onChange={(p) => patchStep(i, p)} onMove={(d) => moveStep(i, d)} onDelete={() => setR((x) => ({ ...x, process: x.process.filter((_, j) => j !== i) }))} />
            ))}
            <Button small v="ghost" label="Stap toevoegen" onPress={() => setR((x) => ({ ...x, process: [...x.process, { id: newId(), name: 'Nieuwe stap', minutes: 30, kind: 'hand', workMinutes: 5, alarm: true }] }))} />
          </>
        ) : null}
      </Card>

      {!existing && r.process.some(hasStepText) ? (
        <Card>
          <Pressable onPress={() => setShowText(!showText)} accessibilityRole="button" style={s.stepsHead}>
            <View style={s.flex}>
              <Txt v="folio">Zo maak je het</Txt>
              <Txt v="note">Alle stappen om te lezen, met de hoeveelheden van dit recept.</Txt>
            </View>
            <Txt v="bold" style={s.link}>{showText ? 'Sluiten' : 'Lezen'}</Txt>
          </Pressable>
          {showText ? fillAmounts(r.process, r).map((x) => (
            <View key={x.id} style={s.step}>
              <Txt v="bold">{x.name}</Txt>
              {hasStepText(x) ? x.parts?.map((line) => <Txt key={line} style={s.mtNote}>{line}</Txt>) : null}
            </View>
          )) : null}
        </Card>
      ) : null}

      {r.sourceText ? (
        <Card>
          <Pressable onPress={() => setShowSource(!showSource)} accessibilityRole="button" style={s.stepsHead}>
            <View style={s.flex}>
              <Txt v="folio">Volledige tekst van het recept</Txt>
              <Txt v="note">Zoals je hem plakte, niets weggelaten.</Txt>
            </View>
            <Txt v="bold" style={s.link}>{showSource ? 'Sluiten' : 'Lezen'}</Txt>
          </Pressable>
          {showSource ? <Txt style={s.mtNote}>{r.sourceText}</Txt> : null}
        </Card>
      ) : null}
      <Field label="Notities" value={r.notes ?? ''} onChange={(v) => patch({ notes: v })} multiline placeholder="Wat je wil onthouden bij dit recept" />
      <Gap />
      {r.kind === 'starter' ? null : <Button label="Bewaar en plan deze bak" onPress={() => save(true)} />}
      <Button v={r.kind === 'starter' ? 'primary' : 'outline'} label="Bewaar" onPress={() => save(false)} />
      {existing && confirmDelete ? (
        <>
          <Txt v="bold" style={s.warn}>Dit recept verdwijnt, ook op je andere toestellen. Zeker?</Txt>
          <Row>
            <Button small v="danger" label="Ja, verwijder het recept" onPress={() => { deleteRecipe(r.id); goBack(); }} />
            <Button small v="ghost" label="Nee" onPress={() => setConfirmDelete(false)} />
          </Row>
        </>
      ) : existing ? (
        <Button v="danger" label="Recept verwijderen" onPress={() => setConfirmDelete(true)} />
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  sanity: { color: colors.bor, marginTop: 8 },
  flex: { flex: 1 },
  flex2: { flex: 2 },
  wrap: { flexWrap: 'wrap', marginBottom: 4 },
  x: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginTop: 18 },
  res: { flexDirection: 'row', gap: space(1), marginVertical: space(1) },
  resBox: { flex: 1, backgroundColor: colors.blush, borderRadius: 16, paddingVertical: 12, alignItems: 'center' },
  resNum: { fontFamily: fonts.title, fontSize: 24, lineHeight: 30, color: colors.grn },
  scaleBtn: { marginTop: 18 },
  stepsHead: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  link: { color: colors.ter },
  mbNote: { marginBottom: space(1) },
  mtNote: { marginTop: 4 },
  check: { color: colors.bor, marginBottom: 4 },
  warn: { color: colors.bor, marginVertical: space(1) },
  step: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space(1), marginTop: space(1) },
});
