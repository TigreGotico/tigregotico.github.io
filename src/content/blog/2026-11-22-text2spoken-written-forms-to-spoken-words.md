---
title: "text2spoken: Why a Voice Says “Pound Three Point Five Zero”"
description: "A text-to-speech voice reads characters, so '£3.50' and '12/03/2024' come out as nonsense. text2spoken finds numbers, dates, money, units and abbreviations and writes them as a speaker says them, with the correct gender and case. Why it exists, how it works and where you can use it."
date: 2026-11-22
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "text2spoken"
  - "TTS"
  - "text normalisation"
  - "phoonnx"
  - "OVOS"
draft: false
---

Give a text-to-speech voice this sentence:

> Dr Smith paid £3.50 on 21 May.

A person reads "Doctor Smith paid three pounds and fifty pence on the twenty-first of
May". The voice says something different. Before a neural voice makes a sound, a
**phonemizer** turns the text into phonemes. A phonemizer such as espeak-ng reads the
characters that it gets, in the order that it gets them. Here is what espeak-ng makes
of the raw text, glossed back into English:

> doctor Smith paid **pound three point five zero** on **twenty one** May

The currency symbol comes first because it is first on the page. "3.50" becomes a
decimal number. "21 May" loses its ordinal. It is worse with dates:

| Written | What the voice says without help |
| :--- | :--- |
| `12/03/2024` | "twelve slash zero three slash two thousand and twenty four" |
| `1/2 kg` | "one slash two K G" |
| `3,50 € 12/03/2024` (Portuguese) | "três vírgula cinquenta euro doze zero três dois mil e vinte e quatro" |

The voice model can be perfect and still say the wrong words. The defect is in the
text, before the voice starts. The fix is called **text normalisation**: rewrite
each written form as the words that a speaker says. That is the job of
[**text2spoken**](https://github.com/TigreGotico/text2spoken). It builds on the
two previous posts: [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) spells the numbers, and
[chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) writes the dates in a growing set of languages.

```bash
uv pip install --prerelease=allow "text2spoken[pt]"
```

The `pt` extra installs [tugalex](https://github.com/TigreGotico/tugalex), the
Portuguese lexicon that gives the gender of each noun. Without it, Portuguese numbers
do not agree with the noun: "Comprei 2 maçãs" becomes "Comprei dois maçãs".

## The same sentences, after text2spoken

```text
en-GB  Dr Smith paid £3.50 for 2 tickets on 21 May.
       Doctor Smith paid three pounds and fifty pence for two tickets on the twenty-first of May.

pt-PT  A reunião é a 12/03/2024 às 14h30 e custa 3,50 €.
       A reunião é a doze de março de dois mil e vinte e quatro às catorze horas
       e trinta minutos e custa três euros e cinquenta cêntimos.

de-DE  Am 3. Mai kostet es 25 €.
       Am dritten Mai kostet es fünfundzwanzig Euro.

en-GB  St. Patrick's Day, 3rd floor, 5km
       St. Patrick's Day, third floor, five kilometres
```

In the last line, "5km" has no space, but it is still five kilometres, and "3rd"
is "third". All outputs are from text2spoken 0.0.2a172.

## The hard part: a number is not one word

In English, "2" is "two" before any noun. In most other languages it is not.

```text
pt-PT  Comprei 2 maçãs e 1 laranja.
       Comprei duas maçãs e uma laranja.

fr-FR  Il a 21 pages et 1 minute de retard.
       Il a vingt et une pages et une minute de retard.

ru-RU  о 3 квинтиллионах книг
       о трёх квинтиллионах книг
```

"Maçã" (apple) is feminine, so 2 is *duas*, not *dois*. "Page" is feminine in
French, so 21 is *vingt et une*. In Russian, the preposition *о* ("about") puts the
noun in the prepositional case, and the number must follow: *трёх*, not *три*. A
phonemizer that reads the raw digit gets each of these wrong.

So text2spoken does not convert a number alone. It reads the word after the number,
looks up its gender and case in the language file, and asks the number writer for
the form that agrees with it.

## How it works

text2spoken works in two steps: **find**, then **speak**.

1. **Find.** Recognizers mark the spans in the text that are not words: numbers,
   dates, clock times, money, units, abbreviations and emoji.
2. **Speak.** A speller writes each span in words, with the gender and case of the
   noun beside it.

text2spoken does not contain its own number or date writers. Numbers come from
[numtag](https://github.com/TigreGotico/numtag), and Portuguese dates and clock
times come from [chronologia](https://github.com/TigreGotico/chronologia). The
same libraries also *read* numbers and dates in voice commands. Thus a fix to
"doze de março" in the reader is also the fix for the voice. Each engine reads
every form that people write and speaks the standard one.

Each language is one data file: its abbreviations, its units, the gender and case
of its nouns, and the libraries that write it. The test suite has more than 4,400 rows. Each row cites a grammar, a dictionary or a
style guide, or it is marked *silver* when no source states the rule, so nobody
mistakes it for a checked fact.

A form that text2spoken cannot read stays as written. It does not guess. For
example, `1/2` in British English and the Bengali counted form `3টি` stay as
written. A wrong word is worse than a raw character, because the listener cannot
tell that it is wrong.

### What we did not build

The big normalisers for speech are FST grammars.
[NeMo](https://github.com/NVIDIA/NeMo-text-processing) builds its grammars with
Pynini, and they run in C++ through Sparrowhawk. That is a heavy build. A language file in plain Python data
is easier to extend, and the library installs with `uv pip` and nothing else.

## Against the NeMo test cases

How does text2spoken do on someone else's tests? NVIDIA's
[NeMo text processing](https://github.com/NVIDIA/NeMo-text-processing) ships test
cases for its normaliser: written forms with the spoken form that NeMo expects. We took
1,483 of them in 7 languages, from 8 classes: cardinals, ordinals, decimals, fractions,
dates, times, money and measures. The Portuguese cases are Brazilian.

The usual small tool is [num2words](https://pypi.org/project/num2words/), with a
regular expression that finds the digits. It writes a bare number in words and does
nothing else. We gave each test input to both and compared the output with NeMo's
expected text:

<picture>
  <source srcset="/blog/text2spoken/nemo-cases-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/text2spoken/nemo-cases-light.svg" alt="Bar chart of the share of NeMo test cases where the output equals NeMo's expected text. text2spoken 0.0.2a187: pt-BR 0.77, fr 0.77, es 0.57, ru 0.48, de 0.43, it 0.34, en 0.33. num2words with a digit regex: pt-BR 0.38, fr 0.30, es 0.14, ru 0.17, de 0.14, it 0.23, en 0.09." width="850" loading="lazy">
</picture>

text2spoken gets more cases right than num2words in every language: two to four times
as many in six languages, and 1.5 times as many in Italian.
It also takes longer: about 1.2 ms per case against 0.1 ms.

The scores look low, so read the misses. Many are a different convention, where both
forms are correct:

| Input | NeMo expects | text2spoken writes |
| :--- | :--- | :--- |
| `14h30` | catorze horas e trinta | quatorze horas e trinta minutos |
| `0,15` | zero vírgula um cinco | zero vírgula quinze |
| `$1,50` | un dólar cincuenta centavos | un dólar con cincuenta centavos |

In English, hyphens, commas and "and" cause most of the differences. If the test
ignores them, the English score goes from 0.33 to 0.60.

Other misses come from a rule of text2spoken: it reads a form only when the context
makes the reading clear. A German `2.` at the end of a sentence is a number and a full
stop, not "zweiter". A German `100.` is an ordinal only after a word such as *zum*,
because a list number and the club name "1. FC Köln" look the same. A bare `14:30` can
be a score or a time, so it stays as written; `Às 14:30` reads "Às quatorze e trinta".

The NeMo normaliser itself is not in the chart: its install did not complete in our
test environment.

## Keep the cache honest

A voice system caches audio. If the sentence "3,50 €" was synthesised yesterday,
the cache plays the same audio today. But if a new version of numtag changes how
"3,50 €" is spoken, the old audio is wrong.

text2spoken gives each language a **revision**: the exact versions of the libraries
behind it. phoonnx and scriptconv put this revision in their cache keys. When a
writer changes, the key changes, and the old audio is not used.

## What you can do with it

### Give a voice correct input

[phoonnx](https://github.com/TigreGotico/phoonnx) sends every input through
text2spoken before the phonemizer. When the switch was made, 8,336 test inputs
gave the same output as the old phoonnx normaliser. The old normaliser was then
deprecated. If you train or run a phoonnx voice, text2spoken is already in front of
it.

### Make an assistant say its replies correctly

In OpenVoiceOS, a skill writes a reply such as "O alarme toca às 7h30". The
`ovos-dialog-normalizer-plugin` (from 0.1.0a1) sends each reply through
text2spoken before the TTS, so the assistant says "às sete horas e trinta minutos".

### Clean data for TTS and ASR

To train a voice, the transcripts must hold the words that the speaker said. To
score a speech recogniser, "21" and "twenty-one" must count as the same word. Send
both sides through text2spoken and compare words with words.

### Put it in front of a phonemizer

The `normalize` extra of
[scriptconv](https://github.com/TigreGotico/scriptconv) runs text2spoken before
each phonemizer, with the revision in the cache key.

## Use it

```python
from text2spoken import normalize

normalize("Comprei 2 maçãs e 1 laranja.", "pt-PT")
# 'Comprei duas maçãs e uma laranja.'
```

text2spoken has 19 language files. The rules for each language, the sources and
the known gaps are in the
[documentation](https://github.com/TigreGotico/text2spoken/tree/dev/docs).

Try it in your browser: [text2spoken](https://huggingface.co/spaces/TigreGotico/text2spoken), [numtag](https://huggingface.co/spaces/TigreGotico/numtag), [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia).
