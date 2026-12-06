# Test met 100 fictieve gebruikers (5 december 2026)

**Dit is een simulatie, geen echte gebruikers.** Vijf agenten speelden elk 20 verzonnen
personen en doorliepen de app met Playwright (Chromium), elk in een nieuwe browser, op hun eigen
schermbreedte (320 tot 430 px). Getest is een lokale webbouw van Crumbly zonder databank
(`EXPO_NO_DOTENV=1`, `http://localhost:8090`). Er is niets in de echte Supabase of op een preview
gemaakt. De scores en citaten zijn verzonnen meningen. De knelpunten zijn wel echt gezien in de
app, met schermafbeeldingen in `shots/`.

Hoort bij het verslag van de raad: `DIY-projects/business/raad/2026-12-05-crumbly-review.md`.

**Niet te testen in deze opstelling**: "Tekst scannen" van iOS (Live Text), echte meldingen,
het beginscherm van een iPhone, het datumveld van iOS, en alles met een account (gezin,
koppelen, synchroniseren).

## Uitkomst
- **Gemiddelde score 5,5 op 10.** Beginners 5,6, ervaren bakkers 5,0, drukke gezinnen 5,7,
  ouderen en toegankelijkheid 5,6, technisch handig 6,0. Schermlezergebruikers gaven 3.
- **Wat iedereen goed vond**: voeden in één tik met "Ongedaan maken", koelkast in en uit, de
  rekenhulp voor de verhouding (1:2:2 met 10 g geeft 20 g meel en 20 g water), de woordenlijst,
  een netjes opgemaakt recept omzetten, geen tikdoel onder 44 px, geen scriptfouten.

## De wensen van de vrouw van Tuur
| Wens | Wil | Onverschillig | Niet nodig |
|---|---|---|---|
| Recept van een foto | 41 | 46 | 13 |
| Verhouding bij het voeden | 39 | 47 | 14 |
| Nieuwe starter met 10 g van een oude | 18 | 43 | 39 |

De verhouding is vooral voor ervaren bakkers belangrijk (17 van de 20). De nieuwe starter
willen vooral wie meerdere starters houdt of starters weggeeft.

## Grootste knelpunten (aantal persona's van de 100)
1. **"Ik ben weg" is niet te vinden zonder geplande bak (ongeveer 15).** De knop staat enkel
   onder een geplande bak in Plan.
2. **Een stap vroeger afvinken laat het brood mee vroeger klaar zijn, ook als de starter nog
   moet rijzen (ongeveer 7).** "Starter voeden" is een handstap met 5 uur erin; vroeger
   afvinken laat "Mengen" nu beginnen. Snel na elkaar afvinken gaf uren door elkaar en een
   oven midden in de nacht. Nagekeken in de code (`schedule.ts:78-89`, `defaults.ts:43`).
3. **De receptparser mist veel bij rommelige tekst (ongeveer 19).** Ingrediënten op één regel,
   "gr" en eetlepels, bakkerspercentages, Engelse recepten en "levain" worden niet herkend.
   Bloem werd zelfs starter. Bij een desembouw telt hij water dubbel. Een netjes genummerd
   Nederlands recept gaat wel goed.
4. **De verhouding geldt niet per voeding (ongeveer 30).** Enkel een vast veld op het
   starterscherm, achteraf niet aan te passen. De rekening zelf klopt.
5. **Met automatisch voeden verdwijnt de knop "is gevoed" (ongeveer 13),** en de tekst verwijst
   naar "de vraag hierboven" die er niet staat.
6. **De welkomtekst noemt knoppen die er niet staan** ("Ik begin vandaag", "ga terug en kies
   Ja, ik werk samen"). Door bijna iedereen gezien.
7. **Een oude, al volwassen starter wordt behandeld als een nieuwe (20 ervaren bakkers).** Hij
   moet eerst drie keer op rij bewijzen dat hij verdubbelt; met een startdatum lang geleden
   staat er "Dag 9090".
8. **Schermlezer (VoiceOver) en groot lettertype (ongeveer 9).** Geen koppen, geen "gekozen"- of
   "aan"-status, tijdknoppen zonder naam, twaalf schakelaars die allemaal "wekker" heten. Met
   groot lettertype valt "+1 u" in Plan buiten beeld.
9. **Op een klein scherm staat "is gevoed" onder de vouw (ongeveer 7).** Eerst komen koelkast,
   "Eigen naam kiezen" en "Delen".
10. **Onmogelijke invoer wordt aanvaard (ongeveer 6).** Een recept met 0 g meel, 99999 g
    starter, temperatuur -5, vijf snelle tikken op "is gevoed" geven vijf voedingen, en een
    verhouding "1,5:3:3" toont stil de oude uitkomst.
11. **Tijd instellen kost veel tikken** (per halfuur, tot 22 tikken), **"weg" wist een
    thuismoment zonder vraag**, en **een brood noteren kan enkel via een geplande bak**.
12. **Kleinere punten**: de korstkleur zijn bruine vlakjes zonder woorden; een plan en "Nu
    beginnen" leggen stappen buiten de thuismomenten of 's nachts; na lang wegblijven blijft
    een voorbije bak op het startscherm staan; een vast voedingsuur noteert ook voedingen voor
    dagen dat niemand thuis was; de voorbeeldwaarden in een nieuw recept lijken echte waarden.

Getallen bij "ongeveer" zijn opgeteld uit de vijf groepsverslagen; één persona kan bij meer
punten tellen. De volledige gegevens per persona staan in `data/G1.json` tot `data/G5.json`.

## Alle persona's

### G1: Beginners (gemiddeld 5.5 op 10)

| # | Naam | Leeftijd | Toestel | Score | Citaat |
|---|---|---|---|---|---|
| G1-01 | Moeke Rita | 68 | iPhone SE 1e generatie (320x568) | 5 | Ik zocht waar ik moest drukken dat ik ze gevoed had, dat stond helemaal beneden. |
| G1-02 | Jonas | 24 | iPhone 14 (390x844) | 6 | Twintig keer op plus duwen om 8 uur te kiezen, serieus? |
| G1-03 | Sofie | 37 | iPhone SE 2e gen (375x667) | 6 | Het recept van oma ging verrassend goed, maar mijn brood van vandaag kon ik nergens kwijt. |
| G1-04 | Marc | 52 | iPhone 15 Pro Max (430x932) | 7 | Rekenen doet ze goed, maar ik wil per voeding zien wat ik er echt in gedaan heb. |
| G1-05 | Gerard | 70 | iPhone SE 1e gen (320x568) | 4 | Ik ga naar mijn zus in Spanje, maar waar zeg ik dat tegen dat ding? |
| G1-06 | Lotte | 29 | iPhone 13 (390x844) | 5 | Mijn recept van die blog kwam er half uit, de grammen zag hij gewoon niet. |
| G1-07 | Fien | 33 | iPhone SE 2e gen (375x667) | 6 | Ik moest eerst een brood plannen om te kunnen zeggen dat ik weg ben, dat is omgekeerd. |
| G1-08 | Ahmed | 45 | iPhone 15 Plus (430x932) | 5 | Ik wou gewoon mijn brood van vanmorgen met een foto bijhouden. |
| G1-09 | Yasmine | 19 | iPhone SE 1e gen (320x568) | 6 | Ok, 20 gram meel, dat kan ik volgen, maar de rest van dat scherm snap ik niet. |
| G1-10 | Jos | 61 | iPhone 12 (390x844) | 7 | Mooi plan, alles valt als ik thuis ben, alleen die bruine bolletjes, welke is nu 'goed'? |
| G1-11 | Lies | 41 | iPhone SE 2e gen (375x667) | 5 | Ik wil 10 gram aan mijn vriendin geven en in de app zien dat haar starter van de mijne komt. |
| G1-12 | Pieter | 30 | iPhone 15 Pro Max (430x932) | 6 | Voeden is één tik, top. Maar weggaan regelen vond ik niet en dan stop ik. |
| G1-13 | Bert | 55 | iPhone SE 1e gen (320x568) | 5 | Ik heb mijn duim kapot geduwd op dat plusje. |
| G1-14 | Hanne | 26 | iPhone 14 (390x844) | 7 | Het schema uit mijn boek klopte, alleen moest ik dan op vrijdagochtend thuis zijn. |
| G1-15 | Koen | 48 | iPhone SE 2e gen (375x667) | 4 | Mijn brood is al gebakken, ik wil het gewoon opschrijven, niet plannen. |
| G1-16 | Elke | 35 | iPhone 15 Plus (430x932) | 6 | Fijn dat hij uitlegt wanneer Sourdy klaar is, maar een tweede potje kan ik niet bijhouden. |
| G1-17 | Mieke | 64 | iPhone SE 1e gen (320x568) | 5 | Ik vind de uitleg goed, maar ik moest naar het tandwieltje zoeken. |
| G1-18 | Dries | 22 | iPhone 13 (390x844) | 6 | Mama's recept is gewoon 2 el desem, dat moet hij toch snappen. |
| G1-19 | Nathalie | 39 | iPhone SE 2e gen (375x667) | 6 | De tips voor als ik terug ben zijn goed, als je ze vindt. |
| G1-20 | Mama Jean (Ingrid) | 57 | iPhone 15 Plus (430x932) | 4 | Ik geef overal stukjes starter weg, dat zou ik graag bijhouden. |

### G2: Ervaren thuisbakkers en (semi)professionelen (gemiddeld 5.0 op 10)

| # | Naam | Leeftijd | Toestel | Score | Citaat |
|---|---|---|---|---|---|
| G2-01 | Marleen Peeters | 52 | 390x844 (iPhone 15) | 5 | Mijn rogge en mijn tarwe zijn twee beesten, die kan ik niet in één Jean steken. |
| G2-02 | Joris De Smet | 38 | 430x932 (iPhone Pro Max) | 4 | Een bakker rekent in percentages, niet in grammen van één brood. |
| G2-03 | Annelies Vermeulen | 45 | 375x667 (iPhone SE) | 5 | Zestien uur handwerk? Dan sta ik de hele nacht naast mijn deeg. |
| G2-04 | Pieter Janssens | 61 | 320x568 (iPhone SE 1) | 4 | Ik bak al veertig jaar en de app zegt dat mijn desem nog moet leren. |
| G2-05 | Sofie Claes | 33 | 390x844 | 6 | De grammen klopten meteen, de tijden moest ik zelf rechtzetten. |
| G2-06 | Bram van Dijk | 29 | 430x932 | 5 | Mijn 1:10:10 snapt hij, maar morgenvroeg bakken kan ik vergeten. |
| G2-07 | Hilde Wouters | 57 | 375x667 | 5 | Rogge is geen tarwe, dat zie ik nergens terug. |
| G2-08 | Kobe Maes | 41 | 390x844 | 5 | Ik wil een tweede potje beginnen, geen formulier over het eerste. |
| G2-09 | Lotte de Vries | 36 | 390x844 | 5 | Ik wil morgen brood, niet volgende week. |
| G2-10 | Wim Mertens | 48 | 430x932 | 4 | Ik bak elke dag, ik wil gewoon noteren wat ik gebakken heb. |
| G2-11 | Ellen Hermans | 39 | 375x667 | 4 | Retard is wachten, geen handwerk, dat weet elke bakker. |
| G2-12 | Geert Bogaerts | 55 | 390x844 | 5 | Mijn week is elke week anders, de app denkt in maandag tot vrijdag. |
| G2-13 | Ineke Smit | 63 | 430x932 | 6 | Mooi rustig, maar mijn Fenna is geen baby meer. |
| G2-14 | Dries Van Damme | 27 | 320x568 | 6 | Handig om na te rekenen, maar op school werken we met percentages. |
| G2-15 | Nathalie Lambrechts | 44 | 375x667 | 6 | De uitleg voor als ik terug ben is goed, de knop zoeken was minder. |
| G2-16 | Ruben Willems | 35 | 390x844 | 6 | De rekenregel staat er eerlijk bij, maar het is niet de mijne. |
| G2-17 | Karin Jacobs | 50 | 430x932 | 6 | Voor beginners zou ik hem aanraden, voor mijn gevorderden nog niet. |
| G2-18 | Tom Hendrickx | 31 | 375x667 | 5 | Mijn pizzadeeg past erin, mijn olijfolie niet. |
| G2-19 | Margot Dubois | 46 | 390x844 | 3 | Drie potten, één app, en die kent er maar één. |
| G2-20 | Jeroen Bakker | 58 | 320x568 | 4 | Een zuurdeeg van 28 jaar die nog 'jong' zou zijn, daar moet ik om lachen. |

### G3: Drukke ouders en werkenden (gemiddeld 5.7 op 10)

| # | Naam | Leeftijd | Toestel | Score | Citaat |
|---|---|---|---|---|---|
| G3-01 | Sofie | 38 | 390x844 | 6 | Ik ben weg met mijn shiften en vind "ik ben weg" pas als ik al een brood gepland heb, dat is omgekeerd. |
| G3-02 | Kevin | 34 | 375x667 | 7 | Eén tik en klaar, dat is wat ik wil, maar de knop staat net onder het scherm. |
| G3-03 | Leen | 42 | 430x932 | 6 | Ik wil 1:2:2 bij die ene voeding kunnen tikken, niet eerst een instelling veranderen. |
| G3-04 | Jonas | 29 | 320x568 | 7 | Plakken werkt verrassend goed, maar op mijn klein schermpje moet ik voor alles scrollen. |
| G3-05 | Ilse | 36 | 390x844 | 5 | Ik koos automatisch, maar nu weet ik niet waar ik moet tikken als ik een keer niet gevoed heb. |
| G3-06 | Tom | 45 | 375x667 | 5 | Opfrissen op donderdag om negen uur, ik zit dan in Duitsland. |
| G3-07 | Nathalie | 31 | 430x932 | 5 | Ik wil 10 gram aan mijn zus geven en die als nieuwe starter bijhouden, dat kan hier niet. |
| G3-08 | Pieter | 47 | 390x844 | 6 | Nu beginnen om half zes en dan om vier uur s nachts de oven aan, dat is geen plan. |
| G3-09 | Katrien | 33 | 320x568 | 5 | Ik zie nergens een knop om te zeggen dat ik vandaag niet gevoed heb. |
| G3-10 | Wouter | 39 | 375x667 | 7 | Het brood-logboek in drie tikken is top, de verhouding mag sneller. |
| G3-11 | An | 44 | 390x844 | 4 | Ik zocht "ik ben weg" overal, het zit verstopt bij het bakplan. |
| G3-12 | Dries | 41 | 430x932 | 7 | Rekenen doet hij goed, voor mij is dat het belangrijkste. |
| G3-13 | Hanne | 28 | 375x667 | 6 | Ik tikte verdubbeld per ongeluk te vroeg en moest dan zoeken hoe ik het aanpas. |
| G3-14 | Bart | 37 | 390x844 | 6 | Ik vinkte gewoon af wat ik gedaan had en ineens moest de oven midden in de nacht aan. |
| G3-15 | Liesbeth | 46 | 320x568 | 6 | Een foto nemen van mijn kookboek zou mij veel typen besparen. |
| G3-16 | Mohamed | 35 | 430x932 | 5 | Het veld "gesplitst van" doet me denken dat het kan, maar er komt geen tweede starter. |
| G3-17 | Elke | 40 | 390x844 | 5 | Opfrissen om negen uur s ochtends op een donderdag, ik zit dan op kantoor. |
| G3-18 | Stijn | 32 | 375x667 | 5 | Nu beginnen klinkt handig tot je ziet dat je tot zes uur s nachts bezig bent. |
| G3-19 | Griet | 49 | 430x932 | 6 | Het plakken is knap, maar opfrissen op een weekdag om negen past niet in mijn leven. |
| G3-20 | Ruben | 26 | 320x568 | 5 | Ik ga een weekend weg en vind nergens hoe ik dat zeg. |

### G4: Ouderen en toegankelijkheid (slechtziend, bevende handen, kleurenblind, schermlezer) (gemiddeld 5.6 op 10)

| # | Naam | Leeftijd | Toestel | Score | Citaat |
|---|---|---|---|---|---|
| G4-01 | Maria Vermeulen | 72 | iPhone SE 375x667, zoom 1,3 | 6 | Ik zie niet of hij 2019 genomen heeft, er staat geen jaar bij. |
| G4-02 | Jozef Peeters | 78 | klein 320x568 | 6 | Mijn hand beefde en nu heb ik hem twee keer gevoed, zegt dat ding. |
| G4-03 | Lieve De Smet | 66 | 390x844 | 6 | Die vier bruine blokjes zijn voor mij allemaal hetzelfde bruin. |
| G4-04 | Ahmed El Amrani | 58 | iPhone SE 375x667 | 8 | Alles in het Nederlands, dat is fijn, alleen 'bulk' moest ik opzoeken. |
| G4-05 | Ria Claes | 74 | 390x844 (toegankelijkheidsboom) | 3 | Ik hoor de knoppen wel, maar nooit welke ik gekozen heb. |
| G4-06 | Georges Wouters | 80 | 430x932 Plus/Max, dsf 3 | 6 | Tien keer op dat plusje duwen met mijn handen, dat is geen werk. |
| G4-07 | Annick Jacobs | 61 | 390x844 | 6 | Plakken lukte, maar een foto nemen kan ik niet vinden. |
| G4-08 | Frans Mertens | 69 | 430x932 | 7 | Het rekent juist, maar ik wil mijn verhouding bij de voeding kiezen, niet in de instellingen. |
| G4-09 | Hilde Goossens | 63 | iPhone SE 375x667 | 6 | Ik vond 'gesplitst van', maar een echte tweede starter maken gaat niet. |
| G4-10 | Marcel Hermans | 75 | 390x844 | 5 | Ik moest eerst een brood plannen om te kunnen zeggen dat ik weg ben. |
| G4-11 | Godelieve Maes | 70 | iPhone SE 375x667 | 8 | Dat met de koelkast is simpel, één knop. |
| G4-12 | Paul Lambrechts | 64 | 320x568, zoom 1,3 | 4 | Met grote letters valt de helft van de knoppen van het scherm. |
| G4-13 | Rosa Willems | 68 | 390x844 | 6 | Staat die bel nu aan of niet? Ik zie het verschil in kleur niet. |
| G4-14 | Walter Dewulf | 77 | iPhone SE 375x667 | 4 | Er staat 'de vraag hierboven', maar daar is niets. |
| G4-15 | Mia Van Damme | 59 | 390x844 | 5 | Klaar om half tien, maar welke dag dan? |
| G4-16 | Jeanine Lauwers | 73 | 430x932 | 4 | Zestien keer duwen, en dan tik ik per ongeluk 'weg' en is mijn maandag kwijt. |
| G4-17 | Luc Bogaerts | 65 | iPhone SE 375x667, zoom 1,3 | 6 | Wat bedoelen ze met 'de server'? Ik heb geen server. |
| G4-18 | Bertha Van Hecke | 79 | 320x568 | 6 | Ik dacht dat ik meteen kon beginnen schrijven. |
| G4-19 | Erik Vandenberghe | 62 | 390x844 | 3 | Twaalf keer 'wekker, schakelaar', maar voor welke stap? |
| G4-20 | Simonne Dierickx | 67 | 430x932, zoom 1,3 | 7 | Mijn brood staat erin met een zinnetje voor de volgende keer, dat vind ik plezant. |

### G5: Technisch handig en randgevallen (gemiddeld 6.0 op 10)

| # | Naam | Leeftijd | Toestel | Score | Citaat |
|---|---|---|---|---|---|
| G5-01 | Lotte | 31 | 390x844 (iPhone 14) | 6 | Offline afvinken lukt, maar waarom moet ik nu al mengen als mijn starter net gevoed is? |
| G5-02 | Bram | 38 | 375x667 (iPhone SE) | 6 | Fijn dat ik niks moet tikken, maar de app doet alsof ik elke dag gevoed heb terwijl Jean in de kast stond te verkommeren. |
| G5-03 | Nadia | 27 | 390x844 (iPhone 14) | 5 | Hij zegt dat ik nu mijn starter moet voeden voor een brood dat gisteren al klaar had moeten zijn? |
| G5-04 | Jeroen | 42 | 320x568 (klein) | 7 | Netjes afgeschermd, behalve als je een komma in de verhouding zet: dan zwijgt hij. |
| G5-05 | Ilse | 35 | 320x568 (klein) | 5 | Een tikfout en ik heb een recept met 2000% zout in mijn lijst, zonder dat de app iets zegt. |
| G5-06 | Wim | 44 | 390x844 (iPhone 14) | 4 | Hij maakt van mijn landbrood een brood van drie uur zonder koude rijs, dat klopt van geen kanten. |
| G5-07 | Sofie | 29 | 430x932 (Plus) | 8 | Als je het netjes aanlevert, maakt hij er echt een goed schema van. |
| G5-08 | Pieter | 39 | 390x844 (iPhone 14) | 6 | Ik zag ineens 08:10 staan en dacht even dat ik me vergist had. |
| G5-09 | Elke | 33 | 375x667 (iPhone SE) | 4 | Ik heb er twee op het aanrecht staan en de app kent er maar één. |
| G5-10 | Kobe | 23 | 320x568 (klein) | 5 | Ik tikte per ongeluk een paar keer en nu heb ik vijf voedingen om half twee. |
| G5-11 | Hanne | 30 | 430x932 (Plus) | 6 | Herladen is geen probleem, maar afvinken doet vreemde dingen met de tijden. |
| G5-12 | Dries | 36 | 390x844 (iPhone 14) | 4 | Ik vond 'ik ben weg' pas toen ik het adres zelf intypte. |
| G5-13 | Lien | 26 | 375x667 (iPhone SE) | 7 | Werkt, maar mijn logboek staat vol met in-uit-in-uit. |
| G5-14 | Arne | 21 | 320x568 (klein) | 6 | Snel klaar, maar hij zegt dat ik op 'Ik begin vandaag' moet tikken en die knop zie ik nergens. |
| G5-15 | Marie | 41 | 390x844 (iPhone 14) | 7 | Opschalen is handig, maar zeg me iets als ik onzin typ. |
| G5-16 | Tom | 45 | 430x932 (Plus) | 7 | De back-up is degelijk beveiligd, de temperatuur niet. |
| G5-17 | Emma | 28 | 375x667 (iPhone SE) | 8 | Slim dat hij mijn tikfout opmerkt. |
| G5-18 | Joris | 34 | 390x844 (iPhone 14) | 5 | Ik moest zeven keer tikken om naar 02:30 te gaan. |
| G5-19 | Ruben | 37 | 430x932 (Plus) | 5 | Ik zoek een cameraknop en krijg een uitleg om tekst te kopiëren. |
| G5-20 | Femke | 24 | 375x667 (iPhone SE) | 8 | Hij zegt gewoon wat ik moet doen, prima. |
