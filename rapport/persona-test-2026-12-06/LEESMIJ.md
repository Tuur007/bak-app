# SIMULATIE: verzonnen gebruikers (6 december 2026)

**Dit zijn 100 verzonnen personen, geen echte mensen.** Namen, leeftijden, scores en citaten zijn bedacht. Wat echt is: de schermen en de logica van de app (commit c2aca01) zijn gelezen, en een aantal scenario's is echt doorlopen in Chromium tegen een lokale webbouw (`http://localhost:8096`, geen databank, niets in de echte Supabase of op een preview). De score van elke persona komt uit een vaste regel (basis per groep, aftrek per pijnpunt dat bij haar profiel past, kleine bonus per pluspunt, kleine toevallige spreiding met vaste zaadwaarde) en is dus een schatting van mij, geen meting. Lees dit als een gestructureerde review, niet als onderzoek.

Vorige ronde: `rapport/persona-test-2026-12-05/LEESMIJ.md` (gemiddeld 5,5/10). Die ronde liep nog tegen de versie van vóór verhouding per voeding, meerdere starters, de knop 'Ik ben weg' op het startscherm en de nieuwe parser.

**Niet te testen in deze opstelling**: 'Tekst scannen' van iOS (Live Text), echte meldingen, het beginscherm van een iPhone, het datumveld van iOS, schermlezer (VoiceOver zelf; enkel de rollen en labels in de pagina zijn nagekeken), en alles met een account (gezin, koppelen, synchroniseren). Wat daarover staat is gelezen in de code, niet gezien.

## Uitkomst

- **Gemiddelde score 6.0 op 10** (vorige ronde 5,5). Spreiding 4 tot 7, geen enkele 8 of hoger.
- Per groep: Beginners 6.6, Vaste bakkers 5.6, iPhone-nieuwelingen 5.5, Gezin met twee personen 6.3, Engelse recepten 6.3, Meerdere starters 6.7, Slechtziend en schermlezer 4.9, Koude keuken 6.0, Drukke werkenden en ouderen 5.9.

## De drie wensen van de vrouw van Tuur

| Wens | Bruikbaar | Deels | Nee | Vorige ronde (wil/onverschillig/niet nodig) |
|---|---|---|---|---|
| Recept van een foto | 13 | 70 | 17 | 41 / 46 / 13 |
| Verhouding bij het voeden | 59 | 36 | 5 | 39 / 47 / 14 |
| Nieuwe starter met 10 g van een oude | 30 | 37 | 33 | 18 / 43 / 39 |

Let op: de kolommen zijn niet dezelfde vraag. Vorige keer was het 'wil ik dit', nu 'werkt het voor mij zoals het nu is'. Ze zijn dus niet een-op-een te vergelijken.

- **Foto**: er is geen echte foto-import. Het scherm 'Recept uit je boek' stuurt je naar 'Tekst scannen' (Live Text) van iOS in het plakvak. Dat kon ik hier niet proberen. De tekst die erna komt, wordt goed verwerkt als het een netjes genummerd recept is (getest). Daarom vooral 'deels': wie een rommelig of Engels recept, bakkerspercentages of een oudere iPhone heeft, krijgt er maar half iets uit.
- **Verhouding**: werkt en is getest. Keuzeknoppen 1:1:1 tot 1:10:10 plus eigen verhouding, enkel voor die voeding, de standaard verandert niet, 'abc' wordt geweigerd met uitleg, achteraf aan te passen in het logboek. 'Deels' bij wie met percentages rekent en bij wie de keuzeknoppen niet kan lezen (zie klacht 5).
- **Nieuwe starter**: de kaart op het starterscherm rekent 10 g plus meel en water uit en je kan hem meteen als extra starter toevoegen (getest, 11 controles slagen). Bruikbaar voor wie meerdere starters houdt; de rest vindt het mooie uitleg zonder behoefte. Beperking: de extra starter heeft geen automatische voeding en geen bakplan.

## Wat echt is doorlopen (Chromium, lokaal)

- Welkomscherm op 320 x 568: vier vragen, geen verwijzing meer naar knoppen die niet bestaan.
- Startscherm: 'is gevoed' staat op 320 x 568 op ongeveer 800 px (scherm 568, dus onder de vouw), op 390 x 844 op 731 px (net zichtbaar). 'Ik ben weg of later thuis' staat op 1273 tot 1366 px, onderaan.
- 'Ik ben weg' werkt zonder geplande bak: 'Later thuis' zegt dan rustig dat er niets te schuiven valt, 'Meerdere dagen' toont dagkiezers en keuzes.
- Dubbel tikken op 'is gevoed' noteert één voeding. Andere verhouding 1:2:2 en een getypte '1,5:3:3' worden bewaard, 'abc' wordt geweigerd. Het logboek toont de verhouding per voeding met 'aanpassen'.
- Recept plakken: een netjes genummerd Nederlands recept en een Engels recept (levain, retard overnight, preheat) geven een goed schema. Ingrediënten op één regel ('500 gr bloem, 350 ml water') werken voor meel en water. Niet goed: '2 el desem' wordt geen starter (waarschuwing vraagt het zelf in te vullen), 'Laat 2 uur rijzen, vorm' maakt van vormen geen eigen stap, bakkerspercentages geven niets, cups blijven 'niet in gram of ml', en 'Fold every 30 minutes for 3 hours' wordt één stap van 30 minuten (de 3 uur bulk valt weg, schema 15 u 10 in plaats van ongeveer 18).
- Oude starter: een startdatum zes maanden terug geeft 'Dag 180' (geen 'Dag 9090' meer) en 'Nog niet helemaal'; de schakelaar 'Jean is al sterk' (op het starterscherm) zet hem op 'Ja, hij lijkt klaar'.
- Koude keuken: een recept met 'bij 24 °C' krijgt een temperatuurkiezer; op 16 graden wordt de rijstijd 7 u in plaats van 4 u, met 'Grove schatting: kijk naar het deeg'. De staptitel blijft 'laat 4 uur rijzen bij 24 graden' staan, wat naast '7 u' tegenstrijdig leest.
- Planning: 'Nu beginnen' om 06:03 zet de oven op 04:53 de volgende nacht; de pagina waarschuwt nu wel ('4 stappen vallen buiten je thuis-momenten'). Twee stappen snel na elkaar afvinken ('Starter voeden', daarna 'Mengen' terwijl de 5 uur wachttijd niet voorbij is) gaf 'Mengen' om 05:48, vóór 'Starter voeden' om 05:58, en de oven om 23:38 en het brood klaar om 02:08. Dat is minder erg dan vorige keer (de regel voor handstappen met wachttijd werkt), maar niet weg.
- Meerdere starters: scenario van de vorige sessie (11 controles) slaagt: aanmaken vanuit Jean, eigen voeding, koelkast, startscherm toont 'Je starters', herladen, verwijderen.
- Toegankelijkheid in de pagina: elk hoofdscherm heeft nu koppen (3 tot 9), geen enkel tikdoel onder 44 px, geen knop zonder naam. Maar de twee schakelaars op Starter en Instellingen hebben geen `aria-checked`, en de keuzeknoppen (1:2:2, dagen, thuis-momenten) geven niet door welke gekozen is.
- Brood noteren: het scherm Broden toont zonder geplande bak enkel 'Nog geen broden'. Je kan nog altijd geen brood noteren dat je buiten een bakplan bakte.
- Zoomen tot 160%: geen horizontaal scrollen.
- Geen scriptfouten in de console tijdens alle scenario's.

## Top 5 klachten (aantal van de 100 persona's, een persona kan bij meer punten tellen)

1. **De knop "is gevoed" staat op mijn kleine scherm onder de vouw.** (45)
2. **Mijn recept kwam er half uit (percentages, "2 el desem", of de bulk van "vouw elk half uur drie uur" ontbrak).** (44)
3. **Mijn brood van vanmorgen kan ik nergens opschrijven zonder eerst een bak te plannen.** (43)
4. **De startpagina is lang: negen kaarten onder elkaar.** (28)
5. **Een uur instellen blijft tikken op plus en min.** (23)

Daarna: "Ik ben weg" staat helemaal onderaan een lange startpagina. (18); Na "Nu beginnen" of snel afvinken komt de oven toch weer midden in de nacht. (16); Dat mijn oude starter al sterk is, moet ik zelf bij Jean zoeken. (15); "Tekst scannen" hangt van mijn iPhone af, een echte foto kan ik niet gebruiken. (11).

## Top 5 pluspunten

1. **Voeden in één tik met Ongedaan maken, dubbel tikken noteert één voeding.** (100)
2. **Een andere verhouding per voeding, keuzeknoppen of zelf typen, achteraf aan te passen.** (72)
3. **"Ik ben weg" werkt ook zonder geplande bak.** (58)
4. **Koelkast, opfrissen en rijstijd bij je keukentemperatuur.** (39)
5. **De woordenlijst en de eerlijke teksten (jij beslist).** (36)

## Wat is veranderd tegenover 5,5/10

Gemiddeld 6.0, dus ongeveer +0.5. Per punt uit de vorige top:

| Vorige klacht | Nu |
|---|---|
| 'Ik ben weg' niet te vinden zonder bak (~15) | Opgelost: knop op het startscherm en in Plan, werkt zonder bak. Wel onderaan een lange pagina (P8, 18). |
| Vroeger afvinken geeft nachtelijke oven (~7) | Deels: handstap met wachttijd wordt gerespecteerd, 'Nu beginnen' waarschuwt voor thuis-momenten. Snel dubbel afvinken geeft nog uren door elkaar (P3, 16). |
| Receptparser mist veel (~19) | Deels beter: één regel, 'gr', Engelse recepten gaan goed. Nog niet: percentages, '2 el desem', cups, bulk van 'vouw elk half uur drie uur' (P4, 44). |
| Verhouding niet per voeding (~30) | Opgelost, getest. |
| Automatisch voeden: knop weg (~13) | Opgelost: 'is extra gevoed' blijft staan. |
| Welkomtekst noemt knoppen die niet bestaan | Opgelost. |
| Oude starter behandeld als nieuw (20 ervaren bakkers) | Grotendeels opgelost: 'al sterk', geen 'Dag 9090'. Het is wel een schakelaar op het starterscherm, niet in het welkom (P11, 15). |
| Schermlezer en groot lettertype (~9) | Deels: koppen zijn er. Schakelaars en keuzeknoppen missen hun status (P5, 10); VoiceOver zelf niet getest. |
| 'Is gevoed' onder de vouw op klein scherm (~7) | Niet opgelost (P1, 45): nog steeds op ~800 px bij 568 px scherm. |
| Onmogelijke invoer aanvaard (~6) | Deels: dubbel tikken en verhouding gecontroleerd; receptcontrole bestaat in de code, in de browser niet opnieuw geprobeerd. |
| Brood noteren enkel via bak (~) | Niet opgelost (P2, 43). |
| Tijd instellen kost veel tikken | Iets beter (±1 u en ±15/30 min), nog steeds geen tijdkiezer (P15, 23). |

Wat de sprong van 5,5 naar ongeveer 6,0 verklaart: de meeste grote klachten zijn weg. Wat hem klein houdt: brood noteren zonder bak, het kleine scherm, de rest van de parser en schermlezergebruikers.

## Alle 100 persona's (verzonnen)

### Beginners (gemiddeld 6.6 op 10)

| # | Naam | Scherm | Score | Foto/Verh./Nieuwe | Citaat (verzonnen) |
|---|---|---|---|---|---|
| BE-01 | Hanne Peeters | 320x568 | 6 | d/b/n | Op mijn kleine scherm moet ik scrollen voor ik kan tikken dat ik voedde. |
| BE-02 | Tine Smets | 375x667 | 6 | b/d/d | Op mijn kleine scherm moet ik scrollen voor ik kan tikken dat ik voedde. |
| BE-03 | Lars Quintyn | 320x568 | 6 | d/b/n | Ik zocht de voedknop en vond hem pas onderaan. |
| BE-04 | Bram Wuyts | 390x844 | 7 | b/b/n | Mijn recept kwam er half uit. |
| BE-05 | Kato Wuyts | 320x568 | 7 | d/d/b | Ik zocht de voedknop en vond hem pas onderaan. |
| BE-06 | Cato Jacobs | 375x667 | 6 | d/d/d | Ik zocht de voedknop en vond hem pas onderaan. |
| BE-07 | Veerle Hertogs | 390x844 | 7 | b/b/b | Ik reken in percentages, dat begrijpt hij niet. |
| BE-08 | Eva Coppens | 430x932 | 7 | n/d/d | Ik moest scrollen om te zeggen dat ik weg ben. |
| BE-09 | Yelle Zeeuws | 390x844 | 7 | n/n/b | Dat mijn starter al sterk is, vond ik pas na zoeken. |
| BE-10 | Hanne Bogaert | 320x568 | 6 | d/n/d | Op mijn kleine scherm moet ik scrollen voor ik kan tikken dat ik voedde. |
| BE-11 | Quinten Evers | 375x667 | 6 | d/b/n | Ik zocht de voedknop en vond hem pas onderaan. |
| BE-12 | Veerle Nuyts | 430x932 | 7 | n/n/d | De startpagina is lang. |
| BE-13 | Arne Coppens | 430x932 | 7 | d/d/b | Ik moest scrollen om te zeggen dat ik weg ben. |
| BE-14 | Hanne Lemmens | 430x932 | 7 | d/d/b | Eén tik klaar. |
| BE-15 | Jorre Wuyts | 375x667 | 7 | d/b/b | Op mijn kleine scherm moet ik scrollen voor ik kan tikken dat ik voedde. |

### Vaste bakkers (gemiddeld 5.6 op 10)

| # | Naam | Scherm | Score | Foto/Verh./Nieuwe | Citaat (verzonnen) |
|---|---|---|---|---|---|
| VA-01 | Ulrike Lemmens | 390x844 | 6 | d/b/d | Ik reken in percentages, dat begrijpt hij niet. |
| VA-02 | Gilles Bogaert | 375x667 | 6 | d/b/n | Ik reken in percentages, dat begrijpt hij niet. |
| VA-03 | Quinten Jacobs | 375x667 | 5 | d/b/b | Mijn recept kwam er half uit. |
| VA-04 | Daan Evers | 430x932 | 6 | d/d/n | Mijn recept kwam er half uit. |
| VA-05 | Sander Wuyts | 375x667 | 6 | b/b/b | Ik reken in percentages, dat begrijpt hij niet. |
| VA-06 | Daan Zeeuws | 390x844 | 6 | d/d/d | Mijn recept kwam er half uit. |
| VA-07 | Xavi Famaey | 430x932 | 6 | d/b/b | Mijn recept kwam er half uit. |
| VA-08 | Quinten Bogaert | 430x932 | 5 | d/b/d | Mijn recept kwam er half uit. |
| VA-09 | Lars Thys | 390x844 | 6 | d/b/n | Mijn recept kwam er half uit. |
| VA-10 | Tine Thys | 390x844 | 5 | d/b/b | Ik reken in percentages, dat begrijpt hij niet. |
| VA-11 | Lars Jacobs | 390x844 | 5 | d/b/n | Mijn recept kwam er half uit. |
| VA-12 | Niels Smets | 375x667 | 5 | d/b/n | Ik reken in percentages, dat begrijpt hij niet. |
| VA-13 | Wout Famaey | 375x667 | 6 | b/b/n | Mijn recept kwam er half uit. |
| VA-14 | Xavi De Wolf | 390x844 | 6 | d/b/n | Mijn recept kwam er half uit. |
| VA-15 | Anke Goossens | 375x667 | 5 | d/b/d | Ik reken in percentages, dat begrijpt hij niet. |

### iPhone-nieuwelingen (gemiddeld 5.5 op 10)

| # | Naam | Scherm | Score | Foto/Verh./Nieuwe | Citaat (verzonnen) |
|---|---|---|---|---|---|
| IP-01 | Sander Maes | 390x844 | 6 | n/d/d | Een foto nemen en klaar, dat was het eigenlijk niet. |
| IP-02 | Pien Yperman | 390x844 | 6 | n/b/d | Tekst scannen hangt van mijn telefoon af. |
| IP-03 | Roos Nuyts | 390x844 | 6 | d/b/n | Ik reken in percentages, dat begrijpt hij niet. |
| IP-04 | Pien Goossens | 375x667 | 6 | d/b/d | Op mijn kleine scherm moet ik scrollen voor ik kan tikken dat ik voedde. |
| IP-05 | Fons Goossens | 375x667 | 5 | d/d/n | Op mijn kleine scherm moet ik scrollen voor ik kan tikken dat ik voedde. |
| IP-06 | Dirk Roels | 320x568 | 5 | b/b/n | Ik zocht de voedknop en vond hem pas onderaan. |
| IP-07 | Niels Jacobs | 375x667 | 5 | d/d/d | Ik zocht de voedknop en vond hem pas onderaan. |
| IP-08 | Hanne De Wolf | 375x667 | 5 | d/n/d | Op mijn kleine scherm moet ik scrollen voor ik kan tikken dat ik voedde. |
| IP-09 | Sander Uyttenhove | 390x844 | 6 | d/d/d | Ik reken in percentages, dat begrijpt hij niet. |
| IP-10 | Zita Evers | 320x568 | 5 | b/n/b | Op mijn kleine scherm moet ik scrollen voor ik kan tikken dat ik voedde. |

### Gezin met twee personen (gemiddeld 6.3 op 10)

| # | Naam | Scherm | Score | Foto/Verh./Nieuwe | Citaat (verzonnen) |
|---|---|---|---|---|---|
| GE-01 | Wout Thys | 390x844 | 7 | d/b/b | Een uur instellen blijft tikken. |
| GE-02 | Wout Ilegems | 430x932 | 6 | b/b/d | Ik reken in percentages, dat begrijpt hij niet. |
| GE-03 | Pien Wuyts | 375x667 | 6 | b/b/b | Ik vinkte vroeger af en ineens moest de oven om middernacht aan. |
| GE-04 | Anke Hertogs | 390x844 | 7 | d/b/d | Veel kaarten onder elkaar. |
| GE-05 | Mira Knaepen | 375x667 | 6 | b/b/d | Nu beginnen klopt niet met mijn nachten. |
| GE-06 | Eva Bogaert | 375x667 | 6 | n/b/d | Ik vinkte vroeger af en ineens moest de oven om middernacht aan. |
| GE-07 | Anke Verhaegen | 430x932 | 6 | b/b/b | Nu beginnen klopt niet met mijn nachten. |
| GE-08 | Roos Hertogs | 375x667 | 6 | b/b/d | Nu beginnen klopt niet met mijn nachten. |
| GE-09 | Yelle Goossens | 390x844 | 7 | d/b/d | Nu beginnen klopt niet met mijn nachten. |
| GE-10 | Gilles Yperman | 375x667 | 6 | n/b/b | Ik zocht de voedknop en vond hem pas onderaan. |

### Engelse recepten (gemiddeld 6.3 op 10)

| # | Naam | Scherm | Score | Foto/Verh./Nieuwe | Citaat (verzonnen) |
|---|---|---|---|---|---|
| EN-01 | Octaaf Roels | 393x852 | 6 | d/b/n | Mijn recept kwam er half uit. |
| EN-02 | Sander Verhaegen | 390x844 | 6 | d/b/d | Ik reken in percentages, dat begrijpt hij niet. |
| EN-03 | Niels Famaey | 393x852 | 6 | d/d/n | Mijn recept kwam er half uit. |
| EN-04 | Ide Peeters | 393x852 | 7 | d/b/d | Ik reken in percentages, dat begrijpt hij niet. |
| EN-05 | Mira Yperman | 393x852 | 6 | d/b/n | Ik reken in percentages, dat begrijpt hij niet. |
| EN-06 | Zita Jacobs | 393x852 | 6 | d/b/n | Mijn recept kwam er half uit. |
| EN-07 | Anke Uyttenhove | 430x932 | 6 | d/d/d | Ik reken in percentages, dat begrijpt hij niet. |
| EN-08 | Veerle Wuyts | 390x844 | 7 | d/b/n | Ik reken in percentages, dat begrijpt hij niet. |
| EN-09 | Chloe De Wolf | 393x852 | 6 | d/b/b | Mijn recept kwam er half uit. |
| EN-10 | Sander Nuyts | 430x932 | 7 | d/d/b | Ik reken in percentages, dat begrijpt hij niet. |

### Meerdere starters (gemiddeld 6.7 op 10)

| # | Naam | Scherm | Score | Foto/Verh./Nieuwe | Citaat (verzonnen) |
|---|---|---|---|---|---|
| ME-01 | Ide Nuyts | 375x667 | 7 | n/b/b | Mijn tweede starter kan nog niet in een bakplan. |
| ME-02 | Kato Evers | 390x844 | 7 | n/b/b | Mijn tweede starter kan nog niet in een bakplan. |
| ME-03 | Zita Goossens | 390x844 | 6 | n/b/b | Ik mis automatisch voeden bij de tweede starter. |
| ME-04 | Arne Roels | 375x667 | 7 | n/b/b | Ik mis automatisch voeden bij de tweede starter. |
| ME-05 | Sander Thys | 375x667 | 6 | n/b/b | Ik mis automatisch voeden bij de tweede starter. |
| ME-06 | Daan Jacobs | 430x932 | 7 | d/b/b | Mijn tweede starter kan nog niet in een bakplan. |
| ME-07 | Chloe Bogaert | 390x844 | 7 | d/b/b | Ik mis automatisch voeden bij de tweede starter. |
| ME-08 | Dirk Hertogs | 430x932 | 7 | d/b/b | Mijn tweede starter kan nog niet in een bakplan. |
| ME-09 | Dirk Aerts | 375x667 | 6 | d/b/b | Ik mis automatisch voeden bij de tweede starter. |
| ME-10 | Jorre Peeters | 430x932 | 7 | d/b/b | Ik mis automatisch voeden bij de tweede starter. |

### Slechtziend en schermlezer (gemiddeld 4.9 op 10)

| # | Naam | Scherm | Score | Foto/Verh./Nieuwe | Citaat (verzonnen) |
|---|---|---|---|---|---|
| SL-01 | Zita Quintyn | 390x844 | 4 | d/d/n | Ik hoor niet welke keuze aanstaat. |
| SL-02 | Xavi Ilegems | 430x932 | 5 | d/d/n | Ik hoor niet welke keuze aanstaat. |
| SL-03 | Lars Aerts | 430x932 | 5 | d/d/d | Ik hoor niet welke keuze aanstaat. |
| SL-04 | Sander Knaepen | 375x667 | 5 | d/d/d | Ik hoor niet welke keuze aanstaat. |
| SL-05 | Lars Verhaegen | 375x667 | 5 | d/d/d | Ik hoor niet welke keuze aanstaat. |
| SL-06 | Bo Op de Beeck | 390x844 | 5 | d/d/d | Ik hoor niet welke keuze aanstaat. |
| SL-07 | Zita Ilegems | 375x667 | 5 | d/d/d | Ik weet niet of de schakelaar aan staat. |
| SL-08 | Anke Jacobs | 430x932 | 5 | d/d/n | Ik weet niet of de schakelaar aan staat. |
| SL-09 | Eva Peeters | 390x844 | 5 | d/d/n | Ik weet niet of de schakelaar aan staat. |
| SL-10 | Octaaf Coppens | 430x932 | 5 | d/d/d | Ik weet niet of de schakelaar aan staat. |

### Koude keuken (gemiddeld 6.0 op 10)

| # | Naam | Scherm | Score | Foto/Verh./Nieuwe | Citaat (verzonnen) |
|---|---|---|---|---|---|
| KO-01 | Ulrike Wuyts | 375x667 | 6 | d/b/n | Ik reken in percentages, dat begrijpt hij niet. |
| KO-02 | Bo Maes | 390x844 | 7 | d/b/d | Mijn recept kwam er half uit. |
| KO-03 | Kato Lemmens | 390x844 | 6 | d/b/n | Ik reken in percentages, dat begrijpt hij niet. |
| KO-04 | Bram Bogaert | 430x932 | 6 | d/b/b | Mijn recept kwam er half uit. |
| KO-05 | Tine Zeeuws | 390x844 | 6 | d/b/n | Mijn recept kwam er half uit. |
| KO-06 | Gilles Peeters | 375x667 | 5 | d/b/n | Ik reken in percentages, dat begrijpt hij niet. |
| KO-07 | Gilles Ilegems | 390x844 | 6 | n/b/b | Er staat 4 uur en er wordt 7 uur gerekend, wat is nu juist? |
| KO-08 | Bram Smets | 430x932 | 6 | d/d/d | Ik reken in percentages, dat begrijpt hij niet. |
| KO-09 | Dirk Coppens | 390x844 | 6 | d/d/d | Ik reken in percentages, dat begrijpt hij niet. |
| KO-10 | Dirk Yperman | 430x932 | 6 | d/d/d | Mijn recept kwam er half uit. |

### Drukke werkenden en ouderen (gemiddeld 5.9 op 10)

| # | Naam | Scherm | Score | Foto/Verh./Nieuwe | Citaat (verzonnen) |
|---|---|---|---|---|---|
| DR-01 | Hanne Roels | 320x568 | 6 | d/d/n | Ik zocht de voedknop en vond hem pas onderaan. |
| DR-02 | Niels Aerts | 430x932 | 6 | n/d/n | Nu beginnen klopt niet met mijn nachten. |
| DR-03 | Kato Roels | 390x844 | 6 | n/b/n | Nu beginnen klopt niet met mijn nachten. |
| DR-04 | Lars Bogaert | 375x667 | 6 | n/d/d | Nu beginnen klopt niet met mijn nachten. |
| DR-05 | Wout Bogaert | 430x932 | 6 | n/b/n | Nu beginnen klopt niet met mijn nachten. |
| DR-06 | Quinten Ilegems | 320x568 | 6 | d/d/n | Op mijn kleine scherm moet ik scrollen voor ik kan tikken dat ik voedde. |
| DR-07 | Chloe Verhaegen | 320x568 | 5 | d/d/n | Ik zocht de voedknop en vond hem pas onderaan. |
| DR-08 | Hanne Evers | 375x667 | 6 | b/d/d | Nu beginnen klopt niet met mijn nachten. |
| DR-09 | Arne Smets | 320x568 | 6 | d/d/b | Op mijn kleine scherm moet ik scrollen voor ik kan tikken dat ik voedde. |
| DR-10 | Dirk Jacobs | 375x667 | 6 | d/d/d | Ik vinkte vroeger af en ineens moest de oven om middernacht aan. |

Afkorting wensen: b = bruikbaar, d = deels, n = nee, in de volgorde foto, verhouding, nieuwe starter.

## Bestanden
- `data/personas.json`: alle personen met profielkenmerken, score, wensen, pijnpunten en pluspunten.
- `shots/`: schermafbeeldingen van de doorlopen scenario's (320 en 390 px).
- `scripts/`: de Playwright-scripts en de generator van de persona's.
