---
title: "Dati di Addestramento TTS Miro & Dii: 40 Dataset Pubblici in 19 Locale"
description: "Abbiamo pubblicato 40 dataset di addestramento sintetici per le voci Miro e Dii in portoghese, neerlandese, tedesco, francese, italiano, giapponese, spagnolo e altro ancora. Clonazione vocale su larga scala: ogni lingua, tranne l'hindi, ottiene due identità coerenti."
date: 2025-06-23
updated: 2026-12-22
lang: it
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "TTS"
  - "Voice"
  - "Datasets"
  - "Miro & Dii"
  - "Multilingual"
draft: false
---

## Cosa stiamo pubblicando

**40 dataset di addestramento sintetici** per Miro e Dii — le identità vocali che abbiamo sviluppato in collaborazione con OpenVoiceOS. La raccolta copre portoghese europeo, portoghese brasiliano, neerlandese, tedesco, francese, italiano, giapponese, spagnolo, rumeno, polacco, svedese, hindi, danese, farsi, inglese, basco e altro ancora. Ogni dataset segue una convenzione di denominazione coerente: `tts-train-synthetic-miro_pt-PT`, `tts-train-synthetic-dii_pt-BR`, `tts-train-synthetic-miro_nl-NL`, e così via per ogni coppia di lingue.

L'audio di ogni dataset è completamente sintetico — testo abbinato a parlato sintetizzato in layout LJSpeech, senza sessioni in studio — e ogni dataset è pubblicato con licenza CC BY-NC-ND 4.0: puoi usarlo e condividerlo per scopi non commerciali con attribuzione. L'uso commerciale, e i dataset o le voci derivati, richiedono una licenza separata da parte nostra. I dataset contengono testo semplice. La fonemizzazione avviene in fase di addestramento, con eSpeak per la maggior parte delle voci e con la nostra [ricerca su G2P per 900 lingue](/it/blog/2026-01-15-grapheme-to-ipa-for-350-languages) per alcune voci più recenti.

## Come l'identità vocale rimane coerente tra le lingue

Non addestriamo un unico blocco multilingue sperando che l'accento si sistemi da solo. Quasi ogni modello è **monolingue** — addestrato per suonare come un madrelingua della sua lingua. L'identità condivisa tra i modelli deriva dalla **clonazione vocale**: ogni modello Miro e ogni modello Dii è clonato dalla stessa voce di origine prima di essere adattato a una nuova lingua. Il timbro, il carattere, la qualità riconoscibile della voce — questo si trasferisce. L'accento no, deliberatamente.

La conseguenza pratica: un parlante portoghese, un parlante neerlandese, un parlante basco — tutti inequivocabilmente **la stessa persona**, ognuno con un suono nativo.

## Perché pubblicare i dati di addestramento

Un checkpoint senza i suoi dati di addestramento è una scatola nera. Pubblicarli rende la voce **verificabile**: puoi vedere esattamente da cosa ha imparato. Le condizioni dei dataset non consentono dataset o voci derivati, quindi serve il nostro permesso per estendere i dati, fare il fine-tuning per un dialetto o costruirci sopra un nuovo parlante.

Questo conta soprattutto per le lingue a basse risorse presenti in questo elenco. Quando i dati di addestramento sono pubblici, la comunità che parla una lingua può esaminare da cosa è stata costruita la propria voce.

## Dove trovare tutto

I 40 dataset e la maggior parte dei modelli Miro e Dii si trovano sotto [**OpenVoiceOS su HuggingFace**](https://huggingface.co/OpenVoiceOS). Alcuni modelli si trovano sotto [TigreGotico](https://huggingface.co/TigreGotico). Giapponese, rumeno, polacco, farsi e hindi hanno un dataset, ma nessuna voce Miro o Dii pubblicata. Alcune voci successive, come quelle in galiziano, catalano e frisone, sono state addestrate su altri dataset, con voce convertita.

Per il framework di inferenza e addestramento che utilizza questi dataset, vedi [**phoonnx**](https://github.com/TigreGotico/phoonnx).
