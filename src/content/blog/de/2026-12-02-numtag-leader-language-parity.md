---
title: "numtag: Wie nah sind die Leader-Sprachen an der vollen Parität?"
description: "numtag liest und schreibt Zahlen in 56 Lexika. Zwölf Sprachen haben eine muttersprachliche Sprachleitung, die die Formen prüft. Alle zwölf lesen Kardinalzahlen, Ordinalzahlen und Brüche und haben einen Writer. Im Gold-Set lesen sie 2.720 von 2.737 Zeilen. In einem separaten Benchmark haben noch 50 von 138 Zellen eine Untergrenze unter 0,95, meist bei gesprochenen Formen."
date: 2026-12-02
lang: de
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "numtag"
  - "NLP"
  - "numbers"
  - "TTS"
  - "Localization"
  - "FOSS"
draft: false
---

## Warum eine Zahlenbibliothek Muttersprachler braucht

Ein Sprachassistent muss „3500“ in Worten sagen können, und er muss „tres mil quinientos“ als 3500 lesen. Im Englischen sehen beide Richtungen einfach aus. In anderen Sprachen sind sie es nicht. Das Französische sagt 93 als „quatre-vingt-treize“ (vier Zwanziger dreizehn). Das Kabylische setzt ein kleines Wort „d“ zwischen Zehner und Einer. Im Hindi heißt 3500 „साढ़े तीन हजार“, wörtlich „dreieinhalb Tausend“.

Eine Bibliothek kann solche Regeln aus einer Grammatik übernehmen. Ein Muttersprachler findet aber weiterhin die Formen, die das Buch übersieht. Aus diesem Grund hat numtag für zwölf Sprachen eine muttersprachliche Sprachleitung. Die Sprachleitung prüft die Formen, und jede Form im Lexikon nennt ihre Quelle. Dieser Beitrag stellt eine Frage: Wie nah ist numtag für diese zwölf Sprachen an der vollen Parität? Parität bedeutet, dass jede Sprache Kardinalzahlen, Ordinalzahlen, Brüche und Dezimalzahlen liest und sie auch in Worten schreibt.

## Wie wir messen

Wir verwenden zwei Messungen.

1. **Das Gold-Set.** Jede Sprache hat in `tests/gold/` eine Datei mit Zeilen. Eine Zeile ist richtig, wenn numtag dieselben Erwähnungen mit derselben Position und demselben Wert findet wie die Gold-Zeile. Die erwarteten Werte stammen aus Quellen und Handrechnung.
2. **Das Benchmark-Dataset.** Ein separates Dataset, `TigreGotico/numtag-benchmark`, festgelegt auf eine Revision, hat zwei Arten von Aufgaben. Bei einer *read*-Aufgabe muss numtag die Zahl in einem Satz finden. Bei einer *speak*-Aufgabe muss numtag den Wert so schreiben, wie es der Satz tut. Eine *canonical*-speak-Zeile hat eine Form aus einer Quelle, und die erste Schreibweise von numtag muss ihr entsprechen. Eine *variant*-speak-Zeile hat eine natürliche Form, die keine Quelle auswählt, und jede Schreibweise darf passen. Jede Gruppe von Zeilen (Sprache, Aufgabe, Art, Stufe) hat in `tests/hf_benchmark_floor.json` eine Untergrenze. Ein Test schlägt fehl, wenn ein Wert unter seine Untergrenze fällt, und eine Untergrenze kann nur steigen.

Eine Untergrenze ist eine untere Schranke. Sie ist nicht der Wert des Tages. Wir nutzen hier Untergrenzen, weil sie die gemessenen Werte sind, die das Repository speichert.

## Abdeckung: Alle zwölf haben alle vier Fähigkeiten

Die Sprachtabelle von numtag führt die zwölf Leader-Sprachen zuerst auf. Alle zwölf lesen Kardinalzahlen, Ordinalzahlen und Brüche, und alle zwölf haben einen Writer. Ihr Ergebnis im Gold-Set:

| Sprache | Gold-Zeilen | Richtige Zeilen | Anteil |
|---|---|---|---|
| pt-PT | 479 | 474 | 99,0 % |
| pt-BR | 470 | 465 | 98,9 % |
| es-CO | 237 | 235 | 99,2 % |
| fr-FR | 205 | 203 | 99,0 % |
| it-IT | 194 | 191 | 98,5 % |
| de-DE | 200 | 200 | 100,0 % |
| nl-NL | 187 | 187 | 100,0 % |
| da-DK | 181 | 181 | 100,0 % |
| kab | 199 | 199 | 100,0 % |
| hi-IN | 284 | 284 | 100,0 % |
| bn-IN | 75 | 75 | 100,0 % |
| mwr | 26 | 26 | 100,0 % |

Zusammen haben die zwölf Sprachen 2.737 Gold-Zeilen, und numtag liest 2.720 davon richtig. Die Gold-Sets von bn-IN und mwr haben nur 75 und 26 Zeilen, daher beruhen ihre 100 % auf kleinen Zahlen. Offen sind fünf Zeilen in pt-PT, fünf in pt-BR, drei in it-IT, zwei in fr-FR und zwei in es-CO.

Ein Wert von 100 % in einem Gold-Set, das das Team selbst geschrieben hat, ist kein Beweis für volle Parität. Die Gold-Zeilen waren auch die Richtschnur für die Regeln. Das Benchmark-Dataset ist der härtere Test.

## Wo die Lücken sind

Die Benchmark-Datei hat 163 Gruppen von Zeilen. 138 davon gehören zu den Leader-Sprachen. Von diesen haben 88 eine Untergrenze von 0,95 oder höher, und 50 haben eine niedrigere. Alle 50 liegen in Leader-Sprachen.

<picture>
  <source srcset="/blog/numtag/leader-parity-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/numtag/leader-parity-light.svg" alt="Horizontale Balken der Benchmark-Gruppen pro Leader-Sprache, aufgeteilt nach Untergrenze. Gruppen mit einer Untergrenze unter 0,95: pt-PT 3 von 12, pt-BR 1 von 11, es-CO 4 von 13, fr 4 von 11, it 4 von 10, de 4 von 12, nl 5 von 12, da 3 von 12, hi 4 von 12, bn 5 von 12, kab 7 von 10, mwr 6 von 11." width="900" loading="lazy">
</picture>

Die Lücke ist über Sprachen und Aufgaben hinweg nicht gleich groß.

- **Portugiesisch ist am nächsten.** pt-BR hat eine Gruppe unter 0,95, und ihre Untergrenze liegt bei 0,857 (speak, fraction, variant). pt-PT hat drei, die niedrigste bei 0,925.
- **Lesen ist weiter als Sprechen.** Die niedrigsten Untergrenzen liegen meist in speak-Gruppen. Ein Sprecher schreibt dieselbe Zahl auf mehrere natürliche Weisen, und numtag bietet noch nicht jede davon an.
- **Gesprochene Dezimalzahlen sind die häufigste Schwachstelle.** Die Untergrenze für variant-Dezimalzahlen liegt bei 0,098 in es-CO, 0,142 in it, 0,209 in fr, 0,234 in nl und 0,5 in da. Die Lösung für es, fr, it und nl ist eine geplante Aufgabe: die gesprochene Dezimalzahl nach dem Komma als eine Zahl schreiben.
- **Kabylisch und Marwari haben die meisten offenen Gruppen.** kab hat 7 von 10 Gruppen unter 0,95, und seine Untergrenze für variant-Dezimalzahlen liegt bei 0,0. mwr hat 6 von 11, und seine niedrigste Untergrenze liegt bei 0,306. In beiden Sprachen sind viele Formen als SILVER markiert, was bedeutet, dass noch keine gespeicherte Quelle die Form belegt. Der geplante nächste Schritt ist, die SILVER-Liste der Reihe nach an die Sprachleitungen zu schicken, damit jede Antwort zu einem belegten Lexikoneintrag wird.
- **Bengalisch und Hindi** haben niedrige Gruppen in der Stufe ohne Quelle. Bengalisch hat drei, bei 0,285, 0,808 und 0,925; die niedrigste ist die read-Kardinalgruppe. Hindi hat eine, bei 0,911.

## Was Sie heute ausführen können

Die folgenden Beispiele laufen mit der Alpha-Version 0.59.1a1.

```python
from numtag import spell, tag_numbers

tag_numbers("tres mil quinientos", "es-CO")[0].value        # 3500
tag_numbers("quatre-vingt-treize", "fr-FR")[0].value       # 93
tag_numbers("साढ़े तीन हजार", "hi-IN")[0].value             # 3500
tag_numbers("wis tesɛin d tlata", "kab")[0].kind           # ordinal, value 93
tag_numbers("duas dúzias e meia", "pt-PT")[0].value        # 30
spell("1500", "es-CO")[0].text                              # 'mil quinientos'
spell("1.5", "nl")                                          # 'één komma vijf', 'een komma vijf'
```

`spell` gibt alle akzeptierten Schreibweisen in der Rangfolge zurück. Für 3500 im Hindi liefert es drei Formen, und die erste ist die Standardform „तीन हज़ार पाँच सौ“.

## Wofür es gedacht ist

Ein TTS-Frontend braucht den Writer, um Zahlen in Worten zu sprechen, und den Reader, um Text wieder in Werte zu verwandeln. Wenn eine Sprache keine Parität hat, spricht die Stimme Ziffern einzeln oder überspringt sie. Jede Gruppe mit einer Untergrenze unter 0,95 ist eine konkrete Liste von Sätzen, bei denen ein Nutzer noch ein falsches oder seltsames Ergebnis hören kann. Weil die Untergrenzen nur steigen können, bleibt jede Korrektur, die eine Sprachleitung liefert, behoben.

## Quellen

- numtag `dev` bei Commit `e909aa8`: `docs/languages/index.md` (Abdeckung und Gold-Tabelle), `benchmarks/results.json` (richtige Zeilen), `tests/hf_benchmark_floor.json` (Untergrenzen, Dataset-Revision `48cf2fff`).
- Installierte Alpha: numtag 0.59.1a1 aus dem Paketindex.
