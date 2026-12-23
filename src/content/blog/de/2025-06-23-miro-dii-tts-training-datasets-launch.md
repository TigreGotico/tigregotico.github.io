---
title: "Miro-&-Dii-TTS-Trainingsdaten: 40 öffentliche Datensätze in 19 Locales"
description: "Wir haben 40 synthetische Trainingsdatensätze für die Stimmen Miro und Dii in Portugiesisch, Niederländisch, Deutsch, Französisch, Italienisch, Japanisch, Spanisch und mehr veröffentlicht. Jede Sprache außer Hindi erhält zwei konsistente Stimmidentitäten, erstellt mittels Voice Cloning."
date: 2025-06-23
updated: 2026-12-22
lang: de
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "TTS"
  - "Voice"
  - "Datasets"
  - "Miro & Dii"
  - "Multilingual"
draft: false
---

## Was wir veröffentlichen

Wir veröffentlichen 40 synthetische Trainingsdatensätze für Miro und Dii, die Stimmidentitäten, die wir in Partnerschaft mit OpenVoiceOS entwickelt haben. Die Sammlung umfasst europäisches Portugiesisch, brasilianisches Portugiesisch, Niederländisch, Deutsch, Französisch, Italienisch, Japanisch, Spanisch, Rumänisch, Polnisch, Schwedisch, Hindi, Dänisch, Farsi, Englisch, Baskisch und mehr. Jeder Datensatz folgt einer einheitlichen Namenskonvention: `tts-train-synthetic-miro_pt-PT`, `tts-train-synthetic-dii_pt-BR`, `tts-train-synthetic-miro_nl-NL` und so weiter für jedes Sprachpaar.

Das Audio jedes Datensatzes ist vollständig synthetisch: Text gepaart mit synthetisierter Sprache, angelegt im LJSpeech-Format, das für TTS-Trainingsdaten üblich ist, ohne Studiositzungen. Jeder ist unter CC BY-NC-ND 4.0 veröffentlicht: Sie dürfen ihn mit Namensnennung für nicht-kommerzielle Zwecke nutzen und weitergeben. Kommerzielle Nutzung sowie abgeleitete Datensätze oder Stimmen erfordern eine gesonderte Lizenz von uns. Die Datensätze enthalten reinen Text. Die Phonemisierung erfolgt zur Trainingszeit: bei den meisten Stimmen mit eSpeak, bei einigen neueren mit unserer eigenen [G2P-Forschung für 900 Sprachen](/de/blog/2026-01-15-grapheme-to-ipa-for-350-languages).

## Wie die Stimmidentität sprachübergreifend konsistent bleibt

Wir trainieren nicht ein einziges mehrsprachiges Modell und hoffen, dass sich der Akzent von selbst regelt. Fast jedes Modell ist monolingual und darauf trainiert, wie ein Muttersprachler seiner Sprache zu klingen. Die geteilte Identität über die Modelle hinweg entsteht durch Voice Cloning: Für jede Sprache erzeugen wir synthetische Sprachaufnahmen, konvertieren sie in die Stimme von Miro oder Dii und trainieren damit ein Modell. Das Timbre und der Charakter der Stimme übertragen sich. Der Akzent nicht, und zwar absichtlich.

Das praktische Ergebnis: Ein Portugiesischsprecher, ein Niederländischsprecher und ein Baskischsprecher klingen alle unverkennbar wie dieselbe Person, jeder muttersprachlich.

## Warum die Trainingsdaten veröffentlichen

Ein Checkpoint ohne seine Trainingsdaten ist eine Blackbox. Die Veröffentlichung der Daten lässt jeden genau sehen, woraus das Modell gelernt hat. Die Bedingungen der Datensätze erlauben keine abgeleiteten Datensätze oder Stimmen: Um die Daten zu erweitern, für einen Dialekt feinabzustimmen oder einen neuen Sprecher darauf aufzubauen, brauchen Sie unsere Erlaubnis.

Das ist vor allem für die ressourcenarmen Sprachen auf dieser Liste von Bedeutung. Wenn die Trainingsdaten öffentlich sind, kann die Gemeinschaft, die eine Sprache spricht, prüfen, woraus ihre Stimme entstanden ist.

## Wo Sie alles finden

Die 40 Datensätze und die meisten Miro- und Dii-Modelle liegen unter [OpenVoiceOS auf HuggingFace](https://huggingface.co/OpenVoiceOS), einige wenige Modelle unter [TigreGotico](https://huggingface.co/TigreGotico). Für Japanisch, Rumänisch, Polnisch, Farsi und Hindi gibt es einen Datensatz, aber keine veröffentlichte Miro- oder Dii-Stimme. Einige spätere Stimmen, etwa für Galicisch, Katalanisch und Friesisch, wurden mit anderen, stimmkonvertierten Datensätzen trainiert.

Für das Inferenz- und Trainings-Framework, das diese Datensätze verwendet, siehe [phoonnx](https://github.com/TigreGotico/phoonnx).
