---
title: "chronologia: Van “volgende vrijdag om 3 uur” tot 66 miljoen jaar geleden"
description: "Een spraakassistent moet 'daqui a duas semanas' of 'von Juni bis August' omzetten in een tijdspanne op een kalender. chronologia doet dat met één engine, taaldata, 18 kalenders en datums zonder jaarlimiet. Waarom, hoe en wat je ermee kunt bouwen."
date: 2026-11-19
lang: nl
updated: 2026-12-02
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "chronologia"
  - "NLP"
  - "dates"
  - "calendars"
  - "OVOS"
draft: false
---

Zeg deze vier dingen tegen een spraakassistent:

- "The meeting is on the second of May." ("De vergadering is op 2 mei.")
- "Daqui a duas semanas." ("Over twee weken.")
- "Tenho uma reunião às três e meia." ("Ik heb een vergadering om half vier.")
- "Von Juni bis August." ("Van juni tot augustus.")

Elke zin noemt een tijdstip op een kalender. Een spraakassistent moet dat tijdstip
vinden voordat hij een herinnering kan instellen, "welke dag is dat?" kan
beantwoorden of het weer van die dag kan opzoeken. Met nu op 27 november 2026, 10:00:

| Zin | Betekenis |
| :--- | :--- |
| the meeting is on the second of may | 2 mei 2027 |
| daqui a duas semanas | 11 december 2026, 10:00 |
| tenho uma reunião às três e meia | vandaag, 15:30 |
| von Juni bis August | 1 juni tot 1 september 2027 |

Dit zijn geen zeldzame vormen. Mensen zeggen ze elke dag, in elke taal.

## Eén engine voor elke taal

De gebruikelijke manier om datums te lezen is één met de hand geschreven lus met
regels per taal. Dat werkt voor één taal. Bij veel talen wordt dezelfde regel in elke
lus opnieuw geschreven, en elke kopie heeft eigen bugs: een fix in het Portugees doet
niets voor het Duits.

[**chronologia**](https://github.com/TigreGotico/chronologia) heeft één engine die de
data van elke taal leest. Eén fix in de engine verbetert alle talen. De getallen in
een datum, zoals "duas" in "daqui a duas semanen", komen van
[numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text), de getallenlezer uit het vorige bericht.

```bash
uv pip install --prerelease=allow chronologia
```

```python
import datetime as dt
from chronologia import extract_timespan

anchor = dt.datetime(2026, 11, 27, 10, 0)
r = extract_timespan("tenho uma reunião às três e meia", "pt-PT", anchor)
# start 2026-11-27 15:30, end 15:31, remainder 'tenho uma reunião'
```

Alle uitvoer in dit bericht komt van chronologia 0.48.2a2, met dat anker.

## Een frase noemt een stuk tijd

Een eenvoudige lezer geeft één tijdstip terug. Maar "juni" is geen tijdstip. Het is
een maand. "15:00" is een minuut. "De jaren negentig" is tien jaar. Als een lezer voor
"juni" één tijdstip teruggeeft, kan de aanroeper niet zien of het de eerste seconde
van juni bedoelt of de hele maand.

chronologia geeft een **half-open spanne** terug, `[start, end)`. De breedte van de
spanne is de onzekerheid. "Às três e meia" is één minuut breed. "Von Juni bis August"
begint op 1 juni en eindigt op 1 september, dus de hele augustusmaand zit erin. De
spanne kent haar eigen resolutie uit haar breedte, zodat geen aparte tag de waarde kan
tegenspreken.

De tekst die geen datum is, komt terug als **remainder** (restant). "The meeting is on
the second of may" geeft de spanne en het restant "the meeting is". Een skill kan het
restant als titel van de herinnering gebruiken.

## Datums zonder jaarlimiet

Python's `datetime` stopt bij jaar 1 en jaar 9999. Dat is genoeg voor een
agenda-app, maar niet voor "het Jura" of "66 miljoen jaar geleden". chronologia heeft
een eigen datumtype, `AstroDate`. Het gedraagt zich als een `datetime`, maar heeft
geen jaarlimiet. Het gebruikt astronomische jaartelling, waarin 1 v.Chr. jaar 0 is.

```python
extract_timespan("66 million years ago", "en", anchor)
# start year -65998050, end year -64998050: a span one million years wide
```

De spanne is een miljoen jaar breed. Als een spanne te breed is voor `timedelta` (ongeveer 2,74 miljoen jaar), geeft chronologia in plaats daarvan een
`WideDuration`.

## 18 kalenders

Elke kalender in chronologia converteert via het Juliaanse dagnummer (Julian Day
Number), een telling van dagen die alle kalenders delen. Er zijn 18 kalenders, onder
andere de Hebreeuwse, islamitische (civiel en Umm al-Qura), Chinese, Koptische,
Ethiopische, Bahá'í-, Franse Republikeinse en Maya Long Count-kalender.

```python
from datetime import date
from chronologia import CALENDARS

CALENDARS["hebrew"].from_astro(date(2026, 11, 27))       # 5787-09-17
CALENDARS["umm_al_qura"].from_astro(date(2026, 11, 27))  # 1448-06-17

extract_timespan("the 15th of Ramadan 1446", "en", anchor)
# 2025-03-15
```

Elke spanne draagt ook een **basis**: exact, getabelleerd, gereconstrueerd of
voorspeld. Een islamitische maand die begint wanneer mensen de nieuwe maan zien, heeft
in de toekomst geen exacte datum. chronologia geeft haar als een spanne van twee dagen
met de basis `predicted`. De iden van maart, 44 v.Chr., in de proleptische Juliaanse
kalender, is 13 maart in de Gregoriaanse kalender.

## Grammatica, niet alleen woorden

In het Hindi betekent कल zowel "gisteren" als "morgen". Een woordenlijst kan niet
beslissen welke van de twee. Het werkwoord beslist:

```python
extract_timespan("कल की दावत कैसी थी", "hi", anchor)       # 2026-11-26
extract_timespan("कल की दावत में आना ज़रूर", "hi", anchor)  # 2026-11-28
```

In de eerste zin is het werkwoord थी een verleden vorm van होना ("zijn"), dus कल is
gisteren. In de tweede is आना een gebiedende wijs, dus कल is morgen. Als er geen
werkwoord is, of als er werkwoorden in beide tijden zijn, raadt chronologia niet, en
het geeft geen datum terug, omdat een moedertaalspreker van het Hindi zei dat het
kale woord van de context afhangt. De lijsten met verleden en toekomstige
werkwoorden zijn databestanden, geen code.

## Taal is data

De meeste talen in chronologia bestaan uit een JSON-bestand, woordenlijsten en een
gouden testset. Een paar, zoals het Hindi, hebben ook een kleine Python-hook in de
engine voor regels die het dataformaat niet kan uitdrukken. De repo heeft 62
locale-mappen, en daarin staat geen Python. Getallen binnen datums ("duas
semanas", "vinte e sete") komen van [numtag](https://github.com/TigreGotico/numtag),
dat getallen in veel talen leest.

De moeilijke gevallen zijn vastgelegd als uitspraken. Bijvoorbeeld: "over twee uur",
gezegd om 13:04, is 15:04, en afronden naar 15:00 is een defect. "Volgende" betekent
het eerste voorkomen strikt na nu. Een maand zonder dag ("in maart") is deze maand als
we er nu in zitten, volgend jaar als hij voorbij is, en anders dit jaar.

## Datums uitspreken

De lezer heeft een schrijver naast zich. Voor het Portugees schrijft
`chronologia.spoken` een datum of een kloktijd uit in woorden, in de Europese of de
Braziliaanse norm:

```python
from chronologia.spoken import spoken_date
spoken_date("pt-BR", day=27, month=11, year=2026, weekday=4)
# 'sexta-feira vinte e sete de novembro de dois mil e vinte e seis'
```

[text2spoken](https://github.com/TigreGotico/text2spoken) gebruikt deze schrijver
wanneer een stem een Portugese datum voorleest.

## Tegenover andere datumbibliotheken

We vergeleken chronologia 0.55.8a1 met drie Python-pakketten die datums lezen:
[dateparser](https://pypi.org/project/dateparser/) 1.5.1,
[parsedatetime](https://pypi.org/project/parsedatetime/) 2.6 en
[dateutil](https://pypi.org/project/python-dateutil/) 4.0.0. De testset heeft 15.145
zinnen in 12 talen. Ze bestrijken weekdagen, dagdelen, kloktijden, feestdagen,
tweedelige datums, verbogen vormen en gewone woorden die er alleen maar uitzien als
datums. Een model schreef elke zin en een tweede model controleerde hem. Python
berekende elke juiste datum vanaf een vast anker. Een taalmodel schreef de zinnen en
chronologia is erop afgestemd, dus dit is een regressieset en geen onafhankelijke
data. De set bevoordeelt chronologia.

De pakketten doen niet hetzelfde werk:

| Pakket | Invoer | Uitvoer | Posities |
| :--- | :--- | :--- | :--- |
| chronologia `extract_timespans` | een zin | elke datum, als spanne | ja |
| dateparser `search_dates` | een zin | elke match, als tijdstip | alleen tekst |
| parsedatetime `nlp` | een zin | elke match, als tijdstip | ja |
| dateutil `parse(fuzzy=True)` | een zin | één tijdstip | nee |

dateutil leest alleen Engelse maand- en weekdagnamen, dus de test liet het niet
draaien. De test geeft elk pakket de hele zin en controleert de eerste datum:

<picture>
  <source srcset="/blog/chronologia/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-sentence-light.svg" alt="Staafdiagram van het aandeel zinnen waarvan de datum juist is gelezen. chronologia: pt-PT 0,98, pt-BR 0,97, es-CO 0,88, fr 0,99, it 0,92, de 0,92, nl 0,97, da 0,86, hi 0,80, bn 0,80, kab 0,60, mwr 0,49. dateparser: 0,18 tot 0,36, geen kab of mwr. parsedatetime: 0,11 tot 0,45 in pt-PT, pt-BR, es-CO, fr, de en nl." width="900" loading="lazy">
</picture>

In de acht Europese talen leest chronologia 86 tot 99 % van de datums, dateparser
24 tot 36 % en parsedatetime 11 tot 45 %. In het Hindi en het Bengaals leest
chronologia 80 %, en dateparser 25 % en 18 %. Voor het Kabylisch en het Marwari is
chronologia het enige pakket. Het leest 60 % van de Kabylische zinnen en 49 % van de
Marwari-zinnen.

De andere kant telt ook: een datumlezer mag geen datums vinden waar ze niet zijn.
"Verão" is "zomer", maar in "eles verão o filme" is het een werkwoord: "zij zullen de
film zien". Een kaal getal is meestal geen dag.

<picture>
  <source srcset="/blog/chronologia/thirdparty-false-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-false-light.svg" alt="Staafdiagram van het aandeel zinnen zonder datum waarvoor een pakket toch een datum geeft, lager is beter. chronologia: pt-PT 0,05, pt-BR 0,03, es-CO 0,30, fr 0,28, it 0,03, de 0,02, nl 0,06, da 0,15, hi 0,05, bn 0,01, kab 0,03, mwr 0,02. dateparser: pt-PT 0,14, pt-BR 0,08, es-CO 0,56, fr 0,60, it 0,00, de 0,69, nl 0,16, da 0,47, hi 0,39, bn 0,24. parsedatetime: pt-PT 0,08, pt-BR 0,03, es-CO 0,26, fr 0,29, de 0,42, nl 0,28." width="900" loading="lazy">
</picture>

Hier geeft chronologia in de meeste talen de minste valse datums, maar niet in alle. In
het Italiaans geeft het 3 % tegen 0 % voor dateparser. In het Spaans geeft het 30 %
tegen 26 % voor parsedatetime. Spaans (30 %) en Frans (28 %) zijn ook de hoogste
percentages van chronologia. De meeste van deze zinnen zijn vallen die we bewust hebben
geschreven, maar elk ervan is een echt defect.

chronologia is ook het langzaamst: ongeveer 12 ms per zin op één laptopkern, tegen
1,6 ms voor dateparser en 0,2 ms voor parsedatetime. Het leest elke datum in een zin
als spanne, met zijn grammatica. Voor een spraakcommando is 12 ms klein. Voor miljoenen
logregels met vaste datumformaten is een eenvoudigere parser sneller.

### Tegenover de standaardbibliotheek

Python's `datetime` stopt bij jaar 1 en jaar 9999:

| Invoer | `datetime` | chronologia |
| :--- | :--- | :--- |
| het jaar 10000 | `date(10000, 1, 1)`: ValueError | +010000-01-01 |
| het jaar 0 | `date(0, 1, 1)`: ValueError | 0000-01-01 |
| "44 a.C." (44 v.Chr.) | geen jaar vóór 1 | jaar -43, in astronomische telling |
| "27 de junho de 2017" | `strptime(..., "%d de %B de %Y")`: ValueError in de standaardlocale | 27 juni 2017 |
| "amanhã às cinco da tarde" | `fromisoformat`: ValueError | 2017-06-28 17:00 |

## Hoe zeker is het?

Elke lezing draagt een `confidence`. Een spraakassistent gebruikt die om te beslissen of hij op een datum handelt of eerst vraagt: "Morgen om 15:00, klopt dat?". De score is een rangorde, geen kans, en chronologia exporteert twee drempels, `medium` en `high`:

```python
from datetime import datetime
from chronologia.extract import extract_candidates
from chronologia.extract.confidence import SETTINGS

print(SETTINGS)
# {'low': 0.0, 'medium': 0.4846, 'high': 0.7572}

now = datetime(2026, 12, 1, 10, 0)
for text, lang in [("le 14 juillet", "fr"), ("in two weeks", "en"), ("next summer", "en")]:
    best = extract_candidates(text, lang, now)[0]
    print(text, best.construction, round(best.confidence, 3))
# le 14 juillet holiday_ref 0.845
# in two weeks relative_offset 0.776
# next summer season_ref 0.048
```

Een eenvoudig beleid: handel bij `high`, bevestig tussen `medium` en `high`, en vraag opnieuw onder `medium`. Seizoenslezingen waren in de benchmark nooit juist, omdat het begin van een seizoen van de conventie afhangt, dus "next summer" scoort laag.

De score van een lezing begint bij een prior voor haar constructie: een kalenderdatum, een kloktijd, een seizoen enzovoort. Deze priors komen uit de gemeten nauwkeurigheid van elke constructie op een vijfde van de benchmarkrijen. We maten het resultaat op de andere vier vijfde (16.198 rijen), waar niets op was gefit. Eerder, met priors die met de hand waren ingesteld, rangschikte de score juiste lezingen niet beter boven foute dan het toeval: AUROC 0,508. Nu is de AUROC 0,789. Hij stijgt in alle 12 gemeten talen, en de stijging is significant in 11 ervan. In het Bengaals rangschikte de score al goed, en de stijging van 0,06 is niet significant.

<picture>
  <source srcset="/blog/chronologia-confidence/risk-coverage-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia-confidence/risk-coverage-light.svg" alt="Risico tegenover dekking voor alle 11.312 testlezingen. Vóór de fix gaat het risico op en neer tussen 0,07 en 0,24 en daalt het niet als de dekking daalt. Na de fix is het 0,04 bij 20% dekking, 0,05 bij 50% en 0,08 bij 80%, en beide curves komen samen bij 0,15 bij volledige dekking." width="900" loading="lazy">
</picture>

De curve sorteert de lezingen op confidence, houdt het bovenste deel over, en telt de foute daarbinnen. In de helft met de hoogste scores is 5,2% fout, tegen 16,5% eerder. Bij `high` is 96,2% van de behouden lezingen juist, en `high` houdt één lezing op de vijf over in plaats van één op de twaalf. Hindi (87,6%) en Kabylisch (88,3%) zitten bij `high` nog onder het doel van 90%. Lezingen van "until Christmas" zijn nog steeds fout bij een hoge score: de fout zit in de lezing, niet in de score. De benchmark is een regressieset van grotendeels door een model geschreven zinnen, dus echte tekst kan andere cijfers geven.

## Wat je ermee kunt bouwen

- **Skills voor spraakassistenten.** De skills voor datum en tijd, alarmen en weer van
  OpenVoiceOS gebruiken chronologia om de datums en tijden in verzoeken te lezen.
- **Kalendertools.** Zet een datum om naar de Hebreeuwse of islamitische kalender,
  zoek de Gregoriaanse datum van een feest, of toon een datum in twee kalenders naast
  elkaar.
- **Geschiedenis en wetenschap.** Lees "het Jura", "44 v.Chr." of "66 miljoen jaar
  geleden" in tekst, en krijg een spanne die je kunt sorteren en vergelijken met
  moderne datums.
- **Gesproken uitvoer.** Geef een Portugese stem een correcte zin voor elke datum.

## Waar het faalt

Het grootste open defect is een valse datum in tekst zonder datum. Een gewoon woord
kan ook een tijdwoord zijn. "I had a bad fall" geeft september tot december, omdat
"fall" ook herfst is. "May I come in" geeft mei.

## Probeer het

De [chronologia Space](https://huggingface.co/spaces/TigreGotico/chronologia) draait
het pakket in je browser met Pyodide. Er gaat geen tekst naar een server.
