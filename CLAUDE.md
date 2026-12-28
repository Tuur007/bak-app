# Crumbly (bak-app) — Claude Code context

Zuurdesem-app voor de zus van Tuur: starter (Jean), recepten op de gram, bakplan met uren
en wekkers, "ik ben weg", en een logboek van de broden. Eén gebruiker. Webapp op het
beginscherm van haar iPhone (iOS 26). Onderzoek en ontwerp: `rapport/`, `mockups/`, `voor-zus/`.
De app zelf staat in `crumbly/`.

## Werkafspraak (zoals de Recepten- en Tuin-app)
- Elke wijziging via een PR. Geef Tuur de testlink van Vercel (branch-link), pas als de
  deployment `READY` is.
- **Mergen enkel na een uitdrukkelijk "merge" van Tuur.**
- **Databankwijzigingen** (gedeeld project `lvxvmubvvlujjmhdqzrk`, ook Recepten, Tuin en
  Op reis) staan meteen live: eerst testen in een teruggedraaide transactie
  (`crumbly/supabase/tests/`), pas toepassen na Tuurs ok. Raak geen tabellen van de andere
  apps aan. Een account (rij in `auth.users`) wordt vanuit deze app nooit gewist.

## Stack
Expo 54 + expo-router 6, React 19.1, RN 0.81.5 (enkel web gebruikt), TS strict,
Zustand 5 + Immer + persist (AsyncStorage = localStorage op web), Supabase.
`babel.config.js` zet `unstable_transformImportMeta` aan: zustand 5 gebruikt `import.meta`.
Lettertypes: Young Serif (titels) en Figtree; importeer per gewicht (`@expo-google-fonts/figtree/700Bold`),
anders komen alle gewichten in de bundel.

## Huisstijl: look A "Scandi terracotta" (`crumbly/src/ui/theme.ts`)
Kalkwit #F6F0E6, kaart #FCF9F4, inkt #2A2522, terracotta #B04E33 (actie), donkergroen
#2F4A3E (structuur), bordeaux #6B2737 (punch: nu, let op, wekker aan), blush #EBD2C4.
Terracotta nooit als kleine tekst op blush (3,7:1). Boog als speelse vorm.
Regels: geen emoji, geen Engels in de app, 8px-raster, tikdoel minstens 44 px, geen
gradients of harde schaduwen. Icoon: tarwe-aar met boog (`crumbly/public/icons/icon.svg`).

## Architectuur
- `src/domain/`: pure logica, getest (`npm test`): ratio's (alles op totaal meel, water uit
  de starter telt mee), starter (klaar-schatting), schema (terugrekenen, schuiven, thuis-momenten,
  weg), wekkers.
- `src/store/store.ts`: lokaal de bron van waarheid (werkt offline). Wijzigingen in `dirty`.
  Startgegevens (Jean, voorbeeldrecept, instellingen) hebben vaste id's en tijd 1970
  (`src/domain/defaults.ts`), zodat echte gegevens uit de cloud altijd winnen op een nieuw toestel.
  Samenvoegen is puur: `src/store/merge.ts` (getest). Let op: de instellingen hebben geen `id` in hun gegevens;
  ze worden enkel op `updatedAt` vergeleken (vroeger vielen ze weg, waardoor het welkomscherm telkens terugkwam).
  `ownerId`: de gegevens op het toestel horen bij één account; meldt een ander account zich aan, dan begint de
  app opnieuw met de startgegevens (`claimForAccount`, in `sync.ts`). Het welkomscherm schrijft enkel wat je
  echt aanpaste en verdwijnt zodra `onboarded` uit de cloud binnenkomt.
  Selecteer in componenten de ruwe lijst (`s.bakes`) en filter daarna: een selector die
  telkens een nieuwe lijst geeft, laat zustand eindeloos hertekenen.
- `src/services/sync.ts`: upsert naar `bak_items` (sleutel user_id+id), ophalen op
  `server_updated_at`, laatste wijziging wint (ook in de databank, trigger). Daarna de
  openstaande wekkers vervangen in `bak_reminders`.
- Account: eerst aanmelden voor je iets van de app ziet (`AanmeldScherm` in `app/_layout.tsx`, formulier in
  `src/ui/AuthForm.tsx`; zonder Supabase-gegevens, bv. lokaal testen, geldt dit niet). Services in `src/services/auth.ts`.
  Zelfde `auth.users` als Recepten, Tuin en Op reis. De bevestigingsmail stuurt terug naar de site
  als `https://crumbly.vercel.app` in Supabase, Authentication, URL Configuration, Redirect URLs staat.
- Foto van het brood: verkleind tot 480 px JPEG (data-URL) in `BakeResult.photo`, synct mee
  in `bak_items` (geen opslagbucket). Ongeveer 2 MB per jaar bij een brood per week.
- Wekkers naar de server: enkel verschillen (`diffReminders`); ids die met `test:` beginnen (de
  testmelding in Instellingen) worden nooit door de planning gewist. De sync-kern staat in
  `src/services/syncCore.ts` (getest met een nepdatabank in `tests/sync.test.ts`), `sync.ts` koppelt ze
  aan de winkel en Supabase. Mislukt synchroniseren verschijnt op het startscherm.
- Eerlijke wekkers: `src/services/alarmState.ts` zegt of de bel echt kan afgaan (account, meldingen aan,
  beginscherm). Het bakplan toont anders een uitleg. Instellingen heeft "Stuur mij een testmelding".
- Stapkaart (`src/ui/StepCard.tsx`, logica in `stepHeadline`): "Nu", "Wachten" (telt af tot het einde van het
  wachten, met de controle "is het deeg klaar?") en "Volgende stap". "Deeg is klaar" laat de volgende stap nu
  beginnen en schuift de rest mee (`finishWaitNow`). Vroeger beginnen (14 november 2026): een stap afvinken vóór de volgende
  gepland staat laat die volgende nu beginnen en schuift de rest vroeger mee (`completeStep`; `PlannedStep.shiftedEarlier`
  laat ongedaan maken het terugzetten, `reopenStep`); later afvinken verandert niets, anders verschuift het brood als je
  achteraf alles afvinkt. "Nu beginnen" op de kaart "Volgende stap" doet hetzelfde voor de hele bak (`startNow`).
- Keukentemperatuur (`src/domain/temperature.ts`): enkel als een recept `refTempC` heeft, en enkel voor
  stappen met `tempSensitive`. Grove vuistregel (per 10 graden koeler `tempDoubling` keer langer, standaard 2),
  geen gemeten tabel; aanpasbaar in Instellingen. Een gebruiker die zelf andere waarden ziet, wint.
- Minder werk voor de gebruiker (feedback van zus, 3 november): `starter.autoFeedAt` laat Crumbly de dagelijkse
  voeding zelf noteren (`dueAutoFeeds`, nooit met terugwerkende kracht voor de startdag, niet tijdens weg, een
  verwijderde voeding komt niet terug), en `PeakQuestion` stelt één vraag per dag ("binnen 4/6/8 u", `feedToAsk`).
  Antwoorden zijn schattingen (`peakApprox`). Een recept uit het boek omzetten: `src/domain/recipeText.ts`
  (plakken of "Tekst scannen" op de iPhone), altijd met waarschuwingen om na te kijken.
- Eerste keer: `app/welkom.tsx` (naam en startdatum van de starter, thuis-momenten, eigen recept, uitleg van
  de woorden uit `src/domain/glossary.ts`). `settings.onboarded` synct mee, zodat een tweede toestel niet opnieuw begint.
- Koppelen (twee accounts, enkel lezen): `bak_links` + `bak_link_codes` + functies `bak_create_link_code`,
  `bak_redeem_link_code`, `bak_get_linked` (migratie `20261106120000_crumbly_koppelen.sql`, test
  `supabase/tests/crumbly_koppelen_test.sql`). De ander krijgt enkel `starter`- en `feed`-rijen, via de functie; de
  RLS van `bak_items` blijft eigen rijen. Lokaal staat dat apart in `store.peers` (`src/domain/peers.ts`,
  `src/services/peers.ts`), nooit in `dirty` en nooit door `mergeRemote` (alle starters hebben hetzelfde vaste id en
  zouden de eigen starter overschrijven). Tabblad Starter heeft een keuze tussen eigen en gekoppelde starter
  (`PeerView`); het startscherm toont bovenaan wie welke starter heeft (`StarterOverview`, met naam kiezen en weg naar
  `app/koppelen.tsx`); de koppelcode staat in `src/ui/Koppelen.tsx` (ook in Instellingen). Een geldige code blijft bestaan (migratie
  `20261106130000_crumbly_koppelcode_blijft.sql`, toegepast):
  `bak_create_link_code()` geeft je bestaande code terug, enkel `p_new => true` maakt een nieuwe; `bak_my_link_code()` toont
  ze op elk toestel. `Starter.splitFrom/splitOn` noteert waarvan je gesplitst bent.
- Koelkast of kamertemperatuur (`src/domain/location.ts`, getest): elke verplaatsing in `starter.locationLog`
  (geen databankwijziging, gaat mee met de starter, ook naar de gekoppelde ander). In de koelkast: voeden om de
  `fridgeFeedDays` (standaard 7) dagen, geen vraag naar verdubbeling, geen automatische voeding. Voedingen in de
  koelkast en de eerste na het uithalen tellen niet mee voor "klaar om te bakken" (`countsForReadiness`).
  "Ik ben weg" met de starter in de koelkast noteert de verplaatsing bij vertrek (`awayFridgeMove`); bij terugkomst
  een herinnering op het startscherm. Een bak met de starter in de koelkast begint met "uit de koelkast halen"
  (`bakeProcess`, ook in de voorvertoning). Bediening: `LocationControl` in `src/ui/StarterActions.tsx` (startscherm
  en starterscherm), samen met "Gevoed" met ongedaan maken (`useFeedWithUndo`) en het logboek (`StarterLog`).
- Gezin (samen op één starter, `bak_household_members` + `bak_household_codes`, migratie
  `20261106140000_crumbly_gezin.sql`, test `supabase/tests/crumbly_gezin_test.sql`): een lid werkt op de rijen van de
  eigenaar (`user_id` = eigenaar). De RLS van `bak_items` krijgt extra regels (select/insert/update voor leden, nooit
  delete: wissen is `deleted_at`); de eigen-rijen-regel blijft. Gezinscode (eenmalig, 1 dag) via
  `bak_create_household_code` / `bak_join_household(code, naam)`. In de app: `src/domain/household.ts`,
  `src/services/household.ts`, `src/ui/Gezin.tsx` (scherm Delen). `sync.ts` bepaalt eerst `dataId` (eigen id of die van de
  eigenaar); de pull filtert altijd op `user_id = dataId` (anders komen de eigen rijen van een lid door die van de
  eigenaar, ze hebben dezelfde vaste id's). `claimForAccount(dataId)` wist het toestel bij een andere gegevensbron.
  Wekkers en meldingen blijven per account. `Feed.by` = wie voedde (enkel met een gezin; lid: naam uit het
  lidmaatschap, eigenaar: `user_metadata.crumbly_name`). Gekoppelde starters (`bak_links`) blijven apart en enkel kijken.
- Synchronisatie (`syncCore.ts`, regressietests `tests/sync_betrouwbaar.test.ts`): de upsert vraagt de bewaarde rij terug
  (een geweigerde oudere wijziging brengt de cloudversie mee terug), een item dat tijdens het versturen opnieuw werd
  aangepast blijft in de wachtrij, en het ophalen pagineert op (servertijd, id) met een overlap van 30 s (now() is
  per transactie constant). De cursor is `lastPulledAt` + `lastPulledId` en gaat nooit achteruit. Tijden altijd als
  MOMENT vergelijken (`sameInstant`): de app stuurt `…123Z`, PostgREST geeft `…123+00:00` terug; als tekst zijn die
  verschillend. Begrijpt de server de samengestelde `or`-cursor niet, dan valt de sync terug op `gte` (best effort).
- Receptparser (`recipeText.ts`): onzekere stappen hebben `ProcessStep.check`; een uit tekst gemaakt recept is een
  concept (`recipeDraft.ts`) dat pas in de editor wordt bewaard. Een wachtstap zonder tijd is een wachtstap van 1 uur
  zonder wekker, nooit een handstap van 5 minuten.
  Getest met een echte bladzijde uit het bakboek van de zus (classic bâtard): genummerde stappen zonder punt ("1 Maak"),
  tussenkoppen ("Kneden (ca. 4 uur)") zijn geen stap, "500 + 60" telt op, zeezout is zout, een tabel met kolom "gram",
  handelingen zonder tijd in één alinea worden één handstap (één wekker), uitleg zonder opdracht gaat naar de notities,
  "herhaal nog twee keer", vouwen binnen de bulk, voorverwarmen 45 minuten (nakijken), "bij 24 °C" wordt `refTempC`.
- Opfrissen (blz. 44 van haar boek, enkel in de weken dat ze bakt): staat de starter in de koelkast, dan kiest ze in de
  planner 0, 2 of 3 dagen opfrissen (`refreshSteps` in `location.ts`): elke ochtend uit de koelkast, na 2 uur voeden
  1:2:2 met lauw water, 2 uur later terug in de koelkast; op de knedag een theelepel bewaren (1:10:10). Stappen met
  `starterAction` noteren bij het afvinken zelf de verplaatsing of de voeding (`setStepDone`). Een voeding na minstens
  90 minuten opwarmen telt mee voor "klaar om te bakken" (`countsForReadiness`).
- Wekkers: de planning wist geen wekker waarvan het uur voorbij is (de server herkanst). Migratie
  `20261106150000_crumbly_wekkers_betrouwbaar.sql` (herkansing, controle van antwoorden, verlopen abonnementen wissen)
  staat in de databank (net als `20261106160000_crumbly_gezin_ketting.sql`, toegepast 6 november 2026); de proef met een
  echte melding op een iPhone moet nog. `refreshPushSubscription` herstelt een weggevallen abonnement bij het openen.
- Vastgelopen synchronisatie (13 november 2026, "ik zie de voeding van Louise niet"): `src/services/runGuard.ts` (getest).
  Elk verzoek naar Supabase krijgt 20 seconden (`fetchWithTimeout`, in `supabase.ts`), en een ronde die langer dan 90
  seconden "bezig" is vervalt (`createRunGuard`, in `sync.ts`). Vroeger bleef één hangend verzoek (de iPhone pauzeert de
  app) alle volgende rondes blokkeren tot de app herlaadde. Een automatische voeding heeft een vast id per moment
  (`autoFeedId`) en de voedingstijd als wijzigingstijd, zodat twee toestellen van één gezin ze niet dubbel noteren.
- Foutmeldingen in gewone taal: `src/domain/errors.ts` (netwerkfout, VPN).
- Meldingen: `bak_push_subscriptions` + `private.bak_send_due()` (pg_cron elke minuut) ->
  `api/push/send.js` (Vercel, web-push). Zie `crumbly/docs/meldingen-instellen.md`.
- Tijden altijd als absolute momenten; aftellen rekent vanaf de klok (iOS pauzeert timers).

- Verhouding bij het voeden (5 december 2026, na de review van de raad, `DIY-projects/business/raad/2026-12-05-crumbly-review.md`):
  `RatioPicker` en `FeedOtherRatio` (`src/ui/StarterActions.tsx`) laten "Gevoed" een andere verhouding noteren, enkel voor
  die voeding (`feedNow(at, ratio)`); de standaard (`starter.defaultRatio`) verandert nooit stilzwijgend, want de automatische
  voeding gebruikt ze. Een getypte verhouding wordt pas bewaard bij het verlaten van het veld en als `normalizeFeedRatio`
  (`ratios.ts`) ze goedkeurt (elk deel tussen 0,1 en 100). De verhouding van een voeding is achteraf aan te passen in het logboek.
  Dubbel tikken op "Gevoed" binnen 10 seconden noteert één voeding.
- Wisselen van gegevensbron wist niets stil meer (`claimPlan` in `household.ts`, gebruikt in `sync.ts`): zijn er eigen
  onverstuurde wijzigingen dan gaan ze eerst naar de eigen gegevens (lukt dat niet, dan blijf je waar je was); horen ze bij een
  ander account dan wordt er niet gewist maar gemeld. Regressietest in `tests/household.test.ts`.
- Vroeger afvinken (`completeStep`): een handstap met wachttijd erin ("Starter voeden", 5 u) laat de volgende stap pas
  beginnen na de rest van zijn wachttijd; een wachtstap afvinken ("deeg is klaar") laat de volgende wel meteen beginnen.
- `starter.alreadyStrong` ("al sterk"): de leeftijd en de reeks metingen tellen niet voor "klaar om te bakken", tenzij de laatste meting traag was.
- Privacyverklaring: `src/domain/privacy.ts` en `src/ui/Privacy.tsx` (Instellingen en aanmeldscherm). Wissen gaat per mail
  (het account is gedeeld met Recepten, Tuin en Op Pad). Klopt de tekst niet meer met wat de app doet, pas hem dan aan.
- Receptparser, ingrediënten op één regel (`splitIngredientList`, `recipeText.ts`): "500 gr bloem, 350 ml water, 1 el zout" of
  "Deeg: 250 g desem, 600 g bloem" wordt één ingrediënt per regel, enkel als de regel met een hoeveelheid begint (na een kopje met dubbele punt)
  en er minstens twee in staan; bereidingszinnen en genummerde stappen blijven heel. Ook "flour" en "salt" tellen als meel en zout.
- "Klaar" per verhouding (`thresholdFor`, `starter.ts`): `thresholdHours` geldt bij de standaardverhouding; een voeding met een andere
  verhouding krijgt een omgerekende drempel (grove tabel van bakkersbronnen: 1:1:1 ongeveer 5 u tot 1:10:10 ongeveer 14,5 u, de bronnen
  verschillen tot een factor twee). Bij de standaardverhouding verandert er niets.
- Een bak waarvan het einde voorbij is toont op Vandaag "Je bak is voorbij" met een knop naar Broden, in plaats van de laatste stap.
- Receptcontrole (`recipeSanityWarnings`, `ratios.ts`): een vraag, geen weigering, bij onwaarschijnlijke getallen (geen meel, hydratatie
  buiten 40 tot 120%, zout boven 4%, starter boven 60%).
- Service worker (`public/sw.js`): na een nieuwe schil worden de bundels gewist die de nieuwe pagina niet meer noemt.
- Nieuwe starter: de kaart "Een nieuwe starter maken" (starterscherm) toont 10 g + meel + water volgens de gekozen verhouding
  (bakboek blz. 44: 1:10:10, 30 °C, ongeveer 2 uur). Wie de nieuwe starter zelf bijhoudt, voegt hem met de knop op die kaart toe
  (zie "Meerdere starters" hieronder); wie hem aan een ander geeft, laat die een eigen account maken en "Gesplitst van" invullen.
- Meerdere starters in één account (6 december 2026): `store.starter` blijft de eerste starter, ongewijzigd. Elke extra starter is een eigen
  item `starter_extra` met eigen voedingen `feed_extra` (`Feed.starterId`), in `store.extras` en `store.extraFeeds`
  (`src/domain/extras.ts`, getest in `tests/extras.test.ts`). Aparte soorten, geen extra veld op de bestaande rijen, zodat de oudere app
  ze negeert en nooit met de eerste starter verwart. De winkelfuncties nemen een optionele `starterId` (`updateStarter`, `feedNow`,
  `moveStarterTo`, `markPeak`); `updateFeed`/`deleteFeed`/`answerPeak` zoeken de voeding in beide lijsten (`findFeed`). Scherm:
  `src/ui/ExtraStarter.tsx` (tabblad Starter, keuze bovenaan met de eerste, de extra's en de gekoppelde starters), kaartjes met "Gevoed" op het
  startscherm (`StarterOverview`), aanmaken via `NieuweStarter` (`src/ui/NieuweStarter.tsx`, ook op het scherm van een extra: een starter van een starter).
  Een extra starter heeft wel wekker (`voeden:<id>:<tijd>`), plek (koelkast), logboek, verhouding per voeding en een eigen "klaar"; GEEN automatische
  voeding, geen vraag naar de verdubbeling (`PeakQuestion`), geen gekoppelde weergave (`bak_get_linked` geeft enkel `starter` en `feed`; de
  ander ziet dus enkel je eerste starter) en geen bakplan op een andere starter dan de eerste (`bakProcess`, wekkers en opfrissen gaan over de eerste).
  Hoogstens 8 extra's (`MAX_EXTRA_STARTERS`), verwijderen zet `deletedAt`. **Databank:** migratie `20261206120000_crumbly_meer_starters.sql` (toegepast; enkel de
  CHECK op `bak_items.kind` wordt ruimer, test `supabase/tests/crumbly_meer_starters_test.sql`, ook in `run-local.sh`). Zolang ze niet staat (bv. in een andere omgeving)
  versturen `syncCore.ts` de extra soorten apart: de databank weigert ze, ze blijven in de wachtrij en de rest synchroniseert gewoon
  (regressietest in `tests/sync.test.ts`). Toegepast op 6 december 2026 (na een proef in een teruggedraaide transactie).

- Receptparser, Engelse recepten (6 december 2026): `recipeText.ts` leest ook Engelse kopjes (Ingredients, Instructions, Method), eenheden (tbsp, tsp, oz, lb; oz en lb worden gram), tijden (hours, mins, half an hour, overnight) en bevelen (mix, fold, shape, retard, bake, preheat). Stapnamen blijven in de taal van de tekst; de waarschuwingen zijn Nederlands. Een losse "rest of the water" is geen wachtstap (enkel "let rest", "rest for", "rise", "proof" e.d.). Cups: zie "Herbeoordeling" hieronder (omgerekend met een waarschuwing).
- Herbeoordeling 6 december 2026 (raad en verzonnen gebruikers, `rapport/persona-test-2026-12-06/`) en wat eruit volgde: de vraag naar de verdubbeling kiest haar antwoorden naar de drempel van die voeding (`peakAnswersFor`, anders telde bij 1:2:2 en 1:10:10 geen enkel antwoord mee); een extra starter erft `alreadyStrong` van de starter waarvan hij komt en houdt diens standaardverhouding en drempel (de verhouding in de kaart "nieuwe starter" is alleen voor de hoeveelheden); een getypte verhouding bij "Gevoed" noteert pas met de knop (`RatioPicker actionLabel`); `Button` kent `accessibilityLabel` en geeft `disabled` door; op Vandaag staat "is gevoed" bij de starter bovenaan; `discardUnsent` is de uitweg als een toestel blokkeert op nog niet verstuurde wijzigingen van een ander account. Parser: "every 30 minutes for 3 hours" wordt zes vouwstappen, een starter in lepels geeft een waarschuwing. Een brood noteren zonder bakplan kan nu op Broden (`addLooseBread`: een bak met status 'klaar' en geen stappen). `discardUnsent` laat de volgende sync het toestel naar de startgegevens wissen en alles uit de cloud ophalen (de knop vraagt eerst een reservekopie). Daarna ook gedaan: cups (omgerekend, met waarschuwing), Fahrenheit (°F wordt °C, ook in stapnamen), gemengde breuken ("1 1/2 cups"), op web een echte uurkiezer (`NativeTime`, `<input type="time">`), op Vandaag een kaart "Extra starters niet bewaard" als de rest wel synchroniseerde, en een waarschuwing bij bakkerspercentages zonder gram. Op 320 px geen horizontale scroll en geen tikdoel onder 44 px (Playwright). **Nog open:** bakkerspercentages echt omrekenen (nu enkel een waarschuwing), `discardUnsent` zonder controle op `ownerId`, en alles wat een echte iPhone vraagt (zie `crumbly/docs/iphone-test.md`).

- Ronde 2 na de proef met nieuwe gebruikers (6 december 2026): elke starter op Vandaag heeft dezelfde bediening ("X is gevoed", plek); "Nieuwe starter maken" staat op Vandaag en opent het tabblad Starter met de kaart open, de naam is verplicht; het tabblad heet "Starters" zodra er extra's zijn; "Met een andere verhouding voeden" laat het uur kiezen (nu, 1 of 2 uur geleden); de standaardverhouding heet "Voor elke voeding vanaf nu". Op het starterscherm: plek vóór logboek.

- Ronde 3 en 4 (6 december 2026): knoppen "Ik heb X gevoed" en "X staat dubbel zo hoog" (op Jean blijft "Verdubbeld", het woord uit haar bakboek, met uitleg), "Nog te gaan" bij de aftelling; iconen in de onderbalk en tekeningen voor lege schermen en recepten (`src/ui/Illustrations.tsx`); venster "Wat is er nieuw" (`src/domain/whatsNew.ts`, `src/ui/WhatsNew.tsx`, per toestel onthouden in AsyncStorage `crumbly.whatsNewSeen`; een nieuwe nota = bovenaan `NOTES` met hoger `id`, pas schrijven als het live staat).

- Ronde 5 en 6 (6 december 2026, na een hertest door drie raadsleden): `DefaultRatioControl` (standaardverhouding pas na "Standaard wijzigen"), uurkiezer op een eigen regel, aftelling "4 u 55 min", knoppen "Ik heb gevoed" en "Staat dubbel zo hoog" op het starterscherm, koelkastveld enkel als de starter in de koelkast staat, de bel is grijs zolang wekkers niet kunnen afgaan (`Bell muted`), de thuis-momentenmelding noemt dagen en heeft een knop, een uitleg als een bak vroeger begon, "Veeg opzij" bij de dagknoppen. **Nog open:** bakkerspercentages echt omrekenen, `discardUnsent` zonder `ownerId`-controle, het bakplan op Vandaag bij twee starters (kaarten gaan over de eerste starter), de grote groene voedingsbalk, en de echte iPhone (24-uursnotatie van de uurkiezer, VoiceOver).

- Wensen van de zus na het gebruik (7 december 2026): (1) starterpagina met tegels (`src/ui/Tiles.tsx`, op `jean.tsx` en `ExtraStarter.tsx`: Logboek, Waar staat hij, Nieuwe pot, Voeden, Grafiek, Over); (2) een nieuwe pot met 10 g van de starter is GEEN nieuwe starter: `NieuweStarter` noteert dan een voeding met een notitie bij dezelfde starter, enkel "een echt nieuwe starter" (bloem en water, `addExtraStarter(name, undefined, true)`, dag 0, niet gesplitst) is een extra starter; (3) na "Ik heb gevoed" kies je zelf uur en verhouding (`FeedButton` in `StarterActions.tsx`, `settings.askRatio`, leeg telt als aan; uit = één tik met de standaard; de automatische voeding blijft de standaard gebruiken); (4) een recept toevoegen via een link of geplakte tekst in één veld (`app/recept/plakken.tsx`, `src/services/recipeLink.ts`, Vercel Function `api/recipe.js` met `api/_recipePage.js`: enkel aangemeld, enkel https, geen interne adressen, 8 s, 1,5 MB; haalt de JSON-LD `Recipe` van de pagina; getest in `tests/recipePage.test.ts`, de echte route nog niet op Vercel). Het woord "boek" is uit de knoppen; foto/scan blijft.
  (5) Meelsoort bij een voeding (7 december 2026): `Feed.flour` (vrije tekst, `src/domain/flour.ts`, getest in `tests/flour.test.ts`; geen databankwijziging, het zit in de JSON van de voeding). `FeedButton` is nu een klein venster: uur, verhouding en meel kiezen of typen, dan "Noteer deze voeding" (verhouding verplicht, meel niet); recente eigen meelsoorten staan eerst. Aanpasbaar in het logboek (`FeedRow`). De automatische voeding noteert geen meel.
  (6) Gesplitste starter die niet op dag 0 begint (7 december 2026): vierde blok in `NieuweStarter`; `newSplitStarter` (`extras.ts`, getest) maakt een extra starter met leeftijd uit `SPLIT_AGES`, herkomst (`splitFrom` vrije tekst, `parentId` enkel als het de naam van de eigen starter is), standaardverhouding en `Starter.defaultFlour` (staat eerst bij het meel kiezen). Niet "al sterk": zijn eigen metingen beslissen. Geen databankwijziging.
  (7) Tabblad heet altijd "Starter" ("Starters" met extra of gekoppelde starters), nooit de naam van je starter. "Nieuwe pot" is geen gewone tegel meer maar een lange balk onderaan in blush (`TileItem.wide` in `Tiles.tsx`).
  (8) Meer starters overal (7 december 2026, feedback van de zus): `Bake.starterId` (alleen bij een extra starter; "Plan een bak" laat kiezen met welke starter, `setStepDone` doet koelkast en voeden bij die starter); `src/ui/ExtraStatus.tsx` (op Vandaag per extra starter klaar-status en volgende voeding); `Recipe.kind` ('brood' of 'starter', een starterrecept is niet te plannen als bak); `src/ui/navigation.ts`: `useSafeBack` (terug ook zonder geschiedenis) en `useWebViewportReset` (iOS schuift de pagina omhoog bij een veld; zelfde oplossing als de Recepten-app). "Ik ben weg" met de koelkast (`ensureAwayFridge`) en de herinnering bij terugkomst gaan over alle starters. **Nog open:** de gekoppelde ander ziet enkel de eerste starter (vraagt een databankwijziging in `bak_get_linked`, pas na Tuurs ok).
  (9) Volledige tekst bij een recept (9 december 2026): `Recipe.sourceText` (de ingeplakte tekst, ongewijzigd, te lezen in de editor); `ProcessStep.parts` (de volledige tekst van elke stap, één regel per handeling, de stapnaam blijft ingekort) en `PlannedStep.partsDone` (`setPartDone`, `src/ui/StepParts.tsx`, op de stapkaart en in het bakplan). Handelingen zonder tijd werden vroeger bij de vorige stap gevoegd en verdwenen uit beeld; nu staan ze als aparte regel in `parts`. Uitleg die geen handeling is blijft in de notities.
  (10) Tweede recept en kiezen welk recept je volgt (25 december 2026, na de raad): `src/domain/catalog.ts` ("Pannenbrood met nachtrust", vaste id, geen startgegeven: de gebruiker voegt het zelf toe op Recepten, en later verbeteren verandert niets aan wat iemand al heeft; `partsTemplate` bevat `{water}`, `{starter}`, `{zout}`, `{meel}`, `{voeding}`; `fillAmounts` zet daar de grammen van het recept in, `parts` blijft gewone tekst zodat een oudere app nooit accolades toont). De planner toont een kaart per recept (`src/ui/RecipeChoice.tsx`, `recipeChoice.ts`): zin, begin en einde, aantal keer werk; het laatst gebakken recept staat klaar en bij wisselen zoekt `suggestEnd` een nieuw einduur. `ProcessStep.overnight`: het nachtje begint tussen 18 en 24 uur en eindigt tussen 5 en 11 uur (`nightMisses`, ook in `findFittingEnd`), duurt hoogstens 14 uur in een koude keuken, en past er niets dan kiest `leastBadEnd` het minst slechte uur, nooit aan de slag tussen middernacht en 5 uur. De nachttemperatuur wordt niet als algemene keukentemperatuur bewaard. Het bakken weegt daarbij zwaarder dan het opfrissen (`isRefreshStep`); een eigen dagkeuze (`chosenDay`) geldt ook voor de receptkaarten, en verspringt de dag toch, dan zegt `moved` in de planner waarom. `ProcessStep.feedCold`: starter uit de koelkast meteen voeden, zonder 2 uur opwarmen, en na het mengen de rest terug in de koelkast (`bakeProcess`). "Zo maak je het" in het recept toont alle stappen om te lezen. De 10 uur bij 23 graden is een schatting van ons; het recept zegt enkel "een nachtje". Op web komt `accessibilityState` niet in de pagina terecht (gemeten op `RecipeChoice`): gebruik daar `aria-checked`. PR #18 (november) bevat een oudere versie van hetzelfde brood. `StarterOnBakeDay` vergelijkt met het moment van het deeg. **Nog open:** `earliestBakeDay` zit een dag te vroeg als de 14 dagen over de overgang naar wintertijd lopen (test "te jong" faalt met `TZ=Europe/Brussels`, ook op main); de proef met de echte duur van het nachtje; of de pan mee moet voorverwarmen.
  (11) De eerste starter verwijderen (26 december 2026): `src/domain/promote.ts` (getest in `tests/promote.test.ts`), knop `src/ui/VervangStarter.tsx` onderaan het starterscherm, enkel als er een extra starter is. `replaceFirstStarter` zet de extra starter op de vaste rij van de eerste (`STARTER_ID`), met zijn voedingen als `feed`; de oude starter blijft als verwijderde `starter_extra` staan en zijn verwijderde voedingen dragen diens id in `starterId` (zo is hij terug te halen). Nieuwe id's zijn afgeleid (`siblingId`), zodat twee toestellen die het allebei doen niets dubbel maken; `adoptLateFeeds` (na elke `applyRemote`) neemt een voeding mee die een ander toestel nog bij de oude plaats noteerde (`Starter.becameFirst`). Een geplande bak zonder `starterId` gaat verder met de nieuwe eerste starter. Geen databankwijziging.
  (12) Recept lezen en eigen verhouding (28 december 2026, feedback): een bewaard recept opent als leesscherm (`src/ui/RecipeView.tsx`), bewerken pas na "Recept bewerken" (de planner opent rechtstreeks de editor met `?bewerk=1`); na het invoeren van een nieuw recept zie je meteen het leesscherm. `RatioPicker`: een eigen verhouding geldt terwijl je typt (vroeger pas bij het verlaten van het veld, en daarna stond ze nergens als gekozen) en staat als aangeduide knop; waar de keuze meteen bewaard wordt (`actionLabel`: logboek, standaard) enkel met de knop. `normalizeFeedRatio` neemt ook "1 3 3", "1/3/3", "1-3-3" en "1.3.3".

## Online
Vercel-project `crumbly` (team tuur007s-projects), Root Directory `crumbly`, Node 22.
Productie: https://crumbly.vercel.app (na merge naar main). Previews achter de Vercel-login.
Databank: tabellen en wekker-functie staan live (2 november 2026). Kluisgeheimen en VAPID-sleutels: zie
`crumbly/docs/meldingen-instellen.md`.

## Testen
`cd crumbly && npm test && npm run typecheck`. Webbouw: `npx expo export --platform web`.
CI (`.github/workflows/ci.yml`) draait dit bij elke PR en bij een wijziging op main, plus de databanktests
(`crumbly/supabase/tests/run-local.sh`: lege Postgres met nagemaakte Supabase-onderdelen, alle migraties en tests).
Welke migraties echt in de databank staan: `crumbly/docs/databank-status.md`. Nog te testen op een echte iPhone:
`crumbly/docs/iphone-test.md`.

## Bekende grenzen
- Niet getest op een echte iPhone (meldingen in België, beginscherm, toetsenbord).
- Het voorbeeldrecept en de tijden zijn een vertrekpunt, geen advies.
- `npm audit` meldt bekende kwetsbaarheden, vooral in Expo-bouwhulpmiddelen; oplossen vraagt een Expo-upgrade.
