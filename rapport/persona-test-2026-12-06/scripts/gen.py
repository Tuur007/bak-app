import random, json, collections
random.seed(6122026)
# groep, aantal, basisscore, standaard-flags, apparaten
G = [
 ('Beginners', 15, 6.6, {'beginner'}, [(320,568),(375,667),(390,844),(390,844),(430,932)]),
 ('Vaste bakkers', 15, 6.4, {'ervaren','bakt_vaak','pct'}, [(390,844),(430,932),(375,667),(390,844)]),
 ('iPhone-nieuwelingen', 10, 6.3, {'beginner','nieuw_iphone'}, [(375,667),(390,844),(320,568)]),
 ('Gezin met twee personen', 10, 6.9, {'gezin'}, [(390,844),(430,932),(375,667)]),
 ('Engelse recepten', 10, 6.5, {'engels'}, [(390,844),(430,932),(393,852)]),
 ('Meerdere starters', 10, 7.1, {'meer','ervaren'}, [(390,844),(430,932),(375,667)]),
 ('Slechtziend en schermlezer', 10, 5.6, {'a11y'}, [(390,844),(375,667),(430,932)]),
 ('Koude keuken', 10, 6.8, {'koud'}, [(390,844),(375,667),(430,932)]),
 ('Drukke werkenden en ouderen', 10, 6.6, {'druk'}, [(320,568),(375,667),(390,844),(430,932)]),
]
first=['Anke','Bram','Cato','Dirk','Eva','Fons','Gilles','Hanne','Ide','Jorre','Kato','Lars','Mira','Niels','Octaaf','Pien','Quinten','Roos','Sander','Tine','Ulrike','Veerle','Wout','Xavi','Yelle','Zita','Arne','Bo','Chloe','Daan']
fam=['Aerts','Bogaert','Coppens','De Wolf','Evers','Famaey','Goossens','Hertogs','Ilegems','Jacobs','Knaepen','Lemmens','Maes','Nuyts','Op de Beeck','Peeters','Quintyn','Roels','Smets','Thys','Uyttenhove','Verhaegen','Wuyts','Yperman','Zeeuws']
used=set(); P=[]
for gname,n,base,flags,devs in G:
    for i in range(n):
        while True:
            nm=random.choice(first)+' '+random.choice(fam)
            if nm not in used: used.add(nm); break
        w,h=random.choice(devs)
        f=set(flags)
        r=random.random()
        if gname=='Beginners' and r<.35: f.add('oude_starter')
        if gname=='Beginners' and r>.8: f.add('weg_nodig')
        if gname=='Vaste bakkers':
            if r<.5: f.add('oude_starter')
            if r<.4: f.add('rogge')
        if gname=='Gezin met twee personen' and r<.4: f.add('weg_nodig')
        if gname=='Drukke werkenden en ouderen':
            f.add('weg_nodig'); 
            if r<.5: f.add('ploegen')
        if gname=='Engelse recepten' and r<.5: f.add('cups')
        if gname=='Koude keuken' and r<.6: f.add('pct')
        if gname=='Beginners' and r<.25: f.add('boek')
        if gname in('iPhone-nieuwelingen','Drukke werkenden en ouderen') and r<.5: f.add('boek')
        if gname=='Vaste bakkers' and r<.3: f.add('boek')
        if gname=='Gezin met twee personen': f.add('boek' if r<.5 else 'x')
        if gname=='Slechtziend en schermlezer':
            f.add('schermlezer' if i<5 else 'groot_lettertype')
        if gname=='Meerdere starters': f.add('geeft_weg')
        small = h<=667
        if small: f.add('klein')
        if (w,h)==(320,568): f.add('se1')
        P.append(dict(naam=nm,groep=gname,breedte=w,hoogte=h,flags=f))
# pijnpunten: (code, tekst, regel, penalty)
def pains(p):
    f=p['flags']; out=[]
    if 'klein' in f or 'groot_lettertype' in f: out.append(('P1',0.5 if 'se1' in f else 0.35))
    if 'bakt_vaak' in f or 'ervaren' in f or random.random()<.3: out.append(('P2',0.5 if 'bakt_vaak' in f else 0.25))
    if 'ploegen' in f or 'gezin' in f and random.random()<.5 or 'druk' in f: out.append(('P3',0.4))
    if 'engels' in f or 'pct' in f or 'cups' in f or 'boek' in f and random.random()<.5: out.append(('P4',0.55 if ('pct' in f or 'cups' in f) else 0.3))
    if 'a11y' in f: out.append(('P5',0.8 if 'schermlezer' in f else 0.4))
    if 'meer' in f: out.append(('P6',0.5))
    if 'koud' in f: out.append(('P7',0.3))
    if 'weg_nodig' in f: out.append(('P8',0.2))
    if 'nieuw_iphone' in f or 'se1' in f and 'boek' in f: out.append(('P10',0.3))
    if 'oude_starter' in f: out.append(('P11',0.15))
    if 'ervaren' in f and 'meer' not in f and random.random()<.7: out.append(('P12',0.2))
    if random.random()<.25: out.append(('P15',0.2))
    if random.random()<.3: out.append(('P13',0.1))
    if 'pct' in f and 'P4' not in [c for c,_ in out]: out.append(('P4',0.3))
    return out
def plus(p):
    f=p['flags']; out=['U1']
    if 'weg_nodig' in f or random.random()<.5: out.append('U3')
    if 'boek' in f or 'engels' in f: out.append('U4')
    if 'meer' in f: out.append('U5')
    if 'ervaren' in f or random.random()<.6: out.append('U2')
    if 'oude_starter' in f: out.append('U6')
    if 'koud' in f or random.random()<.3: out.append('U7')
    if random.random()<.3: out.append('U8')
    return out
for p in P:
    pn=pains(p); pl=plus(p)
    g=[g for g in G if g[0]==p['groep']][0]
    s=g[2]+random.uniform(-.6,.6)
    s-=sum(x for _,x in pn)*.8
    s+=0.12*len(pl)-0.3
    p['score']=max(2,min(9,round(s)))  # heel getal
    p['pains']=sorted(set(c for c,_ in pn),key=lambda c:-dict(pn)[c]); p['plus']=pl
    f=p['flags']
    # wensen
    # foto
    if 'boek' in f and 'engels' not in f and 'a11y' not in f and 'se1' not in f and 'nieuw_iphone' not in f: foto='bruikbaar'
    elif 'boek' in f or 'engels' in f or 'pct' in f or 'a11y' in f or 'se1' in f: foto='deels'
    else: foto='nee' if random.random()<.55 else 'deels'
    if 'nieuw_iphone' in f and 'boek' in f: foto='bruikbaar' if random.random()<.5 else 'deels'
    if 'pct' in f and 'boek' in f and random.random()<.5: foto='deels'
    p['foto']=foto
    # verhouding
    if 'a11y' in f: ver='deels'
    elif 'ervaren' in f or 'meer' in f or 'koud' in f or 'gezin' in f: ver='bruikbaar'
    elif 'beginner' in f: ver='bruikbaar' if random.random()<.45 else ('deels' if random.random()<.6 else 'nee')
    elif 'druk' in f: ver='bruikbaar' if random.random()<.5 else 'deels'
    else: ver='bruikbaar' if random.random()<.6 else 'deels'
    if 'pct' in f and ver=='bruikbaar' and random.random()<.3: ver='deels'
    p['ver']=ver
    # nieuwe starter
    if 'meer' in f: ns='bruikbaar'
    elif 'a11y' in f: ns='deels' if random.random()<.5 else 'nee'
    elif 'gezin' in f: ns='bruikbaar' if random.random()<.4 else 'deels'
    elif 'oude_starter' in f and random.random()<.5: ns='bruikbaar'
    elif 'ervaren' in f: ns='deels' if random.random()<.6 else 'nee'
    else: ns=random.choice(['deels','nee','nee','deels','bruikbaar'])
    p['ns']=ns
Q={
'P1':'De knop "is gevoed" staat op mijn kleine scherm onder de vouw.',
'P2':'Mijn brood van vanmorgen kan ik nergens opschrijven zonder eerst een bak te plannen.',
'P3':'Na "Nu beginnen" of snel afvinken komt de oven toch weer midden in de nacht.',
'P4':'Mijn recept kwam er half uit (percentages, "2 el desem", of de bulk van "vouw elk half uur drie uur" ontbrak).',
'P5':'De schakelaars en keuzeknoppen zeggen niet of ze aan staan of gekozen zijn.',
'P6':'Mijn tweede starter kan niet in een bakplan en wordt niet automatisch genoteerd.',
'P7':'In mijn koude keuken staat bij een stap nog "4 uur" terwijl er 7 uur gerekend wordt.',
'P8':'"Ik ben weg" staat helemaal onderaan een lange startpagina.',
'P10':'"Tekst scannen" hangt van mijn iPhone af, een echte foto kan ik niet gebruiken.',
'P11':'Dat mijn oude starter al sterk is, moet ik zelf bij Jean zoeken.',
'P12':'Ik reken in percentages en de standaard staat op 1:5:5.',
'P15':'Een uur instellen blijft tikken op plus en min.',
'P13':'De startpagina is lang: negen kaarten onder elkaar.'}
PL={
'U1':'Voeden in één tik met Ongedaan maken, dubbel tikken noteert één voeding.',
'U2':'Een andere verhouding per voeding, keuzeknoppen of zelf typen, achteraf aan te passen.',
'U3':'"Ik ben weg" werkt ook zonder geplande bak.',
'U4':'Een netjes of Engels recept plakken geeft een bruikbaar schema met waarschuwingen.',
'U5':'Meerdere starters naast elkaar, elk met eigen voeding en koelkast.',
'U6':'"Al sterk" laat een oude starter meteen klaar tonen.',
'U7':'Koelkast, opfrissen en rijstijd bij je keukentemperatuur.',
'U8':'De woordenlijst en de eerlijke teksten (jij beslist).'}
import statistics as S
for p in P: p['flags']=sorted(p['flags'])
json.dump(P,open('personas.json','w'),ensure_ascii=False,indent=1)
print('gem',round(S.mean(p['score'] for p in P),2))
for g in G:
    xs=[p['score'] for p in P if p['groep']==g[0]]; print(g[0],len(xs),round(S.mean(xs),1))
for k in ('foto','ver','ns'):
    c=collections.Counter(p[k] for p in P); print(k,c['bruikbaar'],c['deels'],c['nee'])
c=collections.Counter(x for p in P for x in p['pains']); print(c.most_common())
c=collections.Counter(x for p in P for x in p['plus']); print(c.most_common())
print(collections.Counter(p['score'] for p in P))
