---
title: "Improvising a Mirandese ASR Engine"
description: "Mirandese has no speech recognition model. We chain a Portuguese ASR model with a rule-based Portuguese-to-Mirandese translator to get draft transcripts, measure how good they are, and list what did not help."
date: 2026-12-11
tags:
  - "ASR"
  - "Mirandese"
  - "Minority Languages"
  - "NLP"
  - "Parakeet"
draft: true
---

Mirandese is a Romance language of north-east Portugal. No speech recognition model exists for it, and we have no large set of labelled Mirandese speech to train one. So we improvised.

The pipeline has two steps:

1. A Portuguese speech model hears the audio and writes Portuguese text. We use NVIDIA Parakeet TDT 0.6B, fine-tuned on Portuguese ([OpenVoiceOS/yuriyvnv-parakeet-tdt-0.6b-pt-onnx](https://huggingface.co/OpenVoiceOS/yuriyvnv-parakeet-tdt-0.6b-pt-onnx)), run through onnx-asr.
2. [pt2mirandese](https://github.com/TigreGotico/pt2mirandese) (version 0.0.10a1) turns that Portuguese text into Mirandese. It is a rule-based translator. It has no training data, so no test set can leak into it.

The Portuguese model writes the Portuguese word that sounds closest to what it heard. When the speaker says a Mirandese word, step 2 often maps that Portuguese word to the right Mirandese word.

## How good is it?

We measure on Terreiro de la Lhéngua, a set of 737 clips of spontaneous podcast speech ([TigreGotico/Terreiro-de-la-Lhengua-splits](https://huggingface.co/datasets/TigreGotico/Terreiro-de-la-Lhengua-splits)). We use it for benchmarking only. We also ran 8 clips of one reader from the MdMv test split. Eight clips from one speaker say little about other speech, so we do not draw conclusions from them.

We tested two Parakeet models: the Portuguese fine-tune (pt) and the multilingual v3 model. WER and CER pool the errors over all clips. Lower is better.

In 81 of the 737 Terreiro clips, the audio and the text cannot match. Either the text is too long for the audio, or the audio is too long for the text. This is an alignment defect in the dataset, and we are fixing it there. We found these clips by counting text characters per second of audio, not by looking at the ASR output. We report both numbers: the 656 clean clips, and all 737.

| ASR model | System | WER, 656 clean clips | CER, 656 clean clips | WER, all 737 | CER, all 737 |
| :--- | :--- | ---: | ---: | ---: | ---: |
| Parakeet pt | ASR alone | 77.6 % | 34.4 % | 85.5 % | 45.8 % |
| Parakeet pt | ASR and pt2mirandese | 53.5 % | 27.7 % | 64.0 % | 39.9 % |
| Parakeet v3 | ASR alone | 76.5 % | 34.3 % | 84.7 % | 45.7 % |
| Parakeet v3 | ASR and pt2mirandese | 57.7 % | 29.0 % | 67.9 % | 41.1 % |

The two sets differ because a clip with mismatched text counts as errors no matter what the model hears.

On the MdMv test clips, Parakeet pt with pt2mirandese reaches a WER of 44.2 % and a CER of 15.5 %. Parakeet v3 with pt2mirandese reaches 50.0 % and 18.1 %.

The honest summary: this is a draft transcriber. On clean spontaneous speech, about one word in two is wrong. Clear, read speech does much better. The translation step helps on every row, but it cannot fix a word that the Portuguese model heard wrong.

## What did not help

We tried three ways to improve the drafts. None worked.

- **An LLM correction pass, without the audio.** On 200 Terreiro clips, the corpus WER went from 67.6 % to 70.0 % for the Portuguese model, and from 67.8 % to 70.4 % for the multilingual one. Most errors are mishearings: in a sample of 20 bad clips, 14 had a wrong word from the ASR (gold *nun*, ASR *nunca*). A model that never hears the audio cannot recover the right word.
- **A Mirandese n-gram language model inside Parakeet's beam search.** It made the result worse. On Terreiro, CER went from 39.9 % to 42.2 %. The model still writes Portuguese spelling, and the language model mostly shifted pieces inside words. We also tried beam search and N-best rescoring after pt2mirandese. The change is within noise: WER 63.6 % against 64.0 %, CER 40.2 % against 39.9 %.
- **An n-gram reranker inside pt2mirandese.** On Terreiro, CER was 0.3992 with the rules and 0.4001 with the language model (p = 0.005). The reranker is slightly worse, so we did not merge it.

## A demo that runs in your browser

We built a static Hugging Face Space, [mirandese-asr-demo](https://huggingface.co/spaces/TigreGotico/mirandese-asr-demo). <!-- TODO(Miro): the Space is private now. Check the link and make the Space public before this post goes live. -->

Nothing leaves your device. The Parakeet encoder runs in onnxruntime-web, and pt2mirandese runs in Pyodide. The page downloads about 900 MB of model files on the first visit, and your browser caches them.

A practical note on size. The full fp32 encoder is too large to ship, so we quantised it to int8, and the first attempts lost accuracy. A per-tensor int8 export drifted from the fp32 output by a CER of 0.18 on the MdMv test clips. A per-channel export that quantises only the MatMul operations (882 MB) drifts by 0.08. If you ship a speech encoder in a browser, measure the drift against fp32 on real clips before you pick the quantisation.

## Next

A real Mirandese model needs labelled Mirandese speech. This pipeline produces drafts that a native speaker can correct, and that is faster than transcribing from nothing. The corrected data can then train the next model.
