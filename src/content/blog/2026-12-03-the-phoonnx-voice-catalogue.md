---
title: "The Phoonnx Voice Catalogue: 1,744 ONNX Speech Models in One Place"
description: "The OpenVoiceOS-Model-Exports organisation on Hugging Face holds 1,744 text-to-speech models in ONNX format. 1,156 of them are Meta MMS voices, with 1,108 different language codes. The other 588 come from 32 name prefixes, and 422 of those are VITS. This post explains how the catalogue is organised and what you can do with it."
date: 2026-12-03
updated: 2026-12-24
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "TTS"
  - "ONNX"
  - "Hugging Face"
  - "FOSS"
  - "Accessibility"
draft: true
---

## The Phoonnx Voice Catalogue

A text-to-speech engine is only useful if it has a voice for your language. Most open voices come as separate downloads in separate formats, and each one needs its own runtime. A person who wants to add speech to a device must find the model, find the right code for it, and check that the code runs offline.

The [OpenVoiceOS-Model-Exports](https://huggingface.co/OpenVoiceOS-Model-Exports) organisation on Hugging Face solves the first part of this problem. It holds models that other people trained, converted to formats that run on small devices. Its text-to-speech models are in ONNX, and almost all of them are packaged for the [phoonnx](https://github.com/TigreGotico/phoonnx) library, which loads them through one interface. This post counts these models and explains how they are organised.

### Why one catalogue

ONNX is a portable model format that runs on a CPU without a deep-learning framework. A voice in ONNX can run on a small computer, with no network. Many open projects train good voices, but they publish them in different shapes. The catalogue holds these voices in ONNX under one organisation. A user then has one place to look, and one library runs almost all of the models.

### How we counted

We asked the Hugging Face API for every model of the author `OpenVoiceOS-Model-Exports`, and followed the pagination links until none were left. The count is from 2026-12-24 at about 13:03 UTC. A single page returns at most 1,000 models, so a count from the first page alone is too low.

The organisation also holds speech recognition, translation and other models. We kept the models that have both the `text-to-speech` pipeline tag and the `onnx` tag.

| What we counted | Number | How |
| :--- | ---: | :--- |
| Models in the organisation | 2,449 | All pages of the query, distinct identifiers |
| Text-to-speech models | 1,749 | Models with the `text-to-speech` pipeline tag |
| Text-to-speech models in ONNX | 1,744 | The models above that have the `onnx` tag |
| ONNX models with the `mms` tag | 1,156 | Models whose tag list contains `mms` |
| ONNX models without the `mms` tag | 588 | 1,744 minus 1,156 |

The five text-to-speech models without the `onnx` tag are GGUF files, and this post does not count them. Of the 1,744 models, 1,735 name phoonnx as their library. The other nine are eight Galician voices of Proxecto Nós and one Catalan model.

This Python script repeats the count. It needs no extra package:

```python
import json
import re
import urllib.request
from collections import Counter

url = "https://huggingface.co/api/models?author=OpenVoiceOS-Model-Exports&limit=1000&full=true"
models = []
while url:
    with urllib.request.urlopen(url) as page:
        models += json.load(page)
        link = re.search(r'<([^>]+)>; rel="next"', page.headers.get("Link") or "")
    url = link and link.group(1)

voices = [m for m in models
          if m.get("pipeline_tag") == "text-to-speech" and "onnx" in m["tags"]]
others = [m for m in voices if "mms" not in m["tags"]]
print(len(models), len(voices), len(voices) - len(others), len(others))
print(Counter(m["id"].split("/")[1].split("-")[0] for m in others).most_common(8))
```

### The MMS voices

The `mms` tag marks voices that come from the Massively Multilingual Speech project of Meta. These are 1,156 repositories, which is 66% of the ONNX voices. Their licence tags show that 1,151 of them are `cc-by-nc-4.0`, which forbids commercial use. Check the licence of a voice before you ship it in a product. The licence tag is on each model page.

The MMS voices matter because of their reach. Their language tags hold 1,108 different codes, and 1,007 of these codes are on no other ONNX voice in the catalogue. A device that must say something in a small language can often do it with one of these voices, offline.

### The other 588 models

The remaining models come from many model families. We grouped them by the prefix of the repository name, for example `vits-` or `glowtts-`. This is a count of names, so it shows how the repositories are labelled and not how good the voices are. Ten of them are vocoders, which turn the output of another model into sound and do not speak alone.

<picture>
  <source srcset="/blog/phoonnx-catalogue/architectures-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/phoonnx-catalogue/architectures-light.svg" alt="Bar chart of the 588 ONNX text-to-speech repositories without the mms tag, by name prefix: vits 422, glowtts 58, styletts2 15, f5tts 15, matcha 12, proxectonos 8, pockettts 8, other 50 in 25 further prefixes." width="720" loading="lazy">
</picture>

| Prefix | Repositories |
| :--- | ---: |
| vits | 422 |
| glowtts | 58 |
| styletts2 | 15 |
| f5tts | 15 |
| matcha | 12 |
| proxectonos | 8 |
| pockettts | 8 |
| 25 further prefixes | 50 |

VITS is the largest group. The `proxectonos-` repositories are the Galician voices of Proxecto Nós, which are VITS models too. The long tail holds a few repositories for each prefix.

The Miro and Dii voices described in [Two Voices, Every Language](/blog/2026-06-15-two-voices-every-language-miro-and-dii) are not in these counts. They have [a collection of their own](https://huggingface.co/collections/OpenVoiceOS/openvoiceos-voices-miro-and-dii-6ad8add7662347de035cda5f).

### Languages

Each model carries its language as a tag. For the 588 models without the `mms` tag, the languages with the most tagged repositories are:

| Language tag | Repositories |
| :--- | ---: |
| en | 169 |
| de | 40 |
| es | 34 |
| nl | 33 |
| gl | 32 |
| ar | 30 |
| it | 29 |
| fr | 27 |

A repository can carry more than one language tag, and some tags are dialect or region codes, so these counts are tag counts and not counts of distinct voices. We do not give a number of distinct languages for the whole catalogue. The tag field also holds free text, and a clean count needs a manual check that we have not done.

### What it is for

- **A voice assistant that runs without a network.** OpenVoiceOS and Home Assistant users can pick a voice from the catalogue and keep all speech on the device.
- **A fallback for small languages.** The MMS voices give a first voice where none exists. A community can later train a better one and add it next to it.
- **A test bed.** One loader covers many model families, so one test suite can try voices from many of them.

### Limits

This post counts repositories. It makes no claim about the audio quality of any voice or about how well a voice reads text. A repository can exist and still sound poor, and the licence differs from voice to voice. Test a voice with your own text before you rely on it.

### Try it

Browse the catalogue at [huggingface.co/OpenVoiceOS-Model-Exports](https://huggingface.co/OpenVoiceOS-Model-Exports) and install the library from [github.com/TigreGotico/phoonnx](https://github.com/TigreGotico/phoonnx). The count above changes as voices are added, so run the script again to get the current number.
