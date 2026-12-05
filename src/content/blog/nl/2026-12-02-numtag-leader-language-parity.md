---
title: "numtag: hoe dicht zijn de leadertalen bij volledige pariteit?"
description: "numtag leest en schrijft getallen in 56 lexicons. Twaalf talen hebben een moedertaalspreker als taalleider die de vormen controleert. Alle twaalf lezen hoofdtelwoorden, rangtelwoorden en breuken en hebben een schrijver. Op de goudenset lezen ze 2.720 van de 2.737 rijen. Op een aparte benchmark heeft 50 van de 138 cellen nog een ondergrens onder 0,95, vooral bij gesproken vormen."
date: 2026-12-02
lang: nl
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "numtag"
  - "NLP"
  - "numbers"
  - "TTS"
  - "Localization"
  - "FOSS"
draft: false
---

## Waarom een getallenbibliotheek een moedertaalspreker nodig heeft

Een spraakassistent moet "3500" als woorden uitspreken en moet "tres mil quinientos" lezen als 3500. In het Engels lijken beide richtingen eenvoudig. In andere talen zijn ze dat niet. Het Frans zegt 93 als "quatre-vingt-treize" (vier twintigtallen dertien). Het Kabylisch zet een klein woordje "d" tussen tientallen en eenheden. Het Hindi heeft "साढ़े तीन हजार" voor 3500, wat "drie en een half duizend" betekent.

Een bibliotheek kan zulke regels uit een grammatica overnemen. Een moedertaalspreker vindt toch nog de vormen die het boek mist. Daarom hebben twaalf talen in numtag een moedertaalspreker als taalleider. De taalleider controleert de vormen, en elke vorm in het lexicon noemt zijn bron. Dit bericht stelt één vraag: hoe dicht is numtag voor deze twaalf talen bij volledige pariteit? Pariteit betekent dat elke taal hoofdtelwoorden, rangtelwoorden, breuken en decimalen leest en ze ook in woorden schrijft.

## Hoe we meten

We gebruiken twee metingen.

1. **De goudenset.** Elke taal heeft een bestand met rijen in `tests/gold/`. Een rij is goed als numtag dezelfde vermeldingen vindt, met dezelfde positie en waarde, als de goudrij. De verwachte waarden komen uit bronnen en handmatige berekening.
2. **De benchmarkdataset.** Een aparte dataset, `TigreGotico/numtag-benchmark`, vastgezet op één revisie, heeft twee soorten taken. Bij een *lees*taak moet numtag het getal in een zin vinden. Bij een *spreek*taak moet numtag de waarde schrijven zoals de zin dat doet. Een *canonieke* spreekrij heeft één vorm uit een bron, en de eerste spelling van numtag moet daarmee overeenkomen. Een *variant*-spreekrij heeft een natuurlijke vorm die geen bron kiest, en elke spelling mag overeenkomen. Elke groep rijen (taal, taak, soort, laag) heeft een ondergrens in `tests/hf_benchmark_floor.json`. Een test faalt als een score onder zijn ondergrens komt, en een ondergrens kan alleen stijgen.

Een ondergrens is een ondergrens. Het is niet de score van de dag. We gebruiken hier ondergrenzen omdat dit de gemeten waarden zijn die de repository bewaart.

## Dekking: alle twaalf hebben alle vier de mogelijkheden

De taaltabel van numtag noemt eerst de twaalf leadertalen. Alle twaalf lezen hoofdtelwoorden, rangtelwoorden en breuken, en alle twaalf hebben een schrijver. Hun score op de goudenset:

| Taal | Goudrijen | Juiste rijen | Aandeel |
|---|---|---|---|
| pt-PT | 479 | 474 | 99,0% |
| pt-BR | 470 | 465 | 98,9% |
| es-CO | 237 | 235 | 99,2% |
| fr-FR | 205 | 203 | 99,0% |
| it-IT | 194 | 191 | 98,5% |
| de-DE | 200 | 200 | 100,0% |
| nl-NL | 187 | 187 | 100,0% |
| da-DK | 181 | 181 | 100,0% |
| kab | 199 | 199 | 100,0% |
| hi-IN | 284 | 284 | 100,0% |
| bn-IN | 75 | 75 | 100,0% |
| mwr | 26 | 26 | 100,0% |

Samen hebben de twaalf talen 2.737 goudrijen, en numtag leest er 2.720 van. De goudensets van bn-IN en mwr hebben slechts 75 en 26 rijen, dus hun 100% berust op kleine aantallen. Vijf rijen zijn nog open in pt-PT, vijf in pt-BR, drie in it-IT, twee in fr-FR en twee in es-CO.

Een score van 100% op een goudenset die het team zelf schreef, bewijst geen volledige pariteit. De goudrijen waren ook de leidraad voor de regels. De benchmarkdataset is de zwaardere test.

## Waar de hiaten zitten

Het benchmarkbestand heeft 163 groepen rijen. Daarvan horen er 138 bij de leadertalen. Van deze 138 hebben er 88 een ondergrens van 0,95 of hoger en 50 een lagere ondergrens. Alle 50 zitten in leadertalen.

<picture>
  <source srcset="/blog/numtag/leader-parity-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/numtag/leader-parity-light.svg" alt="Horizontale balken met benchmarkgroepen per leadertaal, verdeeld naar ondergrens. Groepen met een ondergrens onder 0,95: pt-PT 3 van 12, pt-BR 1 van 11, es-CO 4 van 13, fr 4 van 11, it 4 van 10, de 4 van 12, nl 5 van 12, da 3 van 12, hi 4 van 12, bn 5 van 12, kab 7 van 10, mwr 6 van 11." width="900" loading="lazy">
</picture>

Het hiaat is niet gelijk verdeeld over talen of taken.

- **Portugees staat er het dichtst bij.** pt-BR heeft één groep onder 0,95, met een ondergrens van 0,857 (spreken, breuk, variant). pt-PT heeft er drie, de laagste op 0,925.
- **Lezen loopt voor op spreken.** De laagste ondergrenzen zitten meestal in spreekgroepen. Een spreker schrijft hetzelfde getal op meerdere natuurlijke manieren, en numtag biedt nog niet elke manier aan.
- **Gesproken decimalen zijn het veelvoorkomende zwakke punt.** De ondergrens voor variantdecimalen is 0,098 in es-CO, 0,142 in it, 0,209 in fr, 0,234 in nl en 0,5 in da. De oplossing voor es, fr, it en nl is één geplande taak: de gesproken decimaal als één getal na de komma schrijven.
- **Kabylisch en Marwari hebben de meeste open groepen.** kab heeft 7 van de 10 groepen onder 0,95, en zijn ondergrens voor variantdecimalen is 0,0. mwr heeft er 6 van de 11, en zijn laagste ondergrens is 0,306. Bij beide talen zijn veel vormen gemarkeerd als SILVER, wat betekent dat nog geen opgeslagen bron de vorm geeft. De geplande volgende stap is om de taalleiders de SILVER-lijst in volgorde te sturen, zodat elk antwoord een lexiconvermelding met bron wordt.
- **Bengaals en Hindi** hebben lage groepen in de laag zonder bron. Bengaals heeft er drie, op 0,285, 0,808 en 0,925; de laagste is de groep leeshoofdtelwoorden. Hindi heeft er één, op 0,911.

## Wat u vandaag kunt uitvoeren

De voorbeelden hieronder draaien op de alfaversie 0.59.1a1.

```python
from numtag import spell, tag_numbers

tag_numbers("tres mil quinientos", "es-CO")[0].value        # 3500
tag_numbers("quatre-vingt-treize", "fr-FR")[0].value       # 93
tag_numbers("साढ़े तीन हजार", "hi-IN")[0].value             # 3500
tag_numbers("wis tesɛin d tlata", "kab")[0].kind           # ordinal, value 93
tag_numbers("duas dúzias e meia", "pt-PT")[0].value        # 30
spell("1500", "es-CO")[0].text                              # 'mil quinientos'
spell("1.5", "nl")                                          # 'één komma vijf', 'een komma vijf'
```

`spell` geeft alle geaccepteerde spellingen terug, op rangorde. Voor 3500 in het Hindi geeft het drie vormen terug, en de eerste is de standaardvorm "तीन हज़ार पाँच सौ".

## Waarvoor het dient

Een TTS-frontend heeft de schrijver nodig om getallen in woorden uit te spreken, en de lezer om tekst weer in waarden om te zetten. Als een taal geen pariteit heeft, zegt de stem cijfers één voor één of slaat ze over. Elke groep met een ondergrens onder 0,95 is een concrete lijst van zinnen waarbij een gebruiker nog een foutief of vreemd resultaat kan horen. Omdat de ondergrenzen alleen kunnen stijgen, blijft elke oplossing die een taalleider aanlevert behouden.

## Bronnen

- numtag `dev` op commit `e909aa8`: `docs/languages/index.md` (dekking en goudtabel), `benchmarks/results.json` (juiste rijen), `tests/hf_benchmark_floor.json` (ondergrenzen, datasetrevisie `48cf2fff`).
- Geïnstalleerde alfa: numtag 0.59.1a1 uit de pakketindex.
