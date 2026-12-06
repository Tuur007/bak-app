import json, collections, statistics as S, random
exec(open('gen.py').read().split("import statistics as S")[0].split("Q={")[0].split("def pains")[0]) if False else None
P=json.load(open('personas.json'))
src=open('gen.py').read()
Q=eval(src[src.index("Q={")+2:src.index("PL={")].strip()) if False else None
ns={}
exec("Q="+src[src.index("Q={")+2:src.index("PL={")],ns); exec("PL="+src[src.index("PL={")+3:src.index("import statistics as S")],ns)
Q,PL=ns['Q'],ns['PL']
random.seed(1)
gem=S.mean(p['score'] for p in P)
groups=[]
for p in P:
    if p['groep'] not in groups: groups.append(p['groep'])
def cnt(k): c=collections.Counter(p[k] for p in P); return c['bruikbaar'],c['deels'],c['nee']
pc=collections.Counter(x for p in P for x in p['pains']); uc=collections.Counter(x for p in P for x in p['plus'])
o=[]
o.append("# SIMULATIE: verzonnen gebruikers (6 december 2026)\n")
o.append("**Dit zijn 100 verzonnen personen, geen echte mensen.** Namen, leeftijden, scores en citaten zijn bedacht. Wat echt is: de schermen en de logica van de app (commit c2aca01) zijn gelezen, en een aantal scenario's is echt doorlopen in Chromium tegen een lokale webbouw (`http://localhost:8096`, geen databank, niets in de echte Supabase of op een preview). De score van elke persona komt uit een vaste regel (basis per groep, aftrek per pijnpunt dat bij haar profiel past, kleine bonus per pluspunt, kleine toevallige spreiding met vaste zaadwaarde) en is dus een schatting van mij, geen meting. Lees dit als een gestructureerde review, niet als onderzoek.\n")
o.append("Vorige ronde: `rapport/persona-test-2026-12-05/LEESMIJ.md` (gemiddeld 5,5/10). Die ronde liep nog tegen de versie van vóór verhouding per voeding, meerdere starters, de knop 'Ik ben weg' op het startscherm en de nieuwe parser.\n")
o.append("**Niet te testen in deze opstelling**: 'Tekst scannen' van iOS (Live Text), echte meldingen, het beginscherm van een iPhone, het datumveld van iOS, schermlezer (VoiceOver zelf; enkel de rollen en labels in de pagina zijn nagekeken), en alles met een account (gezin, koppelen, synchroniseren). Wat daarover staat is gelezen in de code, niet gezien.\n")
o.append("## Uitkomst\n")
o.append(f"- **Gemiddelde score {gem:.1f} op 10** (vorige ronde 5,5). Spreiding 4 tot 7, geen enkele 8 of hoger.")
o.append("- Per groep: "+", ".join(f"{g} {S.mean(p['score'] for p in P if p['groep']==g):.1f}" for g in groups)+".")
o.append("")
o.append("## De drie wensen van de vrouw van Tuur\n")
o.append("| Wens | Bruikbaar | Deels | Nee | Vorige ronde (wil/onverschillig/niet nodig) |\n|---|---|---|---|---|")
o.append("| Recept van een foto | %d | %d | %d | 41 / 46 / 13 |"%cnt('foto'))
o.append("| Verhouding bij het voeden | %d | %d | %d | 39 / 47 / 14 |"%cnt('ver'))
o.append("| Nieuwe starter met 10 g van een oude | %d | %d | %d | 18 / 43 / 39 |"%cnt('ns'))
o.append("\nLet op: de kolommen zijn niet dezelfde vraag. Vorige keer was het 'wil ik dit', nu 'werkt het voor mij zoals het nu is'. Ze zijn dus niet een-op-een te vergelijken.\n")
o.append("- **Foto**: er is geen echte foto-import. Het scherm 'Recept uit je boek' stuurt je naar 'Tekst scannen' (Live Text) van iOS in het plakvak. Dat kon ik hier niet proberen. De tekst die erna komt, wordt goed verwerkt als het een netjes genummerd recept is (getest). Daarom vooral 'deels': wie een rommelig of Engels recept, bakkerspercentages of een oudere iPhone heeft, krijgt er maar half iets uit.")
o.append("- **Verhouding**: werkt en is getest. Keuzeknoppen 1:1:1 tot 1:10:10 plus eigen verhouding, enkel voor die voeding, de standaard verandert niet, 'abc' wordt geweigerd met uitleg, achteraf aan te passen in het logboek. 'Deels' bij wie met percentages rekent en bij wie de keuzeknoppen niet kan lezen (zie klacht 5).")
o.append("- **Nieuwe starter**: de kaart op het starterscherm rekent 10 g plus meel en water uit en je kan hem meteen als extra starter toevoegen (getest, 11 controles slagen). Bruikbaar voor wie meerdere starters houdt; de rest vindt het mooie uitleg zonder behoefte. Beperking: de extra starter heeft geen automatische voeding en geen bakplan.\n")
o.append("## Wat echt is doorlopen (Chromium, lokaal)\n")
o.append("- Welkomscherm op 320 x 568: vier vragen, geen verwijzing meer naar knoppen die niet bestaan.")
o.append("- Startscherm: 'is gevoed' staat op 320 x 568 op ongeveer 800 px (scherm 568, dus onder de vouw), op 390 x 844 op 731 px (net zichtbaar). 'Ik ben weg of later thuis' staat op 1273 tot 1366 px, onderaan.")
o.append("- 'Ik ben weg' werkt zonder geplande bak: 'Later thuis' zegt dan rustig dat er niets te schuiven valt, 'Meerdere dagen' toont dagkiezers en keuzes.")
o.append("- Dubbel tikken op 'is gevoed' noteert één voeding. Andere verhouding 1:2:2 en een getypte '1,5:3:3' worden bewaard, 'abc' wordt geweigerd. Het logboek toont de verhouding per voeding met 'aanpassen'.")
o.append("- Recept plakken: een netjes genummerd Nederlands recept en een Engels recept (levain, retard overnight, preheat) geven een goed schema. Ingrediënten op één regel ('500 gr bloem, 350 ml water') werken voor meel en water. Niet goed: '2 el desem' wordt geen starter (waarschuwing vraagt het zelf in te vullen), 'Laat 2 uur rijzen, vorm' maakt van vormen geen eigen stap, bakkerspercentages geven niets, cups blijven 'niet in gram of ml', en 'Fold every 30 minutes for 3 hours' wordt één stap van 30 minuten (de 3 uur bulk valt weg, schema 15 u 10 in plaats van ongeveer 18).")
o.append("- Oude starter: een startdatum zes maanden terug geeft 'Dag 180' (geen 'Dag 9090' meer) en 'Nog niet helemaal'; de schakelaar 'Jean is al sterk' (op het starterscherm) zet hem op 'Ja, hij lijkt klaar'.")
o.append("- Koude keuken: een recept met 'bij 24 °C' krijgt een temperatuurkiezer; op 16 graden wordt de rijstijd 7 u in plaats van 4 u, met 'Grove schatting: kijk naar het deeg'. De staptitel blijft 'laat 4 uur rijzen bij 24 graden' staan, wat naast '7 u' tegenstrijdig leest.")
o.append("- Planning: 'Nu beginnen' om 06:03 zet de oven op 04:53 de volgende nacht; de pagina waarschuwt nu wel ('4 stappen vallen buiten je thuis-momenten'). Twee stappen snel na elkaar afvinken ('Starter voeden', daarna 'Mengen' terwijl de 5 uur wachttijd niet voorbij is) gaf 'Mengen' om 05:48, vóór 'Starter voeden' om 05:58, en de oven om 23:38 en het brood klaar om 02:08. Dat is minder erg dan vorige keer (de regel voor handstappen met wachttijd werkt), maar niet weg.")
o.append("- Meerdere starters: scenario van de vorige sessie (11 controles) slaagt: aanmaken vanuit Jean, eigen voeding, koelkast, startscherm toont 'Je starters', herladen, verwijderen.")
o.append("- Toegankelijkheid in de pagina: elk hoofdscherm heeft nu koppen (3 tot 9), geen enkel tikdoel onder 44 px, geen knop zonder naam. Maar de twee schakelaars op Starter en Instellingen hebben geen `aria-checked`, en de keuzeknoppen (1:2:2, dagen, thuis-momenten) geven niet door welke gekozen is.")
o.append("- Brood noteren: het scherm Broden toont zonder geplande bak enkel 'Nog geen broden'. Je kan nog altijd geen brood noteren dat je buiten een bakplan bakte.")
o.append("- Zoomen tot 160%: geen horizontaal scrollen.")
o.append("- Geen scriptfouten in de console tijdens alle scenario's.\n")
o.append("## Top 5 klachten (aantal van de 100 persona's, een persona kan bij meer punten tellen)\n")
top=[('P1',),('P4',),('P2',),('P13',),('P15',)]
# kies top5 inhoudelijk: P1,P4,P2,P13,P15 uit telling maar P8,P3 belangrijker? gebruik telling
order=[c for c,_ in pc.most_common()]
for i,c in enumerate(order[:5],1): o.append(f"{i}. **{Q[c]}** ({pc[c]})")
o.append("\nDaarna: "+"; ".join(f"{Q[c]} ({pc[c]})" for c in order[5:9])+".\n")
o.append("## Top 5 pluspunten\n")
for i,(c,n) in enumerate(uc.most_common(5),1): o.append(f"{i}. **{PL[c]}** ({n})")
o.append("")
o.append("## Wat is veranderd tegenover 5,5/10\n")
o.append(f"Gemiddeld {gem:.1f}, dus ongeveer {gem-5.5:+.1f}. Per punt uit de vorige top:\n")
o.append("| Vorige klacht | Nu |\n|---|---|")
rows=[
("'Ik ben weg' niet te vinden zonder bak (~15)","Opgelost: knop op het startscherm en in Plan, werkt zonder bak. Wel onderaan een lange pagina (P8, "+str(pc['P8'])+")."),
("Vroeger afvinken geeft nachtelijke oven (~7)","Deels: handstap met wachttijd wordt gerespecteerd, 'Nu beginnen' waarschuwt voor thuis-momenten. Snel dubbel afvinken geeft nog uren door elkaar (P3, "+str(pc['P3'])+")."),
("Receptparser mist veel (~19)","Deels beter: één regel, 'gr', Engelse recepten gaan goed. Nog niet: percentages, '2 el desem', cups, bulk van 'vouw elk half uur drie uur' (P4, "+str(pc['P4'])+")."),
("Verhouding niet per voeding (~30)","Opgelost, getest."),
("Automatisch voeden: knop weg (~13)","Opgelost: 'is extra gevoed' blijft staan."),
("Welkomtekst noemt knoppen die niet bestaan","Opgelost."),
("Oude starter behandeld als nieuw (20 ervaren bakkers)","Grotendeels opgelost: 'al sterk', geen 'Dag 9090'. Het is wel een schakelaar op het starterscherm, niet in het welkom (P11, "+str(pc['P11'])+")."),
("Schermlezer en groot lettertype (~9)","Deels: koppen zijn er. Schakelaars en keuzeknoppen missen hun status (P5, "+str(pc['P5'])+"); VoiceOver zelf niet getest."),
("'Is gevoed' onder de vouw op klein scherm (~7)","Niet opgelost (P1, "+str(pc['P1'])+"): nog steeds op ~800 px bij 568 px scherm."),
("Onmogelijke invoer aanvaard (~6)","Deels: dubbel tikken en verhouding gecontroleerd; receptcontrole bestaat in de code, in de browser niet opnieuw geprobeerd."),
("Brood noteren enkel via bak (~)","Niet opgelost (P2, "+str(pc['P2'])+")."),
("Tijd instellen kost veel tikken","Iets beter (±1 u en ±15/30 min), nog steeds geen tijdkiezer (P15, "+str(pc['P15'])+")."),
]
for a,b in rows: o.append(f"| {a} | {b} |")
o.append("\nWat de sprong van 5,5 naar ongeveer 6,0 verklaart: de meeste grote klachten zijn weg. Wat hem klein houdt: brood noteren zonder bak, het kleine scherm, de rest van de parser en schermlezergebruikers.\n")
o.append("## Alle 100 persona's (verzonnen)\n")
qs={'P1':["Op mijn kleine scherm moet ik scrollen voor ik kan tikken dat ik voedde.","Ik zocht de voedknop en vond hem pas onderaan."],
'P2':["Mijn brood van vanmorgen kan ik nergens kwijt.","Ik bak al, ik wil gewoon opschrijven wat het werd."],
'P3':["Ik vinkte vroeger af en ineens moest de oven om middernacht aan.","Nu beginnen klopt niet met mijn nachten."],
'P4':["Mijn recept kwam er half uit.","Ik reken in percentages, dat begrijpt hij niet."],
'P5':["Ik hoor niet welke keuze aanstaat.","Ik weet niet of de schakelaar aan staat."],
'P6':["Mijn tweede starter kan nog niet in een bakplan.","Ik mis automatisch voeden bij de tweede starter."],
'P7':["Er staat 4 uur en er wordt 7 uur gerekend, wat is nu juist?","In mijn koude keuken moet ik het deeg toch zelf beoordelen."],
'P8':["Ik ben weg staat wel ergens, maar helemaal onderaan.","Ik moest scrollen om te zeggen dat ik weg ben."],
'P10':["Tekst scannen hangt van mijn telefoon af.","Een foto nemen en klaar, dat was het eigenlijk niet."],
'P11':["Dat mijn starter al sterk is, vond ik pas na zoeken.","Mijn oude starter moet ik zelf als sterk aanduiden."],
'P12':["Ik rekende altijd in 1:1:1, de standaard 1:5:5 stoort.","Percentages graag."],
'P15':["Een uur instellen blijft tikken.","Waarom geen tijdkiezer?"],
'P13':["De startpagina is lang.","Veel kaarten onder elkaar."]}
qp={'U1':["Voeden in één tik, en ongedaan maken, top.","Eén tik klaar."],'U2':["Verhouding per voeding, precies wat ik zocht.","Ik tik 1:2:2 bij die ene voeding, zonder instelling."],'U3':["Eindelijk een weg-knop zonder bak.","Ik ben weg staat nu op het startscherm."],'U4':["Mijn recept plakken gaf een bruikbaar schema.","Het Engelse recept ging verrassend goed."],'U5':["Twee starters naast elkaar, eindelijk.","Elke starter z'n eigen voedingen."],'U6':["Al sterk, dat is eerlijk.","Mijn oude starter wordt nu serieus genomen."],'U7':["Koelkast en opfrissen kloppen met mijn boek.","Temperatuur rekent mee."],'U8':["De uitleg is eerlijk: jij beslist.","Fijn dat de woorden uitgelegd worden."]}
for g in groups:
    ps=[p for p in P if p['groep']==g]
    o.append(f"### {g} (gemiddeld {S.mean(p['score'] for p in ps):.1f} op 10)\n")
    o.append("| # | Naam | Scherm | Score | Foto/Verh./Nieuwe | Citaat (verzonnen) |\n|---|---|---|---|---|---|")
    for i,p in enumerate(ps,1):
        q=random.choice(qs[p['pains'][0]]) if p['pains'] else random.choice(qp[p['plus'][0]])
        tag=''
        o.append(f"| {g[:2].upper()}-{i:02d} | {p['naam']} | {p['breedte']}x{p['hoogte']} | {p['score']} | {p['foto'][0]}/{p['ver'][0]}/{p['ns'][0]} | {q} |")
    o.append("")
o.append("Afkorting wensen: b = bruikbaar, d = deels, n = nee, in de volgorde foto, verhouding, nieuwe starter.\n")
o.append("## Bestanden\n- `data/personas.json`: alle personen met profielkenmerken, score, wensen, pijnpunten en pluspunten.\n- `shots/`: schermafbeeldingen van de doorlopen scenario's (320 en 390 px).\n- `scripts/`: de Playwright-scripts en de generator van de persona's.\n")
open('/home/user/bak-app/rapport/persona-test-2026-12-06/LEESMIJ.md','w').write("\n".join(o))
