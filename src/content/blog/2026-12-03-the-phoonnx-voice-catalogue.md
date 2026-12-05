---
title: "The Phoonnx Voice Catalogue: 1,794 ONNX Voices in One Place"
description: "The Phoonnx organisation on Hugging Face holds 1,794 text-to-speech models in ONNX format. 1,158 of them are Meta MMS voices, so the catalogue covers many languages that have no other offline voice. The other 636 come from 32 architecture prefixes, and 422 of those are VITS. This post explains how the catalogue is organised and what you can do with it."
date: 2026-12-03
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "TTS"
  - "ONNX"
  - "Hugging Face"
  - "FOSS"
  - "Accessibility"
draft: false
---

## The Phoonnx Voice Catalogue

A text-to-speech engine is only useful if it has a voice for your language. Most open voices come as separate downloads in separate formats, and each one needs its own runtime. A person who wants to add speech to a device must find the model, find the right code for it, and check that the code runs offline.

The Phoonnx organisation on Hugging Face solves the first part of this problem. It holds voices from many sources in one format, ONNX, and the [phoonnx](https://github.com/TigreGotico/phoonnx) library loads them through one interface. This post counts what the catalogue holds and explains how it is organised.

### Why one catalogue

ONNX is a portable model format that runs on a CPU without a deep-learning framework. A voice in ONNX can run on a small computer, with no network. Many open projects train good voices, but they publish them in different shapes. The catalogue converts or mirrors these voices into ONNX, adds the configuration that the phoonnx loader needs, and puts them under one organisation. A user then needs one place to look, and one library to run the result.

### How we counted

We asked the Hugging Face API for every model of the author `Phoonnx`, and followed the pagination links until none were left. The query was `https://huggingface.co/api/models?author=Phoonnx&limit=1000&full=true`, run on 2026-12-03 at about 13:23 UTC. A single page returns at most 1,000 models, so a count from the first page alone is too low.

| What we counted | Number | How |
| :--- | ---: | :--- |
| Models in the organisation | 1,794 | All pages of the query above, 1,794 distinct identifiers |
| Models with the `mms` tag | 1,158 | Models whose tag list contains `mms` |
| Models without the `mms` tag | 636 | 1,794 minus 1,158 |

Every one of the 1,794 models has the `onnx` tag and the `text-to-speech` pipeline tag.

### The MMS voices

The `mms` tag marks voices that come from the Massively Multilingual Speech project of Meta. These are 1,158 repositories, which is 65% of the catalogue. Their licence tags show that 1,151 of them are `cc-by-nc-4.0`, which forbids commercial use. Check the licence of a voice before you ship it in a product. The licence tag is on each model page.

The MMS voices matter because of their reach. Many of their languages have no other voice in the catalogue. A device that must say something in a small language can often do it with one of these voices, offline.

### The other 636 voices

The remaining models come from many acoustic-model families. We grouped them by the prefix of the repository name, for example `vits-` or `glowtts-`. This is a count of names, so it shows how the repositories are labelled and not how good the voices are.

<picture>
  <source srcset="/blog/phoonnx-catalogue/architectures-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/phoonnx-catalogue/architectures-light.svg" alt="Bar chart of the 636 Phoonnx repositories without the mms tag, by name prefix: vits 422, glowtts 58, phoonnx 40, pipertts 17, styletts2 15, f5tts 15, matcha 12, pockettts 8, other 49 in 24 further families." width="720" loading="lazy">
</picture>

| Prefix | Repositories |
| :--- | ---: |
| vits | 422 |
| glowtts | 58 |
| phoonnx | 40 |
| pipertts | 17 |
| styletts2 | 15 |
| f5tts | 15 |
| matcha | 12 |
| pockettts | 8 |
| 24 further prefixes (49 in total) | 49 |

VITS is the largest group. The `pipertts-` repositories include the Miro and Dii voices described in [Two Voices for Every Language](/blog/2026-06-15-two-voices-every-language-miro-and-dii). The long tail, from StyleTTS 2 to Matcha-TTS, holds a few repositories for each prefix.

### Languages

Each model carries its language as a tag. For the 636 voices without the `mms` tag, the languages with the most tagged repositories are:

| Language tag | Repositories |
| :--- | ---: |
| en | 177 |
| de | 45 |
| es | 42 |
| pt | 37 |
| nl | 37 |
| it | 35 |
| ar | 34 |
| fr | 32 |

A repository can carry more than one language tag, and some tags are dialect or region codes, so these counts are tag counts and not counts of distinct voices. We do not give a number of distinct languages for the whole catalogue. The tag field also holds free text, and a clean count needs a manual check that we have not done.

### What it is for

- **A voice assistant that runs without a network.** OpenVoiceOS and Home Assistant users can pick a voice from the catalogue and keep all speech on the device.
- **A fallback for small languages.** The MMS voices give a first voice where none exists. A community can later train a better one and add it next to it.
- **A base for training.** A person can pick a voice in the catalogue as the start of a fine-tune for a new speaker.
- **A test bed.** One loader covers many model families, so one test suite can try voices from many of them.

### Limits

This post counts repositories. It makes no claim about the audio quality of any voice or about how well a voice reads text. A repository can exist and still sound poor, and the licence differs from voice to voice. Test a voice with your own text before you rely on it.

### Try it

Browse the catalogue at [huggingface.co/Phoonnx](https://huggingface.co/Phoonnx) and install the library from [github.com/TigreGotico/phoonnx](https://github.com/TigreGotico/phoonnx). The count above changes as voices are added, so repeat the API query to get the current number.
