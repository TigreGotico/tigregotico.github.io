---
title: "Making Speech Data for Languages With No Public Datasets"
description: "Speech recognition needs hours of transcribed speech, and most languages have almost none. How we turn written text into a training set with many voices, with Mirandese as the example, and what the result can do on real speakers."
date: 2026-12-17
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "ASR"
  - "Synthetic Data"
  - "Voice Cloning"
  - "Minority Languages"
  - "Mirandese"
draft: true
---

A speech recognition model learns from pairs: a recording, and the exact words in it. For English or Portuguese you can download thousands of hours of such pairs. For most of the world's languages you can download almost nothing, and nobody is going to pay for a recording studio.

Mirandese is one of those languages. It is spoken in the north-east of Portugal. It has an official spelling, blogs, books and a podcast, but almost no transcribed speech. After a long search, we had 100 minutes of clips with a text we could trust. That is too little to train a model, and we needed all of it for something else: to test one.

So we made the training data. The result is 78,709 sentences in 443 voices, more than 90 hours of speech, and not one recording session.

## Most languages have text

A language with no speech datasets often has a surprising amount of writing. People keep blogs in it. They translate stories, write course material and scan old books. For Mirandese, we collected [4.5 million words](https://huggingface.co/datasets/TigreGotico/mwl-text) from more than 50 sources. The speech set leaves out Wikipedia, and after all the filters it has 1.18 million words.

Raw text is not ready to be spoken. A sentence enters the set only when a voice can read it and the reading has one possible transcript:

- It has 2 to 40 words. Longer sentences are cut at a comma, a semicolon or a colon.
- It has no digits. "1999" can be read in several ways, and the transcript must match the audio.
- It has no acronyms or abbreviations, for the same reason.
- It shares no run of six words with any real recording that we keep for testing.

The last rule matters most. A model that has read the test sentences gets a good score and tells you nothing.

## One voice reads everything

Mirandese had no voice that we could use. In 2014, a project led by Microsoft described [the first text-to-speech system for the language](https://aclanthology.org/L14-1122/). The paper says that its resources are freely available on a web portal, but the portal is offline, and we found no model, no code and no recordings. So the voice had to come first.

[IberianVITS](https://huggingface.co/TigreGotico/IberianVITS_dii_o2i) is our text-to-speech model for 13 Iberian varieties, and Mirandese is one of them. To our knowledge, it is the first Mirandese voice that anyone can download, and the first neural one. It does not read letters. It reads phonemes, the sounds of a language, and [orthography2ipa](https://github.com/TigreGotico/orthography2ipa) turns Mirandese spelling into those sounds with written rules.

<figure>
  <audio controls preload="none" src="/audio/synthetic-speech/syn023445-tts.mp3"></audio>
  <figcaption><em>Bóto-me a correr mas nun las acaço, pesan-me las piernas.</em></figcaption>
</figure>

Each sentence gets its own reading speed, so the set does not have one rhythm. It still has one speaker, and a model that learns from one speaker learns that speaker.

## Then everybody reads

Voice conversion takes a recording and keeps the words, the timing and the melody, but changes who is speaking. We use [Chatterbox](https://github.com/resemble-ai/chatterbox), which needs about ten seconds of a target voice.

<figure>
  <audio controls preload="none" src="/audio/synthetic-speech/syn023445-vc.mp3"></audio>
  <figcaption>The same sentence, in a different voice.</figcaption>
</figure>

The target voices come from CC0 recordings of people who gave their voice to open projects, most of them to Mozilla Common Voice. They speak Portuguese, Galician, Aragonese and Asturian, the neighbours of Mirandese. We kept a speaker only when the recordings were clean and other volunteers had approved them. That gave 443 voices, and each sentence goes to one of them.

This is the slow step. Two workers on one shared RTX 3090 convert 4,000 sentences in 29 to 39 minutes.

## Life is not a studio

Real speech comes with a fan in the background, a cheap microphone, or a speaker in a hurry. So there is a second version of every clip, with small random changes of speed, pitch and level. Most of these clips also have noise.

<figure>
  <audio controls preload="none" src="/audio/synthetic-speech/syn023445-noisy.mp3"></audio>
  <figcaption>The same clip, with noise.</figcaption>
</figure>

You can [play more sentences at each step](/synthetic-speech), or [type your own for IberianVITS to read](/demo/#iberianvits). The [dataset](https://huggingface.co/datasets/TigreGotico/mirandese-synthetic-speech) has both versions, `clean` and `noisy`:

```python
from datasets import load_dataset

clips = load_dataset("TigreGotico/mirandese-synthetic-speech", "clean",
                     split="validation", streaming=True)
for clip in clips.take(3):
    print(clip["voice"], clip["text"])
```

## Start from a neighbour

The data is only half of the answer. A model that starts from zero must learn what speech is before it can learn Mirandese. A model that knows Portuguese already knows most of the sounds, and many of the words.

We took a [Portuguese Parakeet model](https://huggingface.co/yuriyvnv/parakeet-tdt-0.6b-portuguese) and trained it on the noisy clips for ten passes, about nine and a half hours on the same shared graphics card. No real Mirandese recording is in the training audio. Even the choice of the best checkpoint used synthetic clips.

## The test: real people

The 100 minutes of real speech are the exam. They are 1,180 clips from a story podcast, school lessons, read speech and a poem.

![Word and character error rates on four sets of real Mirandese speech, for the Portuguese model, the Portuguese model with a translator, and the model trained on synthetic speech](/blog/synthetic-speech-data/word-error-rate.png)

The Portuguese model gets 69 to 75 % of the words wrong, because it writes Portuguese. A translator that turns its output into Mirandese brings that down to 30 to 53 %. The model that learned from synthetic speech gets 17 to 23 % wrong.

Here is one clip from the lessons, with a typical number of errors:

| | Text |
| :--- | :--- |
| The speaker | Estes homes éran caçadores recolhidores, ó seia, bibien de ls animales que acaçában i de las plantas i frutas que achában i recolhien. |
| Portuguese model | Estes homens eram caçadores e recolhedores, ou seja, bebindo dos animais que a caçavam e das plantas e frutas que achavam e recolhiam. |
| Mirandese model | Estes homes éran caçadores recolhedores, ou seia, bibien de ls animales que a caçában i de las plantas i frutas que achában i recolhien. |

The numbers are for the whole recipe. They do not show how much comes from the text, from the voices or from the Portuguese start.

## What it does not give you

- **A finished transcript.** One word in five or six is still wrong. The output is a first draft for a person to correct.
- **Conversation.** The test has stories, lessons, reading and poetry. Two people who interrupt each other at a café are a different problem.
- **Better pronunciation than the voice has.** When the synthetic voice says a word wrong, all 443 speakers say it wrong. Nobody listened to all the clips.
- **A reason not to record people.** You cannot know that any of this works without real speech to test on. The 100 minutes were the most valuable data we had.

## The recipe for another language

You need four things:

1. **Text.** Tens of thousands of sentences that people wrote in the language.
2. **A voice that can speak it.** It does not need to be beautiful. It must pronounce the language correctly.
3. **A neighbour.** A language with similar sounds and a good open speech recognition model.
4. **An hour or two of real speech with a correct text.** Keep it out of the training and use it to find out if you are right.

The voice is the hard one. When a language has no voice, that is where the work starts, and it is work we like.

You can [try the Mirandese model in your browser](https://huggingface.co/spaces/TigreGotico/parakeet-mwl-demo), with your own voice or with the example clips. The [model](https://huggingface.co/TigreGotico/parakeet-tdt-0.6b-mwl-synthetic), the [training set](https://huggingface.co/datasets/TigreGotico/mirandese-synthetic-speech) and the [benchmark](https://huggingface.co/datasets/TigreGotico/mwl-asr-benchmark) are public. The model and the training set have the licence CC BY-NC-ND 4.0, and the benchmark is for testing only.
