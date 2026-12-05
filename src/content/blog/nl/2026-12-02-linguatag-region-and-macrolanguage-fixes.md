---
title: "Een tag is meer dan een taal: regio's en macrotalen in linguatag"
description: "Taaltags zoals ar-EG, zh-HK en mwr verbergen keuzes. Welke taal bedoelt Arabisch in Egypte? Welk lid vertegenwoordigt een macrotaal? linguatag leest de regio en de macrotaal als data uit CLDR, Glottolog en IANA. Bij een controle van 13.888 tags schoven er 25 op van de macrotaal naar de lect die het grootste deel van de regio spreekt."
date: 2026-12-02
lang: nl
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Language Tags"
  - "NLP"
  - "Multilingual"
  - "FOSS"
  - "Python"
draft: false
---

## Een tag is meer dan een taal: regio's en macrotalen in linguatag

Een spraaksysteem krijgt een taaltag en moet daarop handelen. Een stemkeuzelijst, een fonemiseerder en een tekstnormaliseerder stellen allemaal dezelfde vraag: welke taal is dit? Een tag als `ar-EG` ziet er eenvoudig uit. Hij zegt Arabisch, in Egypte. Maar "Arabisch" in een opzoektabel is Modern Standaard Arabisch. Iemand in Caïro spreekt Egyptisch Arabisch. Als de tabel het verschil niet kent, kiest het systeem de verkeerde data en merkt niemand een fout.

[linguatag](https://github.com/TigreGotico/linguatag) is een kleine Python-bibliotheek met feiten over talen: het ontleden van tags, afstamming, regio's en afstanden tussen talen. Dit bericht beschrijft drie groepen verbeteringen. Ze gaan allemaal over hetzelfde zwakke punt: de plek waar een tag een groep noemt en de data een lid.

### Waarom: een macrotaal is een groep, geen taal

ISO 639 kent macrotalen. `ar` (Arabisch), `zh` (Chinees), `ms` (Maleis) en `sq` (Albanees) omvatten elk meerdere afzonderlijke talen. `zh` omvat Mandarijn (`cmn`), Kantonees (`yue`) en andere. Daaruit volgen drie problemen.

1. **Een lid heeft geen data.** `cmn` is Mandarijn, maar een afstammingstabel met `zh` als sleutel heeft geen rij voor `cmn`. Het lid krijgt geen taalfamilie en geen voorouders.
2. **Een regio kiest het lid.** `zh-HK` betekent Chinees in Hongkong. De meeste mensen in Hongkong spreken Kantonees, geen Mandarijn. Een tabel die `zh-HK` als Mandarijn leest, heeft het voor hen mis.
3. **Een macrotaal en haar lid komen nooit overeen.** `mwr` is Marwari. `rwr` is een van de leden. Een matcher die een stem voor `mwr` zoekt en er een heeft voor `rwr`, zou die moeten accepteren. Een gewone vergelijking van codes doet dat niet.

### Hoe: drie regels, allemaal uit data

**Een lid zonder knooppunt leest zijn macrotaal.** Als een tag geen afstammingsknooppunt heeft, vouwt linguatag hem samen met de CLDR-macrotaalregel en leest dat knooppunt. De tag `cmn` heeft nu een taalfamilie. De controle liep over alle 8.276 taalsubtags van het IANA-register. Er veranderden er 35, elk van geen afstamming naar het knooppunt van de macrotaal, en geen enkele tag die al een knooppunt had, verschoof (linguatag-commit `f254e0a`, PR 211).

```python
>>> import linguatag
>>> linguatag.family("cmn")
'Sino-Tibetan > Sinitic'
>>> linguatag.standardize_lang("cmn", macro=True)
'zh'
>>> linguatag.standardize_lang("yue", macro=True)
'yue'
```

De laatste regel is bewust zo. CLDR voegt `yue` niet samen met `zh`, en linguatag doet dat dus ook niet.

**Een regio leest het lid dat het grootste deel ervan spreekt.** Wanneer een macrotaal samen met een regio voorkomt die geen eigen knooppunt heeft, leest linguatag de CLDR-gebiedsdata. Heeft één lidtaal in die regio een aandeel van 50 procent of meer, dan leest de tag dat lid. Die drempel voorkomt dat een kleine minderheid een tag inneemt: CLDR geeft Najdi-Arabisch 3 procent van Saoedi-Arabië, dus `ar-SA` blijft Modern Standaard Arabisch. CLDR dekt 258 gebieden. Het databestand vermeldt voor 59 daarvan een aandeel per lid, en in 19 daarvan heeft een lid 50 procent of meer (commit `02698ff`, PR 199).

```python
>>> linguatag.catalog_ids("ar-EG")
{'glottolog_code': 'egyp1253', 'wikidata_qid': 'Q29919'}
>>> linguatag.catalog_ids("ar-MA")
{'glottolog_code': 'moro1292', 'wikidata_qid': 'Q56426'}
>>> linguatag.catalog_ids("ar-SA")
{'glottolog_code': 'stan1318'}
>>> linguatag.catalog_ids("zh-HK")
{'glottolog_code': 'cant1236', 'wikidata_qid': 'Q9186'}
>>> linguatag.catalog_ids("zh-TW")
{'glottolog_code': 'mand1415', 'wikidata_qid': 'Q7850'}
```

`egyp1253` is Egyptisch Arabisch, `moro1292` Marokkaans Arabisch, `stan1318` Modern Standaard Arabisch, `cant1236` Kantonees en `mand1415` Mandarijn. Taiwan blijft Mandarijn omdat CLDR er geen lidtaal voor noemt.

De controle achter deze regel voerde vijf opzoekingen uit op 13.888 tags: elk genealogisch knooppunt, alle 63 IANA-macrotalen met elke regio, en drie vormen van `zh` en `ar` met schriftaanduiding, elk met alle regio's. Er veranderden 25 tags. Alle 25 verschoven van de macrotaal naar een lidlect. Negen Arabische regio's staan in de lijst, bijvoorbeeld Egypte (CLDR-aandeel 64 procent), Marokko (87), Algerije (83) en Tunesië (90). Hongkong en Macau gaan naar Kantonees (90 en 86 procent), en Kosovo gaat naar Gheg-Albanees (commit `02698ff`).

**Een macrotaal en haar leden komen overeen.** Een matcher heeft voor een macrotaal een standaardlid nodig, en dat moet een onderbouwde keuze zijn, geen gok. linguatag houdt een kleine tabel bij met tot nu toe één vermelding: `mwr` heeft het standaardlid `rwr`, volgens Glottolog 5.4 (`marw1260`, Marwari (India) [rwr]) en het ISO 639-3-record van SIL (commit `d4f53bb`, PR 253).

```python
>>> linguatag.default_member("mwr")
'rwr'
>>> sorted(linguatag.macrolanguage_members("mwr"))
['dhd', 'mtr', 'mve', 'rwr', 'swv', 'wry']
>>> linguatag.lang_distance("mwr", "rwr")
4
>>> linguatag.closest_lang("mwr", ["dhd", "rwr", "hi"])
'rwr'
```

Vóór de wijziging was de afstand tussen `mwr` en `rwr` 80, en tussen `mwr` en `mve` 134. Daarna is `mwr` naar `rwr` 4 en `mwr` naar `mve` 58. Bij `closest_lang("mwr", ["dhd","rwr","hi"])` was het oude antwoord `dhd` en is het nieuwe `rwr`, in alle 6 volgordes van de kandidatenlijst. De wijziging laat andere macrotaalparen ongemoeid. De PR vergeleek `no`, `sq`, `ms`, `sw`, `fa`, `zh` en `ar` met hun oude resultaten (commit `d4f53bb`).

### Waartoe: regio's als data, en een snelle eerste aanroep

Hetzelfde datawerk maakte nog een aanroep openbaar. `region_members` en `region_contains` lezen de CLDR-tabel met gebiedsindelingen die het pakket meelevert. Software die Latijns-Amerikaans Spaans verwerkt, heeft de 52 regio's van `419` nodig en hield daar voorheen een handmatige lijst voor bij.

```python
>>> len(linguatag.region_members("419"))
52
>>> linguatag.region_contains("419", "MX")
True
>>> linguatag.region_contains("419", "US")
False
```

De 52 codes komen overeen met de VN M.49-lijst in een onafhankelijk espeak-databestand voor Spaans. Dat bestand vermeldt voor es-US ook `US`. M.49 en CLDR plaatsen die niet in `419`, dus de test laat hem weg (commit `3b21add`, PR 252).

Een snelheidsregel begrenst dit alles. Een vergelijking tussen twee talen mag het grote register van talen niet van schijf lezen. De opzoeking van macrotalen deed dat eerst wel bij de eerste aanroep, en een test ving dat op `dev` op. De oplossing leest in plaats daarvan de standaardledentabel van 395 bytes. Een eerste vergelijking zoals `closest_lang("es-MX", ["es", "es-419"])` leest geen register, en de tests voor koude start, macrotalen en matching slagen (1.350 geslaagd in de PR, commit `8de2c8b`, PR 260).

```python
>>> linguatag.closest_lang("es-MX", ["es", "es-419"])
'es-419'
```

### Waar dit helpt

Een TTS-frontend die een stem kiest voor `ar-EG`, kijkt naar data van Egyptisch Arabisch, niet naar Modern Standaard Arabisch. Een tool met een Kantonese stem kan `zh-HK` bedienen. Een tool met een Marwari-stem onder de lidcode `rwr` bedient een verzoek om `mwr`. En een pakket dat de regio's van `419` nodig heeft, vraagt het aan linguatag en houdt geen eigen lijst bij.

Elk getal in dit bericht komt uit een pull request van de linguatag-repository, met vermelding van de commit. De voorbeelden zijn uitgevoerd met linguatag 0.23.3a1 uit het alfakanaal. De bibliotheek is vrije software, en de datatabellen vermelden hun bronnen.
