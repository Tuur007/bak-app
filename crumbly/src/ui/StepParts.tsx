// De volledige tekst van een stap uit het recept: één handeling is gewone tekst, meerdere handelingen vink je elk apart af.
import { Pressable, StyleSheet, View } from 'react-native';
import type { PlannedStep } from '../domain/types';
import { useCrumbly } from '../store/store';
import { Txt } from './kit';
import { colors, space } from './theme';

/** Heeft de stap meer te lezen dan zijn naam? Dan tonen we de tekst. */
export function hasStepText(step: { name: string; parts?: string[] }): boolean {
  const parts = step.parts ?? [];
  if (parts.length === 0) return false;
  if (parts.length > 1) return true;
  const norm = (t: string): string => t.replace(/[.\s]+$/, '').trim().toLowerCase();
  return norm(parts[0]) !== norm(step.name);
}

export function StepParts({ bakeId, step, light }: { bakeId: string; step: PlannedStep; light?: boolean }) {
  const setPartDone = useCrumbly((s) => s.setPartDone);
  const parts = step.parts ?? [];
  if (!hasStepText(step)) return null;
  const color = light ? { color: colors.bg } : undefined;
  if (parts.length === 1) return <Txt style={[p.text, color]}>{parts[0]}</Txt>;
  const done = new Set(step.partsDone ?? []);
  return (
    <View style={p.list}>
      {parts.map((t, i) => {
        const on = done.has(i);
        return (
          <Pressable key={`${i}-${t}`} onPress={() => setPartDone(bakeId, step.id, i, !on)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={p.row}>
            <View style={[p.box, light && p.boxLight, on && (light ? p.boxOnLight : p.boxOn)]} />
            <Txt style={[p.flex, color, on && p.struck]}>{t}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const p = StyleSheet.create({
  text: { marginTop: space(1) },
  list: { marginTop: space(1) },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: space(1.5) },
  flex: { flex: 1 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: colors.grn },
  boxLight: { borderColor: colors.bg },
  boxOn: { backgroundColor: colors.grn },
  boxOnLight: { backgroundColor: colors.bg },
  struck: { textDecorationLine: 'line-through', opacity: 0.6 },
});
