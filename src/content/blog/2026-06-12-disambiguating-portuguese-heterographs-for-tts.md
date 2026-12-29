---
title: "Saying It Right: Disambiguating Portuguese Heterophones for TTS"
description: "Many Portuguese words, in Portugal and in Brazil, have one spelling and two pronunciations, and the meaning selects the vowel. A wrong vowel makes a TTS voice say a different word. bifonia selects the meaning and writes an accent mark that tells any phonemizer which vowel to read. With the marks, three phonemizers read the stressed vowel correctly in 92 to 96% of the test sentences."
date: 2026-06-12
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

## Saying It Right: Disambiguating Portuguese Heterophones for TTS

When a text-to-speech voice reads "Tenho sede", a Portuguese listener expects to hear *thirst*. But the same spelling, `sede`, can also mean *headquarters*, and the two words have different vowels. With the wrong vowel, the voice does not only sound strange. It says a different word. For a person who uses TTS to read the screen, that is the difference between clear speech and confusion.

This is a front-end problem. The grapheme-to-phoneme stage decides which sounds a word gets, before a neural vocoder makes audio from them. A better vocoder cannot fix it. If the front end selects the wrong pronunciation, the voice says the wrong word clearly.

### Heterophonic homographs: one spelling, two sounds, two meanings

Portuguese, in Portugal and in Brazil, has many words with one spelling and two pronunciations. The difference is an *open* vowel or a *closed* vowel, and the **meaning** selects it, not only the grammar. Some examples:

| Word | Meaning | Marked form | Vowel |
| :--- | :--- | :--- | :--- |
| `sede` | *thirst* | **sêde** | closed e, `ˈsedɨ` |
| `sede` | *headquarters* | **séde** | open e, `ˈsɛdɨ` |
| `forma` | *mould, baking tin* | **fôrma** | closed o, `ˈfoɾmɐ` |
| `forma` | *shape, way* | **fórma** | open o, `ˈfɔɾmɐ` |
| `molho` | *sauce* | **môlho** | closed o, `ˈmoʎu` |
| `molho` | *bundle* | **mólho** | open o, `ˈmɔʎu` |
| `colher` | *to pick* (a verb) | **colhêr** | closed e, `kuˈʎeɾ` |
| `colher` | *spoon* (a noun) | **colhér** | open e, `kuˈʎɛɾ` |

The circumflex (ê, ô) marks a closed vowel, and the acute accent (é, ó) marks an open vowel. Both meanings of `sede`, `forma` and `molho` are nouns.

A simple TTS front end gives each spelling one pronunciation. It reads *thirst* with the vowel of *headquarters* every time, and the listener hears the wrong word.

### Why the part of speech is not sufficient

A part-of-speech tagger separates `colher` the noun from `colher` the verb. But it cannot separate two meanings that have the same part of speech. *Thirst* and *headquarters* are both nouns, so a tagger gives the same label to both. The same problem occurs with `forma` and `molho`. The pronunciation follows the meaning, so the front end must select the meaning.

### What bifonia does

[bifonia](https://github.com/TigreGotico/bifonia) is a small Python library. It reads the sentence, selects the meaning of each homograph with rules, and writes the accent mark that the meaning needs:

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

The mark is the output. *sêde* and *séde* each have only one pronunciation, so a phonemizer that reads standard Portuguese accents now reads the correct vowel. bifonia does not replace the phonemizer. It goes in front of any phonemizer.

bifonia also works for Brazilian Portuguese. For most of its 162 words, Brazil keeps the same contrast on the same vowel. Where Brazil differs, `lang="pt-BR"` applies the Brazilian marks. For example, Brazilian Portuguese has a closed vowel in *soma* for both meanings:

```python
add_extra_diacritics("Ele soma os números.", "pt-PT")
# 'Ele sóma os números.'
add_extra_diacritics("Ele soma os números.", "pt-BR")
# 'Ele sôma os números.'
```

### The data

Two datasets on Hugging Face test bifonia. Each row labels the word, its meaning and the pronunciation of that meaning. Language-model agents wrote the labels, and no person labelled them by hand:

- [`bifonia-pt-homographs-gold`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-gold): 2,233 sentences for 40 words. Each meaning of a word has a similar number of sentences.
- [`bifonia-pt-homographs-wild`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-wild): 7,628 real sentences for 135 words. The scores in *What the marks change* below come from an earlier version of this set, with 6,640 sentences.

A third set, [`bifonia-pt-homographs`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs), holds 193,481 labelled sentences for 159 words, for those who want to train their own model.

These are **regression sets**. bifonia uses rules, and no trained model makes its choices. But we tuned the rules on these sentences while we built the sets. So the sets are mostly circular: a high score shows that the rules fit these sentences. The sets show how a change to the rules affects the results. They do not measure how well bifonia reads other text.

### What the marks change

The benchmark gives each sentence to three phonemizers twice: once as written, and once with the bifonia marks. For each sentence, it checks the stressed vowel of the homograph against the pronunciation of the labelled meaning. The benchmark reads the sentences as European Portuguese. The versions are bifonia 0.8.3a1, orthography2ipa 7.140.4a2, espeak-ng 1.52.0 and epitran 1.35.3.

<picture>
  <source srcset="/blog/bifonia/accuracy-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/bifonia/accuracy-light.svg" alt="Bar chart of the share of sentences where the phonemizer reads the stressed vowel of the homograph correctly, without and with bifonia marks. Gold set: orthography2ipa 0.50 to 0.96, espeak-ng 0.77 to 0.96, epitran 0.62 to 0.94. Wild set: orthography2ipa 0.38 to 0.95, espeak-ng 0.64 to 0.94, epitran 0.61 to 0.92." width="900" loading="lazy">
</picture>

| Set | Phonemizer | Without bifonia | With bifonia |
| :--- | :--- | ---: | ---: |
| gold | orthography2ipa | 49.7% | **96.4%** |
| gold | espeak-ng | 77.1% | **96.4%** |
| gold | epitran | 61.8% | **93.6%** |
| wild | orthography2ipa | 38.3% | **95.4%** |
| wild | espeak-ng | 64.5% | **93.6%** |
| wild | epitran | 60.5% | **92.3%** |

Without the marks, each phonemizer reads one vowel for each spelling, so it is wrong for one of the meanings. With the marks, orthography2ipa and espeak-ng read the accented vowels correctly. epitran reads ó and ô correctly, but it reads é as a closed vowel, so some of its errors on `sede` and `colher` come from epitran and not from the marks. The remaining errors come from wrong marks and from words that a phonemizer reads wrong even with the mark.

These are in-sample numbers: the rules were tuned on the same sentences. The gain from "without" to "with" shows that the marks help each phonemizer. It does not measure how well bifonia reads text that it was not tuned on.

On the wild set, the meaning that bifonia selects is correct in 91.9% of the sentences. If you always select the most frequent meaning of each word, you get 52.7%. Both numbers come from the `scripts/benchmark_ood.py` script in the bifonia repository.

### Why it matters

Correct pronunciation is a base requirement. Screen readers and voice assistants are how blind users and voice-only users read text. A front end that says common words wrong makes every sentence less clear. When the front end selects the correct meaning, the voice says what the text means.

bifonia is small, fast and open. It needs no GPU, no model download and no network call, and it works in front of any Portuguese phonemizer.

### Try it

Install the library with `pip install --pre bifonia`, or use the [bifonia demo](https://huggingface.co/spaces/TigreGotico/bifonia) in your browser. The source is on [GitHub](https://github.com/TigreGotico/bifonia). bifonia is one part of the Portuguese phonetics work in **[Classical NLP for Portuguese](/blog/2026-02-28-classical-nlp-for-portuguese-syllables-and-phonemes)** and the **[grapheme-to-IPA stack for 350+ languages](/blog/2026-01-15-grapheme-to-ipa-for-350-languages)**.
