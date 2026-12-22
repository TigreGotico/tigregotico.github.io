---
title: "Miro & Dii TTS Training Data: 40 Public Datasets Across 19 Locales"
description: "We published 40 synthetic training datasets for the Miro and Dii voices across Portuguese, Dutch, German, French, Italian, Japanese, Spanish, and more. Every language except Hindi gets two consistent voice identities, built with voice cloning."
date: 2025-06-23
updated: 2026-12-22
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "TTS"
  - "Voice"
  - "Datasets"
  - "Miro & Dii"
  - "Multilingual"
draft: false
---

## What we are releasing

We are releasing 40 synthetic training datasets for Miro and Dii, the voice identities we developed in partnership with OpenVoiceOS. The collection spans European Portuguese, Brazilian Portuguese, Dutch, German, French, Italian, Japanese, Spanish, Romanian, Polish, Swedish, Hindi, Danish, Farsi, English, Basque, and more. Each dataset follows a consistent naming convention: `tts-train-synthetic-miro_pt-PT`, `tts-train-synthetic-dii_pt-BR`, `tts-train-synthetic-miro_nl-NL`, and so on for each language pair.

The audio of every dataset is fully synthetic: text paired with synthesised speech, laid out in the LJSpeech format common for TTS training data, with no studio sessions. Each is published under CC BY-NC-ND 4.0: you can use and share it for non-commercial purposes with attribution. Commercial use, and derivative datasets or voices, need a separate licence from us. The datasets hold plain text. Phonemization happens at training time, with eSpeak for most voices and with our own [G2P research for 900 languages](/blog/2026-01-15-grapheme-to-ipa-for-350-languages) for some newer ones.

## How the voice identity stays consistent across languages

We do not train one multilingual model and hope the accent sorts itself out. Almost every model is monolingual, trained to sound like a native speaker of its language. The shared identity across models comes from voice cloning: each Miro and each Dii model is cloned from the same source voice before being adapted to a new language. The timbre and character of the voice transfer. The accent does not, deliberately.

The practical result is that a Portuguese speaker, a Dutch speaker, and a Basque speaker all sound unmistakably like the same person, each speaking natively.

## Why publish the training data

A checkpoint without its training data is a black box. Publishing the data lets anyone see exactly what the model learned from. The dataset terms do not allow derivative datasets or voices, so you need our permission to extend the data, fine-tune for a dialect, or build a new speaker on top.

This matters most for the low-resource languages on this list. When the training data is public, the community that speaks a language can inspect what its voice was built from.

## Where to find everything

The 40 datasets and most of the Miro and Dii models are under [OpenVoiceOS on HuggingFace](https://huggingface.co/OpenVoiceOS). A few models are under [TigreGotico](https://huggingface.co/TigreGotico). Japanese, Romanian, Polish, Farsi and Hindi have a dataset but no published Miro or Dii voice. Some later voices, such as Galician, Catalan and Frisian, were trained on other, voice-converted datasets.

For the inference and training framework that consumes these datasets, see [phoonnx](https://github.com/TigreGotico/phoonnx).
