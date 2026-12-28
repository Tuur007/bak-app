// Een recept om te lezen: ingrediënten op de gram en de werkwijze met de volledige tekst. Aanpassen doe je pas na "Recept bewerken".
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { fillAmounts } from '../domain/catalog';
import { fmtDuration } from '../domain/dates';
import { formatPct, recipeRatios } from '../domain/ratios';
import { stepsToCheck } from '../domain/recipeDraft';
import { totalMinutes } from '../domain/schedule';
import type { ProcessStep, Recipe } from '../domain/types';
import { Button, Card, Gap, Row, Screen, str, Txt } from './kit';
import { hasStepText } from './StepParts';
import { colors, space } from './theme';

/** Hoelang een stap duurt, in gewone taal. */
function stepTime(x: ProcessStep): string {
  if (x.kind === 'wacht') return `${fmtDuration(x.minutes)} wachten`;
  const work = x.workMinutes ?? 5;
  const wait = x.minutes - work;
  return wait > 0 ? `${fmtDuration(work)} werk, dan ${fmtDuration(wait)} wachten` : `${fmtDuration(x.minutes)} werk`;
}

function Ingredient({ name, grams }: { name: string; grams: number }) {
  return (
    <View style={s.ingredient}>
      <Txt style={s.flex}>{name}</Txt>
      <Txt v="bold">{str(grams)} g</Txt>
    </View>
  );
}

export function RecipeView({ recipe: r, onEdit, onClose }: { recipe: Recipe; onEdit: () => void; onClose: () => void }) {
  const router = useRouter();
  const [showSource, setShowSource] = useState(false);
  const q = recipeRatios(r);
  const check = stepsToCheck(r);
  return (
    <Screen folio="Recept" title={r.name || 'Naamloos recept'} sub={r.source || undefined} right={<Button small v="ghost" label="Sluiten" onPress={onClose} />}>
      <Button small v="outline" label="Recept bewerken" onPress={onEdit} style={s.left} />
      <Gap />
      {r.isExample ? <Card tone="blush"><Txt>Dit is een voorbeeld. Met "Recept bewerken" maak je er je eigen recept van.</Txt></Card> : null}
      {check > 0 ? (
        <Card tone="blush">
          <Txt v="folio">Nog nakijken</Txt>
          <Txt style={s.mt}>{check} {check === 1 ? 'stap komt' : 'stappen komen'} uit een tekst en {check === 1 ? 'is' : 'zijn'} nog niet nagekeken. Klopt een tijd niet, tik dan op "Recept bewerken".</Txt>
        </Card>
      ) : null}
      <Card>
        <Txt v="folio">Ingrediënten</Txt>
        {r.flours.filter((f) => f.grams > 0).map((f) => <Ingredient key={f.id} name={f.name.trim() || 'Meel'} grams={f.grams} />)}
        {r.waterG > 0 ? <Ingredient name="Water" grams={r.waterG} /> : null}
        {r.starterG > 0 ? <Ingredient name="Starter" grams={r.starterG} /> : null}
        {r.saltG > 0 ? <Ingredient name="Zout" grams={r.saltG} /> : null}
        <Txt v="note" style={s.line}>{Math.round(q.doughWeight)} g deeg. Hydratatie {formatPct(q.hydration)}, starter {formatPct(q.starterPct)}, zout {formatPct(q.saltPct)}.</Txt>
      </Card>
      <Card>
        <Txt v="folio">Zo maak je het</Txt>
        <Txt v="note">{r.process.length} stappen, samen {fmtDuration(totalMinutes(r.process))}.{r.refTempC === undefined ? '' : ` De tijden gelden bij ${str(r.refTempC)} graden.`}</Txt>
        {fillAmounts(r.process, r).map((x, i) => (
          <View key={x.id} style={s.step}>
            <Txt v="bold">{i + 1}. {x.name}</Txt>
            <Txt v="note">{stepTime(x)}</Txt>
            {hasStepText(x) ? x.parts?.map((line, k) => <Txt key={`${k}-${line}`} style={s.mt}>{line}</Txt>) : null}
          </View>
        ))}
      </Card>
      {r.notes?.trim() ? <Card><Txt v="folio">Notities</Txt><Txt style={s.mt}>{r.notes}</Txt></Card> : null}
      {r.sourceText ? (
        <Card>
          <Pressable onPress={() => setShowSource(!showSource)} accessibilityRole="button" style={s.head}>
            <View style={s.flex}>
              <Txt v="folio">Volledige tekst van het recept</Txt>
              <Txt v="note">Zoals je hem plakte, niets weggelaten.</Txt>
            </View>
            <Txt v="bold" style={s.link}>{showSource ? 'Verbergen' : 'Lezen'}</Txt>
          </Pressable>
          {showSource ? <Txt style={s.mt}>{r.sourceText}</Txt> : null}
        </Card>
      ) : null}
      {r.kind === 'starter' ? null : <Row><Button style={s.flex} label="Plan deze bak" onPress={() => router.push(`/plan?recept=${r.id}`)} /></Row>}
    </Screen>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  left: { alignSelf: 'flex-start' },
  mt: { marginTop: 4 },
  ingredient: { flexDirection: 'row', gap: space(2), paddingVertical: space(1), borderBottomWidth: 1, borderBottomColor: colors.line },
  line: { marginTop: space(1) },
  step: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space(1), marginTop: space(1) },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  link: { color: colors.ter },
});
