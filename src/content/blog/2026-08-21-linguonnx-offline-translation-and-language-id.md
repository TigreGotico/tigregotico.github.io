---
title: "linguonnx: Offline Translation and Language ID on ONNX"
description: "linguonnx translates text and identifies languages on the CPU, with no torch and no cloud. 225 int8 translation models and 6 language-ID models, 592 routable languages, and a router that chains small models when no single model covers a pair."
date: 2026-08-21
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

A voice assistant in Bilbao gets a question in Portuguese, and the answer must be in
Basque. A researcher must translate a corpus of Kabyle text on a laptop with no GPU.
A hospital cannot send patient notes to a cloud translation service. In each case the
same three questions come first: which language is this text, which model translates
it, and can it run here, offline, on the CPU?

Most language pairs have no model of their own. There are good models for English
and Portuguese, and for English and Basque, but few for Portuguese and Basque. The
big multilingual models (NLLB-200, MADLAD-400) cover hundreds of languages, but they
are gigabytes in size, and some have licences that forbid commercial use. A small
host needs a way to choose: the smallest model that does the job, a chain of small
models when there is no direct one, and a clear refusal when nothing is good enough.

[**linguonnx**](https://github.com/TigreGotico/linguonnx) makes that choice. It is a
Python library for machine translation and language identification on
`onnxruntime`, on the CPU, offline. It does not use torch at any point: the
encoder-decoder generation loop, beam search and KV cache are written against the
raw ONNX graphs.

```bash
uv pip install --prerelease=allow linguonnx
```

All numbers and outputs are from linguonnx 0.26.5a2.

```python
from linguonnx import load_translator, load_detector

tx = load_translator()
print(tx.translate("bom dia, como estás?", src="pt", tgt="en"))
# 'Good morning, how are you?'   via opus-mt-pt-en-int8, 172 MB

det = load_detector()
print(det.detect("Egun on, zer moduz?"))    # 'eu'
```

It is Apache-2.0, and it downloads no model you did not ask for.

## What ships

The registry holds 453 translation entries — fp32 and int8 of most models — and 12
language-ID entries. `load_translator()` defaults to int8, so 225 quantised
translation models and 6 quantised classifiers are what a default install routes
over. Every one of them is an ONNX conversion published under
[`TigreGotico/`](https://huggingface.co/TigreGotico) on HuggingFace.

Over the default graph, 592 languages are routable.

The six classifiers are ONNX exports of five fastText models (GlotLID, fastText's
`lid.176`, OpenLID, OpenLID-v2 and NLLB's `lid218e`) and of AfroLID, an XLM-R
transformer. GlotLID labels 2102 *varieties*, so colloquial
Arabic comes back as Najdi (`ars`) and Chinese may come back as Cantonese. That is
dialect identification when you want it, and `collapse_varieties=True` when you
do not.

## A pair with no model is a chain of models

Most language pairs have no bilingual model. The router treats a model as a set of
capabilities rather than a fixed edge, and chains hops when it has to:

```python
tx = load_translator(prefer="dedicated", max_model_mb=500, oversize_fallback=True)

route = tx.route("pt", "eu")
print(route.model_ids)   # ('opus-mt-pt-en-int8', 'mt-hitz-en-eu-int8')
print(route.pivots)      # ('en',) — it went through English
```

Under that policy Portuguese to Basque goes through English, over two small
models: an OPUS-MT model and a HiTZ model. The pivot is never silent: the `Route` comes back with
the translation and says which models it used and which languages it passed
through.

A route is not a fixed fact about a language pair. It is what the caller's
constraints make of the registry: change the size budget or the hop preference and
the same pair may pivot through a different language, or collapse into a single
hop through one large multilingual model. The `Route` says which one you got.

Ranking prefers the institution that owns the language. HiTZ trains Basque,
Proxecto Nós trains Galician, Projecte AINA trains Catalan, AI4Bharat trains the
Indic pairs, Masakhane trains the West-African pairs, TartuNLP trains the
Finno-Ugric ones. A model from the specialist wins a tie against a general
multilingual model.

## Policy at runtime, never at index time

This is the design law of the registry: it lists every published model, whatever
its size, its licence or its score. Filtering and ranking happen at runtime, in
the caller's process, under the caller's rules. A model that the index leaves out
cannot be opted into at all, so the index leaves nothing out.

The caller sets the policy through `load_translator`: `max_model_mb`,
`oversize_fallback`, `count_cached_as_free`, `prefer`, `max_hops`, `precision`,
`model_cache_size`, `exclude_flagged` and `min_chrf`. Every one of them also
overrides per call.

## A size cap prefers small models, it does not delete languages

A size budget is the obvious knob for a small host, and the obvious implementation
of it is wrong. Used as a filter, `max_model_mb=500` cuts 592 routable languages
down to 235 on a fresh install, because the long tail lives inside the big multilingual models and no
chain of small models replaces them.

A model that is already in the local cache counts as 0 MB against the budget
(`count_cached_as_free=True`, the default), so a host with cached models routes
more languages under the same budget.

`oversize_fallback=True` makes the budget a preference instead:

```python
tx = load_translator(max_model_mb=500, oversize_fallback=True)

print(tx.route("en", "ca").model_ids)        # ('opus-mt-en-ca-int8',)    157 MB
print(tx.route("en", "tt").model_ids)        # ('madlad400-3b-mt-int8',) 4945 MB
print(tx.route("en", "tt").waived_size_cap)  # 500
print(len(tx.available_languages))           # 592, not 235
```

English to Catalan stays on the small model, because a small model exists. English
to Tatar escalates to MADLAD, because no small model or chain of small models
reaches Tatar, and the alternative is not a cheaper route but no route.
`waived_size_cap` reports which cap the route was allowed past, so a host that
budgeted 500 MB finds out it fetched 4945 MB.

Four rules keep that honest. The wider search runs only for the pair that came
back empty. The cap rises one model size at a time, so a pair served by both
NLLB-200 and MADLAD gets NLLB-200. The cap bounds one model, not a route, so a
two-hop chain of 237 MB models is found by the ordinary capped search. And the
escalation never passes the download budget.

## Routable is not usable

`madlad400-3b-mt` covers Chuvash. Ask it for `en -> cv` and it answers in Russian:
`"Good day, my friend."` comes back as `"Добрый день, мой друг."`. The routing is
correct — the Chuvash tag is a distinct SentencePiece piece — and the model still
writes the wrong language.

So a registry entry carries `language_flags`, one language at a time, with the
observation behind it: the input, the output, the detector verdict (`glotlid=ru`),
the date and the method. Chuvash is routable and it is not usable, and the
registry says both. The router acts on the flag: `route("en", "cv")` raises
`NoRouteError`, and the message names the flag: `madlad400-3b-mt-int8 covers cv
but is flagged: answers in ru`.

Whole-model quality is recorded the same way. A `quality` field carries a chrF
score against the **human** FLORES-200 devtest reference, with the corpus, the
decode mode and the sample size beside it, because a score with no sample size next
to it means nothing. Absence of the field means unmeasured, which is not the same
state as bad, and nothing invents a number for an unmeasured model. Two checks
raise a flag: chrF below 40 in either precision, and int8 trailing fp32 by more
than 2 chrF.

A flag removes nothing from the registry. It gives `exclude_flagged=True` and
`min_chrf=` something to act on, and it gives a human a reason to read:

```python
for reason in tx.quality_flag_reasons("opus-mt-az-en"):
    print(reason)
# chrF-vs-reference 25.9 is below the 40 floor (flores200-devtest, n=20)
```

A registry-wide sweep runs one real sentence through every registered model and
fails on empty output, whitespace-only output, or output identical to the input.
The sample sentences are per source language and hand-checked; a language with no
sample is skipped rather than tested with text from another language.

## Against other packages

We compared linguonnx 0.26.5a2 with the usual Python packages on NTREX-128: 1,997 news
sentences, translated by humans into 128 languages.

**Language identification.** 300 sentences in each of 39 languages:

| Package | 39 languages | 30 languages that all packages cover | Model size |
| :--- | ---: | ---: | ---: |
| linguonnx, GlotLID (default) | 0.958 | 0.994 | 405 MB |
| linguonnx, OpenLID-v2 | 0.951 | 0.987 | 292 MB |
| linguonnx, lid.176 | 0.906 | 0.979 | 32 MB |
| [lingua-py](https://pypi.org/project/lingua-language-detector/) 2.2.0 | 0.862 | 0.974 | 292 MB |
| [langdetect](https://pypi.org/project/langdetect/) 1.0.9 | 0.784 | 0.986 | 2.5 MB |

On the common languages, all packages are good. The difference is the long tail:
langdetect never gives the right answer for Basque, Galician, Icelandic, Faroese or
Malay, and lingua-py never for Faroese, Galician, Nepali or Serbian. GlotLID reads
Galician, Faroese, Icelandic and Basque at 0.98 to 1.00. Every package is weak on
Bosnian, Croatian and Serbian in Latin script, and on Malay against Indonesian.

**Translation.** 100 sentences in each direction between English and 9 languages,
scored with chrF against the human translation, against
[argos-translate](https://pypi.org/project/argostranslate/) 1.11.0:

| Language | linguonnx en→x | argos en→x | linguonnx x→en | argos x→en |
| :--- | ---: | ---: | ---: | ---: |
| Portuguese | 58.6 | 57.7 | 63.6 | 63.6 |
| Spanish | 62.5 | 58.5 | 64.5 | 60.9 |
| French | 49.8 | 49.9 | 52.2 | 51.7 |
| Italian | 59.0 | 58.1 | 64.4 | 63.0 |
| German | 55.6 | 57.3 | 61.4 | 61.8 |
| Dutch | 53.9 | 53.6 | 58.3 | 58.3 |
| Danish | 62.5 | 61.5 | 66.0 | 65.1 |
| Hindi | 28.0 | 39.6 | 39.8 | 49.3 |
| Bengali | 31.0 | 31.6 | 44.2 | 0.0 |

On the European languages the two are within 2 points, except Spanish, where linguonnx
leads by 4. On Hindi, argos-translate is clearly better, by 10 to 12 points. argos
Bengali to English fails on every sentence, because its sentence splitter fails on Bengali.

argos-translate is also 5 to 10 times faster. linguonnx needs about 75 MB of runtime
(onnxruntime) and no torch. argos-translate needs CTranslate2, stanza and torch, about
1.3 GB.

## What you can do with it

- **Translate offline.** Install the library, pick a size budget, and translate on a
  laptop or on a server with no network access. The models
  download once and then run from the local cache.
- **Find the language first.** Run `detect` before you route a text, a voice command
  or a document to a language-specific tool. With GlotLID, the answer can be a
  dialect: Najdi Arabic, not only "Arabic".
- **Show the user how the answer was made.** `translate(..., return_route=True)` gives
  each hop, its model and its licence. An assistant can say that a Portuguese to Basque
  answer went through Catalan.
- **Refuse in place of guessing.** When the only models for a pair are
  non-commercial, the default router raises `NoRouteError` and names them:

  ```python
  tx.route("en", "kab")
  # NoRouteError: ... excluded non-commercial model(s) cover this pair:
  #   nllb-600M, nllb-600M-int8; pass include_noncommercial
  ```

  The caller decides, with the licence in front of them.
- **Translate a dataset.** Batch a corpus through the same router, and keep the route
  of each row, so that you know which rows went through a pivot language.

## From OpenVoiceOS

[`ovos-plugin-linguonnx`](https://github.com/OpenVoiceOS/ovos-plugin-linguonnx)
wraps the library as two plugins from one install: a language detector
(`opm.lang.detect`, id `ovos-lang-detect-plugin-linguonnx`) and a translator
(`opm.lang.translate`, id `ovos-translate-plugin-linguonnx`). Both load models on
first use, and every argument to `load_detector` and `load_translator` is reachable
from `mycroft.conf`.

The library documents the rest: [routing](https://github.com/TigreGotico/linguonnx/blob/dev/docs/routing.md)
for the policies and the size budget, [models](https://github.com/TigreGotico/linguonnx/blob/dev/docs/models.md)
for the registry, and [licences](https://github.com/TigreGotico/linguonnx/blob/dev/docs/licences.md)
for the tiers — GPL-3.0 and CC-BY-NC-4.0 models exist in the index and must be
asked for by name.
