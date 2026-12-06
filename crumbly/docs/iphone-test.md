# Wat nog op een echte iPhone getest moet worden

Het stappenplan om dit met twee personen te doen staat in `praktijktest-twee-iphones.md`; dit is de korte afvinklijst.

Alles hieronder is in de code en met nagebootste omgevingen getest, **niet** op een echt toestel. Een wekker die niet
afgaat is het ergste wat een bakplanner kan doen, dus loop dit eenmaal door op haar iPhone (iOS 16.4 of nieuwer), met
Crumbly vanaf het beginscherm geopend. Zet na elke proef een vinkje.

## Voorbereiding
- [ ] Crumbly staat op het beginscherm (Deel, Zet op beginscherm) en je bent aangemeld.
- [ ] Instellingen, **Meldingen aanzetten**, toestemming gegeven.
- [ ] Instellingen, **Stuur mij een testmelding**: binnen een minuut komt er een melding.

## Meldingen
- [ ] **Vergrendeld scherm**: plan een bak met een stap over 5 minuten (handwerk, met bel). Vergrendel de iPhone. De melding komt op het vergrendelde scherm.
- [ ] **App volledig afgesloten** (omhoog vegen in de appkiezer): de melding komt toch.
- [ ] **Energiebesparing aan**: de melding komt, eventueel een paar minuten later. Noteer de vertraging.
- [ ] **Concentratie of Niet storen aan**: noteer of de melding komt of wordt tegengehouden (dat is een iOS-instelling, geen fout van Crumbly).
- [ ] **Geen internet op het uur zelf** (vliegtuigstand), daarna internet terug: de melding komt zodra het toestel weer verbinding heeft, of niet meer als hij meer dan 30 minuten te laat is. Het bakplan toont de uren altijd.
- [ ] **Meerdere meldingen kort na elkaar** (twee stappen met 2 minuten ertussen): beide komen, in de goede volgorde.
- [ ] **Melding aantikken** opent het bakplan (`/plan`), ook als de app dicht was.
- [ ] **Gemiste melding**: negeer een melding en open de app 10 minuten later. Het bakplan toont de stap als "nu" of voorbij, en niets staat dubbel.

## Na de wijziging "wekkers betrouwbaar" (zie `databank-status.md`)
- [ ] Zet meldingen uit en weer aan: er komt een nieuw abonnement, de testmelding werkt weer.
- [ ] Verwijder Crumbly van het beginscherm en zet het terug: aanmelden, meldingen aanzetten, testmelding.
- [ ] Controleer na een proef in Supabase: `select id, attempts, confirmed_at, last_error from public.bak_reminders order by due_at desc limit 10;`. Een gelukte wekker heeft `confirmed_at` en geen `last_error`; een mislukte toont waarom.

## Starter en voeden
- [ ] Voeden met de knop: de voeding staat meteen in het logboek, met "Ongedaan maken".
- [ ] Een voeding op de iPhone verschijnt op de iPad (en omgekeerd) binnen twee minuten.
- [ ] Offline voeden (vliegtuigstand), daarna online: de voeding komt in de cloud en staat niet dubbel.
- [ ] De VPN aan: de app zegt in gewone taal dat er geen verbinding is.

## Verhouding bij het voeden (december 2026)
- [ ] Vandaag: "Met een andere verhouding voeden", kies 1:2:2: de voeding staat in het logboek met 1:2:2 en de standaard blijft 1:5:5.
- [ ] Logboek, een voeding aanpassen: de verhouding kan achteraf nog veranderd worden.
- [ ] Een eigen verhouding typen (bv. 1:3:3) en het veld verlaten: ze wordt bewaard; "1:" geeft een foutmelding en verandert niets.
- [ ] Een bakplan met "Starter voeden" (5 uur): vink die stap 3 uur te vroeg af. "Mengen" begint niet meteen, maar pas na de rest van de 5 uur.
- [ ] Een bak waarvan het einde voorbij is: Vandaag toont "Je bak is voorbij" met een knop naar Broden.
- [ ] Na een nieuwe versie van de app opent ze zonder oude bestanden mee te slepen (herlaad twee keer, de app blijft werken ook offline).
- [ ] Instellingen, Privacy: de verklaring opent en de mailknop opent de mailapp.

## Meerdere starters (december 2026, pas testen nadat de migratie is toegepast)
- [ ] Starter, "Een nieuwe starter maken": geef een naam en tik "Voeg de nieuwe starter toe": het scherm van de nieuwe starter opent.
- [ ] Vandaag toont beide starters; "Gevoed" bij de nieuwe noteert enkel bij hem een voeding (de eerste starter blijft zoals hij was).
- [ ] Op de iPad (zelfde account) verschijnt de nieuwe starter na de sync, met zijn voedingen; verwijderen op één toestel haalt hem ook op het andere weg.
- [ ] Zet de nieuwe starter in de koelkast en dan terug: het logboek van die starter noteert het, dat van de eerste niet.
- [ ] De herinnering "Tijd om <naam> te voeden" komt voor de nieuwe starter, met een tik opent ze zijn scherm.
- [ ] Een gekoppelde ander ziet enkel je eerste starter (de extra's zijn niet zichtbaar voor hen).

## Brood zonder bakplan
- [ ] Broden, "Een brood noteren zonder bakplan": kies een recept, noteer korst en kruim: het brood staat tussen de broden en Vandaag toont geen "Je bak is voorbij".

## Recept uit het boek
- [ ] "Tekst scannen" (cameraicoon in het tekstvak) op een bladzijde uit haar boek: de ingrediënten en tijden kloppen, of de afwijkingen staan bij "Nakijken".
- [ ] Een stap zonder tijd krijgt een wachttijd van 1 uur en de markering "Nakijken"; na het invullen van de echte tijd verdwijnt de markering.
- [ ] Een Engels recept plakken ("Ingredients", "Instructions", "Bulk ferment 4 hours"): de ingrediënten en tijden kloppen, of de afwijkingen staan bij "Nakijken".

## Noteer
Per proef: toestel, iOS-versie, wat er gebeurde en hoe laat. Een melding die niet kwam: kijk eerst of de wekker in
`bak_reminders` stond en wat `last_error` zegt, dan pas aan de iPhone.

## Toegevoegd 6 december 2026
- [ ] De uurkiezer (tik op het uur bij een voeding of bakplan): opent de iPhone het draaiwiel en wordt het uur goed bewaard?
- [ ] Twee starters: knop "is gevoed" per starter op Vandaag, en de tag "Van jou" / "Van het gezin".
- [ ] Een recept in cups plakken ("1 1/2 cups water", "450°F"): kloppen de grammen en graden?
- [ ] 320 px (iPhone SE): niets valt buiten het scherm; VoiceOver leest de knoppen "Jean is gevoed" goed voor.
