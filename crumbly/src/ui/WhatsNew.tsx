// Eén venster na een vernieuwing. Per toestel onthouden in AsyncStorage; een nieuwe installatie (nog niet gestart) ziet niets
// en slaat de nieuwste meteen op.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { latestNoteId, unseenNotes, type Note } from '../domain/whatsNew';
import { Button, Txt } from './kit';
import { colors, radius, space } from './theme';
import { WheatArch } from './Illustrations';

const KEY = 'crumbly.whatsNewSeen';

export function WhatsNew({ started }: { started: boolean }) {
  const [notes, setNotes] = useState<Note[]>([]);
  useEffect(() => {
    if (!started) return;
    let live = true;
    void (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw === null) {
          // Eerste keer dat dit toestel het weet: een bestaande gebruiker ziet de nieuwste, een nieuwe installatie niet (die is nog niet gestart).
          if (live) setNotes(unseenNotes(0));
          return;
        }
        if (live) setNotes(unseenNotes(Number(raw)));
      } catch { /* geen opslag: geen venster */ }
    })();
    return () => { live = false; };
  }, [started]);
  if (notes.length === 0) return null;
  const close = (): void => { setNotes([]); void AsyncStorage.setItem(KEY, String(latestNoteId())).catch(() => undefined); };
  return (
    <Modal transparent animationType="fade" onRequestClose={close}>
      <View style={w.back}>
        <View style={w.sheet} accessibilityViewIsModal>
          <ScrollView>
            <View style={w.art}><WheatArch size={72} /></View>
            {notes.map((n) => (
              <View key={n.id}>
                <Txt v="h2">{n.title}</Txt>
                {n.items.map((it) => <Txt key={it} style={w.item}>{`• ${it}`}</Txt>)}
              </View>
            ))}
          </ScrollView>
          <Button label="Begrepen" onPress={close} />
        </View>
      </View>
    </Modal>
  );
}

const w = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(42,37,34,0.45)', justifyContent: 'center', padding: space(2) },
  sheet: { backgroundColor: colors.bg, borderRadius: radius.card, padding: space(3), maxHeight: '88%', gap: space(2) },
  art: { alignItems: 'center', marginBottom: space(1) },
  item: { marginTop: space(1) },
});
