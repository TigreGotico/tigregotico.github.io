---
title: "numtag: Waarom “Duas Dúzias” 24 is, en niet 2"
description: "Getallen zitten in tekst als cijfers, woorden, rangtelwoorden, breuken en mengvormen zoals '2 milhões e meio'. numtag vindt ze allemaal, geeft de exacte waarde als string, het soort en de positie, en schrijft waarden terug uit in woorden. Waarom het bestaat, hoe het werkt en wat je ermee kunt doen."
date: 2026-11-16
lang: nl
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "numtag"
  - "NLP"
  - "numbers"
  - "OVOS"
  - "TTS"
draft: false
---

Een getal in een tekst bestaat zelden alleen uit cijfers:

| Tekst | Waarde |
| :--- | :--- |
| o vigésimo terceiro lugar ("drieëntwintigste plaats") | 23e |
| tenho duas dúzias de ovos ("ik heb twee dozijn eieren") | 24 |
| dreihundertzweiundvierzig Bücher | 342 |
| un milione e duecentomila | 1.200.000 |
| 2 milhões e meio | 2.500.000 |

Een spraakassistent moet deze getallen in commando's kunnen lezen. Een spraaksynthesizer
moet ze kunnen uitspreken. Een script dat gegevens extraheert, moet ze in documenten
kunnen vinden. Elke taak heeft de exacte waarde nodig, en de meeste willen ook weten
waar het getal in de tekst staat.

## Een miljard is niet altijd een miljard

Een nieuwsbericht in Lissabon zegt "um bilião de euros". Een bericht in São Paulo zegt
"um bilhão de reais". De twee woorden lijken op hetzelfde woord, en beide lijken op het
Engelse "billion". Het is niet hetzelfde getal:

| Tekst | Taal | Waarde |
| :--- | :--- | ---: |
| one billion dollars | en | 1.000.000.000 |
| um bilhão de reais | pt-BR | 1.000.000.000 |
| um bilião de euros | pt-PT | 1.000.000.000.000 |
| un milliard d'euros | fr-FR | 1.000.000.000 |
| un billion | fr-FR | 1.000.000.000.000 |
| eine Billion | de-DE | 1.000.000.000.000 |

Engels en Braziliaans Portugees gebruiken de **korte schaal**: elk nieuw woord
(billion, trillion) is duizend keer het vorige. Europees Portugees, Frans en Duits
gebruiken de **lange schaal**: elk nieuw woord is een *miljoen* keer het vorige, en de
stappen ertussen hebben een eigen naam (milliard, Milliarde) of een omschrijving
("mil milhões"). Een vertaler die "bilião" op "billion" afbeeldt, maakt een fout met
een factor 1.000.

numtag leest het woord volgens de schaal van de taalcode die je opgeeft, en schrijft
waarden op dezelfde manier:

```python
from numtag import spell

for lang in ["en", "pt-BR", "pt-PT", "fr-FR", "de-DE", "es-ES", "it-IT"]:
    print(lang, spell("1" + "0" * 9, lang)[0].text, "|", spell("1" + "0" * 12, lang)[0].text)
```

```text
en one billion | one trillion
pt-BR um bilhão | um trilhão
pt-PT mil milhões | um bilião
fr-FR un milliard | un billion
de-DE eine Milliarde | eine Billion
es-ES mil millones | un billón
it-IT un miliardo | un bilione
```

Portugal en Brazilië laten het probleem binnen één taal zien. Ze tellen niet alleen de
grote getallen anders, ze spellen ook kleine getallen anders:

| Waarde | pt-PT | pt-BR |
| ---: | :--- | :--- |
| 14 | catorze | quatorze |
| 16 | dezasseis | dezesseis |
| 19 | dezanove | dezenove |
| 10^9 | mil milhões | um bilhão |
| 10^12 | um bilião | um trilhão |
| 10^30 | um quintilião | um nonilhão |

De lezer accepteert elke spelling in beide varianten: "dezesseis" in een Europese tekst
is nog steeds 16. De schrijver geeft de vorm van de variant waar je om vraagt. Een
Braziliaanse stem zegt "dezesseis" en een Europese stem zegt "dezasseis".

Het verschil groeit met de grootte van het getal. 10^30 is "one nonillion" in het
Engels en "um quintilião" in het Europees Portugees. Omdat numtag waarden als
cijferstrings bewaart, is er geen bovengrens: 10^39 is in het Russisch "дуодециллион".

## Waarom we een eigen bibliotheek schreven

Het gebruikelijke ontwerp heeft één module per taal, met een eigen lezer en schrijver,
en geeft een `int` of een `float` terug. Dat ontwerp heeft drie beperkingen:

- **Elke taal had eigen bugs.** Hetzelfde idee werd in elke taal opnieuw geschreven,
  dus een fix in het Portugees deed niets voor het Italiaans.
- **Eén waarde per tekst.** Het gaf één getal voor de hele tekst terug, zonder
  positie. "Set a timer for 5 minutes and call mum at 6" bevat twee getallen.
- **Binaire floats.** Een float kan 0,1 niet exact bevatten, dus 0,1 + 0,2 is
  0,30000000000000004, en een schrijver leest die fout hardop voor. Een float bewaart
  bovendien maar ongeveer 16 significante cijfers.

[**numtag**](https://github.com/TigreGotico/numtag) gaat uit van een ander ontwerp.

```bash
uv pip install --prerelease=allow numtag
```

## Elk getal, met zijn plaats in de tekst

```python
from numtag import tag_numbers

text = "Chegou em vigésimo terceiro lugar, com 2 milhões e meio de votos e um quarto dos lugares."
for m in tag_numbers(text, "pt-PT"):
    print(m.text, m.char_span, m.value, m.kind)
```

```text
vigésimo terceiro  (10, 27)  '23'       ORDINAL
2 milhões e meio   (39, 55)  '2500000'  CARDINAL
um quarto          (67, 76)  '0.25'     FRACTION
```

Elke vermelding heeft een tekst, een tekenbereik, een waarde, een soort (hoofdtelwoord,
rangtelwoord of breuk), een vorm (cijfers of woorden) en een betrouwbaarheid.
"2 milhões e meio" mengt cijfers en woorden, en is toch één getal. Alle uitvoer komt
van numtag 0.50.0a1.

Het bereik is belangrijk. [chronologia](https://github.com/TigreGotico/chronologia), de
datumlezer, gebruikt het om de getallen te vinden in "daqui a duas semanas" of "vinte e
sete de novembro". [text2spoken](https://github.com/TigreGotico/text2spoken) roept
`spell` aan om elk getal in woorden uit te spreken.

## Waarden zijn strings

numtag geeft elke waarde als cijferstring: `"1200000"`, `"0.25"`, `"3/4"`. Het zet
nooit om naar een float, dus er sluipt geen binaire afronding in. Een string heeft
bovendien geen plafond.

```python
from numtag import spell

spell("0.3", "en")[0].text            # 'zero point three'
spell("1" + "0" * 30, "pt-PT")[0].text  # 'um quintilião'
spell("1" + "0" * 39, "ru")[0].text     # 'дуодециллион'
```

Als de aanroeper een getal nodig heeft, zet die de string zelf om: `int(m.value)` of
`Decimal(m.value)`. Die keuze is aan de aanroeper, niet aan de parser.

## Dubbelzinnigheid is echt

Getallen verstoppen zich in gewone woorden. In het Portugees is "segundo" "tweede",
maar ook "volgens":

```python
tag_numbers("segundo o jornal choveu", "pt-PT")
# []    "volgens de krant regende het"
```

numtag geeft hier niets terug, en dat is het juiste antwoord. Een getallenlezer die in
elke "segundo" een getal ziet, breekt elke zin die een bron aanhaalt.

Sommige regels leken juist en werden geschrapt voordat ze werden samengevoegd. Een regel
maakte van "só um" ("slechts één") een zekere telling van 1. Toen werd "É só um
exemplo" ("het is maar een voorbeeld") een zekere 1, dus de regel is verwijderd. Een
Kabylische regel voor breuken ("N seg M") las "een van de drie" ook als breuk, dus ook
die is verwijderd. Voor beide bestaan nu tests die negatief moeten blijven.

## Taal is data

In numtag is elke taal één JSON-lexicon: de getalwoorden, de schaalwoorden, de
rangtelwoorden en de breuken. Eén engine leest ze allemaal, en één schrijver spreekt ze
uit. Geen enkele taal heeft eigen Python-code.

Elke vorm in een lexicon noemt een bron: een grammatica, een woordenboek of een
moedertaalspreker. Een vorm die alleen een patroon volgt, zonder bron die hem aantoont,
wordt gemarkeerd als SILVER. De lezer accepteert elke spelling die mensen schrijven. De
schrijver geeft eerst de standaardspelling, daarna de varianten. Het Kabylisch laat zien
waarom beide nodig zijn. Een moedertaalspreker schrijft 100 als "mya". Het woordenboek
van Dallet uit 1982 schrijft "meyya". numtag leest beide, schrijft "mya" en noemt
"meyya" als variant.

### Wat we niet deden

- **Testen tegen num2words of babel.** Een andere bibliotheek kan op dezelfde manier
  fout zijn. De tests vergelijken met onderbouwde rijen, niet met andere code.

## Tegenover andere getalbibliotheken

Hoe verhoudt numtag zich tot de getalpakketten die mensen al gebruiken? We testten het
tegen [text2num](https://pypi.org/project/text2num/) 3.1.0 en
[number-parser](https://pypi.org/project/number-parser/) 0.3.2 op 3.510 zinnen in
12 talen, ongeveer 300 per taal. Een model schreef elke zin rond één getal
(hoofdtelwoorden, rangtelwoorden, decimalen en breuken), en een tweede model
controleerde die. Het is een regressieset, geen achtergehouden data.

De pakketten doen verschillende dingen, dus we vergeleken gelijksoortige zaken:

| Pakket | Invoer | Uitvoer | Posities |
| :--- | :--- | :--- | :--- |
| numtag `tag_numbers` | een zin | elk getal, met zijn soort | ja |
| text2num `text2num` | alleen de getalwoorden | één waarde | nee |
| text2num `alpha2digit` | een zin | de zin, met cijfers | nee |
| number-parser `parse` | een zin | de zin, met cijfers | nee |

De test geeft elk pakket de hele zin en controleert de waarde die het vindt:

<picture>
  <source srcset="/blog/numtag/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/numtag/thirdparty-sentence-light.svg" alt="Staafdiagram van het aandeel zinnen dat per taal correct is gelezen. numtag: pt-PT 0,97, pt-BR 0,98, es-CO 0,95, fr 0,94, it 0,93, de 0,98, nl 0,89, da 1,00, hi 0,86, kab 0,60, bn 0,47, mwr 0,73. text2num: 0,76 tot 0,85 in de acht Europese talen, geen ondersteuning voor hi, kab, bn en mwr. number-parser: es-CO 0,34, hi 0,37." width="900" loading="lazy">
</picture>

numtag leest 93 tot 100 % van de zinnen in zeven Europese talen, en 89 % in het
Nederlands. text2num leest 76 tot 85 % in dezelfde talen. number-parser ondersteunt twee
van de twaalf talen en leest ongeveer een derde ervan. Voor Kabylisch, Bengaals en
Marwari is numtag het enige pakket dat ze überhaupt leest. De zwakste talen zijn
Bengaals (0,47) en Kabylisch (0,60).

Alleen numtag geeft de positie van elk getal. De andere pakketten herschrijven de zin
met cijfers, dus de aanroeper moet het getal opnieuw zoeken.

De schaaltest laat het verschil het duidelijkst zien:

| Tekst | Juiste waarde | numtag | text2num |
| :--- | ---: | :--- | :--- |
| um bilião (pt-PT) | 10^12 | 10^12 | 10^9, fout |
| um bilhão (pt-BR) | 10^9 | 10^9 | 10^9 |
| un billion (fr) | 10^12 | 10^12 | foutmelding |
| eine Milliarde (de) | 10^9 | 10^9 | foutmelding |
| eine Billion (de) | 10^12 | 10^12 | foutmelding |

numtag leest alle 27 schaal- en spellinggevallen correct en schrijft ze ook correct. Bij
het schrijven is [num2words](https://pypi.org/project/num2words/) eveneens correct in
alle gevallen die het ondersteunt.

Er zijn kosten. numtag doet ongeveer 2,1 ms per zin op één laptopkern, en text2num
ongeveer 0,02 ms. numtag zoekt elk soort getal met zijn positie en soort, en leest talen
die de andere niet ondersteunen. Voor een spraakcommando of een document is 2 ms
weinig. Voor een batch van miljoenen zinnen in alleen Engels of Frans is text2num
sneller.

### Tegenover de standaardbibliotheek

Python leest cijferstrings met `float` en `Decimal`. Een float is binair, dus de meeste
decimale waarden kunnen er niet exact in:

| Invoer | float | numtag-waarde |
| :--- | :--- | :--- |
| "zero vírgula um", daarna 0,2 erbij | `0.1 + 0.2` = 0,30000000000000004 | "0.1", exact |
| 2,675, afgerond op 2 decimalen | `round(2.675, 2)` = 2,67 | "2.675", exact |
| een getal met 17 significante cijfers | het 17e cijfer gaat verloren | alle 17 cijfers bewaard |
| one nonillion (10^30) | `int(float(10**30))` = 1000000000000000019884624838656 | "1" gevolgd door 30 nullen |
| 10^309 | `float("1e309")` = inf | een cijferstring, geen limiet |

`Decimal` is ook exact, maar leest alleen cijfers. Het kan "dois milhões e meio" niet
lezen.

## Wat je ermee kunt doen

- **Commando's lezen.** Een spraakassistent leest "set a timer for twenty minutes" met
  `tag_numbers` en krijgt de waarde en de plaats in het commando.
- **Getallen uitspreken.** Skills voor meldingen, tellen en diagnostiek roepen `spell`
  rechtstreeks aan. text2spoken gebruikt `spell` om getallen uit te spreken.
- **Datums lezen.** chronologia vindt de getallen in datums met `tag_numbers`.
- **Gegevens extraheren.** Haal elke hoeveelheid uit een document, met positie en
  exacte waarde. Prijzen, aantallen en percentages behouden al hun cijfers.
- **Transcripties opschonen.** Zet "twenty-one" en "21" om naar dezelfde waarde voordat
  je twee transcripties vergelijkt.

## Waar het tekortschiet

De lezer dekt meer talen dan de schrijver: `spell` schrijft 29 lexicons (24 talen).
Benoemde breuken in het Hindi worden nog niet gelezen. ढाई सौ ("tweehonderdvijftig",
letterlijk "tweeënhalf honderd") levert niets op.

## Probeer het

De [numtag Space](https://huggingface.co/spaces/TigreGotico/numtag) draait in je
browser. Hij installeert de nieuwste alpha van PyPI en biedt voorbeeldzinnen voor
ongeveer 50 talen.
