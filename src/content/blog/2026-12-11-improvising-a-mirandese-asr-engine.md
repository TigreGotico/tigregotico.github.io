---
title: "Zero-Shot Speech Recognition for Mirandese via Portuguese"
description: "Zero-shot cross-lingual transfer for a low-resource language: a Portuguese speech recognition model transcribes Mirandese audio, and a rule-based translator converts the text into Mirandese. No training, a measured baseline, and the experiments that did not improve it."
date: 2026-12-11
tags:
  - "ASR"
  - "Mirandese"
  - "Minority Languages"
  - "NLP"
  - "Parakeet"
draft: true
---

Mirandese is a Romance language of north-east Portugal. It is a low-resource language: we have no large set of labelled Mirandese speech, so we cannot train a recognition model for it. We built automatic speech recognition (ASR) for Mirandese with no training at all. The method is zero-shot cross-lingual transfer. The ASR model of the closest high-resource language, Portuguese, transcribes the audio. A rule-based translator then converts the Portuguese text into Mirandese. To our knowledge, no earlier Mirandese ASR system exists, so the results below are a baseline for later work.

## Method

The pipeline has two steps:

1. A Portuguese speech model hears the audio and writes Portuguese text. We use NVIDIA Parakeet TDT 0.6B, fine-tuned on Portuguese ([OpenVoiceOS/yuriyvnv-parakeet-tdt-0.6b-pt-onnx](https://huggingface.co/OpenVoiceOS/yuriyvnv-parakeet-tdt-0.6b-pt-onnx)), run through onnx-asr.
2. [pt2mirandese](https://github.com/TigreGotico/pt2mirandese) (version 0.0.10a1) turns that Portuguese text into Mirandese. It is a rule-based translator. It has no training data, so no test set can leak into it.

The Portuguese model writes the Portuguese word that sounds closest to what it heard. When the speaker says a Mirandese word, step 2 often maps that Portuguese word to the right Mirandese word.

## Assumptions and limits

The method depends on two conditions:

- The base model can transcribe speech in a phonetically close language.
- Mirandese lexicon and grammar are close enough to Portuguese for rule-based conversion.

The limits follow from these conditions. A word that sounds very different from any Portuguese word will almost certainly not be recognised, and no text conversion can recover it. The translation step cannot fix a word that the Portuguese model heard wrong.

## Evaluation

### Data and metrics

We measure on Terreiro de la Lhéngua, a set of 737 clips of spontaneous podcast speech ([TigreGotico/Terreiro-de-la-Lhengua-splits](https://huggingface.co/datasets/TigreGotico/Terreiro-de-la-Lhengua-splits)). We use it for benchmarking only. We also ran 8 clips of one reader from the MdMv test split. Eight clips from one speaker say little about other speech, so we do not draw conclusions from them.

### Results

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

The translation step lowers the error on every row. On clean spontaneous speech, about one word in two is still wrong. Clear, read speech gives lower error rates.

## Experiments that did not improve results

We ran three experiments to improve the transcripts. None lowered the error. We report them because each one narrows the search for a better method.

- **An LLM correction pass, without the audio.** On 200 Terreiro clips, the corpus WER went from 67.6 % to 70.0 % for the Portuguese model, and from 67.8 % to 70.4 % for the multilingual one. Most errors are mishearings: in a sample of 20 bad clips, 14 had a wrong word from the ASR (gold *nun*, ASR *nunca*). A model that never hears the audio cannot recover the right word.
- **A Mirandese n-gram language model inside Parakeet's beam search.** It raised the error. On Terreiro, CER went from 39.9 % to 42.2 %. The model still writes Portuguese spelling, and the language model mostly shifted pieces inside words. We also tried beam search and N-best rescoring after pt2mirandese. The change is within noise: WER 63.6 % against 64.0 %, CER 40.2 % against 39.9 %.
- **An n-gram reranker inside pt2mirandese.** On Terreiro, CER was 0.3992 with the rules and 0.4001 with the language model (p = 0.005). The reranker gives a slightly higher error, so we did not merge it.

## In-browser deployment

We built a static Hugging Face Space, [mirandese-asr-demo](https://huggingface.co/spaces/TigreGotico/mirandese-asr-demo). <!-- TODO(Miro): the Space is private now. Check the link and make the Space public before this post goes live. -->

Nothing leaves your device. The Parakeet encoder runs in onnxruntime-web, and pt2mirandese runs in Pyodide. The page downloads about 900 MB of model files on the first visit, and your browser caches them.

The full fp32 encoder is too large to ship, so we quantised it to int8, and the first attempts lost accuracy. A per-tensor int8 export drifted from the fp32 output by a CER of 0.18 on the MdMv test clips. A per-channel export that quantises only the MatMul operations (882 MB) drifts by 0.08. If you ship a speech encoder in a browser, measure the drift against fp32 on real clips before you pick the quantisation.

## Related work

<!-- TODO: related work (prior Mirandese and Portuguese-Mirandese speech and text resources, cross-lingual transfer for low-resource ASR). A citation search is running and will fill this section. -->

## Future work

A dedicated Mirandese model needs labelled Mirandese speech. A native speaker can correct the output of this pipeline, and correction is faster than transcription from nothing. The corrected data can then train the next model. We also plan to fix the 81 misaligned Terreiro clips at the source and to measure the system on more speakers.
