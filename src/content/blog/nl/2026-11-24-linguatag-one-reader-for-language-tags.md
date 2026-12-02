---
title: "linguatag: Welke taal vroeg de gebruiker?"
description: "pt_br, pt-BR en por-BR zijn dezelfde taal. iw is Hebreeuws. Een kale 'pt' moet één land betekenen. En een stem uit Porto is niet hetzelfde als een stem uit Lissabon. linguatag leest, standaardiseert en matcht taaltags, en gebruikt private-use subtags om dialecten tot op één stad te modelleren."
date: 2026-11-24
lang: nl
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguatag"
  - "BCP 47"
  - "dialects"
  - "NLP"
draft: false
---

Een programma dat mensen in veel talen bedient, heeft overal dezelfde vraag.
Een gebruiker vraagt om een taal. Jij hebt een set resources: stemmen, vertaalmodellen,
woordenlijsten, toetsenbordindelingen. Welke past het best, of past er geen enkele?

De vraag lijkt eenvoudig, en een korte stringcontrole lijkt het antwoord te geven. Dat is niet zo.

## Vijf manieren om het fout te doen

**Dezelfde tag heeft veel spellingen.** `pt_br`, `PT-br` en `pt-BR` zijn één tag. Dat geldt ook voor
`por-BR`, met de code van drie letters.

**Sommige codes zijn veranderd.** `iw` is de oude code voor Hebreeuws, `in` voor Indonesisch en `mo`
voor Moldavisch, dat Roemeens is. Oude data gebruikt ze nog steeds.

**Een kale tag moet één land betekenen.** Een gebruiker die om `pt` vraagt, krijgt een stem uit één
plaats. Welke plaats?

**Een prefix is geen taalfamilie.** Een gangbare test voor Arabisch is `tag.startswith("ar")`. Die
mist Levantijns (`apc`), Mesopotamisch (`acm`) en Tunesisch Arabisch (`aeb`), en laat Mapudungun (`arn`),
Aragonees (`arg`) en Arabela (`arl`) door, die geen Arabisch zijn.

**Een land is geen dialect.** `pt-PT` omvat Lissabon, Porto, de Azoren en Madeira.
Ze klinken verschillend. De standaard heeft geen code voor een stad.

[**linguatag**](https://github.com/TigreGotico/linguatag) lost elk van deze problemen op met
data, niet met stringtrucs.

```bash
uv pip install --prerelease=allow linguatag
```

Alle uitvoer hieronder komt van linguatag 0.13.5a1.

## Eén vorm voor elke tag

```python
from linguatag import standardize_lang

standardize_lang("pt_br")   # 'pt-BR'
standardize_lang("por-BR")  # 'pt-BR'
standardize_lang("iw")      # 'he'
standardize_lang("mo")      # 'ro'
standardize_lang("sh")      # 'sr-Latn'
```

De regels komen uit het IANA Language Subtag Registry en uit CLDR, de Unicode-locale-data.
linguatag levert beide mee in het pakket, dus het heeft geen netwerk nodig en geen
dependencies.

## Een kale tag en de dichtstbijzijnde match

Een kale tag krijgt een standaardregio en een waarschijnlijk schrift:

```python
from linguatag import with_default_region, likely_script

with_default_region("pt")  # 'pt-PT'
with_default_region("en")  # 'en-GB'
likely_script("zh-TW")     # 'Hant'
```

linguatag geeft een kale tag de regio waar de taal is ontstaan en nog steeds wordt gesproken:
`pt` is Portugal en `en` is Groot-Brittannië. Dit is een keuze, geen standaard.
[langcodes](https://pypi.org/project/langcodes/), de bekendste Python-bibliotheek voor
tags, maakt de andere keuze: `pt` is Brazilië en `en` is de Verenigde Staten. Beide zijn
redelijk. Een programma moet weten welke het krijgt.

Om een resource te kiezen, vraag je om de dichtstbijzijnde tag in je lijst:

```python
from linguatag import closest_lang

closest_lang("pt-AO", ["pt-BR", "pt-PT"])                # 'pt-PT'
closest_lang("zh-HK-HiuMaanNeural", ["zh-CN", "zh-HK"])  # 'zh-HK'
closest_lang("de", ["fr", "it"])                         # None
```

Angolees Portugees volgt de Europese norm, dus krijgt het de `pt-PT`-stem. Een stemnaam
achter de tag wordt genegeerd. Als niets dichtbij genoeg is, is het antwoord `None`, niet
een verkeerde taal.

## Arabisch is een familie

Arabisch is een macrotaal: één naam voor ongeveer 30 talen, van Marokkaans tot
Golfarabisch. ISO 639-3 somt de leden op, en linguatag leest die lijst:

```python
from linguatag import is_arabic_variety

[is_arabic_variety(t) for t in ["apc", "acm", "aeb", "arz"]]  # [True, True, True, True]
[is_arabic_variety(t) for t in ["arn", "arg", "arl"]]         # [False, False, False]
```

## Dialecten met private-use tags

De standaard voor taaltags, BCP 47, stopt bij het land. Voor alles daaronder biedt hij
de private-use subtag `-x-`: alles na `x` mag je zelf definiëren. De meeste
bibliotheken negeren die.

linguatag geeft deze subtags een betekenis. Het bevat een boom met 189 dialecten (lects),
afkomstig uit de taalspecificaties van onze fonemizer
[orthography2ipa](https://github.com/TigreGotico/orthography2ipa). Elke lect heeft een
ouder:

```python
from linguatag import parent, ancestors, family

parent("pt-PT-x-porto")         # 'pt-PT-x-minho'
ancestors("pt-PT-x-porto")[:3]  # ['pt-PT-x-minho', 'pt-PT', 'pt-PT-x-medieval']
family("pt-PT-x-porto")         # 'Indo-European > Italic > Romance > Ibero-Romance'
ancestors("ars-SA-x-qassim")[:2]  # ['ars-SA', 'ar-x-peninsul']
```

De spraak van Porto hoort bij de Minho-groep van Noord-Portugal, onder het Europees
Portugees, dat afstamt van middeleeuws Portugees. De spraak van Qassim hoort bij het Najdi-
Arabisch van Saoedi-Arabië (`ars-SA`), een Peninsulair Arabisch.

De boom maakt dialectmatching mogelijk. Stel dat je vijf Portugese stemmen hebt:

```python
voices = ["pt-PT", "pt-BR", "pt-PT-x-porto", "pt-PT-x-lisbon", "pt-PT-x-acores"]
```

Een gebruiker uit Braga vraagt om zijn eigen spraak. Er is geen Braga-stem. Welke stem is
het dichtstbij? Dat hangt af van wat de gebruiker wil, dus vraagt linguatag het:

```python
closest_lang("pt-PT-x-braga", voices)                     # 'pt-PT'
closest_lang("pt-PT-x-braga", voices, lects="dialect")    # 'pt-PT-x-porto'
closest_lang("pt-PT-x-braga", voices, lects="standard")   # 'pt-PT'
```

Met `lects="dialect"` wint het dichtstbijzijnde dialect: Braga en Porto horen allebei bij de
Minho-groep, twee stappen van elkaar in de boom. Met `lects="standard"` wint de standaardtaal.
Zonder het argument heeft het private-use deel geen gewicht, zoals de standaard voorschrijft.

Een tag kan ook een deel bevatten dat de boom niet kent, zoals de naam van een
spreker. linguatag laat dan één subtag per keer vanaf het einde vallen, zoals de lookup-
methode van RFC 4647 doet:

```python
from linguatag import lookup_tags

lookup_tags("pt-PT-x-porto-miro")
# ['pt-PT-x-porto-miro', 'pt-PT-x-porto', 'pt-PT', 'pt']
closest_lang("pt-PT-x-porto-miro", voices, lects="standard")  # 'pt-PT-x-porto'
```

Zo kun je een resource zo nauwkeurig benoemen als je wilt: de taal, het land, het
dialect, de stad, de spreker. Een verzoek vindt nog steeds de dichtstbijzijnde resource
die bestaat.

Dezelfde tags werken in al onze bibliotheken. orthography2ipa heeft uitspraakregels voor
`pt-PT-x-porto`, en daarop kan een stem worden getraind. Een teksttool kan vragen om de
spellingconventies van Lissabon. Ze lezen de tag allemaal op dezelfde manier.

## linguatag en langcodes

langcodes is goed, en in de gewone gevallen zijn de twee bibliotheken het eens. We hebben beide getest
op gevallen met een bron (het IANA-register, CLDR en de ISO 639-3-macrotaaltabel):

| Taak | linguatag 0.13.1a1 | langcodes 3.5.1 | `startswith("ar")` |
| :--- | ---: | ---: | ---: |
| `pt_br`, `iw`, `in`, `mo`, `sh` standaardiseren | 5 van 5 | 5 van 5 | — |
| `zh-TW` matcht `zh-Hant` | ja | ja | — |
| Is het Arabisch? 7 gevallen | 7 van 7 | 6 van 7 | 1 van 7 |

langcodes plaatst Mesopotamisch Arabisch (`acm`) op afstand 64 van Arabisch, boven de eigen
matchgrens van 25. Daardoor matcht het een Iraakse gebruiker niet met een Arabische resource.

Het verschil zit in de dialecten. langcodes geeft, net als de standaard, geen betekenis aan
`-x-`-subtags. linguatag wel.

## Wat niet gedaan is

- **Het grootste deel van de boom is dun.** Veel lects hebben alleen een ouder en geen
  fijnere groep. De Azoren zijn bijvoorbeeld nog niet onder één Azoren-knoop geplaatst, dus
  matcht `pt-PT-x-sao-miguel` niet eerst met `pt-PT-x-acores`.
- **De namen van de lects zijn de onze.** Private-use subtags zijn geen register. Een ander
  programma kan `-x-porto` voor iets anders gebruiken.
- **De standaardregio is een keuze.** Als je gebruikers verwachten dat `pt` Brazilië betekent, geef
  de regio dan expliciet op.

## Aan de slag

- [linguatag op GitHub](https://github.com/TigreGotico/linguatag), met de
  [documentatie](https://github.com/TigreGotico/linguatag/tree/dev/docs)
- [Probeer het in de browser](https://huggingface.co/spaces/TigreGotico/linguatag)
