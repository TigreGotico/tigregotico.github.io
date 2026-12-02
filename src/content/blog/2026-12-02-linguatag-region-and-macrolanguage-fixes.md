---
title: "A Tag Is More Than a Language: Regions and Macrolanguages in linguatag"
description: "Language tags such as ar-EG, zh-HK and mwr hide choices. Which language does Arabic in Egypt mean? Which member does a macrolanguage stand for? linguatag reads the region and the macrolanguage as data from CLDR, Glottolog and IANA. In a sweep of 13,888 tags, 25 moved from the macrolanguage to the lect that most of the region speaks."
date: 2026-12-02
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Language Tags"
  - "NLP"
  - "Multilingual"
  - "FOSS"
  - "Python"
draft: false
---

## A Tag Is More Than a Language: Regions and Macrolanguages in linguatag

A speech system gets a language tag and must act on it. A voice picker, a phonemizer and a text normaliser all ask the same question: which language is this? A tag such as `ar-EG` looks simple. It says Arabic, in Egypt. But "Arabic" in a lookup table is Modern Standard Arabic. A person in Cairo speaks Egyptian Arabic. If the table does not know the difference, the system picks the wrong data and nobody sees an error.

[linguatag](https://github.com/TigreGotico/linguatag) is a small Python library of language facts: tag parsing, lineage, regions, distances between languages. This post describes three groups of fixes in it. They all concern the same weak point, the place where a tag names a group and the data names a member.

### Why: a macrolanguage is a group, not a language

ISO 639 has macrolanguages. `ar` (Arabic), `zh` (Chinese), `ms` (Malay) and `sq` (Albanian) each cover several individual languages. `zh` covers Mandarin (`cmn`), Cantonese (`yue`) and others. Three problems follow.

1. **A member has no data.** `cmn` is Mandarin, but a lineage table keyed on `zh` has no row for `cmn`. The member gets no family and no ancestors.
2. **A region picks the member.** `zh-HK` says Chinese in Hong Kong. Most people in Hong Kong speak Cantonese, not Mandarin. A table that reads `zh-HK` as Mandarin is wrong for them.
3. **A macrolanguage and its member never match.** `mwr` is Marwari. `rwr` is one of its members. A matcher that needs a voice for `mwr` and has one for `rwr` should accept it. A plain code comparison does not.

### How: three rules, all from data

**A member with no node reads its macrolanguage.** If a tag has no lineage node, linguatag folds it with the CLDR macrolanguage rule and reads that node. The tag `cmn` has a family. The sweep ran over all 8,276 language subtags of the IANA registry. 35 changed, each from no lineage to the node of its macrolanguage, and no tag that already had a node moved (linguatag commit `f254e0a`, PR 211).

```python
>>> import linguatag
>>> linguatag.family("cmn")
'Sino-Tibetan > Sinitic'
>>> linguatag.standardize_lang("cmn", macro=True)
'zh'
>>> linguatag.standardize_lang("yue", macro=True)
'yue'
```

The last line is deliberate. CLDR does not fold `yue` into `zh`, so linguatag does not either.

**A region reads the member that most of it speaks.** When a macrolanguage comes with a region that has no node of its own, linguatag reads the CLDR territory data. If one member language has a share of 50 percent or more in that region, the tag reads that member. The bar keeps a small minority from taking a tag: CLDR gives Najdi Arabic 3 percent of Saudi Arabia, so `ar-SA` stays Modern Standard Arabic. CLDR covers 258 territories. The data file lists a member share for 59 of them, and in 19 of those a member has 50 percent or more (commit `02698ff`, PR 199).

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

`egyp1253` is Egyptian Arabic, `moro1292` Moroccan Arabic, `stan1318` Modern Standard Arabic, `cant1236` Cantonese and `mand1415` Mandarin. Taiwan stays Mandarin because CLDR names no member language for it.

The sweep behind this rule ran five lookups on 13,888 tags: every genealogy node, all 63 IANA macrolanguages with every region, and three script-qualified forms of `zh` and `ar` with every region. 25 tags changed. All 25 moved from the macrolanguage to a member lect. Nine Arabic regions are in the list, for example Egypt (CLDR share 64 percent), Morocco (87), Algeria (83) and Tunisia (90). Hong Kong and Macao move to Cantonese (90 and 86 percent), and Kosovo moves to Gheg Albanian (commit `02698ff`).

**A macrolanguage and its members match.** A matcher needs a default member for a macrolanguage, and it must be a cited choice, not a guess. linguatag keeps a small table with one entry so far: `mwr` has the default member `rwr`, from Glottolog 5.4 (`marw1260`, Marwari (India) [rwr]) and the SIL ISO 639-3 record (commit `d4f53bb`, PR 253).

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

Before the change, the distance between `mwr` and `rwr` was 80, and between `mwr` and `mve` it was 134. After the change, `mwr` to `rwr` is 4 and `mwr` to `mve` is 58. For `closest_lang("mwr", ["dhd","rwr","hi"])`, the old answer was `dhd` and the new one is `rwr`, in all 6 orders of the candidate list. The change leaves other macrolanguage pairs as they were. The PR checked `no`, `sq`, `ms`, `sw`, `fa`, `zh` and `ar` against their old results (commit `d4f53bb`).

### What for: regions as data, and a fast first call

The same data work made one more call public. `region_members` and `region_contains` read the CLDR territory containment table that the package ships. Software that handles Latin American Spanish needs the 52 regions of `419` and used to keep a hand list.

```python
>>> len(linguatag.region_members("419"))
52
>>> linguatag.region_contains("419", "MX")
True
>>> linguatag.region_contains("419", "US")
False
```

The 52 codes match the UN M.49 list in an independent espeak Spanish data file. That file also lists `US` for es-US. M.49 and CLDR do not put it in `419`, so the test leaves it out (commit `3b21add`, PR 252).

A speed rule limits all this. A match between two languages must not read the large registry of languages from disk. The macrolanguage lookup first did that on the first call, and a test caught it on `dev`. The fix reads the 395-byte default-member table instead. A first match such as `closest_lang("es-MX", ["es", "es-419"])` reads no registry, and the cold-start, macrolanguage and matching tests pass (1,350 passed in the PR, commit `8de2c8b`, PR 260).

```python
>>> linguatag.closest_lang("es-MX", ["es", "es-419"])
'es-419'
```

### Where this helps

A TTS front end that picks a voice for `ar-EG` looks at Egyptian Arabic data, not Modern Standard Arabic. A tool that has a Cantonese voice can serve `zh-HK`. A tool that has a Marwari voice under the member code `rwr` serves a request for `mwr`. And a package that needs the regions of `419` asks linguatag and keeps no list of its own.

Every number in this post comes from a pull request of the linguatag repository, named with its commit. The examples ran against linguatag 0.23.3a1 from the alpha channel. The library is free software, and the data tables list their sources.
