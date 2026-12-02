---
title: "Von Unit-Tests zu Datensätzen"
description: "Unsere Sprachbibliotheken haben Testdateien mit Tausenden von Beispielsätzen angesammelt. Wir haben diese Zeilen in öffentliche Hugging-Face-Datensätze verlagert, die die Tests in einer festgelegten Revision lesen. Warum wir das getan haben, wie ein Test einen Datensatz nutzt, was die vier Datensätze enthalten und was sie nicht sind."
date: 2026-11-28
lang: de
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "datasets"
  - "testing"
  - "numtag"
  - "chronologia"
  - "orthography2ipa"
draft: false
---

Ein Test für eine Sprachbibliothek besteht aus einem Satz und der Antwort, die die Bibliothek geben muss. [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) muss „duas dúzias“ als 24 lesen. [chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) muss „next Tuesday“ als ein exaktes Datum lesen. orthography2ipa muss „O peixe está fresco“ in `u ˈpɐjʃɨ ʃˈta ˈfɾɛʃku` umwandeln.

Ein Test pro Satz funktioniert bei einigen Dutzend Sätzen. Unsere Bibliotheken haben aber Zehntausende Sätze in vielen Sprachen. Bei dieser Größe machen Testdateien Probleme:

- Die Zeilen liegen in einem Code-Repository, daher findet und nutzt sie niemand außerhalb des Projekts.
- Jedes Repository führt seine eigene Kopie gemeinsamer Zeilen, und die Kopien laufen auseinander.
- Ein Bestanden oder Durchgefallen pro Satz zeigt die allgemeine Wirkung einer Änderung nicht. Eine einzige Regelkorrektur kann 40 Sätze reparieren und 3 kaputt machen, und eine Liste von 43 Testergebnissen verbirgt diese Bilanz.

Deshalb haben wir die Zeilen aus den Testdateien in öffentliche Datensätze verlagert.

## Wie ein Test einen Datensatz liest

Jeder Satz ist ein Datensatz auf Hugging Face, mit einer Datei pro Sprache. Ein Test liest nicht die neueste Version des Datensatzes. Er liest einen exakten Commit, angegeben durch den vollständigen Hash. Die numtag-Testsuite hält den Hash in einer kleinen JSON-Datei:

```json
{
  "repo": "TigreGotico/numtag-benchmark",
  "revision": "b8295e58588483d87fe54d588fc003d8c80cd429",
  "floors": {
    "read da cardinal gold": 1.0,
    "read bn cardinal gold": 0.968
  }
}
```

Der Test lädt diese Revision einmal herunter und legt sie in einem Cache ab. Dann bewertet er die Bibliothek für jede Gruppe von Zeilen. Beim Lesen ist eine Gruppe eine Sprache, eine Zahlenart und eine Quellenstufe. Beim Ausschreiben von Zahlen in Worten ist eine Gruppe eine Sprache, eine Zahlenart und die kanonische Form oder die Variante. Jede Gruppe hat eine Untergrenze, und ein Wert darunter lässt den Test fehlschlagen.

Der festgelegte Hash macht den Test wiederholbar. Eine Änderung am Datensatz kann keinen Test fehlschlagen lassen, ohne dass sich das Repository ändert. Um eine neue Version des Datensatzes zu verwenden, ändert ein Entwickler den Hash, misst die Untergrenzen neu und liest die Differenz. Diese Differenz ist der Kern der Methode. Sie zeigt gruppenweise, was die neuen Zeilen über die Bibliothek lehren.

## Was die vier Datensätze enthalten

| Datensatz | Zeilen | Sprach-Tags | Was eine Zeile ist |
| :--- | ---: | ---: | :--- |
| [numtag-benchmark](https://huggingface.co/datasets/TigreGotico/numtag-benchmark) | 3.510 in Revision `b8295e5` | 12 | ein Satz mit einer ausgeschriebenen Zahl, ihr Wert, ihre Art und ihre Position |
| [chronologia-benchmark](https://huggingface.co/datasets/TigreGotico/chronologia-benchmark) | etwa 96.000 | 55 | ein Satz, ein Referenzzeitpunkt und das ergebende Datum oder kein Datum |
| [o2i-words-benchmark](https://huggingface.co/datasets/TigreGotico/o2i-words-benchmark) | 10.134.169 | 380 | ein Wort und seine Aussprache in IPA |
| [o2i-sentences-benchmark](https://huggingface.co/datasets/TigreGotico/o2i-sentences-benchmark) | 5.060 | 176 | ein Satz und seine Aussprache, mit den Regeln, die über Wortgrenzen hinweg wirken |

Die Zeilen stammen aus unterschiedlichen Quellen:

- **numtag und chronologia.** Ein Sprachmodell hat die Sätze geschrieben, abgesehen von 1.049 chronologia-Zeilen, die aus den Korpus-Tests der Bibliothek stammen. Die Antworten stammen weder von einem Modell noch von einem Parser. Bei Datumsangaben ist die Antwort Kalenderarithmetik ausgehend von einem festen Referenzzeitpunkt. Bei numtag hat ein zweiter Durchlauf des Modells jeden Satz geprüft. Einige Zeilen stimmen außerdem mit dem Wortlaut einer zitierten Quelle überein, etwa den CLDR-Zahlenregeln, und diese Zeilen sind mit `gold` markiert.
- **orthography2ipa.** Jede Zeile stammt aus einer benannten Quelle, und die Spalte `tier` gibt die Klasse dieser Quelle an. Die Klassen reichen von Aussprachen, die Phonologen und Dialektologen veröffentlicht haben, über Lexika und Wiktionary bis zu Zeilen, die ein Modell korrigiert hat, und zu maschineller Ausgabe. Der Satzdatensatz hat 874 Expertenzeilen und 4.186 Zeilen, die ein Modell korrigiert hat.

## Was sie nicht sind

Diese vier Datensätze sind **Regressionsdatensätze**. Sie sind keine Genauigkeits-Benchmarks.

Unsere Bibliotheken sind auf diese Zeilen abgestimmt. Eine Regel wird geschrieben, weil eine Zeile fehlschlug, und danach besteht die Zeile. Ein Wert auf einem Datensatz, der die Bibliothek geformt hat, sagt aus, wie gut die Bibliothek zum Datensatz passt. Er sagt nicht aus, wie gut die Bibliothek Text liest, den sie nie gesehen hat. Von Modellen geschriebene Sätze sind außerdem sauberer und regelmäßiger als echter Text.

Deshalb beginnt jede Datensatzkarte mit dieser Warnung, und wir verwenden die Datensätze nur für eine Aufgabe: zu sehen, was eine Änderung zwischen zwei Versionen bewirkt. Für Aussagen über die Genauigkeit nutzen wir Daten, die die Bibliotheken nie gesehen haben, etwa die NeMo-Testfälle zur Textnormalisierung oder den Übersetzungsdatensatz NTREX.

Die o2i-Datensätze enthalten ein weiteres Werkzeug für den ehrlichen Gebrauch. Die Spalte `tuned_on` markiert Zeilen, auf die die Regeln abgestimmt wurden, und die Spalte `split` ordnet diese Zeilen `dev` zu. Kalibrieren Sie einen Schwellenwert auf `dev`, messen Sie auf `test` und geben Sie für jede Stufe einen eigenen Wert an.

## Was Sie damit tun können

Laden Sie eine Sprache mit der Bibliothek `datasets`:

```python
from datasets import load_dataset

rows = load_dataset("TigreGotico/o2i-sentences-benchmark", "pt-PT-x-porto", split="test")
print(rows[1]["text"], rows[1]["ipa"])
```

```
Viva a vida vivida ˈbibɐ ɐ ˈbidɐ biˈbidɐ
```

Die Porto-Zeilen zeigen den Zusammenfall von /v/ und /b/ im Norden Portugals, eine von 38 portugiesischen Lekten im Satzdatensatz.

Einige Anwendungen:

- **Testen Sie Ihre eigene Bibliothek.** Legen Sie eine Revision fest, bewerten Sie Ihren Parser oder Phonemizer pro Gruppe und sehen Sie die Wirkung jeder Änderung.
- **Vergleichen Sie Dialekte.** Die o2i-Datensätze enthalten eigene Konfigurationen für regionale Lekte, etwa 55 Lekte des Spanischen in Amerika und Spanien.
- **Finden Sie unsere Fehler.** Eine Zeile, bei der die Bibliothek scheitert, zeigt einen Fehler in der Bibliothek. Eine Zeile, die selbst falsch ist, zeigt einen Fehler in den Daten. Beides sind nützliche Meldungen.

numtag-benchmark und chronologia-benchmark stehen unter Apache-2.0. Die o2i-Datensätze geben die Lizenz pro Zeile in der Spalte `licence` an. Einige Zeilen des Wortdatensatzes tragen eine nicht-kommerzielle Lizenz: Filtern Sie nach dieser Spalte, wenn Sie kommerzielle Nutzungsrechte brauchen.

Probieren Sie es im Browser aus: [numtag](https://huggingface.co/spaces/TigreGotico/numtag), [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia), [orthography2ipa](https://huggingface.co/spaces/TigreGotico/orthography2ipa).
