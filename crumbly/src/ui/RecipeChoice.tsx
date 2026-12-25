// Welk recept volg je? Eén kaart per recept met genoeg om te kiezen: wat het anders maakt, wanneer je begint en hoeveel werk het is.
import { Pressable, StyleSheet, View } from 'react-native';
import { fmtDayTime, fmtDuration } from '../domain/dates';
import { choiceSentence, handsOnCount } from '../domain/recipeChoice';
import { endOf, totalMinutes } from '../domain/schedule';
import type { PlannedStep, Recipe } from '../domain/types';
import { Txt } from './kit';
import { colors, space } from './theme';

export function RecipeChoice({ choices, selected, onChoose, now }: { choices: { recipe: Recipe; steps: PlannedStep[] }[]; selected: string; onChoose: (id: string) => void; now: Date }) {
  return (
    <View role="radiogroup" accessibilityLabel="Welk recept volg je?">
      {choices.map(({ recipe, steps }) => {
        const on = recipe.id === selected;
        const name = recipe.name || 'Naamloos recept';
        const sentence = choiceSentence(recipe.process);
        const when = steps[0] ? `Begin ${fmtDayTime(new Date(steps[0].startAt), now)}, brood klaar ${fmtDayTime(endOf(steps), now)}` : 'Nog geen stappen';
        const work = `${fmtDuration(totalMinutes(steps))} in totaal, ${handsOnCount(steps)} keer aan de slag`;
        return (
          <Pressable key={recipe.id} onPress={() => onChoose(recipe.id)} role="radio" aria-checked={on} accessibilityLabel={`${name}. ${sentence} ${when}. ${work}.`} style={[s.card, on && s.on]}>
            <View style={[s.dot, on && s.dotOn]} />
            <View style={s.flex}>
              <Txt v="h3">{name}</Txt>
              <Txt>{sentence}</Txt>
              <Txt v="bold" style={s.when}>{when}</Txt>
              <Txt v="note">{work}</Txt>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  card: { flexDirection: 'row', gap: space(1.5), backgroundColor: colors.card, borderRadius: 20, borderWidth: 2, borderColor: colors.line, padding: space(2), marginBottom: space(1) },
  on: { borderColor: colors.grn },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.grn, marginTop: 2 },
  dotOn: { borderWidth: 7 },
  when: { marginTop: 4 },
});
