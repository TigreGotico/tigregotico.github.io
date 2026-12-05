---
title: "numtag: How Close Are the Leader Languages to Full Parity?"
description: "numtag reads and writes numbers in 56 lexicons. Twelve languages have a native language leader who checks the forms. All twelve read cardinals, ordinals and fractions and have a writer. On the gold set they read 2,720 of 2,737 rows. On a separate benchmark, 50 of 138 cells still have a floor below 0.95, mostly in spoken forms."
date: 2026-12-02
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

## Why a number library needs a native speaker

A voice assistant must say "3500" as words, and it must read "tres mil quinientos" as 3500. Both directions look simple in English. They are not simple in other languages. French says 93 as "quatre-vingt-treize" (four twenties thirteen). Kabyle puts a small word "d" between tens and units. Hindi has "साढ़े तीन हजार" for 3500, which means "three and a half thousand".

A library can copy such rules from a grammar book. A native speaker still finds the forms that the book misses. For that reason, twelve languages in numtag have a native language leader. The leader checks the forms, and each form in the lexicon names its source. This post asks one question: for these twelve languages, how close is numtag to full parity? Parity means that each language reads cardinals, ordinals, fractions and decimals, and that each one also writes them in words.

## How we measure it

We use two measurements.

1. **The gold set.** Each language has a file of rows in `tests/gold/`. A row is right when numtag finds the same mentions, with the same position and value, as the gold row. The expected values come from sources and hand arithmetic.
2. **The benchmark dataset.** A separate dataset, `TigreGotico/numtag-benchmark`, pinned at one revision, has two kinds of task. In a *read* task, numtag must find the number in a sentence. In a *speak* task, numtag must write the value as the sentence does. A *canonical* speak row has one form from a source, and the first spelling of numtag must match it. A *variant* speak row has a natural form that no source picks, and any spelling may match. Each group of rows (language, task, kind, tier) has a floor in `tests/hf_benchmark_floor.json`. A test fails when a score goes below its floor, and a floor can only rise.

A floor is a lower bound. It is not the score of the day. We use floors here because they are the measured values that the repository keeps.

## Coverage: all twelve have all four capabilities

The language table of numtag lists the twelve leader languages first. All twelve read cardinals, ordinals and fractions, and all twelve have a writer. Their score on the gold set:

| Language | Gold rows | Rows right | Share |
|---|---|---|---|
| pt-PT | 479 | 474 | 99.0% |
| pt-BR | 470 | 465 | 98.9% |
| es-CO | 237 | 235 | 99.2% |
| fr-FR | 205 | 203 | 99.0% |
| it-IT | 194 | 191 | 98.5% |
| de-DE | 200 | 200 | 100.0% |
| nl-NL | 187 | 187 | 100.0% |
| da-DK | 181 | 181 | 100.0% |
| kab | 199 | 199 | 100.0% |
| hi-IN | 284 | 284 | 100.0% |
| bn-IN | 75 | 75 | 100.0% |
| mwr | 26 | 26 | 100.0% |

Together the twelve languages have 2,737 gold rows, and numtag reads 2,720 of them. The gold sets of bn-IN and mwr have only 75 and 26 rows, so their 100% rests on small numbers. Five rows are open in pt-PT, five in pt-BR, three in it-IT, two in fr-FR and two in es-CO.

A score of 100% on a gold set that the team wrote is not proof of full parity. The gold rows were also the guide for the rules. The benchmark dataset is the harder test.

## Where the gaps are

The benchmark file has 163 groups of rows. 138 of them belong to the leader languages. Of these, 88 have a floor of 0.95 or higher, and 50 have a lower floor. All 50 are in leader languages.

<picture>
  <source srcset="/blog/numtag/leader-parity-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/numtag/leader-parity-light.svg" alt="Horizontal bars of benchmark groups per leader language, split by floor. Groups with a floor below 0.95: pt-PT 3 of 12, pt-BR 1 of 11, es-CO 4 of 13, fr 4 of 11, it 4 of 10, de 4 of 12, nl 5 of 12, da 3 of 12, hi 4 of 12, bn 5 of 12, kab 7 of 10, mwr 6 of 11." width="900" loading="lazy">
</picture>

The gap is not equal across languages or tasks.

- **Portuguese is the closest.** pt-BR has one group below 0.95, and its floor is 0.857 (speak, fraction, variant). pt-PT has three, the lowest at 0.925.
- **Reading is ahead of speaking.** The lowest floors are mostly in speak groups. A speaker writes the same number in several natural ways, and numtag does not offer every one yet.
- **Spoken decimals are the common weak point.** The floor for variant decimals is 0.098 in es-CO, 0.142 in it, 0.209 in fr, 0.234 in nl and 0.5 in da. The fix for es, fr, it and nl is one planned task: write the spoken decimal as one number after the mark.
- **Kabyle and Marwari have the most open groups.** kab has 7 of 10 groups below 0.95, and its variant decimal floor is 0.0. mwr has 6 of 11, and its lowest floor is 0.306. For both languages, many forms are marked SILVER, which means that no saved source gives the form yet. The planned next step is to send the leaders the SILVER list in order, so that each answer becomes a cited lexicon entry.
- **Bengali and Hindi** have low groups in the tier that has no source. Bengali has three, at 0.285, 0.808 and 0.925; the lowest is the read cardinal group. Hindi has one, at 0.911.

## What you can run today

The examples below run on the alpha 0.59.1a1.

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

`spell` returns every accepted spelling in rank order. For 3500 in Hindi, it returns three forms, and the first one is the standard form "तीन हज़ार पाँच सौ".

## What it is for

A TTS front end needs the writer to say numbers in words, and it needs the reader to turn text back into values. When a language has no parity, the voice says digits one by one, or skips them. Each group with a floor below 0.95 is a concrete list of sentences where a user can still hear a wrong or odd result. Because the floors can only rise, each fix that a language leader supplies stays fixed.

## Sources

- numtag `dev` at commit `e909aa8`: `docs/languages/index.md` (coverage and gold table), `benchmarks/results.json` (rows right), `tests/hf_benchmark_floor.json` (floors, dataset revision `48cf2fff`).
- Installed alpha: numtag 0.59.1a1 from the package index.
