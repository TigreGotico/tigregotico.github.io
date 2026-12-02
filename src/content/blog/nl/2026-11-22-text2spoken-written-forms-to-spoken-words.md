---
title: "text2spoken: Waarom een stem “pound three point five zero” zegt"
description: "Een text-to-speech-stem leest tekens, dus '£3.50' en '12/03/2024' komen er als onzin uit. text2spoken vindt getallen, data, bedragen, eenheden en afkortingen en schrijft ze uit zoals een spreker ze zegt, met het juiste geslacht en de juiste naamval. Waarom het bestaat, hoe het werkt en waar je het kunt gebruiken."
date: 2026-11-22
lang: nl
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "text2spoken"
  - "TTS"
  - "text normalisation"
  - "phoonnx"
  - "OVOS"
draft: false
---

Geef een text-to-speech-stem deze zin:

> Dr Smith paid £3.50 on 21 May.

Een mens leest: "Doctor Smith paid three pounds and fifty pence on the twenty-first of
May". De stem zegt iets anders. Voordat een neurale stem een geluid maakt, zet een
**phonemizer** de tekst om in fonemen. Een phonemizer zoals espeak-ng leest de
tekens die hij krijgt, in de volgorde waarin hij ze krijgt. Dit is wat espeak-ng
van de ruwe tekst maakt, teruggebracht naar het Engels:

> doctor Smith paid **pound three point five zero** on **twenty one** May

Het valutateken komt eerst, omdat het eerst op de pagina staat. "3.50" wordt een
decimaal getal. "21 May" verliest zijn rangtelwoord. Bij data is het erger:

| Geschreven | Wat de stem zegt zonder hulp |
| :--- | :--- |
| `12/03/2024` | "twelve slash zero three slash two thousand and twenty four" |
| `1/2 kg` | "one slash two K G" |
| `3,50 € 12/03/2024` (Portugees) | "três vírgula cinquenta euro doze zero três dois mil e vinte e quatro" |

Het stemmodel kan perfect zijn en toch de verkeerde woorden zeggen. Het gebrek zit
in de tekst, voordat de stem begint. De oplossing heet **tekstnormalisatie**:
schrijf elke geschreven vorm om naar de woorden die een spreker zegt. Dat is het werk van
[**text2spoken**](https://github.com/TigreGotico/text2spoken). Het bouwt voort op de
twee vorige posts: [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) spelt de getallen uit, en
[chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) schrijft de data in een groeiend aantal talen.

```bash
uv pip install --prerelease=allow "text2spoken[pt]"
```

De extra `pt` installeert [tugalex](https://github.com/TigreGotico/tugalex), het
Portugese lexicon dat het geslacht van elk zelfstandig naamwoord geeft. Zonder dat
komen Portugese getallen niet overeen met het zelfstandig naamwoord: "Comprei 2 maçãs" wordt "Comprei dois maçãs".

## Dezelfde zinnen, na text2spoken

```text
en-GB  Dr Smith paid £3.50 for 2 tickets on 21 May.
       Doctor Smith paid three pounds and fifty pence for two tickets on the twenty-first of May.

pt-PT  A reunião é a 12/03/2024 às 14h30 e custa 3,50 €.
       A reunião é a doze de março de dois mil e vinte e quatro às catorze horas
       e trinta minutos e custa três euros e cinquenta cêntimos.

de-DE  Am 3. Mai kostet es 25 €.
       Am dritten Mai kostet es fünfundzwanzig Euro.

en-GB  St. Patrick's Day, 3rd floor, 5km
       St. Patrick's Day, third floor, five kilometres
```

In de laatste regel staat "5km" zonder spatie, maar het blijft vijf kilometer, en "3rd"
is "third". Alle uitvoer komt van text2spoken 0.0.2a172.

## Het moeilijke deel: een getal is niet één woord

In het Engels is "2" altijd "two", voor welk zelfstandig naamwoord dan ook. In de meeste
andere talen niet.

```text
pt-PT  Comprei 2 maçãs e 1 laranja.
       Comprei duas maçãs e uma laranja.

fr-FR  Il a 21 pages et 1 minute de retard.
       Il a vingt et une pages et une minute de retard.

ru-RU  о 3 квинтиллионах книг
       о трёх квинтиллионах книг
```

"Maçã" (appel) is vrouwelijk, dus 2 is *duas*, niet *dois*. "Page" is vrouwelijk in
het Frans, dus 21 is *vingt et une*. In het Russisch zet het voorzetsel *о* ("over") het
zelfstandig naamwoord in de prepositivus, en het getal moet volgen: *трёх*, niet *три*. Een
phonemizer die het ruwe cijfer leest, krijgt elk van deze gevallen fout.

Daarom zet text2spoken een getal niet los om. Het leest het woord na het getal,
zoekt geslacht en naamval op in het taalbestand en vraagt de getalschrijver om
de vorm die erbij past.

## Hoe het werkt

text2spoken werkt in twee stappen: **vinden** en dan **uitspreken**.

1. **Vinden.** Herkenners markeren de stukken tekst die geen woorden zijn: getallen,
   data, kloktijden, bedragen, eenheden, afkortingen en emoji.
2. **Uitspreken.** Een speller schrijft elk stuk uit in woorden, met het geslacht en de naamval van
   het zelfstandig naamwoord ernaast.

text2spoken bevat geen eigen getal- of datumschrijvers. Getallen komen van
[numtag](https://github.com/TigreGotico/numtag), en Portugese data en kloktijden
komen van [chronologia](https://github.com/TigreGotico/chronologia). Dezelfde
bibliotheken *lezen* ook getallen en data in spraakopdrachten. Een correctie aan
"doze de março" in de lezer is dus ook de correctie voor de stem. Elke engine leest
elke vorm die mensen schrijven en spreekt de standaardvorm uit.

Elke taal is één databestand: de afkortingen, de eenheden, het geslacht en de naamval
van de zelfstandige naamwoorden, en de bibliotheken die de taal schrijven. De testsuite heeft meer dan 4.400 rijen. Elke rij verwijst naar een grammatica, een woordenboek of een
stijlgids, of is gemarkeerd als *silver* wanneer geen bron de regel vermeldt, zodat niemand
het voor een gecontroleerd feit aanziet.

Een vorm die text2spoken niet kan lezen, blijft staan zoals hij is geschreven. Er wordt niet
gegokt. Bijvoorbeeld `1/2` in Brits Engels en de Bengaalse telvorm `3টি` blijven
zoals geschreven. Een verkeerd woord is erger dan een ruw teken, omdat de luisteraar
niet kan horen dat het fout is.

### Wat we niet hebben gebouwd

De grote normalisatoren voor spraak zijn FST-grammatica's.
[NeMo](https://github.com/NVIDIA/NeMo-text-processing) bouwt zijn grammatica's met
Pynini, en ze draaien in C++ via Sparrowhawk. Dat is een zware build. Een taalbestand in gewone Python-data
is makkelijker uit te breiden, en de bibliotheek installeert met `uv pip` en niets anders.

## Tegen de testgevallen van NeMo

Hoe doet text2spoken het op andermans tests? De
[NeMo text processing](https://github.com/NVIDIA/NeMo-text-processing) van NVIDIA bevat
testgevallen voor zijn normalisator: geschreven vormen met de gesproken vorm die NeMo verwacht. We namen
er 1.483 in 7 talen, uit 8 klassen: hoofdtelwoorden, rangtelwoorden, decimalen, breuken,
data, tijden, bedragen en maten. De Portugese gevallen zijn Braziliaans.

Het gebruikelijke kleine hulpmiddel is [num2words](https://pypi.org/project/num2words/), met een
reguliere expressie die de cijfers vindt. Het schrijft een los getal in woorden en doet
verder niets. We gaven elke testinvoer aan beide en vergeleken de uitvoer met de verwachte
tekst van NeMo:

<picture>
  <source srcset="/blog/text2spoken/nemo-cases-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/text2spoken/nemo-cases-light.svg" alt="Staafdiagram van het aandeel NeMo-testgevallen waarbij de uitvoer gelijk is aan de verwachte tekst van NeMo. text2spoken 0.0.2a187: pt-BR 0,77, fr 0,77, es 0,57, ru 0,48, de 0,43, it 0,34, en 0,33. num2words met een cijferregex: pt-BR 0,38, fr 0,30, es 0,14, ru 0,17, de 0,14, it 0,23, en 0,09." width="850" loading="lazy">
</picture>

text2spoken krijgt in elke taal meer gevallen goed dan num2words: twee tot vier keer
zoveel in zes talen, en 1,5 keer zoveel in het Italiaans.
Het kost ook meer tijd: ongeveer 1,2 ms per geval tegen 0,1 ms.

De scores lijken laag, dus lees de missers. Veel ervan zijn een andere conventie, waarbij beide
vormen correct zijn:

| Invoer | NeMo verwacht | text2spoken schrijft |
| :--- | :--- | :--- |
| `14h30` | catorze horas e trinta | quatorze horas e trinta minutos |
| `0,15` | zero vírgula um cinco | zero vírgula quinze |
| `$1,50` | un dólar cincuenta centavos | un dólar con cincuenta centavos |

In het Engels veroorzaken koppeltekens, komma's en "and" de meeste verschillen. Als de test
die negeert, gaat de Engelse score van 0,33 naar 0,60.

Andere missers komen voort uit een regel van text2spoken: het leest een vorm alleen als de context
de lezing duidelijk maakt. Een Duitse `2.` aan het eind van een zin is een getal en een punt,
niet "zweiter". Een Duitse `100.` is alleen een rangtelwoord na een woord als *zum*,
omdat een lijstnummer en de clubnaam "1. FC Köln" er hetzelfde uitzien. Een los `14:30` kan
een score of een tijd zijn, dus het blijft staan zoals het is; `Às 14:30` wordt gelezen als "Às quatorze e trinta".

De NeMo-normalisator zelf staat niet in het diagram: de installatie ervan werd niet voltooid in onze
testomgeving.

## Houd de cache eerlijk

Een spraaksysteem cachet audio. Als de zin "3,50 €" gisteren is gesynthetiseerd,
speelt de cache vandaag dezelfde audio af. Maar als een nieuwe versie van numtag verandert hoe
"3,50 €" wordt uitgesproken, is de oude audio fout.

text2spoken geeft elke taal een **revisie**: de exacte versies van de bibliotheken
erachter. phoonnx en scriptconv zetten deze revisie in hun cachesleutels. Als een
schrijver verandert, verandert de sleutel, en wordt de oude audio niet gebruikt.

## Wat je ermee kunt doen

### Een stem correcte invoer geven

[phoonnx](https://github.com/TigreGotico/phoonnx) stuurt elke invoer door
text2spoken vóór de phonemizer. Bij de overstap gaven 8.336 testinvoeren
dezelfde uitvoer als de oude phoonnx-normalisator. Die oude normalisator is daarna
als verouderd gemarkeerd. Als je een phoonnx-stem traint of draait, staat text2spoken al
ervoor.

### Een assistent zijn antwoorden goed laten uitspreken

In OpenVoiceOS schrijft een skill een antwoord zoals "O alarme toca às 7h30". De
`ovos-dialog-normalizer-plugin` (vanaf 0.1.0a1) stuurt elk antwoord door
text2spoken vóór de TTS, zodat de assistent "às sete horas e trinta minutos" zegt.

### Data opschonen voor TTS en ASR

Om een stem te trainen moeten de transcripties de woorden bevatten die de spreker zei. Om
een spraakherkenner te beoordelen moeten "21" en "twenty-one" als hetzelfde woord tellen. Stuur
beide kanten door text2spoken en vergelijk woorden met woorden.

### Voor een phonemizer zetten

De extra `normalize` van
[scriptconv](https://github.com/TigreGotico/scriptconv) draait text2spoken vóór
elke phonemizer, met de revisie in de cachesleutel.

## Gebruik het

```python
from text2spoken import normalize

normalize("Comprei 2 maçãs e 1 laranja.", "pt-PT")
# 'Comprei duas maçãs e uma laranja.'
```

text2spoken heeft 19 taalbestanden. De regels voor elke taal, de bronnen en
de bekende lacunes staan in de
[documentatie](https://github.com/TigreGotico/text2spoken/tree/dev/docs).

Probeer het in je browser: [text2spoken](https://huggingface.co/spaces/TigreGotico/text2spoken), [numtag](https://huggingface.co/spaces/TigreGotico/numtag), [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia).
