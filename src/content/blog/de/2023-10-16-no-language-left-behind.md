---
title: "Keine Sprache zurücklassen"
description: "Beseitigung von Sprachbarrieren in OpenVoiceOS durch Sprachidentifikation, Übersetzungs-Plugins und bidirektionale Übersetzungsfunktionen."
date: 2023-10-16
lang: de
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

> Dieser Beitrag wurde ursprünglich in meinem (mittlerweile eingestellten) persönlichen Blog veröffentlicht

OpenVoiceOS (OVOS) ist eine gemeinschaftsgetriebene, quelloffene Sprachassistenten-Plattform. Dieser Beitrag behandelt die Plugins für Sprachidentifikation, Übersetzung und bidirektionale Übersetzung, die ich entwickelt habe, damit OVOS in Sprachen funktioniert, die weit über das hinausgehen, was die installierten Skills nativ unterstützen.


## Sprachidentifikation aus Audio

OVOS erkennt die im Audio gesprochene Sprache, bevor diese den ASR-Schritt (automatische Spracherkennung) erreicht, sodass das ASR-Plugin präzise transkribieren kann, statt zu raten. Ich habe dafür mehrere Plugins entwickelt:

- [ovos-audio-transformer-plugin-speechbrain-langdetect](https://github.com/OpenVoiceOS/ovos-audio-transformer-plugin-speechbrain-langdetect)
- [ovos-audio-transformer-plugin-speechflow-langdetect](https://github.com/OVOSHatchery/ovos-audio-transformer-plugin-speechflow-langdetect)
- [ovos-stt-plugin-fasterwhisper](https://github.com/OpenVoiceOS/ovos-stt-plugin-fasterwhisper)

Die Sprachidentifikation ist auf die in Ihrer OVOS-Konfiguration aufgeführten Sprachen beschränkt. Klassifizierungen außerhalb dieser Menge werden abgelehnt, damit Sie nicht versehentlich in eine Sprache wechseln, die niemand in Ihrem Haushalt spricht.

```json
{
  "lang": "en-us",
  "secondary_langs": ["pt-pt", "fr-fr"]
}
```

### Konfiguration

Die Modellgröße des Sprachklassifikators von FasterWhisper ist konfigurierbar:

```json
"audio_transformers": {
    "ovos-audio-transformer-plugin-fasterwhisper": {
        "model": "small"
    }
}
```

Diese Form funktioniert ab ovos-dinkum-listener 0.10.1a1. Ältere Versionen wie 0.5.0 lesen den Block `audio_transformers` innerhalb von `"listener"`.

## Textübersetzung

[No Language Left Behind (NLLB)](https://arxiv.org/abs/2207.04672) ist Metas Modell für hochwertige direkte Übersetzung zwischen 200 Sprachen, einschließlich ressourcenarmer Sprachen wie Asturisch, Luganda und Urdu. Der Code ist quelloffen. Die Gewichte stehen unter CC BY-NC 4.0, das keine kommerzielle Nutzung erlaubt. Dieser Name hat diesen Beitrag inspiriert.

Das [ovos-translate-plugin-nllb](https://github.com/OpenVoiceOS/ovos-translate-plugin-nllb) führt NLLB lokal innerhalb von OVOS aus. Skills gewinnen nur langsam vollständige native Sprachunterstützung. Zusammen mit dem unten beschriebenen bidirektionalen Übersetzungs-Plugin müssen Nutzer jedoch nicht mehr warten: OVOS übersetzt eingehende Äußerungen und ausgehende Antworten in Echtzeit, sodass Skills in den meisten dieser 200 Sprachen funktionieren.

Für leistungsschwächere Hardware lagert das [ovos-translate-server-plugin](https://github.com/OpenVoiceOS/ovos-translate-server-plugin) die Übersetzung an einen entfernten Server aus. Öffentliche Server sind von Haus aus aufgeführt, aus Datenschutzgründen wird das Selbst-Hosting jedoch dringend empfohlen. Die Nutzung eines öffentlichen Servers bedeutet, dass Sie dessen Betreiber all Ihre Äußerungen anvertrauen.

Bemerkenswerte Übersetzungs-Plugins:
- [ovos-translate-plugin-nllb](https://github.com/OpenVoiceOS/ovos-translate-plugin-nllb)
- [ovos-translate-server-plugin](https://github.com/OpenVoiceOS/ovos-translate-server-plugin)

### Konfiguration

```json
"language": {
    "detection_module": "ovos-lang-detect-ngram-lm",
    "translation_module": "ovos-translate-plugin-nllb",
    "ovos-translate-plugin-nllb": {
        "model": "nllb-200_600M_int8"
    }
}
```

## Das bidirektionale Übersetzungs-Plugin von OVOS

Das [bidirektionale Übersetzungs-Plugin von OVOS](https://github.com/OpenVoiceOS/ovos-bidirectional-translation-plugin/tree/dev) verbindet Erkennung und Übersetzung mit zwei Pipeline-Stufen: einem **Utterance Transformer** (übersetzt eingehenden Text in die konfigurierte Sprache von OVOS) und einem **Dialog Transformer** (übersetzt die Antwort zurück in die ursprüngliche Sprache des Nutzers).

Der optionale Modus `verify_lang` gleicht die erkannte Textsprache mit der Sitzungssprache ab. Das ist nützlich auf Chat-Plattformen, auf denen eine einzige OVOS-Instanz mehrsprachige Nutzer bedient. Er erfordert ein in `language.detection_module` konfiguriertes [Modul zur Sprachidentifikation](https://openvoiceos.github.io/ovos-technical-manual/350-translation_plugins/) und ein Übersetzungs-Plugin (`ovos-translate-plugin-nllb` für lokal oder `ovos-translate-plugin-server` für entfernt).

### Konfiguration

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

## Wie alles zusammenwirkt

Jede Komponente ist für sich nützlich, aber sie lassen sich sauber kombinieren:

1. Die Sprachidentifikation aus Audio teilt dem ASR-Plugin mit, welche Sprache es transkribieren soll.
2. Die Äußerungsübersetzung wandelt nicht-native Äußerungen vor dem Skill-Abgleich in die konfigurierte Sprache des Assistenten um.
3. Die Dialogübersetzung übersetzt die Antwort des Assistenten vor der TTS zurück in die Sprache des Nutzers.

Das Ergebnis: OVOS kann eine Textanfrage in den meisten der 200 Sprachen von NLLB annehmen und in derselben Sprache antworten, ohne dass die Skills selbst Übersetzungen benötigen. Eine gesprochene Anfrage braucht zusätzlich ein ASR-Plugin und eine TTS-Stimme für diese Sprache.

Beiträge und Skill-Übersetzungen sind bei [OpenVoiceOS auf GitHub](https://github.com/OpenVoiceOS) willkommen.
