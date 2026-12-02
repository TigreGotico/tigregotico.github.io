---
title: "numtag: Warum „Duas Dúzias“ 24 ist und nicht 2"
description: "Zahlen stehen in Texten als Ziffern, Wörter, Ordinalzahlen, Brüche und Mischformen wie „2 milhões e meio“. numtag findet jede davon, liefert ihren exakten Wert als String, ihre Art und ihre Position und schreibt Werte wieder in Worten aus. Warum es numtag gibt, wie es funktioniert und was man damit tun kann."
date: 2026-11-16
lang: de
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "numtag"
  - "NLP"
  - "numbers"
  - "OVOS"
  - "TTS"
draft: false
---

Eine Zahl in einem Text besteht selten nur aus Ziffern:

| Text | Wert |
| :--- | :--- |
| o vigésimo terceiro lugar („der dreiundzwanzigste Platz“) | 23. |
| tenho duas dúzias de ovos („ich habe zwei Dutzend Eier“) | 24 |
| dreihundertzweiundvierzig Bücher | 342 |
| un milione e duecentomila | 1.200.000 |
| 2 milhões e meio | 2.500.000 |

Ein Sprachassistent muss solche Zahlen in Befehlen lesen. Eine Sprachsynthese muss
sie wieder aussprechen. Ein Skript zur Datenextraktion muss sie in Dokumenten
finden. Jede dieser Aufgaben braucht den exakten Wert, und die meisten brauchen
außerdem die Position der Zahl im Text.

## Eine Billion ist nicht immer eine Billion

Eine Nachricht aus Lissabon spricht von „um bilião de euros“. Eine Nachricht aus
São Paulo spricht von „um bilhão de reais“. Die beiden Wörter sehen wie dasselbe
Wort aus, und beide sehen aus wie das englische „billion“. Es sind aber nicht
dieselben Zahlen:

| Text | Sprache | Wert |
| :--- | :--- | ---: |
| one billion dollars | en | 1.000.000.000 |
| um bilhão de reais | pt-BR | 1.000.000.000 |
| um bilião de euros | pt-PT | 1.000.000.000.000 |
| un milliard d'euros | fr-FR | 1.000.000.000 |
| un billion | fr-FR | 1.000.000.000.000 |
| eine Billion | de-DE | 1.000.000.000.000 |

Englisch und brasilianisches Portugiesisch verwenden die **kurze Skala**: Jedes
neue Wort (billion, trillion) ist das Tausendfache des vorigen. Europäisches
Portugiesisch, Französisch und Deutsch verwenden die **lange Skala**: Jedes neue
Wort ist das *Millionenfache* des vorigen, und die Zwischenschritte haben eigene
Namen (milliard, Milliarde) oder eine Umschreibung („mil milhões“). Wer „bilião“
mit „billion“ übersetzt, macht einen Fehler um den Faktor 1.000.

numtag liest das Wort in der Skala des Sprach-Tags, den Sie angeben, und schreibt
Werte auf dieselbe Weise:

```python
from numtag import spell

for lang in ["en", "pt-BR", "pt-PT", "fr-FR", "de-DE", "es-ES", "it-IT"]:
    print(lang, spell("1" + "0" * 9, lang)[0].text, "|", spell("1" + "0" * 12, lang)[0].text)
```

```text
en one billion | one trillion
pt-BR um bilhão | um trilhão
pt-PT mil milhões | um bilião
fr-FR un milliard | un billion
de-DE eine Milliarde | eine Billion
es-ES mil millones | un billón
it-IT un miliardo | un bilione
```

Portugal und Brasilien zeigen das Problem innerhalb einer einzigen Sprache. Sie
zählen nicht nur große Zahlen unterschiedlich, sondern schreiben auch kleine
anders:

| Wert | pt-PT | pt-BR |
| ---: | :--- | :--- |
| 14 | catorze | quatorze |
| 16 | dezasseis | dezesseis |
| 19 | dezanove | dezenove |
| 10^9 | mil milhões | um bilhão |
| 10^12 | um bilião | um trilhão |
| 10^30 | um quintilião | um nonilhão |

Der Leser akzeptiert jede Schreibweise in beiden Varietäten: „dezesseis“ in einem
europäischen Text ist weiterhin 16. Der Schreiber gibt die Form der Varietät aus,
die Sie anfordern. Eine brasilianische Stimme sagt „dezesseis“, eine europäische
Stimme sagt „dezasseis“.

Der Unterschied wächst mit der Größe der Zahl. 10^30 ist im Englischen „one
nonillion“ und im europäischen Portugiesisch „um quintilião“. Da numtag Werte als
Ziffernstrings speichert, gibt es keine Obergrenze: 10^39 heißt auf Russisch
„дуодециллион“.

## Warum wir unsere eigene Bibliothek geschrieben haben

Der übliche Entwurf hat pro Sprache ein eigenes Modul mit eigenem Leser und
Schreiber und gibt einen `int` oder einen `float` zurück. Dieser Entwurf hat drei
Grenzen:

- **Jede Sprache hatte eigene Fehler.** Dieselbe Idee wurde in jeder Sprache neu
  geschrieben, sodass eine Korrektur im Portugiesischen dem Italienischen nichts
  nützte.
- **Ein Wert pro Text.** Es gab eine Zahl für den ganzen Text zurück, ohne
  Position. „Stell einen Timer auf 5 Minuten und ruf um 6 Mama an“ enthält zwei
  Zahlen.
- **Binäre Floats.** Ein Float kann 0,1 nicht exakt darstellen, daher ist
  0,1 + 0,2 gleich 0,30000000000000004, und ein Schreiber liest diesen Fehler
  laut vor. Ein Float behält außerdem nur etwa 16 signifikante Stellen.

[**numtag**](https://github.com/TigreGotico/numtag) geht von einem anderen Entwurf
aus.

```bash
uv pip install --prerelease=allow numtag
```

## Jede Zahl, mit ihrer Stelle im Text

```python
from numtag import tag_numbers

text = "Chegou em vigésimo terceiro lugar, com 2 milhões e meio de votos e um quarto dos lugares."
for m in tag_numbers(text, "pt-PT"):
    print(m.text, m.char_span, m.value, m.kind)
```

```text
vigésimo terceiro  (10, 27)  '23'       ORDINAL
2 milhões e meio   (39, 55)  '2500000'  CARDINAL
um quarto          (67, 76)  '0.25'     FRACTION
```

Jeder Treffer hat seinen Text, seine Zeichenspanne, seinen Wert, seine Art
(Kardinalzahl, Ordinalzahl oder Bruch), seine Form (Ziffern oder Wörter) und eine
Konfidenz. „2 milhões e meio“ mischt Ziffern und Wörter und ist trotzdem eine
einzige Zahl. Alle Ausgaben stammen von numtag 0.50.0a1.

Die Spanne ist wichtig. [chronologia](https://github.com/TigreGotico/chronologia),
der Datumsleser, nutzt sie, um die Zahlen in „daqui a duas semanas“ oder „vinte e
sete de novembro“ zu finden. [text2spoken](https://github.com/TigreGotico/text2spoken)
ruft `spell` auf, um jede Zahl in Worten zu sagen.

## Werte sind Strings

numtag gibt jeden Wert als Ziffernstring zurück: `"1200000"`, `"0.25"`, `"3/4"`.
Es wandelt nie in einen Float um, sodass keine binäre Rundung entsteht. Ein String
hat außerdem keine Obergrenze.

```python
from numtag import spell

spell("0.3", "en")[0].text            # 'zero point three'
spell("1" + "0" * 30, "pt-PT")[0].text  # 'um quintilião'
spell("1" + "0" * 39, "ru")[0].text     # 'дуодециллион'
```

Braucht der Aufrufer eine Zahl, wandelt er den String selbst um: `int(m.value)`
oder `Decimal(m.value)`. Diese Entscheidung liegt beim Aufrufer, nicht beim
Parser.

## Mehrdeutigkeit ist real

Zahlen verstecken sich in gewöhnlichen Wörtern. Im Portugiesischen heißt „segundo“
„zweiter“, aber auch „laut“:

```python
tag_numbers("segundo o jornal choveu", "pt-PT")
# []    "according to the newspaper, it rained"
```

numtag liefert hier nichts, und das ist die richtige Antwort. Ein Zahlenleser, der
in jedem „segundo“ eine Zahl sieht, zerstört jeden Satz, der eine Quelle zitiert.

Einige Regeln sahen richtig aus und wurden verworfen, bevor sie übernommen wurden.
Eine Regel machte „só um“ („nur ein“) zu einer sicheren Zählung von 1. Dann wurde
„É só um exemplo“ („es ist nur ein Beispiel“) zu einer sicheren 1, also wurde die
Regel entfernt. Auch eine kabylische Regel für Brüche („N seg M“) las „eines von
dreien“ als Bruch und wurde ebenfalls entfernt. Für beide gibt es jetzt Tests, die
negativ bleiben müssen.

## Sprache sind Daten

In numtag ist jede Sprache ein JSON-Lexikon: ihre Zahlwörter, ihre Skalenwörter,
ihre Ordinalzahlen und ihre Brüche. Eine Engine liest alle, und ein Schreiber
spricht sie. Keine Sprache hat eigenen Python-Code.

Jede Form in einem Lexikon nennt eine Quelle: eine Grammatik, ein Wörterbuch oder
einen Muttersprachler. Eine Form, die nur einem Muster folgt und für die keine
Quelle sie belegt, ist als SILVER markiert. Der Leser akzeptiert jede Schreibweise,
die Menschen verwenden. Der Schreiber gibt zuerst die Standardschreibweise aus und
danach die Varianten. Kabylisch zeigt, warum beides wichtig ist. Ein Muttersprachler
schreibt 100 als „mya“. Das Wörterbuch von Dallet von 1982 schreibt „meyya“. numtag
liest beides, schreibt „mya“ und führt „meyya“ als Variante auf.

### Was wir nicht getan haben

- **Gegen num2words oder babel testen.** Eine andere Bibliothek kann auf dieselbe
  Weise falsch liegen. Die Tests vergleichen mit belegten Zeilen, nicht mit anderem
  Code.

## Im Vergleich zu anderen Zahlenbibliotheken

Wie schneidet numtag im Vergleich zu den Zahlenpaketen ab, die schon im Einsatz
sind? Wir haben es gegen [text2num](https://pypi.org/project/text2num/) 3.1.0 und
[number-parser](https://pypi.org/project/number-parser/) 0.3.2 getestet, mit 3.510
Sätzen in 12 Sprachen, etwa 300 pro Sprache. Ein Modell schrieb jeden Satz um eine
Zahl herum (Kardinalzahlen, Ordinalzahlen, Dezimalzahlen und Brüche), und ein
zweites Modell prüfte ihn. Es ist ein Regressionsdatensatz, keine zurückgehaltenen
Daten.

Die Pakete erfüllen verschiedene Aufgaben, daher haben wir Gleiches mit Gleichem
verglichen:

| Paket | Eingabe | Ausgabe | Positionen |
| :--- | :--- | :--- | :--- |
| numtag `tag_numbers` | ein Satz | jede Zahl, mit ihrer Art | ja |
| text2num `text2num` | nur die Zahlwörter | ein Wert | nein |
| text2num `alpha2digit` | ein Satz | der Satz, mit Ziffern | nein |
| number-parser `parse` | ein Satz | der Satz, mit Ziffern | nein |

Der Test gibt jedem Paket den ganzen Satz und prüft den Wert, den es findet:

<picture>
  <source srcset="/blog/numtag/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/numtag/thirdparty-sentence-light.svg" alt="Balkendiagramm des Anteils korrekt gelesener Sätze pro Sprache. numtag: pt-PT 0,97, pt-BR 0,98, es-CO 0,95, fr 0,94, it 0,93, de 0,98, nl 0,89, da 1,00, hi 0,86, kab 0,60, bn 0,47, mwr 0,73. text2num: 0,76 bis 0,85 in den acht europäischen Sprachen, keine Unterstützung für hi, kab, bn und mwr. number-parser: es-CO 0,34, hi 0,37." width="900" loading="lazy">
</picture>

numtag liest 93 bis 100 % der Sätze in sieben europäischen Sprachen und 89 % in
Niederländisch. text2num liest in denselben Sprachen 76 bis 85 %. number-parser
unterstützt zwei der zwölf Sprachen und liest davon etwa ein Drittel. Bei
Kabylisch, Bengalisch und Marwari ist numtag das einzige Paket, das sie überhaupt
liest. Die schwächsten Sprachen sind Bengalisch (0,47) und Kabylisch (0,60).

Nur numtag liefert die Position jeder Zahl. Die anderen Pakete schreiben den Satz
mit Ziffern um, sodass der Aufrufer die Zahl erneut suchen muss.

Der Skalentest zeigt den Unterschied am deutlichsten:

| Text | Korrekter Wert | numtag | text2num |
| :--- | ---: | :--- | :--- |
| um bilião (pt-PT) | 10^12 | 10^12 | 10^9, falsch |
| um bilhão (pt-BR) | 10^9 | 10^9 | 10^9 |
| un billion (fr) | 10^12 | 10^12 | Fehler |
| eine Milliarde (de) | 10^9 | 10^9 | Fehler |
| eine Billion (de) | 10^12 | 10^12 | Fehler |

numtag liest alle 27 Skalen- und Schreibweisenfälle korrekt und schreibt sie
korrekt. Beim Schreiben ist [num2words](https://pypi.org/project/num2words/) in allen
Fällen, die es unterstützt, ebenfalls korrekt.

Es gibt einen Preis. numtag braucht auf einem Laptop-Kern etwa 2,1 ms pro Satz,
text2num etwa 0,02 ms. numtag sucht jede Art von Zahl mit Position und Art und
liest Sprachen, die die anderen nicht unterstützen. Für einen Sprachbefehl oder ein
Dokument sind 2 ms wenig. Für einen Stapel von Millionen Sätzen nur auf Englisch
oder Französisch ist text2num schneller.

### Im Vergleich zur Standardbibliothek

Python liest Ziffernstrings mit `float` und `Decimal`. Ein Float ist binär und kann
die meisten Dezimalwerte daher nicht exakt darstellen:

| Eingabe | float | numtag-Wert |
| :--- | :--- | :--- |
| „zero vírgula um“, dann 0,2 addieren | `0.1 + 0.2` = 0,30000000000000004 | `"0.1"`, exakt |
| 2,675, auf 2 Stellen gerundet | `round(2.675, 2)` = 2,67 | `"2.675"`, exakt |
| eine Zahl mit 17 signifikanten Stellen | die 17. Stelle geht verloren | alle 17 Stellen bleiben erhalten |
| eine Nonillion (10^30) | `int(float(10**30))` = 1000000000000000019884624838656 | „1“ gefolgt von 30 Nullen |
| 10^309 | `float("1e309")` = inf | ein Ziffernstring, ohne Grenze |

`Decimal` ist ebenfalls exakt, liest aber nur Ziffern. „dois milhões e meio“ kann
es nicht lesen.

## Was Sie damit tun können

- **Befehle lesen.** Ein Sprachassistent liest „stell einen Timer auf zwanzig
  Minuten“ mit `tag_numbers` und erhält den Wert und seine Stelle im Befehl.
- **Zahlen sprechen.** Skills für Warnungen, Zählen und Diagnose rufen `spell`
  direkt auf. text2spoken verwendet `spell`, um Zahlen zu sprechen.
- **Daten lesen.** chronologia findet die Zahlen in Datumsangaben mit
  `tag_numbers`.
- **Daten extrahieren.** Ziehen Sie jede Menge aus einem Dokument, mit Position und
  exaktem Wert. Preise, Anzahlen und Prozentwerte behalten alle ihre Ziffern.
- **Transkripte bereinigen.** Machen Sie aus „twenty-one“ und „21“ denselben Wert,
  bevor Sie zwei Transkripte vergleichen.

## Wo es scheitert

Der Leser deckt mehr Sprachen ab als der Schreiber: `spell` schreibt 29 Lexika (24
Sprachen). Benannte Brüche im Hindi werden noch nicht gelesen. ढाई सौ („zweihundertfünfzig“,
wörtlich „zweieinhalb Hundert“) liefert nichts.

## Ausprobieren

Der [numtag Space](https://huggingface.co/spaces/TigreGotico/numtag) läuft in Ihrem
Browser. Er installiert die neueste Alpha von PyPI und bietet Beispielsätze für
etwa 50 Sprachen.
