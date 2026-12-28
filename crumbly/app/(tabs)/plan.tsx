import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { fmtDay, fmtDayTime, fmtDuration, fmtLongDate, fmtTime, sameDay } from '../../src/domain/dates';
import { formatPct, recipeRatios } from '../../src/domain/ratios';
import { endOf, findFittingEnd, homeConflicts, isRefreshStep, nightMisses, planBackward, stepState, suggestEnd, workMinutes } from '../../src/domain/schedule';
import { adjustForTemperature } from '../../src/domain/temperature';
import { bakeProcess, feedsCold, REFRESH_RATIO } from '../../src/domain/location';
import { stepsToCheck } from '../../src/domain/recipeDraft';
import { lastBakedRecipeId } from '../../src/domain/recipeChoice';
import { earliestBakeDay } from '../../src/domain/starter';
import { feedsOfExtra, liveExtras } from '../../src/domain/extras';
import type { Bake, Feed, PlannedStep, ProcessStep, Recipe, Starter } from '../../src/domain/types';
import { liveRecipes, plannedBakes, useCrumbly } from '../../src/store/store';
import { Button, Card, Chip, Gap, Row, Screen, Txt } from '../../src/ui/kit';
import { colors, space } from '../../src/ui/theme';
import { useAlarmState } from '../../src/services/alarmState';
import { RecipeChoice } from '../../src/ui/RecipeChoice';
import { StepCard } from '../../src/ui/StepCard';
import { StepParts } from '../../src/ui/StepParts';
import { Bell, DayChips, TimeStepper, useNow, useWakeLock } from '../../src/ui/widgets';

function StepRow({ bake, step, now, current }: { bake: Bake; step: PlannedStep; now: Date; current: boolean }) {
  const setStepDone = useCrumbly((s) => s.setStepDone);
  const setStepAlarm = useCrumbly((s) => s.setStepAlarm);
  const alarmState = useAlarmState();
  const alarmOk = alarmState === 'laden' ? undefined : alarmState.ok;
  const at = new Date(step.startAt);
  const done = !!step.doneAt;
  return (
    <View>
    <View style={[p.step, current && p.stepNow]}>
      <Pressable style={p.stepMain} onPress={() => setStepDone(bake.id, step.id, !done)} accessibilityRole="checkbox" accessibilityState={{ checked: done }}>
        <View style={[p.check, done && p.checkOn]} />
        <View style={p.time}>
          <Txt v="bold" style={p.timeText}>{fmtTime(at)}</Txt>
          {!sameDay(at, now) ? <Txt v="note">{fmtDay(at, now)}</Txt> : null}
        </View>
        <View style={p.flex}>
          <Txt v={step.kind === 'hand' ? 'bold' : 'body'} style={done ? p.doneText : step.kind === 'wacht' ? p.waitText : undefined}>{step.name}</Txt>
          <Txt v="note">{step.kind === 'hand' ? `${fmtDuration(workMinutes(step))} handwerk` : `wachten, ${fmtDuration(step.minutes)}`}</Txt>
        </View>
      </Pressable>
      {step.kind === 'hand' && !done ? <Bell on={step.alarm} muted={alarmOk === false} onPress={() => setStepAlarm(bake.id, step.id, !step.alarm)} /> : null}
    </View>
    {!done ? <View style={p.parts}><StepParts bakeId={bake.id} step={step} /></View> : null}
    </View>
  );
}

function AlarmBanner() {
  const router = useRouter();
  const alarm = useAlarmState();
  if (alarm === 'laden') return null;
  if (alarm.ok) return <Txt v="note" style={p.mb}>Wekkers staan aan op dit toestel. Een melding kan een paar minuten later komen.</Txt>;
  return (
    <Card tone="blush">
      <Txt v="folio">Let op</Txt>
      <Txt style={p.mt}>{alarm.text}</Txt>
      {alarm.action ? (
        <>
          <Gap />
          <Row><Button small v="green" label="Naar de instellingen" onPress={() => router.push('/instellingen')} /></Row>
        </>
      ) : null}
    </Card>
  );
}

function ActiveBake({ bake, now }: { bake: Bake; now: Date }) {
  const router = useRouter();
  const windows = useCrumbly((s) => s.settings.homeWindows);
  const cancelBake = useCrumbly((s) => s.cancelBake);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const st = stepState(bake.steps, now);
  const conflicts = homeConflicts(bake.steps, windows);
  // Scherm aan als er binnen het halfuur iets te doen is.
  useWakeLock(!!st.step && st.msUntil < 30 * 60_000);

  return (
    <>
      <Txt v="note" style={p.mb}>Klaar: {fmtDayTime(new Date(bake.endAt), now)} · hydratatie {formatPct(bake.hydration)}</Txt>
      {st.step ? (
        <StepCard bake={bake} now={now} />
      ) : (
        <Card tone="blush">
          <Txt v="h2">Klaar!</Txt>
          <Txt style={p.mt}>Hoe is hij geworden? Drie tikken en je weet het de volgende keer.</Txt>
          <Gap />
          <Button label="Brood bijhouden" onPress={() => router.push('/broden')} />
        </Card>
      )}

      {bake.steps.some((x) => (x.shiftedEarlier ?? 0) > 0) ? <Txt v="note" style={p.mb}>Je begon eerder dan gepland, dus de rest schuift mee: het brood is nu klaar {fmtDayTime(new Date(bake.endAt), now)}. Open je de stap weer, dan zet Crumbly alles terug.</Txt> : null}
      {windows.length > 0 ? (
        <Txt v="note" style={p.mb}>
          {conflicts.length === 0
            ? 'Al het handwerk valt op een moment dat je thuis bent.'
            : `Let op: ${conflicts.length} ${conflicts.length === 1 ? 'stap valt' : 'stappen vallen'} buiten je thuis-momenten, bv. ${conflicts.slice(0, 3).map((c) => fmtDayTime(new Date(c.startAt), now)).join(', ')}${conflicts.length > 3 ? ' ...' : ''}.`}
        </Txt>
      ) : null}
      {windows.length > 0 && conflicts.length > 0 ? (
        <Row style={p.mb}><Button small v="outline" label="Thuis-momenten aanpassen" onPress={() => router.push('/instellingen')} /></Row>
      ) : null}

      {nightMisses(bake.steps).some((x) => new Date(x.startAt).getTime() > now.getTime()) ? <Txt v="bold" style={p.nightWarn}>Let op: het nachtje valt nu niet meer 's nachts. Kijk of het uur je past, of plan de bak opnieuw.</Txt> : null}
      <AlarmBanner />

      <Card style={p.list}>
        {bake.steps.map((s, i) => (
          <StepRow key={s.id} bake={bake} step={s} now={now} current={i === st.index} />
        ))}
        <View style={p.endRow}>
          <Txt v="bold">{fmtTime(endOf(bake.steps))}</Txt>
          <Txt v="note">  brood klaar, {fmtDay(endOf(bake.steps), now)}</Txt>
        </View>
      </Card>
      <Txt v="note" style={p.mb}>Tik op een stap om hem af te vinken. De bel zet een wekker (melding) voor die stap.</Txt>
      <Button v="outline" label="Ik ben weg of later thuis" onPress={() => router.push('/weg')} />
      {confirmCancel ? (
        <Row>
          <Button small v="danger" label="Ja, annuleer deze bak" onPress={() => cancelBake(bake.id)} />
          <Button small v="ghost" label="Nee" onPress={() => setConfirmCancel(false)} />
        </Row>
      ) : (
        <Button v="ghost" label="Bak annuleren" onPress={() => setConfirmCancel(true)} />
      )}
    </>
  );
}

/** Is de starter op de bakdag waarschijnlijk klaar? Een schatting op basis van zijn recente verdubbelingen. */
function StarterOnBakeDay({ starter, feeds, doughAt, now, refreshDays, cold }: { starter: Starter | null; feeds: Feed[]; doughAt: Date; now: Date; refreshDays: number; cold: boolean }) {
  if (!starter) return null;
  const earliest = earliestBakeDay(starter, feeds, now);
  const fridge = starter.location === 'koelkast';
  const ok = earliest === null || doughAt.getTime() >= earliest.getTime();
  return (
    <Card tone={ok ? 'card' : 'blush'}>
      <Txt v="folio">{starter.name} op je bakdag</Txt>
      <Txt style={p.mt}>
        {earliest === null
          ? `${starter.name} lijkt nu al klaar. Voed hem zoals gewoonlijk tot je bakt.`
          : ok
            ? `Waarschijnlijk klaar: op zijn vroegst rond ${fmtLongDate(earliest)}, en je maakt het deeg later.`
            : `Misschien nog niet klaar: op zijn vroegst rond ${fmtLongDate(earliest)}. Kies een latere dag, of kijk zelf hoe hij verdubbelt.`}
      </Txt>
      {fridge ? <Txt v="note" style={p.mt}>{refreshDays > 0 ? `Hij staat in de koelkast. Het schema begint ${refreshDays} ${refreshDays === 1 ? 'dag' : 'dagen'} voor het kneden met opfrissen. Verdubbelt hij telkens binnen ${starter.thresholdHours} uur, dan telt dat mee.` : cold ? 'Hij staat in de koelkast. Het schema begint met hem eruit te halen en meteen te voeden.' : 'Hij staat in de koelkast. Het schema begint daarom met hem eruit te halen en te laten opwarmen.'}</Txt> : null}
      <Txt v="note">Een schatting op basis van zijn laatste verdubbelingen. Jij ziet het aan {starter.name}.</Txt>
    </Card>
  );
}

function Planner({ initialRecipe, onDone }: { initialRecipe?: string; onDone: () => void }) {
  const router = useRouter();
  const now = useNow(60_000);
  const allRecipes = useCrumbly((s) => s.recipes);
  const recipes = useMemo(() => liveRecipes(allRecipes).filter((r) => r.kind !== 'starter'), [allRecipes]);
  const bakes = useCrumbly((s) => s.bakes);
  const windows = useCrumbly((s) => s.settings.homeWindows);
  const planBake = useCrumbly((s) => s.planBake);
  const settings = useCrumbly((s) => s.settings);
  const updateSettings = useCrumbly((s) => s.updateSettings);
  const firstStarter = useCrumbly((s) => s.starter);
  const firstFeeds = useCrumbly((s) => s.feeds);
  const extrasRaw = useCrumbly((s) => s.extras);
  const extraFeedsRaw = useCrumbly((s) => s.extraFeeds);
  const extras = liveExtras(extrasRaw);
  // Met welke starter bak je? Standaard de eerste; met extra starters kies je hier.
  const [starterId, setStarterId] = useState<string | undefined>(undefined);
  const starter = (starterId ? extras.find((e) => e.id === starterId) : undefined) ?? firstStarter;
  const isExtra = !!starter && starter.id !== firstStarter?.id;
  const starterFeeds = starter && isExtra ? feedsOfExtra(extraFeedsRaw, starter.id) : firstFeeds;
  const [recipeId, setRecipeId] = useState<string | undefined>(() => initialRecipe ?? lastBakedRecipeId(bakes, recipes) ?? recipes[0]?.id);
  const recipe = recipes.find((r) => r.id === recipeId) ?? recipes[0];
  const [msg, setMsg] = useState('');
  // De temperatuur van de nacht is iets anders dan die van je keuken overdag: elk hun eigen waarde.
  const [temps, setTemps] = useState<{ night?: number; day?: number }>({});
  const isNight = (r: Recipe): boolean => r.process.some((x) => x.overnight);
  // Starter in de koelkast: enkel op de bakdag uithalen (0), of een paar dagen opfrissen ervoor.
  const [refreshDays, setRefreshDays] = useState(0);
  const inFridge = starter?.location === 'koelkast';

  // Het volledige schema van een recept: met de keukentemperatuur en de koelkaststap van de gekozen starter.
  const kitchenFor = (r: Recipe): number | undefined => (r.refTempC === undefined ? undefined : (isNight(r) ? temps.night : temps.day) ?? settings.kitchenTempC ?? r.refTempC);
  const processFor = (r: Recipe): ProcessStep[] =>
    bakeProcess(adjustForTemperature(r.process, r.refTempC, kitchenFor(r), settings.tempDoubling).process, starter, inFridge ? refreshDays : 0);
  const [end, setEnd] = useState<Date>(() => (recipe ? suggestEnd(processFor(recipe), windows, new Date()) : new Date()));
  // Koos je zelf een dag, dan blijft elk voorstel daar zo dicht mogelijk bij; verspringt het toch, dan zegt `moved` waarom.
  const [chosenDay, setChosenDay] = useState<Date | undefined>(undefined);
  const [moved, setMoved] = useState('');
  const pickEnd = (d: Date): void => { setChosenDay(d); setEnd(d); setMsg(''); setMoved(''); };
  // Per recept een voorstel (wanneer begin je, wanneer is het klaar), om te kunnen kiezen.
  const minute = Math.floor(now.getTime() / (15 * 60_000));
  const choices = useMemo(
    () => recipes.map((r) => { const pr = processFor(r); return { recipe: r, steps: planBackward(pr, suggestEnd(pr, windows, new Date(), chosenDay)) }; }),
    [recipes, windows, starter, inFridge, refreshDays, chosenDay, temps, settings.kitchenTempC, settings.tempDoubling, minute], // eslint-disable-line react-hooks/exhaustive-deps
  );
  // Een ander recept duurt anders: zoek dan een nieuw einduur in plaats van het oude te houden.
  const chooseRecipe = (id: string): void => {
    const r = recipes.find((x) => x.id === id);
    if (!r || id === recipeId) return;
    setRecipeId(id);
    const next = suggestEnd(processFor(r), windows, new Date(), chosenDay);
    setEnd(next);
    setMoved(chosenDay && !sameDay(next, chosenDay) ? `Op ${fmtDay(chosenDay, now)} lukt dit brood niet met de tijd die nodig is en je thuis-momenten. Het voorstel is nu ${fmtDayTime(next, now)}.` : '');
    setMsg('');
  };

  useEffect(() => {
    if (initialRecipe) chooseRecipe(initialRecipe);
  }, [initialRecipe]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keukentemperatuur: enkel als het recept zegt bij hoeveel graden zijn tijden gelden.
  const refTemp = recipe?.refTempC;
  const kitchen = recipe ? kitchenFor(recipe) : undefined;
  const adjusted = useMemo(
    () => (recipe ? adjustForTemperature(recipe.process, recipe.refTempC, kitchen, settings.tempDoubling) : null),
    [recipe, kitchen, settings.tempDoubling],
  );
  // Zelfde schema als bij "Plan deze bak": met de koelkaststap als de starter in de koelkast staat.
  const process = useMemo(() => (adjusted ? bakeProcess(adjusted.process, starter, inFridge ? refreshDays : 0) : []), [adjusted, starter, inFridge, refreshDays]);
  const steps = useMemo(() => (recipe ? planBackward(process, end) : []), [recipe, process, end]);
  // Opfrissen maakt het schema dagen langer: zoek dan een nieuw moment (behalve als je eigen keuze nog kan) en zeg waarom het verspringt.
  useEffect(() => {
    const first = planBackward(process, end)[0];
    if (!first) return;
    const past = new Date(first.startAt).getTime() < Date.now() - 5 * 60_000;
    if (!past && chosenDay && sameDay(end, chosenDay)) return;
    const next = suggestEnd(process, windows, new Date(), chosenDay);
    setEnd(next);
    setMsg('');
    const home = windows.length > 0 && homeConflicts(planBackward(process, next), windows).every(isRefreshStep);
    setMoved(refreshDays > 0 && (moved || !sameDay(next, end)) ? `Het brood verschuift naar ${fmtDayTime(next, now)}. Zo is er tijd om eerst ${refreshDays} dagen op te frissen${home ? ', en ben je thuis voor het bakken zelf' : ''}.` : '');
  }, [refreshDays]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!recipe) {
    return (
      <Card>
        <Txt>Voeg eerst een recept toe.</Txt>
        <Gap />
        <Button label="Recept toevoegen" onPress={() => router.push('/recept/nieuw')} />
      </Card>
    );
  }
  const start = steps[0] ? new Date(steps[0].startAt) : end;
  const tooEarly = start.getTime() < now.getTime() - 5 * 60_000;
  const conflicts = homeConflicts(steps, windows);
  const nights = nightMisses(steps);
  const q = recipeRatios(recipe);

  return (
    <>
      {extras.length > 0 && firstStarter ? (
        <>
          <Txt v="label">Met welke starter bak je?</Txt>
          <Row style={p.wrap}>
            {[firstStarter, ...extras].map((x) => (
              <Chip key={x.id} label={x.name} on={x.id === starter?.id} onPress={() => { setStarterId(x.id === firstStarter.id ? undefined : x.id); setRefreshDays(0); }} />
            ))}
          </Row>
        </>
      ) : null}
      <Txt v="label">Welk recept volg je?</Txt>
      <RecipeChoice choices={choices.map((c) => (c.recipe.id === recipe.id ? { ...c, steps } : c))} selected={recipe.id} onChoose={chooseRecipe} now={now} />
      <Txt v="note" style={p.mb}>Hydratatie van {recipe.name || 'dit recept'}: {formatPct(q.hydration)}</Txt>
      {stepsToCheck(recipe) > 0 ? (
        <Card tone="blush">
          <Txt v="folio">Nog nakijken</Txt>
          <Txt style={p.mt}>{stepsToCheck(recipe)} {stepsToCheck(recipe) === 1 ? 'stap' : 'stappen'} van dit recept {stepsToCheck(recipe) === 1 ? 'komt' : 'komen'} uit een tekst en {stepsToCheck(recipe) === 1 ? 'is' : 'zijn'} nog niet nagekeken. Het schema en de wekkers kunnen dan afwijken.</Txt>
          <Gap />
          <Row><Button small v="green" label="Recept nakijken" onPress={() => router.push(`/recept/${recipe.id}?bewerk=1`)} /></Row>
        </Card>
      ) : null}
      {refTemp !== undefined && kitchen !== undefined ? (
        <>
          <Txt v="label">{isNight(recipe) ? "Temperatuur waar het deeg 's nachts staat" : 'Temperatuur in je keuken'}</Txt>
          <Row style={p.wrap}>
            <Button small v="outline" label="-1" onPress={() => setTemps({ ...temps, [isNight(recipe) ? 'night' : 'day']: kitchen - 1 })} />
            <Txt v="title" style={p.tempNum}>{kitchen} graden</Txt>
            <Button small v="outline" label="+1" onPress={() => setTemps({ ...temps, [isNight(recipe) ? 'night' : 'day']: kitchen + 1 })} />
          </Row>
          <Txt v="note" style={p.mb}>
            {adjusted && adjusted.changes.length > 0
              ? `Je recept rekent met ${refTemp} graden. Bij ${kitchen} graden duurt ${adjusted.changes.map((c) => `"${c.name.toLowerCase()}" ${fmtDuration(c.to)} in plaats van ${fmtDuration(c.from)}`).join(' en ')}. Grove schatting: kijk naar het deeg.`
              : `Je recept rekent met ${refTemp} graden. Bij ${kitchen} graden verandert er niets.`}
            {adjusted?.nightTooShort ? " In zo'n koude keuken is een nachtje misschien te kort. Kijk 's ochtends naar het deeg en laat het gerust langer staan." : ''}
          </Txt>
        </>
      ) : (
        <Txt v="note" style={p.mb}>Wil je dat de rijstijd meegaat met de temperatuur in je keuken? Vul bij het recept in bij hoeveel graden de tijden gelden.</Txt>
      )}
      {inFridge && starter ? (
        <Card>
          <Txt v="folio">{starter.name} staat in de koelkast</Txt>
          <Txt style={p.mt}>Hoe maak je hem klaar voor deze bak?</Txt>
          <Gap />
          <Row style={p.wrap}>
            <Chip label="Op de bakdag uithalen" on={refreshDays === 0} onPress={() => setRefreshDays(0)} />
            <Chip label="2 dagen opfrissen" on={refreshDays === 2} onPress={() => setRefreshDays(2)} />
            <Chip label="3 dagen opfrissen" on={refreshDays === 3} onPress={() => setRefreshDays(3)} />
          </Row>
          <Txt v="note">
            {refreshDays > 0
              ? `Elke ochtend voor het kneden: uit de koelkast, na 2 uur voeden ${REFRESH_RATIO} met lauw water (ongeveer 36 graden), en als hij na ongeveer 2 uur verdubbeld is, terug in de koelkast. ${feedsCold(recipe.process) ? 'Na het mengen gaat de rest terug in de koelkast.' : 'Op de knedag bewaar je een theelepel voor volgende week.'} Elke stap krijgt een wekker. Vink je hem af in het bakplan, dan noteert Crumbly de voeding en de koelkast zelf.`
              : feedsCold(recipe.process)
                ? "'s Morgens haal je hem uit de koelkast en voed je hem meteen. Hij staat dan tot 's avonds op kamertemperatuur. Na het mengen gaat de rest terug in de koelkast."
              : 'Op de bakdag haal je hem 2 uur voor het kneden uit de koelkast. Staat hij al lang in de koelkast, of verdubbelt hij traag, kies dan opfrissen.'}
          </Txt>
        </Card>
      ) : null}
      <Txt v="label">Brood klaar op</Txt>
      {moved ? <Txt style={p.mb}>{moved}</Txt> : null}
      <DayChips value={end} onChange={pickEnd} start={now} days={28} />
      <Txt v="note">Veeg opzij voor meer dagen.</Txt>
      <TimeStepper value={end} onChange={pickEnd} step={15} />

      <Card tone={tooEarly || conflicts.length > 0 || nights.length > 0 ? 'blush' : 'card'}>
        <Txt v="folio">Dan begin je</Txt>
        <Txt v="h2">{fmtDayTime(start, now)}</Txt>
        <Txt v="note">met: {steps[0] ? (starter && steps[0].name.startsWith(starter.name) ? steps[0].name : steps[0].name.toLowerCase()) : ''}</Txt>
        {tooEarly ? <Txt style={p.mt}>Dat is al voorbij. Kies een later uur.</Txt> : null}
        {!tooEarly && nights.length > 0 ? <Txt style={p.mt}>Het nachtje valt niet 's nachts: het deeg zou rijzen van {fmtDayTime(new Date(nights[0].startAt), now)}, {fmtDuration(nights[0].minutes)} lang.</Txt> : null}
        {!tooEarly && (windows.length > 0 || nights.length > 0) ? (
          conflicts.length === 0 && nights.length === 0 ? (
            <Txt style={p.mt}>Al het handwerk valt op een moment dat je thuis bent.</Txt>
          ) : (
            <>
              {conflicts.length > 0 ? <Txt style={p.mt}>Niet thuis bij: {conflicts.slice(0, 4).map((c) => `${starter && c.name.startsWith(starter.name) ? c.name : c.name.toLowerCase()} (${fmtDayTime(new Date(c.startAt), now)})`).join(', ')}{conflicts.length > 4 ? ' ...' : ''}.</Txt> : null}
              <Gap />
              <Button small v="green" label="Zoek een moment dat past" onPress={() => {
                const fit = findFittingEnd(process, end, windows, now);
                if (fit) { pickEnd(fit); setMsg(`Gevonden: klaar ${fmtDayTime(fit, now)}.`); }
                else setMsg('Niets gevonden binnen een week. Pas je thuis-momenten of de tijden van het recept aan.');
              }} />
            </>
          )
        ) : null}
        {msg ? <Txt v="note" style={p.mt}>{msg}</Txt> : null}
      </Card>

      {starter ? <StarterOnBakeDay starter={starter} feeds={starterFeeds} doughAt={new Date(steps.find((x) => !x.starterAction)?.startAt ?? end)} now={now} refreshDays={inFridge ? refreshDays : 0} cold={feedsCold(recipe.process)} /> : null}

      <Card style={p.list}>
        {steps.filter((s) => s.kind === 'hand').map((s) => (
          <View key={s.id} style={p.previewRow}>
            <Txt v="bold" style={p.previewTime}>{fmtTime(new Date(s.startAt))}</Txt>
            <Txt style={p.flex}>{s.name}</Txt>
            <Txt v="note">{fmtDay(new Date(s.startAt), now)}</Txt>
          </View>
        ))}
      </Card>
      <Button label="Plan deze bak" disabled={tooEarly} onPress={() => { if (kitchen !== undefined && !isNight(recipe)) updateSettings({ kitchenTempC: kitchen }); if (planBake(recipe.id, end, kitchen, inFridge ? refreshDays : 0, isExtra ? starter?.id : undefined)) onDone(); }} />
      <Button v="ghost" label="Werkwijze en tijden aanpassen" onPress={() => router.push(`/recept/${recipe.id}?bewerk=1`)} />
    </>
  );
}

export default function Plan() {
  const router = useRouter();
  const { recept } = useLocalSearchParams<{ recept?: string }>();
  const now = useNow(1000);
  const bakes = plannedBakes(useCrumbly((s) => s.bakes));
  const [selected, setSelected] = useState<string | null>(null);
  const [planning, setPlanning] = useState<boolean>(!!recept);
  useEffect(() => { if (recept) setPlanning(true); }, [recept]);

  const bake = bakes.find((b) => b.id === selected) ?? bakes[0];
  const showPlanner = planning || !bake;

  return (
    <Screen folio="Bak plannen" title={showPlanner ? 'Nieuwe bak' : bake?.recipeName ?? ''}>
      {bakes.length > 0 ? (
        <Row style={p.wrap}>
          {bakes.map((b) => (
            <Chip key={b.id} label={`${b.recipeName}, ${fmtDay(new Date(b.endAt), now)}`} on={!showPlanner && b.id === bake?.id} onPress={() => { setSelected(b.id); setPlanning(false); }} />
          ))}
          <Chip label="Nieuwe bak" on={showPlanner} onPress={() => setPlanning(true)} />
        </Row>
      ) : null}
      {showPlanner ? <Planner initialRecipe={recept} onDone={() => { setPlanning(false); setSelected(null); if (recept) router.replace('/plan'); }} /> : bake ? <ActiveBake bake={bake} now={now} /> : null}
    </Screen>
  );
}

const p = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { flexWrap: 'wrap', gap: 0 },
  parts: { paddingLeft: space(4), paddingRight: space(1), paddingBottom: space(1), borderBottomWidth: 1, borderBottomColor: colors.line },
  mb: { marginBottom: space(1) },
  nightWarn: { color: colors.bor, marginBottom: space(1) },
  mt: { marginTop: space(1) },
  count: { fontSize: 48, lineHeight: 56, marginVertical: space(1) },
  tempNum: { flex: 1, textAlign: 'center', fontSize: 28 },
  onPunch: { color: colors.bg },
  onPunchMuted: { color: colors.blush },
  lightBtn: { borderColor: colors.bg },
  list: { paddingVertical: 4 },
  step: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.line, minHeight: 60 },
  stepNow: { backgroundColor: colors.blush, marginHorizontal: -space(1), paddingHorizontal: space(1), borderRadius: 12 },
  stepMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space(1), minHeight: 60, paddingVertical: 6 },
  check: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.grn },
  checkOn: { backgroundColor: colors.grn },
  time: { width: 56 },
  timeText: { color: colors.ter },
  doneText: { textDecorationLine: 'line-through', color: colors.mut },
  waitText: { color: colors.mut },
  endRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: space(1), minHeight: 40, borderBottomWidth: 1, borderBottomColor: colors.line },
  previewTime: { width: 52, color: colors.ter },
});
