import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { needsPanBread, panBreadRecipe } from '../../src/domain/catalog';
import { choiceSentence } from '../../src/domain/recipeChoice';
import { formatPct, recipeRatios } from '../../src/domain/ratios';
import { liveRecipes, useCrumbly } from '../../src/store/store';
import { Button, Card, Row, Screen, Txt } from '../../src/ui/kit';
import { LoafMark, WheatArch } from '../../src/ui/Illustrations';
import { colors, space } from '../../src/ui/theme';

export default function Recepten() {
  const router = useRouter();
  const recipes = liveRecipes(useCrumbly((s) => s.recipes));
  const saveRecipe = useCrumbly((s) => s.saveRecipe);
  const [added, setAdded] = useState<string | null>(null);
  const extra = needsPanBread(recipes) ? panBreadRecipe() : null;
  const hasStarterRecipes = recipes.some((r) => r.kind === 'starter');
  return (
    <Screen folio="Mijn recepten" title="Recepten" sub="Je eigen recepten, op de gram. De verhoudingen rekenen vanzelf mee.">
      {(['brood', 'starter'] as const).map((kind) => {
        const list = recipes.filter((r) => (r.kind === 'starter' ? 'starter' : 'brood') === kind);
        if (list.length === 0) return null;
        return (
          <View key={kind}>
            {hasStarterRecipes ? <Txt v="label">{kind === 'starter' ? 'Voor een starter' : 'Voor een brood'}</Txt> : null}
            {list.map((r) => {
        const q = recipeRatios(r);
        return (
          <Pressable key={r.id} onPress={() => router.push(`/recept/${r.id}`)} accessibilityRole="button">
            <Card>
              {r.isExample ? <View style={s.tag}><Txt v="folio" style={s.tagText}>Voorbeeld, pas aan</Txt></View> : null}
              <Row>
                <LoafMark />
                <View style={s.flex}>
                  <Txt v="h2">{r.name || 'Naamloos recept'}</Txt>
                  {r.source ? <Txt v="note">{r.source}</Txt> : null}
                </View>
              </Row>
              <Txt style={s.mt}>Hydratatie {formatPct(q.hydration)} · starter {formatPct(q.starterPct)} · zout {formatPct(q.saltPct)}</Txt>
              <Txt v="note">{Math.round(q.doughWeight)} g deeg</Txt>
            </Card>
          </Pressable>
        );
      })}
          </View>
        );
      })}
      {recipes.every((r) => r.isExample) ? (
        <View style={s.empty}>
          <WheatArch />
          <Txt v="bold" style={s.center}>Begin met een eigen recept</Txt>
          <Txt v="note" style={s.center}>Plak een link of de tekst, of neem een foto van een bladzijde. Crumbly zet het om in stappen en gram, en jij kijkt na.</Txt>
        </View>
      ) : null}
      <Button label="Recept toevoegen (link, tekst of foto)" onPress={() => router.push('/recept/plakken')} />
      <Button v="outline" label="Recept zelf invullen" onPress={() => router.push('/recept/nieuw')} />
      {extra ? (
        <Card>
          <Txt v="folio">Nog een recept om te volgen</Txt>
          <Txt v="h2">{extra.name}</Txt>
          <Txt style={s.mt}>{choiceSentence(extra.process)}</Txt>
          <Txt v="note" style={s.addNote}>500 g bloem, 375 g water, 60 g starter, 11 g zout. Je kunt alles aanpassen.</Txt>
          <Button small v="green" label="Voeg toe aan mijn recepten" onPress={() => { saveRecipe(extra); setAdded(extra.id); }} />
        </Card>
      ) : added && recipes.some((r) => r.id === added) ? (
        <Card tone="blush">
          <Txt v="bold">Toegevoegd aan je recepten.</Txt>
          <Txt style={s.addNote}>Bij "Plan een bak" kies je welk recept je volgt.</Txt>
          <Button small v="green" label="Plan dit brood" onPress={() => router.push(`/plan?recept=${added}`)} />
        </Card>
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  empty: { alignItems: 'center', gap: 4, paddingVertical: space(2) },
  center: { textAlign: 'center' },
  mt: { marginTop: space(1) },
  addNote: { marginTop: 4, marginBottom: space(1) },
  tag: { alignSelf: 'flex-start', backgroundColor: colors.blush, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 2, marginBottom: space(1) },
  tagText: { color: colors.ink },
});
