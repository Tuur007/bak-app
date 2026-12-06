// Kleine tekeningen in de huisstijl (kalkwit, terracotta, donkergroen, blush): iconen voor de onderbalk en een tekening
// voor lege schermen. Allemaal gewone vormen, geen verlopen, geen emoji.
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';
import { colors } from './theme';

export type TabIconName = 'index' | 'jean' | 'recepten' | 'plan' | 'broden';

/** Onderbalk-icoon, 24 x 24, lijntekening in de kleur van het tabblad. */
export function TabIcon({ name, color }: { name: TabIconName; color: string }) {
  const p = { stroke: color, strokeWidth: 1.8, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {name === 'index' ? <><Path d="M3 18 A9 9 0 0 1 21 18" {...p} /><Line x1="2" y1="18" x2="22" y2="18" {...p} /><Line x1="12" y1="4" x2="12" y2="6" {...p} /></> : null}
      {name === 'jean' ? <><Rect x="6" y="8" width="12" height="12" rx="3" {...p} /><Path d="M8 8 V6 H16 V8" {...p} /><Path d="M6 14 C9 12 12 16 18 14" {...p} /></> : null}
      {name === 'recepten' ? <><Path d="M5 4 H17 A2 2 0 0 1 19 6 V20 H7 A2 2 0 0 1 5 18 Z" {...p} /><Line x1="9" y1="9" x2="15" y2="9" {...p} /><Line x1="9" y1="13" x2="15" y2="13" {...p} /></> : null}
      {name === 'plan' ? <><Rect x="4" y="5" width="16" height="15" rx="2" {...p} /><Line x1="4" y1="10" x2="20" y2="10" {...p} /><Line x1="9" y1="3" x2="9" y2="7" {...p} /><Line x1="15" y1="3" x2="15" y2="7" {...p} /></> : null}
      {name === 'broden' ? <><Path d="M3 14 C3 8 8 6 12 6 C16 6 21 8 21 14 C21 17 19 19 17 19 H7 C5 19 3 17 3 14 Z" {...p} /><Path d="M9 10 L11 13" {...p} /><Path d="M13 9 L15 12" {...p} /></> : null}
    </Svg>
  );
}

/** Tarwe-aar met een boog erachter, voor lege schermen. */
export function WheatArch({ size = 96 }: { size?: number }) {
  const g = colors.grn;
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M8 88 A40 40 0 0 1 88 88 Z" fill={colors.blush} />
      <Line x1="48" y1="86" x2="48" y2="28" stroke={g} strokeWidth="3" strokeLinecap="round" />
      {[0, 1, 2, 3].map((i) => (
        <Ellipse key={`l${i}`} cx="40" cy={34 + i * 12} rx="8" ry="4.5" transform={`rotate(-35 40 ${34 + i * 12})`} fill={g} />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <Ellipse key={`r${i}`} cx="56" cy={34 + i * 12} rx="8" ry="4.5" transform={`rotate(35 56 ${34 + i * 12})`} fill={g} />
      ))}
      <Ellipse cx="48" cy="24" rx="4.5" ry="8" fill={colors.ter} />
      <Circle cx="16" cy="30" r="3" fill={colors.card} />
      <Circle cx="82" cy="40" r="2.5" fill={colors.card} />
    </Svg>
  );
}

/** Een brood, voor een recept of brood zonder foto. */
export function LoafMark({ size = 44 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect width="48" height="48" rx="12" fill={colors.blush} />
      <Path d="M8 28 C8 18 16 14 24 14 C32 14 40 18 40 28 C40 33 36 35 33 35 H15 C12 35 8 33 8 28 Z" fill={colors.card} stroke={colors.ter} strokeWidth="2" />
      <Path d="M17 21 L21 27" stroke={colors.ter} strokeWidth="2" strokeLinecap="round" />
      <Path d="M25 20 L29 26" stroke={colors.ter} strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
}
