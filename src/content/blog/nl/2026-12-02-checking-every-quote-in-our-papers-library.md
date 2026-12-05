---
title: "Elk citaat in een papersbibliotheek controleren"
description: "Onze taalregels verwijzen naar woordenboeken, grammatica's en artikelen die we als bestanden hebben opgeslagen. Een verwijzing is maar zo goed als het citaat dat erbij hoort. We zochten elk gecontroleerd citaat op in het opgeslagen bestand: 164 van de 164 controlestrings stonden erin, en de audit liet ook zien waar de bibliotheek en de index fout zaten."
date: 2026-12-02
lang: nl
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Linguistics"
  - "Citations"
  - "Datasets"
  - "Quality"
  - "FOSS"
draft: false
---

## Elk citaat in een papersbibliotheek controleren

Een regel voor een taal zegt bijvoorbeeld hoe een woord wordt benadrukt of hoe een getal hardop wordt gelezen. We vertrouwen zo'n regel pas als hij een bron heeft. De bron is een pagina uit een woordenboek, een grammatica of een artikel. Die pagina slaan we op als bestand in een papersbibliotheek, en we voegen één indexregel toe met het citaat en de vindplaats.

De bibliotheek is alleen nuttig als de citaten kloppen. Een onjuist citaat stuurt een regel de verkeerde kant op, en niemand merkt het, omdat de verwijzing compleet lijkt. Daarom hebben we de bibliotheek geaudit, samen met de oordelen die we naar de eigenaren van de regels hebben gestuurd.

### Hoe de controle werkt

De controle is een zoekopdracht, geen oordeel. Elk citaat wordt gezocht in het opgeslagen bestand.

- **HTML-pagina's.** We verwijderen de script- en stijlblokken, verwijderen de tags, decoderen de entiteiten en voegen witruimte samen. Daarna zoeken we. Een tweede zoekopdracht negeert de spatie voor leestekens en het type apostrof.
- **Woordenboekpagina's met tabbladen.** Eén Frans woordenboekensite bewaart al zijn tabbladen als data in een scriptblok. Een zoekopdracht in de gestripte tekst mist die, dus zoeken we ook in het ruwe bestand.
- **PDF-bestanden.** We halen de tekst per pagina op. Zo krijgen we zowel de PDF-pagina als het gedrukte paginanummer, en die twee verschillen vaak.
- **Paginabeelden.** Een persoon leest de opgeslagen afbeelding.
- **De index.** We herleiden elke link in elke mapnotitie tot een bestand.

### Wat de tellingen zeggen

De tabel toont de staat van de bibliotheek op de dag van de audit. Latere reparaties veranderen de tellingen, dus de lint geeft vandaag andere cijfers.

| Controle | Items | Resultaat |
| :--- | :--- | :--- |
| Controlestrings uit oordeelberichten | 164 | 164 gevonden in het opgeslagen bestand |
| Paginanummers van PDF-citaten in oordelen | 16 | 13 juist, 3 onjuist |
| Citaten en pagina's in één brontabel | 15 | 15 citaten gevonden; 2 rijen geven een PDF-pagina als gedrukte pagina |
| Oordelen gelezen op paginabeelden | 6 | 4 juist, 1 niet onderbouwd, 1 niet beslist |
| Citaten in «» in indexregels | 537 | 467 gevonden; 31 extra gevonden als leestekens en opmaak genegeerd worden; 39 niet gevonden door het script |
| Links in mapnotities | 3305 | 8 zonder bestand, 2 naar een bestand in een andere map |
| Bestanden zonder indexregel | 124 | te repareren |

De citaten zelf houden goed stand. Alle 164 controlestrings staan in de opgeslagen bestanden. Van de 39 indexcitaten die het script niet vond, hebben we er 15 met de hand gelezen. Eén daarvan is een echt verkeerd citaat. De andere zijn tekst uit OCR, labels of ontkennende uitspraken. Tijdens de audit zijn de overige 24 niet gelezen.

De zwakke punten liggen rond de citaten. Drie van de 16 paginanummers waren onjuist, omdat een PDF-pagina niet de gedrukte pagina is. Een van de zes oordelen die op een paginabeeld rustten, zei meer dan de pagina toont. Van de 2936 indexregels bevatten er 523 alleen een link, zonder citaat, URL of bewering.

De audit vond vier ernstige gebreken. Het eerste is een oordeel dat zei dat een citaat niet op een pagina stond, terwijl het er wel stond. Het zat in de ruwe tabdata, die de gestripte tekst verbergt. Het tweede is een citaat in een indexregel dat niet in het bijbehorende bestand staat. Het derde is een foutpagina ("403 - Forbidden") die was geïndexeerd als bewijs dat een woord geen lemma heeft. Het vierde is een conflictoordeel dat de opgeslagen pagina maar gedeeltelijk ondersteunt.

### Waarvoor dit dient

De audit geeft elk gebrek een pad, de gezochte string en het resultaat, zodat een eigenaar de zoekopdracht in een minuut kan herhalen. Elke bevinding is een taak geworden voor het `citations`-werk. Na elke wijziging in de bibliotheek draaien we de lint `papers_lint.py --quotes`. Die toont de citaten die hij niet kan vinden.

De regel achter de audit is eenvoudig. Een verwijzing is een bewering die een persoon kan toetsen. Als de toets faalt, herstellen we het oordeel, niet het citaat.
