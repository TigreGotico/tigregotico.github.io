---
title: "Het goed zeggen: Portugese heterofonen ondubbelzinnig maken voor TTS"
description: "Veel Portugese woorden, in Portugal en in Brazilië, hebben één spelling en twee uitspraken, en de betekenis kiest de klinker. Een verkeerde klinker laat een TTS-stem een ander woord zeggen. bifonia kiest de betekenis en schrijft een accentteken dat elke fonemizer vertelt welke klinker hij moet lezen. Met de tekens lezen drie fonemizers de beklemtoonde klinker juist in 92 tot 96% van de testzinnen."
date: 2026-06-12
lang: nl
updated: 2026-12-01
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Datasets"
  - "Portuguese"
  - "TTS"
  - "Grapheme-to-Phoneme"
  - "NLP"
  - "Accessibility"
  - "FOSS"
draft: false
---

## Het goed zeggen: Portugese heterofonen ondubbelzinnig maken voor TTS

Als een tekst-naar-spraakstem "Tenho sede" leest, verwacht een Portugese luisteraar *dorst* te horen. Maar dezelfde spelling, `sede`, kan ook *hoofdkantoor* betekenen, en de twee woorden hebben verschillende klinkers. Met de verkeerde klinker klinkt de stem niet alleen vreemd. Ze zegt een ander woord. Voor iemand die TTS gebruikt om het scherm te lezen, is dat het verschil tussen duidelijke spraak en verwarring.

Dit is een probleem van de front-end. De grafeem-naar-foneemstap bepaalt welke klanken een woord krijgt, voordat een neurale vocoder er audio van maakt. Een betere vocoder lost het niet op. Als de front-end de verkeerde uitspraak kiest, zegt de stem het verkeerde woord duidelijk.

### Heterofone homografen: één spelling, twee klanken, twee betekenissen

Het Portugees, in Portugal en in Brazilië, heeft veel woorden met één spelling en twee uitspraken. Het verschil is een *open* of een *gesloten* klinker, en de **betekenis** kiest die, niet alleen de grammatica. Enkele voorbeelden:

| Woord | Betekenis | Gemarkeerde vorm | Klinker |
| :--- | :--- | :--- | :--- |
| `sede` | *dorst* | **sêde** | gesloten e, `ˈsedɨ` |
| `sede` | *hoofdkantoor* | **séde** | open e, `ˈsɛdɨ` |
| `forma` | *vorm, bakvorm* | **fôrma** | gesloten o, `ˈfoɾmɐ` |
| `forma` | *gedaante, manier* | **fórma** | open o, `ˈfɔɾmɐ` |
| `molho` | *saus* | **môlho** | gesloten o, `ˈmoʎu` |
| `molho` | *bos, bundel* | **mólho** | open o, `ˈmɔʎu` |
| `colher` | *plukken* (een werkwoord) | **colhêr** | gesloten e, `kuˈʎeɾ` |
| `colher` | *lepel* (een zelfstandig naamwoord) | **colhér** | open e, `kuˈʎɛɾ` |

Het accent circonflexe (ê, ô) markeert een gesloten klinker, en het accent aigu (é, ó) markeert een open klinker. Beide betekenissen van `sede`, `forma` en `molho` zijn zelfstandige naamwoorden.

Een eenvoudige TTS-front-end geeft elke spelling één uitspraak. Hij leest *dorst* elke keer met de klinker van *hoofdkantoor*, en de luisteraar hoort het verkeerde woord.

### Waarom de woordsoort niet genoeg is

Een woordsoorttagger scheidt `colher` het zelfstandig naamwoord van `colher` het werkwoord. Maar hij kan twee betekenissen met dezelfde woordsoort niet scheiden. *Dorst* en *hoofdkantoor* zijn allebei zelfstandige naamwoorden, dus een tagger geeft beide hetzelfde label. Hetzelfde probleem komt voor bij `forma` en `molho`. De uitspraak volgt de betekenis, dus de front-end moet de betekenis kiezen.

### Wat bifonia doet

[bifonia](https://github.com/TigreGotico/bifonia) is een kleine Python-bibliotheek. Ze leest de zin, kiest met regels de betekenis van elke homograaf en schrijft het accentteken dat die betekenis nodig heeft:

```python
from bifonia import add_extra_diacritics

add_extra_diacritics("Depois da corrida tinha tanta sede.", "pt-PT")
# 'Depois da corrida tinha tanta sêde.'
add_extra_diacritics("A sede da empresa fica em Lisboa.", "pt-PT")
# 'A séde da empresa fica em Lisboa.'
add_extra_diacritics("O molho de tomate.", "pt-PT")
# 'O môlho de tomate.'
add_extra_diacritics("Dá-me uma colher.", "pt-PT")
# 'Dá-me uma colhér.'
```

Het teken is de uitvoer. *sêde* en *séde* hebben elk maar één uitspraak, dus een fonemizer die standaard Portugese accenten leest, leest nu de juiste klinker. bifonia vervangt de fonemizer niet. Het staat vóór elke fonemizer.

bifonia werkt ook voor Braziliaans Portugees. Voor de meeste van zijn 162 woorden houdt Brazilië hetzelfde contrast op dezelfde klinker. Waar Brazilië verschilt, past `lang="pt-BR"` de Braziliaanse tekens toe. Zo heeft Braziliaans Portugees een gesloten klinker in *soma* voor beide betekenissen:

```python
add_extra_diacritics("Ele soma os números.", "pt-PT")
# 'Ele sóma os números.'
add_extra_diacritics("Ele soma os números.", "pt-BR")
# 'Ele sôma os números.'
```

### De data

Twee datasets op Hugging Face testen bifonia. Elke rij labelt het woord, zijn betekenis en de uitspraak van die betekenis. Taalmodelagenten schreven de labels, en geen mens labelde ze met de hand:

- [`bifonia-pt-homographs-gold`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-gold): 2.233 zinnen voor 40 woorden. Elke betekenis van een woord heeft ongeveer evenveel zinnen.
- [`bifonia-pt-homographs-wild`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-wild): 7.628 echte zinnen voor 135 woorden. De scores in de sectie *Wat de tekens veranderen* hieronder komen uit een oudere versie van deze set, met 6.640 zinnen.

Een derde set, [`bifonia-pt-homographs`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs), bevat 193.481 gelabelde zinnen voor 159 woorden, voor wie een eigen model wil trainen.

Dit zijn **regressiesets**. bifonia gebruikt regels, en geen getraind model maakt zijn keuzes. Maar we stemden de regels af op deze zinnen terwijl we de sets bouwden. De sets zijn dus grotendeels circulair: een hoge score toont dat de regels bij deze zinnen passen. De sets tonen hoe een wijziging aan de regels de resultaten beïnvloedt. Ze meten niet hoe goed bifonia andere tekst leest.

### Wat de tekens veranderen

De benchmark geeft elke zin twee keer aan drie fonemizers: één keer zoals geschreven, en één keer met de bifonia-tekens. Voor elke zin controleert hij de beklemtoonde klinker van de homograaf tegen de uitspraak van de gelabelde betekenis. De benchmark leest de zinnen als Europees Portugees. De versies zijn bifonia 0.8.3a1, orthography2ipa 7.140.4a2, espeak-ng 1.52.0 en epitran 1.35.3.

<picture>
  <source srcset="/blog/bifonia/accuracy-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/bifonia/accuracy-light.svg" alt="Staafdiagram van het aandeel zinnen waarin de fonemizer de beklemtoonde klinker van de homograaf juist leest, zonder en met bifonia-tekens. Gold-set: orthography2ipa 0,50 naar 0,96, espeak-ng 0,77 naar 0,96, epitran 0,62 naar 0,94. Wild-set: orthography2ipa 0,38 naar 0,95, espeak-ng 0,64 naar 0,94, epitran 0,61 naar 0,92." width="900" loading="lazy">
</picture>

| Set | Fonemizer | Zonder bifonia | Met bifonia |
| :--- | :--- | ---: | ---: |
| gold | orthography2ipa | 49,7% | **96,4%** |
| gold | espeak-ng | 77,1% | **96,4%** |
| gold | epitran | 61,8% | **93,6%** |
| wild | orthography2ipa | 38,3% | **95,4%** |
| wild | espeak-ng | 64,5% | **93,6%** |
| wild | epitran | 60,5% | **92,3%** |

Zonder de tekens leest elke fonemizer één klinker per spelling, dus hij heeft het fout voor een van de betekenissen. Met de tekens lezen orthography2ipa en espeak-ng de klinkers met accent juist. epitran leest ó en ô juist, maar leest é als een gesloten klinker, dus sommige fouten bij `sede` en `colher` komen van epitran en niet van de tekens. De overige fouten komen van verkeerde tekens en van woorden die een fonemizer ook met het teken verkeerd leest.

Dit zijn cijfers binnen de steekproef: de regels zijn afgestemd op dezelfde zinnen. De winst van "zonder" naar "met" toont dat de tekens elke fonemizer helpen. Ze meet niet hoe goed bifonia tekst leest waarop het niet is afgestemd.

Op de wild-set is de betekenis die bifonia kiest juist in 91,9% van de zinnen. Als je altijd de meest voorkomende betekenis van elk woord kiest, krijg je 52,7%. Beide cijfers komen uit het script `scripts/benchmark_ood.py` in de bifonia-repository.

### Waarom het ertoe doet

Een juiste uitspraak is een basisvereiste. Schermlezers en spraakassistenten zijn de manier waarop blinde gebruikers en gebruikers die alleen met spraak werken tekst lezen. Een front-end die gewone woorden verkeerd zegt, maakt elke zin minder duidelijk. Als de front-end de juiste betekenis kiest, zegt de stem wat de tekst bedoelt.

bifonia is klein, snel en open. Het heeft geen GPU, geen modeldownload en geen netwerkaanroep nodig, en het werkt vóór elke Portugese fonemizer.

### Probeer het

Installeer de bibliotheek met `pip install --pre bifonia`, of gebruik de [bifonia-demo](https://huggingface.co/spaces/TigreGotico/bifonia) in je browser. De broncode staat op [GitHub](https://github.com/TigreGotico/bifonia). bifonia is een deel van het werk aan Portugese fonetiek in **[Classical NLP for Portuguese](/blog/2026-02-28-classical-nlp-for-portuguese-syllables-and-phonemes)** en de **[grapheme-to-IPA stack voor 350+ talen](/blog/2026-01-15-grapheme-to-ipa-for-350-languages)**.
