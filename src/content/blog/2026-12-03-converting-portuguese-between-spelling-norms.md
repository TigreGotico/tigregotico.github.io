---
title: "One Language, Eight Spellings: Converting Portuguese Between Orthographic Norms"
description: "Portuguese text exists in many spelling norms, from etymological pharmacia to the Acordo Ortográfico de 1990. desacordo_ortografico detects the norm of a text and converts it along the chain of reforms. On a public word list of the Portal da Língua Portuguesa, the European step to AO1990 gives the listed form for 9,715 of 9,833 words (98.8%). The reverse step is weaker, at 87.0%."
date: 2026-12-03
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Portuguese"
  - "Orthography"
  - "NLP"
  - "TTS"
  - "FOSS"
draft: false
---

## One Language, Eight Spellings

A Portuguese archive holds texts from many decades. One page says `pharmacia`, `theatro` and `acção`. Another says `farmácia`, `teatro` and `ação`. A third says `facto` and `óptimo`, and a fourth, from Brazil, says `fato` and `ótimo`. All four are correct for their time and place. A search index, a spell checker or a text-to-speech voice sees them as different words.

Portuguese has had many spelling reforms: the Reforma de 1911, the Brazilian norm of 1943, the European norm of 1945, the accent reforms of 1971 and 1973, and the Acordo Ortográfico de 1990 (AO1990), which Portugal and Brazil apply in different ways. Software that works with Portuguese text often needs to know which norm a text follows, and often needs to write it in one norm.

`desacordo_ortografico` does both. It detects the norm of a text, and it converts text from one norm to another. It treats the norms as a graph of eight nodes. A conversion is a path through the graph, one reform at a time. Each step uses a curated word list first and deterministic rules second, and each entry in the word lists names its source.

### What a conversion looks like

The package is on PyPI. The examples below ran on version 0.5.9a4, installed in a clean environment.

```python
>>> from desacordo_ortografico import detect, convert
>>> detect("a pharmacia do theatro").id
'etymological'
>>> detect("o facto é óptimo").id
'pt_1973'
>>> convert("pharmacia", "etymological", "ao1990-br")
'farmácia'
>>> convert("a acção directa", "pre-ao1990-pt", "ao1990-pt")
'a ação direta'
>>> convert("a acção directa", "pre-ao1990-pt", "ao1990-br")
'a ação direta'
>>> convert("a sua óptima direcção", "pt_1973", "ao1990-pt")
'a sua ótima direção'
```

The first line shows that the old spelling `pharmacia` and `theatro` identifies the 1911 etymological writing. The next lines show that the same old text can go to the Portuguese or the Brazilian form of AO1990, and that the result depends on the target.

Some words have two accepted AO1990 forms. The result of `convert` says when the conversion is lossless and lists the alternatives, so a program can decide instead of guessing.

### Why a measurement needs two kinds of data

A converter needs a test, and we use two.

The first is a parallel corpus. One sentence appears in five norms: etymological, the European norm of 1973, AO1990 for Portugal, the Brazilian norm of 1971 and AO1990 for Brazil. The corpus holds 1,329 sentences. Language models wrote it, and no person checked the rows. A score on it measures agreement with the corpus, and not accuracy against a checked reference. The corpus also uses forms from the library's own maps in some cells, so the score is not independent of the library.

On that corpus, the overall exact match is 95.8% over 9,303 conversions, and token agreement is 99.3%. The table shows some pairs.

| Pair | Exact match |
| :--- | :--- |
| etymological to European 1973 | 99.7% (1,325 of 1,329) |
| European 1973 to AO1990 (Portugal) | 99.2% (1,318 of 1,329) |
| Brazilian 1971 to AO1990 (Brazil) | 99.6% (1,324 of 1,329) |
| AO1990 (Portugal) to AO1990 (Brazil) | 90.9% (1,208 of 1,329) |
| AO1990 (Brazil) to AO1990 (Portugal) | 91.3% (1,213 of 1,329) |

The pairs that cross the Atlantic are the weakest, because Portugal and Brazil also differ in vocabulary (`ficheiro` and `arquivo`), and a spelling converter does not translate. Among the feature families, words with a hyphen are the weakest, at 84.4% over 385 conversions.

The second test uses data that others wrote. The Portal da Língua Portuguesa of the ILTEC publishes the Novo Acordo word lists, which show the old and the new form of each word. We took these lists as a dataset and checked whether the converter gives the listed form.

| Direction | Words | Listed form given |
| :--- | :--- | :--- |
| European 1973 to AO1990 (Portugal) | 9,833 | 9,715 (98.8%) |
| Brazilian 1971 to AO1990 (Brazil) | 10,023 | 9,915 (98.9%) |
| AO1990 (Portugal) to European 1973 | 5,652 | 4,916 (87.0%) |
| AO1990 (Brazil) to Brazilian 1971 | 4,685 | 3,940 (84.1%) |

The forward direction, which a person does when they update an old text, is strong. The backward direction is weaker, because the reform removed information. A modern `ato` can come from an old `ato` or from an old `acto`, and the converter has to choose. Verb forms with a pronoun that is joined by a hyphen are the clearest gap: the backward steps give the listed form for 2 of 94 and 3 of 94 verbs. The backward rows are a known gap.

### Detection, and a guard for neighbours

Detection reads spelling markers. On the 6,645 renderings of the corpus, the predicted norm is compatible with the source norm in 95.4% of cases. The word "compatible" matters here. Many sentences are spelled the same in several norms, so one sentence can belong to more than one norm.

Portuguese has close neighbours. Mirandese, Galician and Barranquenho look like Portuguese, and a spelling converter would damage them. A guard flags these languages and leaves them as written. On 15 samples, the guard is right in 93.3%. The sample is small, so we treat that number as a smoke test and not as a rate.

### What it is for

The first use is text-to-speech. A phonemizer is easier to build and test for one norm. Converting the text to that norm before the phonemizer means that the phonemizer needs to know only one spelling of each word. The second use is search and corpus work: old newspapers, parliamentary records and books become comparable when they use one norm. The third use is editing. A writer who moves a text from the old European norm to AO1990 can check the result and see the alternatives.

### Try it

The package installs with `pip install desacordo_ortografico`. A demo runs in the browser at [TigreGotico/desacordo_ortografico on Hugging Face](https://huggingface.co/spaces/TigreGotico/desacordo_ortografico). The parallel corpus is a dataset on the Hugging Face Hub with the same name. The code is open source under the Apache-2.0 license.
