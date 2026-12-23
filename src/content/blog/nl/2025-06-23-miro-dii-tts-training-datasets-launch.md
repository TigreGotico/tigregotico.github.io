---
title: "Miro & Dii TTS-trainingsdata: 40 openbare datasets in 19 locales"
description: "We publiceerden 40 synthetische trainingsdatasets voor de stemmen Miro en Dii in het Portugees, Nederlands, Duits, Frans, Italiaans, Japans, Spaans en meer. Elke taal behalve het Hindi krijgt twee consistente stemidentiteiten, gebouwd met voice cloning."
date: 2025-06-23
updated: 2026-12-22
lang: nl
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "TTS"
  - "Voice"
  - "Datasets"
  - "Miro & Dii"
  - "Multilingual"
draft: false
---

## Wat we uitbrengen

We brengen 40 synthetische trainingsdatasets uit voor Miro en Dii, de stemidentiteiten die we in samenwerking met OpenVoiceOS ontwikkelden. De collectie omvat Europees Portugees, Braziliaans Portugees, Nederlands, Duits, Frans, Italiaans, Japans, Spaans, Roemeens, Pools, Zweeds, Hindi, Deens, Farsi, Engels, Baskisch en meer. Elke dataset volgt een consistente naamgevingsconventie: `tts-train-synthetic-miro_pt-PT`, `tts-train-synthetic-dii_pt-BR`, `tts-train-synthetic-miro_nl-NL`, enzovoort voor elk taalpaar.

De audio van elke dataset is volledig synthetisch: tekst gekoppeld aan gesynthetiseerde spraak, in de LJSpeech-indeling die gangbaar is voor TTS-trainingsdata, zonder studiosessies. Elke dataset is gepubliceerd onder CC BY-NC-ND 4.0: u mag hem met naamsvermelding gebruiken en delen voor niet-commerciële doeleinden. Voor commercieel gebruik en voor afgeleide datasets of stemmen is een aparte licentie van ons nodig. De datasets bevatten platte tekst. De fonemisatie gebeurt tijdens de training, met eSpeak voor de meeste stemmen en met ons eigen [G2P-onderzoek voor 900 talen](/nl/blog/2026-01-15-grapheme-to-ipa-for-350-languages) voor enkele nieuwere stemmen.

## Hoe de stemidentiteit consistent blijft tussen talen

We trainen niet één meertalig model in de hoop dat het accent vanzelf goed komt. Bijna elk model is monolingueel en getraind om te klinken als een moedertaalspreker van zijn taal. De gedeelde identiteit tussen modellen komt van voice cloning: voor elke taal synthetiseren we spraak, zetten we die om naar de stem van Miro of Dii en trainen we er een model op. Het timbre en het karakter van de stem worden overgedragen. Het accent niet, met opzet.

Het praktische resultaat is dat een Portugeessprekende, een Nederlandssprekende en een Basksprekende allemaal onmiskenbaar naar dezelfde persoon klinken, elk native sprekend.

## Waarom de trainingsdata publiceren

Een checkpoint zonder de bijbehorende trainingsdata is een black box. Door de data te publiceren kan iedereen precies zien waarvan het model heeft geleerd. De voorwaarden van de datasets staan geen afgeleide datasets of stemmen toe, dus u hebt onze toestemming nodig om de data uit te breiden, een model te verfijnen voor een dialect of er een nieuwe spreker op te bouwen.

Dit is vooral van belang voor de talen met weinig hulpbronnen op deze lijst. Wanneer de trainingsdata openbaar is, kan de gemeenschap die een taal spreekt nagaan waarmee haar stem is gebouwd.

## Waar u alles vindt

De 40 datasets en de meeste Miro- en Dii-modellen staan onder [OpenVoiceOS op Hugging Face](https://huggingface.co/OpenVoiceOS). Enkele modellen staan onder [TigreGotico](https://huggingface.co/TigreGotico). Japans, Roemeens, Pools, Farsi en Hindi hebben wel een dataset, maar geen gepubliceerde Miro- of Dii-stem. Enkele latere stemmen, zoals die voor het Galicisch, Catalaans en Fries, zijn getraind op andere datasets met geconverteerde stemmen.

Voor het inferentie- en trainingsframework dat deze datasets verwerkt, zie [phoonnx](https://github.com/TigreGotico/phoonnx).
