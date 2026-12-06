import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { canPickPhoto, pickPhoto } from '../../src/services/photo';
import { fmtDay, fmtDayTime, fmtLongDate } from '../../src/domain/dates';
import { formatPct } from '../../src/domain/ratios';
import type { Bake, CrumbKind } from '../../src/domain/types';
import { useCrumbly } from '../../src/store/store';
import { Button, Card, Chip, Field, Row, Screen, Txt } from '../../src/ui/kit';
import { colors, space } from '../../src/ui/theme';
import { useNow } from '../../src/ui/widgets';
import { WheatArch } from '../../src/ui/Illustrations';

const CRUMBS: { v: CrumbKind; label: string }[] = [
  { v: 'dicht', label: 'Dicht' },
  { v: 'gelijkmatig', label: 'Gelijkmatig' },
  { v: 'open', label: 'Open' },
];
const CRUST = ['bleek', 'goudbruin', 'bruin', 'donker'];

function ResultForm({ bake }: { bake: Bake }) {
  const finishBake = useCrumbly((s) => s.finishBake);
  const [crust, setCrust] = useState(2);
  const [crumb, setCrumb] = useState<CrumbKind>('gelijkmatig');
  const [next, setNext] = useState('');
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  return (
    <Card>
      <Txt v="folio">Hoe is hij geworden?</Txt>
      <Txt v="h2">{bake.recipeName}</Txt>
      <Txt v="note">{fmtLongDate(new Date(bake.endAt))}</Txt>
      <Txt v="label" style={b.mt}>Korstkleur</Txt>
      <View style={b.crust}>
        {colors.crust.map((c, i) => (
          <Pressable key={c} onPress={() => setCrust(i)} style={[b.swatch, { backgroundColor: c }, crust === i && b.swatchOn]} accessibilityRole="radio" accessibilityState={{ selected: crust === i }} accessibilityLabel={CRUST[i]} />
        ))}
      </View>
      <Txt v="label">Kruim</Txt>
      <Row style={b.wrap}>
        {CRUMBS.map((c) => <Chip key={c.v} label={c.label} on={crumb === c.v} onPress={() => setCrumb(c.v)} style={b.crumbChip} />)}
      </Row>
      <Field label="Volgende keer" value={next} onChange={setNext} placeholder="bv. bulk 30 min langer" />
      {canPickPhoto() ? (
        <>
          {photo ? <Image source={{ uri: photo }} style={b.photo} accessibilityLabel="foto van het brood" /> : null}
          <Button small v="outline" label={photo ? 'Andere foto' : 'Foto van de kruim toevoegen'} onPress={async () => { const p = await pickPhoto(); if (p) setPhoto(p); }} style={b.photoBtn} />
        </>
      ) : null}
      <Button label="Bewaar" onPress={() => finishBake(bake.id, { crust, crumb, nextTime: next.trim(), photo })} />
    </Card>
  );
}

/** Een brood noteren zonder bakplan: gisteren of vandaag gebakken, met naam, korst, kruim en een zin voor de volgende keer. */
function LooseBread() {
  const addLooseBread = useCrumbly((s) => s.addLooseBread);
  const recipes = useCrumbly((s) => s.recipes);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [daysAgo, setDaysAgo] = useState(0);
  const [crust, setCrust] = useState(2);
  const [crumb, setCrumb] = useState<CrumbKind>('gelijkmatig');
  const [next, setNext] = useState('');
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [recipeId, setRecipeId] = useState<string | undefined>(undefined);
  const live = recipes.filter((r) => !r.deletedAt);
  const save = (): void => {
    const at = new Date(Date.now() - daysAgo * 86_400_000);
    addLooseBread(name, at, { crust, crumb, nextTime: next.trim(), photo }, recipeId);
    setOpen(false); setName(''); setNext(''); setPhoto(undefined); setDaysAgo(0); setCrust(2); setCrumb('gelijkmatig'); setRecipeId(undefined);
  };
  if (!open) return <Button v="outline" label="Een brood noteren zonder bakplan" onPress={() => setOpen(true)} style={b.photoBtn} />;
  return (
    <Card>
      <Txt v="folio">Een brood noteren</Txt>
      <Txt v="note" style={b.mt}>Voor een brood dat je bakte zonder plan in Crumbly.</Txt>
      <Txt v="label" style={b.mt}>Welk recept?</Txt>
      <Row style={b.wrap}>
        {live.map((r) => <Chip key={r.id} label={r.name} on={recipeId === r.id} onPress={() => { setRecipeId(recipeId === r.id ? undefined : r.id); if (name.trim() === '') setName(r.name); }} />)}
      </Row>
      <Field label="Naam van het brood" value={name} onChange={setName} placeholder="bv. Bâtard van zaterdag" />
      <Txt v="label">Wanneer gebakken?</Txt>
      <Row style={b.wrap}>
        {[{ d: 0, l: 'Vandaag' }, { d: 1, l: 'Gisteren' }, { d: 2, l: '2 dagen geleden' }, { d: 7, l: 'Een week geleden' }].map((o) => <Chip key={o.d} label={o.l} on={daysAgo === o.d} onPress={() => setDaysAgo(o.d)} />)}
      </Row>
      <Txt v="label" style={b.mt}>Korstkleur</Txt>
      <View style={b.crust}>
        {colors.crust.map((c, i) => (
          <Pressable key={c} onPress={() => setCrust(i)} style={[b.swatch, { backgroundColor: c }, crust === i && b.swatchOn]} accessibilityRole="radio" accessibilityState={{ selected: crust === i }} accessibilityLabel={CRUST[i]} />
        ))}
      </View>
      <Txt v="label">Kruim</Txt>
      <Row style={b.wrap}>
        {CRUMBS.map((c) => <Chip key={c.v} label={c.label} on={crumb === c.v} onPress={() => setCrumb(c.v)} style={b.crumbChip} />)}
      </Row>
      <Field label="Volgende keer" value={next} onChange={setNext} placeholder="bv. bulk 30 min langer" />
      {canPickPhoto() ? (
        <>
          {photo ? <Image source={{ uri: photo }} style={b.photo} accessibilityLabel="foto van het brood" /> : null}
          <Button small v="outline" label={photo ? 'Andere foto' : 'Foto van de kruim toevoegen'} onPress={async () => { const p = await pickPhoto(); if (p) setPhoto(p); }} style={b.photoBtn} />
        </>
      ) : null}
      <Row>
        <Button label="Bewaar het brood" onPress={save} disabled={name.trim() === '' && !recipeId} />
        <Button v="ghost" label="Annuleer" onPress={() => setOpen(false)} />
      </Row>
    </Card>
  );
}

export default function Broden() {
  const now = useNow(60_000);
  const bakes = useCrumbly((s) => s.bakes);
  const live = bakes.filter((x) => !x.deletedAt);
  const open = live.filter((x) => x.status === 'gepland' && (new Date(x.endAt).getTime() <= now.getTime() || x.steps.every((s) => s.doneAt)));
  const running = live.filter((x) => x.status === 'gepland' && !open.includes(x));
  const done = live.filter((x) => x.status === 'klaar').sort((a, c) => c.endAt.localeCompare(a.endAt));

  return (
    <Screen folio="Mijn broden" title="Broden" sub="Na het snijden: korstkleur, kruim en een zin voor de volgende keer.">
      {open.map((x) => <ResultForm key={x.id} bake={x} />)}
      {running.map((x) => (
        <Card key={x.id}>
          <Txt v="folio">Je bak loopt</Txt>
          <Txt v="h2">{x.recipeName}</Txt>
          <Txt v="note">Klaar {fmtDayTime(new Date(x.endAt), now)}. Zodra hij klaar is, noteer je hier hoe hij werd.</Txt>
        </Card>
      ))}
      <LooseBread />
      {done.length === 0 && open.length === 0 && running.length === 0 ? (
        <Card tone="blush">
          <View style={b.art}><WheatArch size={80} /></View>
          <Txt v="h2">Nog geen broden</Txt>
          <Txt style={b.mt}>Na je eerste bak hou je hier in drie tikken bij hoe hij werd, of noteer je hierboven een brood dat je zonder plan bakte. Wat je bij "volgende keer" schrijft, zie je terug op het startscherm.</Txt>
        </Card>
      ) : null}
      {done.map((x) => (
        <Card key={x.id}>
          <Row>
            <View style={[b.dot, { backgroundColor: colors.crust[x.result?.crust ?? 2] }]} />
            <View style={b.flex}>
              <Txt v="h2">{x.recipeName}</Txt>
              <Txt v="note">{fmtDay(new Date(x.endAt), now)}{x.hydration > 0 ? ` · hydratatie ${formatPct(x.hydration)}` : ''}{x.result ? ` · ${x.result.crumb} kruim` : ''}</Txt>
            </View>
          </Row>
          {x.result?.photo ? <Image source={{ uri: x.result.photo }} style={b.photo} accessibilityLabel={`foto van ${x.recipeName}`} /> : null}
          {x.result?.nextTime ? <Txt style={b.mt}>Volgende keer: {x.result.nextTime}</Txt> : null}
        </Card>
      ))}
      {done.length > 0 && done.length < 5 ? <Txt v="note">Vergelijkingen tussen broden verschijnen pas na 5 broden, als ze iets vertellen.</Txt> : null}
    </Screen>
  );
}

const b = StyleSheet.create({
  art: { alignItems: 'center', marginBottom: space(1) },
  flex: { flex: 1 },
  mt: { marginTop: space(1) },
  wrap: { flexWrap: 'nowrap', gap: 0 },
  crumbChip: { flex: 1, minWidth: 0 },
  crust: { flexDirection: 'row', gap: space(1), marginVertical: space(1) },
  swatch: { flex: 1, height: 44, borderRadius: 12, borderWidth: 2, borderColor: 'transparent' },
  swatchOn: { borderColor: colors.ink },
  dot: { width: 28, height: 28, borderRadius: 14 },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 12, marginTop: space(1), backgroundColor: colors.blush },
  photoBtn: { marginVertical: space(1), alignSelf: 'flex-start' },
});
