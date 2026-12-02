# CLAUDE.md – werkwijze voor nieuwe examens

Dit is Auto-theorie-Royale: een statische oefen-app voor het CBR theorie-examen auto (B), gehost op GitHub Pages.
Er is geen build-stap: `index.html` laadt `js/beeld.js` (tekeningen) en `js/app.js` (de app).
Examens staan als JSON in `exams/`. Resultaten van de gebruiker staan alleen in `localStorage`
van het apparaat (sleutel `auto-theorie-royale:v1`).

## Een nieuwe reeks maken (de gewone opdracht)

De gebruiker plakt meestal het overzicht uit de app (Voortgang → "Kopieer overzicht voor Claude").
Daarin staan de foutpercentages per CBR-onderwerp en per soort vraag, en de id's van foute vragen.

1. **Lees het overzicht.** Leg in een nieuwe reeks extra nadruk op de 2–3 zwakste onderwerpen
   (richtlijn: ±40% van de vragen), maar laat alle 8 onderwerpen terugkomen. Zoek de foute vragen
   op (id → bestand) en maak **nieuwe** vragen over dezelfde regel, anders verwoord en met een andere
   situatie. Kopieer geen bestaande vragen.
2. **Maak de map** `exams/reeks-NN/` met `examen-XX.json` per examen (50 vragen). Examen-id's lopen
   door over reeksen heen: reeks 1 = `r01-e01`, `r01-e02`; reeks 2 = `r02-e03`, `r02-e04`, enz.
   De titel loopt ook door ("Examen 3", "Examen 4").
3. **Voeg de reeks toe** aan `exams/index.json` (nieuwste reeks onderaan; de app toont hem bovenaan).
4. **Controleer**: `python3 tools/check.py` (moet 0 fouten geven) en bekijk de tekeningen met
   `python3 tools/tekeningen.py r02-e03` (Playwright nodig). Kijk elke tekening na.
5. **Commit en push** naar `main`. GitHub Pages zet het binnen een paar minuten live.
   De app haalt `index.json` altijd vers op, dus nieuwe reeksen verschijnen vanzelf.

Het handigst is om een bronscript te schrijven zoals `tools/bron/reeks-01.py` (helpers `Q`, `GH`,
`JA`; de goede optie staat eerst en wordt deterministisch gehusseld). Bewaar dat script naast de
vorige in `tools/bron/`.

## Slim herhalen (toepassen bij elke nieuwe reeks)

De gebruiker vraagt om nieuwe examens als de vorige zijn afgerond. Pas dan slim herhalen toe:
vragen die fout gingen komen terug, in een **nieuwe vorm** (zelfde regel, andere situatie of
formulering), met in de JSON `"herhaalt": ["<id van de oorspronkelijke vraag>"]`. Verwijs altijd naar
de oorspronkelijke vraag (de eerste in de keten), ook als je een herhaling herhaalt.

De gegevens staan onderaan het geplakte overzicht, na `DATA (voor slim herhalen):`, als JSON:
`vragen[id] = {f: keer fout, g: keer goed, lf: datum laatst fout, h: historie "FG…" (oud → nieuw),
hg/hf: keer goed/fout als herhaling, hh: historie van de herhalingen, r: de oorspronkelijke vraag als
deze vraag zelf een herhaling was}`. Een foute herhaalvraag hoort bij zijn oorspronkelijke vraag (`r`).

Bepaal per oorspronkelijke vraag het "doosje" (Leitner-methode, interval in reeksen):

| Situatie | Doosje | Wat te doen in de nieuwe reeks |
|---|---|---|
| Fout, nog niet herhaald | 1 | 1 herhaalvraag |
| Herhaling ging (laatst) fout, of 2× of vaker fout zonder goede herhaling | 1+ | 2 herhaalvragen (in elk examen één) |
| Herhaling 1× goed | 2 | deze reeks overslaan, de reeks daarna 1 herhaalvraag |
| Herhaling 2× achter elkaar goed | klaar | niet meer herhalen |

Bepaal voor doosje 2 aan de hand van de vorige `tools/bron/reeks-NN.py` (en de `herhaalt`-velden)
in welke reeks de laatste herhaling zat.

Regels:
- Maximaal ±15 herhaalvragen per examen (30%); de rest is nieuw. Bij meer kandidaten eerst
  doosje 1+, dan de vaakst foute, dan de meest recente.
- Een herhaalvraag telt mee in de gewone verdeling over de onderwerpen.
- Maak een herhaalvraag echt anders: een andere situatie, tekening, volgorde of vraagvorm. Het doel
  is dat de regel blijft hangen, niet dat het antwoord wordt onthouden.
- Noem in je bericht aan de gebruiker kort hoeveel herhaalvragen erin zitten en over welke regels.

De app gebruikt `herhaalt` om bij te houden of een fout is "hersteld": een goed beantwoorde
herhaling telt in "Oefen je fouten" mee als goed, en in de bespreking staat een label "Herhaling".

## Streak

De app telt een streak: het aantal dagen op rij waarop minstens één examen is ingeleverd
(oefenvragen tellen niet). Dit wordt berekend uit de pogingen; er is geen apart veld voor. In het
overzicht voor Claude staat de streak bovenaan. Het heeft geen invloed op het maken van reeksen.

## Opzet van een examen (zoals het CBR sinds 7 april 2025)

- 50 vragen, 30 minuten, geslaagd bij 44 goed. Eén geheel, geen losse onderdelen.
- Sinds 1 oktober 2026 meer vragen over rijhulpsystemen (ADAS): het juiste gebruik en de grenzen
  ervan (ACC, rijstrookassistent, noodremsysteem, dodehoekdetectie, camera's, ISA, vermoeidheid).
  Zet er 3–5 per examen in.
- Verdeling per examen (richtlijn): voorrang 8, veilig rijden 11–13 (waarvan ±8 gevaarherkenning),
  verkeerstekens 7, bijzonder 7, gebruik van de weg 6, verantwoord 4, voertuig 3–4, wetgeving 2.
- Alleen meerkeuze: 3 opties (soms 2 bij ja/nee, of 4). Gevaarherkenning: precies
  `["Remmen", "Gas loslaten", "Niets"]` met `"situatie": true`.
  - Remmen = gevaar dichtbij, je moet nu snelheid minderen.
  - Gas loslaten = mogelijk gevaar, of gevaar verder weg.
  - Niets = geen gevaar, je snelheid past.
  Schrijf de situatie zo dat er maar één antwoord verdedigbaar is (noem snelheid en afstand).

## Vraagformaat

```json
{
  "id": "r02-e03-07",
  "onderwerp": "voorrang",
  "vaardigheid": "inzicht",
  "situatie": false,
  "vraag": "Dit is een gelijkwaardig kruispunt. Wie mag als eerste rijden?",
  "beeld": { "type": "kruispunt", "voertuigen": [ … ] },
  "opties": ["Jij", "De fietser", "De gele auto"],
  "antwoord": 1,
  "uitleg": "Twee tot vier korte zinnen: de regel en waarom dit antwoord goed is.",
  "ezelsbrug": "Eén korte, pakkende zin om de regel te onthouden."
}
```

- `id` moet beginnen met de examen-id (de app gebruikt dat voor "fouten oefenen").
- `herhaalt` (optioneel): lijst met id's van eerdere foute vragen die deze vraag herhaalt (zie Slim herhalen).
- `onderwerp` (de 8 CBR-onderwerpen): `gebruik-weg`, `voorrang`, `bijzonder`, `veilig-rijden`,
  `verkeerstekens`, `verantwoord`, `wetgeving`, `voertuig`.
- `vaardigheid`: `kennis` (een regel of feit weten), `inzicht` (een regel toepassen in een situatie),
  `gevaarherkenning` (gevaar zien aankomen).
- `antwoord` is de index (0 = A). Zorg voor een evenwichtige verdeling over A/B/C.
- Taal: eenvoudig Nederlands (B1), "je"-vorm, korte zinnen, zoals het CBR. Geen strikvragen.

## Inhoud: zorgvuldigheid

Controleer elke regel tegen het RVV 1990 (wetten.overheid.nl, BWBR0004825) of een officiële bron
als je niet zeker bent. Liever een andere vraag dan een twijfelachtige. Enkele actuele feiten:
erf max. 15 km/h; autosnelweg overdag meestal 100 km/h (borden); autoweg 100; buiten de kom 80;
alcohol 0,5‰ (beginner 0,2‰); combinatie alcohol + drugs: nullimiet; aanhanger 80 (90 op autoweg/
autosnelweg); B: aanhanger tot 750 kg altijd, max. 8 passagiers; parkeerschijf: afronden naar
het eerstvolgende hele/halve uur; telefoon vasthouden ook verboden bij stilstand voor rood.

## Tekeningen (`beeld`)

Coördinaten in meters, x naar rechts (oost), y omhoog (noord). Richting `h` in graden:
0 = oost, 90 = noord, 180 = west, 270 = zuid. Er wordt rechts gereden. "Jij" is altijd de blauwe
auto (`"jij": true`), maximaal één per tekening.

- `{"type":"bord","code":"A1","waarde":60}` – codes: A1 (max), A2 (einde max), A4 (advies),
  zone / zone-einde (met waarde), B1, B2, B3, B6, B7, C1, C2, D-rechts/D-links/D-rechtdoor,
  E1, E2, E4, H1/H2 (waarde = plaatsnaam), J37 (!), J-licht, J-drempel, J-kinderen, L8.
- `{"type":"borden","items":[{"code":"C1"},{"code":"C2"},{"code":"E1"}]}` – rij met letters A, B, C.
- `{"type":"matrix","teken":"kruis"}` – tekens: kruis, snelheid (+waarde), pijl-links, pijl-rechts,
  groen, einde. `{"type":"matrixrij","items":[{"teken":"snelheid","waarde":70,"label":"links"}, …]}`.
- `{"type":"verkeerslicht","licht":"geel","knippert":true}`
- `{"type":"lampje","soort":"abs"}` – abs, olie, temperatuur, koffie, rijstrook.
- `{"type":"kruispunt", …}` – armen `N,E,S,W` (standaard alle vier), opties:
  `onverhard:["S"]`, `haaientanden:["S", {"arm":"N","afstand":5.6}]`, `borden:[{"arm":"S","code":"B6","kant":"links","terug":8}]`,
  `lichten:[{"arm":"S","licht":"groen","knippert":false}]`, `zebrapaden:["S"]`, `stopstrepen:["S"]`,
  `tramrails:"WE"|"NS"`, `fietspaden:["W","E"]`, `label:"80 km/h"`, `zicht:17` (halve breedte),
  `voertuigen:[{"arm":"S","d":10,"beweging":"links|rechts|rechtdoor","knipper":"L|R","label":"A","kleur":"geel","soort":"fiets","jij":true}]`,
  `extra:[elementen]` (met `"laag":"onder"` om onder de voertuigen te tekenen).
  Een voertuig op arm S rijdt naar het noorden, op W naar het oosten, enz. `d` = afstand tot het midden.
- `{"type":"rotonde","fietspad":"geen|voorrang|geenvoorrang","haaientanden":true, "voertuigen":[{"ring":-128,"jij":true},{"arm":"S","d":14}], "extra":[…]}`
  – `ring` = hoek in graden op de rotonde (tegen de klok in rijden).
- `{"type":"weg","breedte":40,"hoogte":22,"landelijk":true,"stoepen":true,"middenstreep":"onderbroken|doorgetrokken|dubbel-onderbroken-rechts|geen","fietspad":"rechts|links|beide","zijwegen":[{"x":12,"kant":"links"}],"rijbaan":[-3.5,3.5],"label":"50 km/h","elementen":[…]}`
  – rechte weg oost-west; jouw rijstrook (naar het oosten) ligt op y = −3,5…0, midden y = −1,75.
- `{"type":"snelweg","stroken":2,"invoegstrook":{"start":-6,"eind":14},"elementen":[…]}`
- `{"type":"scene","breedte":40,"hoogte":24,"elementen":[…]}` – vrij tekenen.

Elementen (`el`): `weg`/`stoep`/`fietspad`/`zand`/`gras`/`vlak`/`heg` (x1,y1,x2,y2), `veelhoek` (pts),
`huis` (x,y,w,h), `boom`, `lijn` (a,b, stijl doorgetrokken|onderbroken|blok, kleur wit|geel, dikte),
`haaientanden` (x1,x2,y, punt omlaag|omhoog – of x,y1,y2 met punt links|rechts; de punt wijst naar
wie voorrang moet verlenen), `zebra`, `wegpijl` (x,y,h,vorm rechtdoor|links|rechts|rechtdoor-links|rechtdoor-rechts),
`wegtekst`, `voertuig` (x,y,h,soort,kleur,label,jij,knipper,remlicht,achteruit,portier,zwaailicht,alarm),
`persoon` (x,y,h,kind,stok,rollator,kleur), `dier` (ree|hond), `bal`, `pijl` (pts: 2 punten = recht,
3 punten = bocht), `bord`, `licht`, `label` (tekstlabel), `letter` (rondje met letter), `plek`
(gestippeld vak met letter), `maat` (afstandspijl met tekst).
Voertuigsoorten: auto, bestelbus, vrachtwagen, bus, tram, fiets, brommer, tractor, ambulance, politie.
Kleuren: geel, groen, rood, paars, blauwgroen, grijs, wit, zwart, oranje (of een hex-code).

Verwijs in de vraagtekst naar wat in de tekening te zien is ("de gele auto", "de fietser").
Volgordevragen: geef de voertuigen letters A, B, C en bied 3 volgordes aan als opties.

## App-bestanden wijzigen

Verander je `index.html`, `css/`, `js/` of `fonts/`, verhoog dan `VERSIE` in `sw.js` en het
`?v=`-nummer in `index.html` en in de `SHELL`-lijst van `sw.js`, anders zien gebruikers met de
geïnstalleerde app de oude versie. Voor nieuwe examens hoeft dat niet.
