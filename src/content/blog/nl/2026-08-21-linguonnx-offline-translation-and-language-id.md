---
title: "linguonnx: offline vertalen en taalherkenning op ONNX"
description: "linguonnx vertaalt tekst en herkent talen op de CPU, zonder torch en zonder cloud. 225 int8-vertaalmodellen en 6 taalherkenningsmodellen, 592 routeerbare talen en een router die kleine modellen aaneenschakelt als geen enkel model een taalpaar dekt."
date: 2026-08-21
lang: nl
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguonnx"
  - "translation"
  - "language identification"
  - "ONNX"
  - "self-hosted"
  - "OVOS"
draft: false
---

Een spraakassistent in Bilbao krijgt een vraag in het Portugees en moet in het
Baskisch antwoorden. Een onderzoeker moet een corpus Kabylische tekst vertalen op
een laptop zonder GPU. Een ziekenhuis kan patiëntnotities niet naar een
cloudvertaaldienst sturen. In elk van deze gevallen komen dezelfde drie vragen
eerst: welke taal is deze tekst, welk model vertaalt hem, en kan dat hier draaien,
offline, op de CPU?

Voor de meeste taalparen bestaat geen eigen model. Er zijn goede modellen voor
Engels en Portugees, en voor Engels en Baskisch, maar weinig voor Portugees en
Baskisch. De grote meertalige modellen (NLLB-200, MADLAD-400) dekken honderden
talen, maar ze zijn gigabytes groot en sommige hebben licenties die commercieel
gebruik verbieden. Een kleine host heeft een manier nodig om te kiezen: het
kleinste model dat de klus klaart, een keten van kleine modellen als er geen
direct model is, en een duidelijke weigering als niets goed genoeg is.

[**linguonnx**](https://github.com/TigreGotico/linguonnx) maakt die keuze. Het is
een Python-bibliotheek voor machinevertaling en taalherkenning op `onnxruntime`,
op de CPU, offline. Er wordt nergens torch gebruikt: de generatielus van de
encoder-decoder, beam search en de KV-cache zijn geschreven tegen de kale
ONNX-grafen.

```bash
uv pip install --prerelease=allow linguonnx
```

Alle getallen en uitvoer komen uit linguonnx 0.26.5a2.

```python
from linguonnx import load_translator, load_detector

tx = load_translator()
print(tx.translate("bom dia, como estás?", src="pt", tgt="en"))
# 'Good morning, how are you?'   via opus-mt-pt-en-int8, 172 MB

det = load_detector()
print(det.detect("Egun on, zer moduz?"))    # 'eu'
```

De bibliotheek is Apache-2.0 en downloadt geen model dat je niet hebt gevraagd.

## Wat er wordt meegeleverd

Het register bevat 453 vertaalitems (fp32 en int8 van de meeste modellen) en 12
items voor taalherkenning. `load_translator()` kiest standaard int8, dus een
standaardinstallatie routeert over 225 gekwantiseerde vertaalmodellen en 6
gekwantiseerde classifiers. Elk daarvan is een ONNX-conversie die onder
[`TigreGotico/`](https://huggingface.co/TigreGotico) op HuggingFace is
gepubliceerd.

Over de standaardgraaf zijn 592 talen routeerbaar.

De zes classifiers zijn ONNX-exports van vijf fastText-modellen (GlotLID, de
`lid.176` van fastText, OpenLID, OpenLID-v2 en `lid218e` van NLLB) en van AfroLID,
een XLM-R-transformer. GlotLID labelt 2102 *varianten*, dus spreektalig Arabisch
komt terug als Najdi (`ars`) en Chinees kan als Kantonees terugkomen. Dat is
dialectherkenning wanneer je die wilt, en `collapse_varieties=True` wanneer je dat
niet wilt.

## Een paar zonder model is een keten van modellen

De meeste taalparen hebben geen tweetalig model. De router behandelt een model als
een verzameling mogelijkheden in plaats van een vaste verbinding en schakelt
stappen aaneen als dat nodig is:

```python
tx = load_translator(prefer="dedicated", max_model_mb=500, oversize_fallback=True)

route = tx.route("pt", "eu")
print(route.model_ids)   # ('opus-mt-pt-en-int8', 'mt-hitz-en-eu-int8')
print(route.pivots)      # ('en',) — it went through English
```

Onder dat beleid gaat Portugees naar Baskisch via het Engels, over twee kleine
modellen: een OPUS-MT-model en een HiTZ-model. De pivot is nooit stil: de `Route`
komt samen met de vertaling terug en vermeldt welke modellen zijn gebruikt en
langs welke talen is gegaan.

Een route is geen vast gegeven van een taalpaar. Het is wat de beperkingen van de
aanroeper van het register maken: wijzig het groottebudget of de voorkeur voor het
aantal stappen en hetzelfde paar kan via een andere taal lopen, of samenvallen met
één stap via een groot meertalig model. De `Route` zegt welke je kreeg.

De rangschikking geeft de voorkeur aan de instelling die de taal beheert. HiTZ
traint Baskisch, Proxecto Nós traint Galicisch, Projecte AINA traint Catalaans,
AI4Bharat traint de Indische paren, Masakhane traint de West-Afrikaanse paren,
TartuNLP traint de Fins-Oegrische. Een model van de specialist wint een gelijkspel
van een algemeen meertalig model.

## Beleid tijdens runtime, nooit bij het indexeren

Dit is de ontwerpwet van het register: het vermeldt elk gepubliceerd model,
ongeacht grootte, licentie of score. Filteren en rangschikken gebeuren tijdens
runtime, in het proces van de aanroeper, volgens de regels van de aanroeper. Een
model dat de index weglaat, kan niet meer worden gekozen, dus de index laat niets
weg.

De aanroeper stelt het beleid in via `load_translator`: `max_model_mb`,
`oversize_fallback`, `count_cached_as_free`, `prefer`, `max_hops`, `precision`,
`model_cache_size`, `exclude_flagged` en `min_chrf`. Elk daarvan kan ook per
aanroep worden overschreven.

## Een groottegrens geeft de voorkeur aan kleine modellen, het schrapt geen talen

Een groottebudget is de voor de hand liggende knop voor een kleine host, en de
voor de hand liggende implementatie ervan is fout. Als filter gebruikt snijdt
`max_model_mb=500` het aantal routeerbare talen op een verse installatie terug van
592 naar 235, omdat de lange staart in de grote meertalige modellen zit en geen
keten van kleine modellen die vervangt.

Een model dat al in de lokale cache staat telt als 0 MB tegen het budget
(`count_cached_as_free=True`, de standaard), zodat een host met modellen in de
cache onder hetzelfde budget meer talen routeert.

`oversize_fallback=True` maakt van het budget een voorkeur:

```python
tx = load_translator(max_model_mb=500, oversize_fallback=True)

print(tx.route("en", "ca").model_ids)        # ('opus-mt-en-ca-int8',)    157 MB
print(tx.route("en", "tt").model_ids)        # ('madlad400-3b-mt-int8',) 4945 MB
print(tx.route("en", "tt").waived_size_cap)  # 500
print(len(tx.available_languages))           # 592, not 235
```

Engels naar Catalaans blijft op het kleine model, omdat er een klein model
bestaat. Engels naar Tataars schaalt op naar MADLAD, omdat geen klein model of
keten van kleine modellen Tataars bereikt, en het alternatief geen goedkopere
route is maar helemaal geen route. `waived_size_cap` meldt welke grens de route
mocht overschrijden, zodat een host die 500 MB had begroot te horen krijgt dat er
4945 MB is opgehaald.

Vier regels houden dit eerlijk. De bredere zoekopdracht draait alleen voor het
paar dat leeg terugkwam. De grens stijgt telkens één modelgrootte, zodat een paar
dat zowel door NLLB-200 als door MADLAD wordt bediend NLLB-200 krijgt. De grens
begrenst één model, niet een route, dus een keten van twee modellen van 237 MB
wordt gevonden door de gewone zoekopdracht met grens. En de opschaling gaat nooit
voorbij het downloadbudget.

## Routeerbaar is niet bruikbaar

`madlad400-3b-mt` dekt het Tsjoevasjisch. Vraag om `en -> cv` en het antwoordt in
het Russisch: `"Good day, my friend."` komt terug als `"Добрый день, мой друг."`.
De routering is correct (de Tsjoevasjische tag is een apart SentencePiece-stuk) en
toch schrijft het model de verkeerde taal.

Daarom draagt een registeritem `language_flags`, per taal, met de waarneming
erachter: de invoer, de uitvoer, het oordeel van de detector (`glotlid=ru`), de
datum en de methode. Tsjoevasjisch is routeerbaar en niet bruikbaar, en het
register zegt beide. De router handelt naar de vlag: `route("en", "cv")` geeft
`NoRouteError`, en het bericht noemt de vlag: `madlad400-3b-mt-int8 covers cv
but is flagged: answers in ru`.

De kwaliteit van een heel model wordt op dezelfde manier vastgelegd. Een veld
`quality` bevat een chrF-score tegen de **menselijke** FLORES-200-devtestreferentie,
met het corpus, de decodeermodus en de steekproefgrootte ernaast, want een score
zonder steekproefgrootte zegt niets. Het ontbreken van het veld betekent niet
gemeten, en dat is niet dezelfde toestand als slecht; niets verzint een getal voor
een ongemeten model. Twee controles zetten een vlag: chrF onder 40 in een van beide
precisies, en int8 dat meer dan 2 chrF achterloopt op fp32.

Een vlag verwijdert niets uit het register. Hij geeft `exclude_flagged=True` en
`min_chrf=` iets om op te handelen, en hij geeft een mens een reden om te lezen:

```python
for reason in tx.quality_flag_reasons("opus-mt-az-en"):
    print(reason)
# chrF-vs-reference 25.9 is below the 40 floor (flores200-devtest, n=20)
```

Een registerbrede controle laat één echte zin door elk geregistreerd model lopen en
faalt bij lege uitvoer, uitvoer met alleen witruimte, of uitvoer die identiek is
aan de invoer. De voorbeeldzinnen zijn per brontaal en met de hand gecontroleerd;
een taal zonder voorbeeld wordt overgeslagen in plaats van getest met tekst uit een
andere taal.

## Vergeleken met andere pakketten

We vergeleken linguonnx 0.26.5a2 met de gebruikelijke Python-pakketten op
NTREX-128: 1.997 nieuwszinnen, door mensen vertaald naar 128 talen.

**Taalherkenning.** 300 zinnen in elk van 39 talen:

| Pakket | 39 talen | 30 talen die alle pakketten dekken | Modelgrootte |
| :--- | ---: | ---: | ---: |
| linguonnx, GlotLID (standaard) | 0,958 | 0,994 | 405 MB |
| linguonnx, OpenLID-v2 | 0,951 | 0,987 | 292 MB |
| linguonnx, lid.176 | 0,906 | 0,979 | 32 MB |
| [lingua-py](https://pypi.org/project/lingua-language-detector/) 2.2.0 | 0,862 | 0,974 | 292 MB |
| [langdetect](https://pypi.org/project/langdetect/) 1.0.9 | 0,784 | 0,986 | 2,5 MB |

Bij de veelvoorkomende talen zijn alle pakketten goed. Het verschil zit in de
lange staart: langdetect geeft nooit het juiste antwoord voor Baskisch, Galicisch,
IJslands, Faeröers of Maleis, en lingua-py nooit voor Faeröers, Galicisch,
Nepalees of Servisch. GlotLID leest Galicisch, Faeröers, IJslands en Baskisch met
0,98 tot 1,00. Elk pakket is zwak bij Bosnisch, Kroatisch en Servisch in
Latijns schrift, en bij Maleis tegenover Indonesisch.

**Vertaling.** 100 zinnen in elke richting tussen Engels en 9 talen, beoordeeld
met chrF tegen de menselijke vertaling, tegenover
[argos-translate](https://pypi.org/project/argostranslate/) 1.11.0:

| Taal | linguonnx en→x | argos en→x | linguonnx x→en | argos x→en |
| :--- | ---: | ---: | ---: | ---: |
| Portugees | 58,6 | 57,7 | 63,6 | 63,6 |
| Spaans | 62,5 | 58,5 | 64,5 | 60,9 |
| Frans | 49,8 | 49,9 | 52,2 | 51,7 |
| Italiaans | 59,0 | 58,1 | 64,4 | 63,0 |
| Duits | 55,6 | 57,3 | 61,4 | 61,8 |
| Nederlands | 53,9 | 53,6 | 58,3 | 58,3 |
| Deens | 62,5 | 61,5 | 66,0 | 65,1 |
| Hindi | 28,0 | 39,6 | 39,8 | 49,3 |
| Bengaals | 31,0 | 31,6 | 44,2 | 0,0 |

Bij de Europese talen zitten de twee binnen 2 punten van elkaar, behalve bij
Spaans, waar linguonnx 4 punten voorligt. Bij Hindi is argos-translate duidelijk
beter, met 10 tot 12 punten. Bengaals naar Engels faalt in argos bij elke zin,
omdat de zinsplitser faalt op Bengaals.

argos-translate is ook 5 tot 10 keer sneller. linguonnx heeft ongeveer 75 MB aan
runtime (onnxruntime) nodig en geen torch. argos-translate heeft CTranslate2,
stanza en torch nodig, ongeveer 1,3 GB.

## Wat je ermee kunt doen

- **Offline vertalen.** Installeer de bibliotheek, kies een groottebudget en
  vertaal op een laptop of op een server zonder netwerktoegang. De modellen worden
  één keer gedownload en draaien daarna vanuit de lokale cache.
- **Eerst de taal vinden.** Draai `detect` voordat je een tekst, een spraakopdracht
  of een document naar een taalspecifiek hulpmiddel routeert. Met GlotLID kan het
  antwoord een dialect zijn: Najdi-Arabisch, niet alleen "Arabisch".
- **De gebruiker laten zien hoe het antwoord tot stand kwam.**
  `translate(..., return_route=True)` geeft elke stap, het model en de licentie. Een
  assistent kan zeggen dat een antwoord van Portugees naar Baskisch via het
  Catalaans ging.
- **Weigeren in plaats van gokken.** Als de enige modellen voor een paar
  niet-commercieel zijn, geeft de standaardrouter `NoRouteError` en noemt ze:

  ```python
  tx.route("en", "kab")
  # NoRouteError: ... excluded non-commercial model(s) cover this pair:
  #   nllb-600M, nllb-600M-int8; pass include_noncommercial
  ```

  De aanroeper beslist, met de licentie voor zich.
- **Een dataset vertalen.** Laat een corpus in batches door dezelfde router lopen
  en bewaar de route van elke rij, zodat je weet welke rijen via een pivottaal
  gingen.

## Vanuit OpenVoiceOS

[`ovos-plugin-linguonnx`](https://github.com/OpenVoiceOS/ovos-plugin-linguonnx)
verpakt de bibliotheek als twee plugins uit één installatie: een taaldetector
(`opm.lang.detect`, id `ovos-lang-detect-plugin-linguonnx`) en een vertaler
(`opm.lang.translate`, id `ovos-translate-plugin-linguonnx`). Beide laden modellen
bij het eerste gebruik, en elk argument van `load_detector` en `load_translator` is
bereikbaar vanuit `mycroft.conf`.

De bibliotheek documenteert de rest: [routing](https://github.com/TigreGotico/linguonnx/blob/dev/docs/routing.md)
voor het beleid en het groottebudget, [modellen](https://github.com/TigreGotico/linguonnx/blob/dev/docs/models.md)
voor het register, en [licenties](https://github.com/TigreGotico/linguonnx/blob/dev/docs/licences.md)
voor de niveaus — GPL-3.0- en CC-BY-NC-4.0-modellen staan in de index en moeten
bij naam worden aangevraagd.
