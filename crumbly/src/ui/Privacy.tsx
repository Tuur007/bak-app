// De privacyverklaring als uitklapbare kaart: in de instellingen en op het aanmeldscherm (daar staat geen routerscherm).
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { deletionRequestHref, PRIVACY_INTRO, PRIVACY_SECTIONS, PRIVACY_UPDATED } from '../domain/privacy';
import { useSessionEmail } from '../services/auth';
import { Button, Card, Gap, Txt } from './kit';
import { space } from './theme';

export function Privacy({ withDelete = true }: { withDelete?: boolean }) {
  const [open, setOpen] = useState(false);
  const email = useSessionEmail();
  return (
    <Card>
      <Txt v="folio">Privacy</Txt>
      <Txt v="note" style={st.mt}>Wat bewaart Crumbly, waar, en wie kan het zien?</Txt>
      <Gap />
      <Button small v="outline" label={open ? 'Verberg de privacyverklaring' : 'Lees de privacyverklaring'} onPress={() => setOpen(!open)} />
      {open ? (
        <View>
          <Txt style={st.mt}>{PRIVACY_INTRO}</Txt>
          {PRIVACY_SECTIONS.map((s) => (
            <View key={s.title} style={st.section}>
              <Txt v="bold" header>{s.title}</Txt>
              {s.items.map((i) => <Txt key={i} style={st.item}>{i}</Txt>)}
            </View>
          ))}
          <Txt v="note" style={st.mt}>Laatst bijgewerkt op {PRIVACY_UPDATED}.</Txt>
          {withDelete ? <Button small v="outline" label="Vraag om mijn gegevens te wissen (mail)" onPress={() => { void Linking.openURL(deletionRequestHref(typeof email === 'string' ? email : null)); }} /> : null}
        </View>
      ) : null}
    </Card>
  );
}

const st = StyleSheet.create({
  mt: { marginTop: space(1) },
  section: { marginTop: space(2) },
  item: { marginTop: 4 },
});
