// Tegels voor overzicht: elke tegel toont een titel en één regel samenvatting; tikken opent het onderdeel eronder (één tegelijk).
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Txt } from './kit';
import { colors, radius, space } from './theme';

export interface TileItem { key: string; title: string; summary: string; node: ReactNode }

export function Tiles({ items, initial }: { items: TileItem[]; initial?: string }) {
  const [open, setOpen] = useState<string | null>(initial ?? null);
  const active = items.find((i) => i.key === open);
  return (
    <View>
      <View style={t.grid}>
        {items.map((i) => {
          const on = i.key === open;
          return (
            <Pressable key={i.key} onPress={() => setOpen(on ? null : i.key)} style={[t.tile, on && t.tileOn]} accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={`${i.title}. ${i.summary}`}>
              <Txt v="folio" style={on ? t.onText : undefined}>{i.title}</Txt>
              <Txt v="bold" style={[t.sum, on && t.onText]} numberOfLines={2}>{i.summary}</Txt>
            </Pressable>
          );
        })}
      </View>
      {active ? <View style={t.body}>{active.node}</View> : null}
    </View>
  );
}

const t = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space(1), marginBottom: space(1) },
  tile: { flexGrow: 1, flexBasis: '45%', minHeight: 84, borderRadius: radius.card, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, padding: space(2), justifyContent: 'space-between' },
  tileOn: { backgroundColor: colors.grn, borderColor: colors.grn },
  onText: { color: colors.bg },
  sum: { marginTop: 4 },
  body: { marginTop: space(1) },
});
