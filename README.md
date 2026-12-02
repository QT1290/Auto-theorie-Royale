# Auto-theorie-Royale

Oefenexamens voor het CBR theorie-examen auto (rijbewijs B), in dezelfde opzet als het echte examen sinds april 2025:
**50 meerkeuzevragen, 30 minuten, geslaagd bij 44 goed.**

- Examens per reeks van 50 vragen, met schematische tekeningen van borden en verkeerssituaties.
- Na afloop bespreek je elke foute vraag, met uitleg en een ezelsbruggetje.
- De app onthoudt per CBR-onderwerp (voorrang, verkeerstekens, gevaarherkenning, …) hoe vaak het misgaat.
- Met **Oefen je fouten** herhaal je de vragen die je fout had.
- Werkt op telefoon en computer. Je kunt hem op je beginscherm zetten (Delen → Zet op beginscherm).

Zelfgemaakt oefenmateriaal, geen officiële CBR-vragen.

## Online zetten (eenmalig)

1. Repository-instellingen → **Pages** → *Build and deployment* → Source: **Deploy from a branch**.
2. Branch: **main**, map: **/ (root)** → **Save**.
3. Na 1–2 minuten staat de app op `https://qt1290.github.io/Auto-theorie-Royale/`.

## Nieuwe examens laten maken

1. Open in de app **Voortgang** en tik op **Kopieer overzicht voor Claude**.
2. Plak dat in een gesprek met Claude en vraag om een nieuwe reeks (bijvoorbeeld "maak reeks 2 met 2 examens").
3. Claude zet de nieuwe examens in `exams/` en werkt `exams/index.json` bij. Na het pushen verschijnen ze
   vanzelf in de app, met het label **Nieuw**.

Hoe dat precies werkt (vraagformaat, tekeningen, controles) staat in [CLAUDE.md](CLAUDE.md).
Controleren: `python3 tools/check.py`.

## Gegevens

Resultaten blijven op het apparaat waarop je oefent (in de browser). Via **Voortgang → Back-up downloaden**
kun je ze bewaren of naar een ander apparaat meenemen (**Back-up terugzetten**).

Lettertype: Fira Sans (SIL Open Font License, zie `fonts/OFL.txt`).
