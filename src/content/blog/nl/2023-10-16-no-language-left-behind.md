---
title: "Geen Taal Achtergelaten"
description: "Taalbarrières in OpenVoiceOS wegnemen via taaldetectie, vertaalplugins en bidirectionele vertaalmogelijkheden."
date: 2023-10-16
lang: nl
updated: 2026-12-22
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "OVOS"
  - "multilingual"
  - "language-detection"
  - "translation"
  - "accessibility"
draft: false
---

> Dit artikel werd oorspronkelijk gepubliceerd op mijn (inmiddels opgeheven) persoonlijke blog

OpenVoiceOS (OVOS) is een door de gemeenschap gedreven, opensource spraakassistentplatform. Dit artikel behandelt de plugins voor taaldetectie, vertaling en bidirectionele vertaling die ik heb gebouwd om OVOS te laten werken in talen die veel verder reiken dan wat de geïnstalleerde skills native ondersteunen.


## Taaldetectie op basis van audio

OVOS identificeert de taal die in de audio wordt gesproken voordat deze bij de ASR-stap (automatische spraakherkenning) aankomt, zodat de ASR-plugin nauwkeurig kan transcriberen in plaats van te gokken. Ik heb hiervoor verschillende plugins gebouwd:

- [ovos-audio-transformer-plugin-speechbrain-langdetect](https://github.com/OpenVoiceOS/ovos-audio-transformer-plugin-speechbrain-langdetect)
- [ovos-audio-transformer-plugin-speechflow-langdetect](https://github.com/OVOSHatchery/ovos-audio-transformer-plugin-speechflow-langdetect)
- [ovos-stt-plugin-fasterwhisper](https://github.com/OpenVoiceOS/ovos-stt-plugin-fasterwhisper)

Taaldetectie is beperkt tot de talen die in uw OVOS-configuratie zijn opgenomen. Classificaties buiten die set worden geweigerd, zodat u niet per ongeluk overschakelt naar een taal die niemand in uw huishouden spreekt.

```json
{
  "lang": "en-us",
  "secondary_langs": ["pt-pt", "fr-fr"]
}
```

### Configuratie

De modelgrootte van de taalclassificator van FasterWhisper is configureerbaar:

```json
"audio_transformers": {
    "ovos-audio-transformer-plugin-fasterwhisper": {
        "model": "small"
    }
}
```

Deze vorm werkt vanaf ovos-dinkum-listener 0.10.1a1. Oudere versies, zoals 0.5.0, lezen het blok `audio_transformers` binnen `"listener"`.

## Tekstvertaling van talen

[No Language Left Behind (NLLB)](https://arxiv.org/abs/2207.04672) is Meta's model voor directe vertaling van hoge kwaliteit tussen 200 talen, inclusief talen met weinig hulpbronnen zoals het Asturisch, Luganda en Urdu. De code is open source. De gewichten vallen onder CC BY-NC 4.0, dat geen commercieel gebruik toestaat. Die naam inspireerde dit artikel.

De [ovos-translate-plugin-nllb](https://github.com/OpenVoiceOS/ovos-translate-plugin-nllb) voert NLLB lokaal uit binnen OVOS. Skills zijn traag om volledige native taalondersteuning te verwerven. Samen met de hieronder beschreven plugin voor tweerichtingsvertaling hoeven gebruikers niet langer te wachten: OVOS vertaalt inkomende uitingen en uitgaande antwoorden in realtime, zodat skills in de meeste van die 200 talen werken.

Voor hardware met minder vermogen delegeert de [ovos-translate-server-plugin](https://github.com/OpenVoiceOS/ovos-translate-server-plugin) de vertaling naar een externe server. Publieke servers zijn standaard opgenomen, maar zelf hosten wordt sterk aanbevolen voor de privacy. Een publieke server gebruiken betekent dat u de beheerder ervan al uw uitingen toevertrouwt.

Noemenswaardige vertaalplugins:
- [ovos-translate-plugin-nllb](https://github.com/OpenVoiceOS/ovos-translate-plugin-nllb)
- [ovos-translate-server-plugin](https://github.com/OpenVoiceOS/ovos-translate-server-plugin)

### Configuratie

```json
"language": {
    "detection_module": "ovos-lang-detect-ngram-lm",
    "translation_module": "ovos-translate-plugin-nllb",
    "ovos-translate-plugin-nllb": {
        "model": "nllb-200_600M_int8"
    }
}
```

## De OVOS-plugin voor bidirectionele vertaling

De [OVOS-plugin voor bidirectionele vertaling](https://github.com/OpenVoiceOS/ovos-bidirectional-translation-plugin/tree/dev) verbindt detectie en vertaling met twee pipeline-stappen: een **Utterance Transformer** (vertaalt inkomende tekst naar de geconfigureerde taal van OVOS) en een **Dialog Transformer** (vertaalt het antwoord terug naar de oorspronkelijke taal van de gebruiker).

De optionele modus `verify_lang` controleert de gedetecteerde taal van de tekst kruislings tegen de taal van de sessie. Dit is nuttig op chatplatforms waar één enkele OVOS-instantie meertalige gebruikers bedient. Het vereist een [taaldetectiemodule](https://openvoiceos.github.io/ovos-technical-manual/350-translation_plugins/) geconfigureerd in `language.detection_module` en een vertaalplugin (`ovos-translate-plugin-nllb` voor lokaal of `ovos-translate-plugin-server` voor extern).

### Configuratie

```json
"utterance_transformers": {
    "ovos-utterance-translation-plugin": {
        "bidirectional": true,
        "verify_lang": false,
        "ignore_invalid_langs": true,
        "translate_secondary_langs": true
    }
},
"dialog_transformers": {
    "ovos-dialog-translation-plugin": {}
}
```

## Hoe alles samenwerkt

Elke component is op zichzelf nuttig, maar ze laten zich schoon samenstellen:

1. Audiotaaldetectie vertelt de ASR-plugin welke taal te transcriberen.
2. Uitingsvertaling zet niet-native uitingen om naar de geconfigureerde taal van de assistent vóór de skill-matching.
3. Dialoogvertaling vertaalt het antwoord van de assistent terug naar de taal van de gebruiker vóór de TTS.

Het resultaat: OVOS kan een tekstverzoek in de meeste van de 200 talen van NLLB aannemen en in dezelfde taal antwoorden, zonder dat de skills zelf vertalingen nodig hebben. Een gesproken verzoek vereist ook een ASR-plugin en een TTS-stem voor die taal.

Bijdragen en skill-vertalingen zijn welkom bij [OpenVoiceOS op GitHub](https://github.com/OpenVoiceOS).
