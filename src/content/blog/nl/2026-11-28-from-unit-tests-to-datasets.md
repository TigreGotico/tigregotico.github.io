---
title: "Van unittests naar datasets"
description: "Onze taalbibliotheken kregen testbestanden met duizenden voorbeeldzinnen. We hebben die rijen verplaatst naar openbare Hugging Face-datasets die de tests op een vastgezette revisie lezen. Waarom we dat deden, hoe een test een dataset gebruikt, wat de vier sets bevatten en wat ze niet zijn."
date: 2026-11-28
lang: nl
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "datasets"
  - "testing"
  - "numtag"
  - "chronologia"
  - "orthography2ipa"
draft: false
---

Een test voor een taalbibliotheek bestaat uit een zin en het antwoord dat de bibliotheek moet geven. [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) moet "duas dúzias" lezen als 24. [chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) moet "next Tuesday" lezen als één exacte datum. orthography2ipa moet "O peixe está fresco" omzetten naar `u ˈpɐjʃɨ ʃˈta ˈfɾɛʃku`.

Eén test per zin werkt voor tientallen zinnen. Onze bibliotheken hebben tienduizenden zinnen in veel talen. Op die schaal veroorzaken testbestanden problemen:

- De rijen staan in een coderepository, dus niemand buiten het project vindt of gebruikt ze.
- Elke repository bewaart een eigen kopie van gedeelde rijen, en de kopieën lopen uit elkaar.
- Een geslaagd of mislukt resultaat per zin laat het algemene effect van een wijziging niet zien. Eén regelcorrectie kan 40 zinnen herstellen en er 3 breken, en een lijst met 43 testresultaten verbergt dat saldo.

Daarom hebben we de rijen uit de testbestanden gehaald en in openbare datasets gezet.

## Hoe een test een dataset leest

Elke set is een dataset op Hugging Face, met één bestand per taal. Een test leest niet de nieuwste versie van de set. Hij leest één exacte commit, aangeduid met de volledige hash. De testsuite van numtag bewaart de hash in een klein JSON-bestand:

```json
{
  "repo": "TigreGotico/numtag-benchmark",
  "revision": "b8295e58588483d87fe54d588fc003d8c80cd429",
  "floors": {
    "read da cardinal gold": 1.0,
    "read bn cardinal gold": 0.968
  }
}
```

De test downloadt die revisie één keer en bewaart haar in een cache. Daarna scoort hij de bibliotheek per groep rijen. Voor het lezen is een groep één taal, één soort getal en één bronniveau. Voor het terugschrijven van getallen in woorden is een groep één taal, één soort getal en de canonieke of de variantvorm. Elke groep heeft een ondergrens, en een score eronder laat de test mislukken.

De vastgezette hash maakt de test herhaalbaar. Een wijziging in de dataset kan geen test laten mislukken zonder een wijziging in de repository. Wie een nieuwe versie van de set wil gebruiken, past de hash aan, meet de ondergrenzen opnieuw en bekijkt het verschil. Dat verschil is de kern van de methode. Het laat per groep zien wat de nieuwe rijen over de bibliotheek leren.

## Wat de vier sets bevatten

| Dataset | Rijen | Taaltags | Wat één rij is |
| :--- | ---: | ---: | :--- |
| [numtag-benchmark](https://huggingface.co/datasets/TigreGotico/numtag-benchmark) | 3.510 bij revisie `b8295e5` | 12 | een zin met één getal in woorden, de waarde, het soort en de positie |
| [chronologia-benchmark](https://huggingface.co/datasets/TigreGotico/chronologia-benchmark) | ongeveer 96.000 | 55 | een zin, een referentiemoment en de datum die daaruit volgt, of geen datum |
| [o2i-words-benchmark](https://huggingface.co/datasets/TigreGotico/o2i-words-benchmark) | 10.134.169 | 380 | een woord en de uitspraak ervan in IPA |
| [o2i-sentences-benchmark](https://huggingface.co/datasets/TigreGotico/o2i-sentences-benchmark) | 5.060 | 176 | een zin en de uitspraak ervan, met de regels die over woordgrenzen heen werken |

De rijen komen uit verschillende bronnen:

- **numtag en chronologia.** Een taalmodel schreef de zinnen, behalve 1.049 chronologia-rijen die uit de eigen corpustests komen. De antwoorden komen niet van een model of van een parser. Bij datums is het antwoord kalenderrekenwerk vanaf een vast referentiemoment. Bij numtag controleerde een tweede ronde van het model elke zin. Sommige rijen komen ook overeen met de woorden van een geciteerde bron, zoals de CLDR-getalregels, en die rijen zijn gemarkeerd met `gold`.
- **orthography2ipa.** Elke rij komt uit één benoemde bron, en de kolom `tier` geeft de klasse van die bron. De klassen lopen van uitspraken die fonologen en dialectologen hebben gepubliceerd, via lexica en Wiktionary, naar rijen die een model heeft gecorrigeerd, tot en met machinale uitvoer. De zinnenset heeft 874 rijen van experts en 4.186 rijen die een model heeft gecorrigeerd.

## Wat ze niet zijn

Deze vier datasets zijn **regressiesets**. Het zijn geen benchmarks van nauwkeurigheid.

Onze bibliotheken zijn op deze rijen afgestemd. Een regel wordt geschreven omdat een rij mislukte, en daarna slaagt de rij. Een score op een set die de bibliotheek heeft gevormd, zegt hoe goed de bibliotheek bij de set past. Hij zegt niet hoe goed de bibliotheek tekst leest die ze nooit heeft gezien. Door een model geschreven zinnen zijn bovendien schoner en regelmatiger dan echte tekst.

Daarom begint elke datasetkaart met die waarschuwing, en gebruiken we de sets voor één taak: zien wat een wijziging doet tussen twee versies. Voor uitspraken over nauwkeurigheid gebruiken we data die de bibliotheken nooit hebben gezien, zoals de testgevallen voor tekstnormalisatie van NeMo of de vertaalset NTREX.

De orthography2ipa-sets hebben nog een hulpmiddel voor eerlijk gebruik. De kolom `tuned_on` markeert rijen waarop de regels zijn afgestemd, en de kolom `split` plaatst die rijen in `dev`. Kalibreer een drempel op `dev`, meet op `test` en geef elk niveau een eigen score.

## Wat je ermee kunt doen

Laad een taal met de bibliotheek `datasets`:

```python
from datasets import load_dataset

rows = load_dataset("TigreGotico/o2i-sentences-benchmark", "pt-PT-x-porto", split="test")
print(rows[1]["text"], rows[1]["ipa"])
```

```
Viva a vida vivida ˈbibɐ ɐ ˈbidɐ biˈbidɐ
```

De rijen uit Porto tonen het samenvallen van /v/ en /b/ in Noord-Portugal, een van de 38 Portugese lecten in de zinnenset.

Enkele toepassingen:

- **Test je eigen bibliotheek.** Zet een revisie vast, score je parser of foneemomzetter per groep en zie het effect van elke wijziging.
- **Vergelijk dialecten.** De o2i-sets bevatten aparte configs voor regionale lecten, zoals 55 lecten van het Spaans in Amerika en Spanje.
- **Vind onze fouten.** Een rij waarop de bibliotheek faalt, wijst op een gebrek. Een rij die zelf fout is, wijst op een gebrek in de data. Beide zijn nuttige meldingen.

numtag-benchmark en chronologia-benchmark vallen onder Apache-2.0. De o2i-sets geven de licentie per rij, in de kolom `licence`. Een paar rijen van de woordenset hebben een niet-commerciële licentie: filter op die kolom als je commerciële rechten nodig hebt.

Probeer het in je browser: [numtag](https://huggingface.co/spaces/TigreGotico/numtag), [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia), [orthography2ipa](https://huggingface.co/spaces/TigreGotico/orthography2ipa).
