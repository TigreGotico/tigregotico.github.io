---
title: "chronologia: Von „nächsten Freitag um 3“ bis vor 66 Millionen Jahren"
description: "Ein Sprachassistent muss aus „daqui a duas semanas“ oder „von Juni bis August“ eine Zeitspanne im Kalender machen. chronologia erledigt das mit einer Engine, Sprachdaten, 18 Kalendern und Daten ohne Jahresgrenze. Warum, wie und was man damit bauen kann."
date: 2026-11-19
lang: de
updated: 2026-12-02
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "chronologia"
  - "NLP"
  - "dates"
  - "calendars"
  - "OVOS"
draft: false
---

Sagen Sie einem Sprachassistenten diese vier Dinge:

- „The meeting is on the second of May.“ („Das Treffen ist am zweiten Mai.“)
- „Daqui a duas semanas.“ („In zwei Wochen.“)
- „Tenho uma reunião às três e meia.“ („Ich habe um halb vier ein Treffen.“)
- „Von Juni bis August.“

Jeder Satz nennt eine Zeit im Kalender. Ein Sprachassistent muss sie finden, bevor er
eine Erinnerung setzen, „Welcher Tag ist das?“ beantworten oder das Wetter für diesen
Tag abrufen kann. Mit „jetzt“ am 27. November 2026, 10:00:

| Satz | Bedeutung |
| :--- | :--- |
| the meeting is on the second of may | 2. Mai 2027 |
| daqui a duas semanas | 11. Dezember 2026, 10:00 |
| tenho uma reunião às três e meia | heute, 15:30 |
| von Juni bis August | 1. Juni bis 1. September 2027 |

Das sind keine seltenen Formen. Sie sind das, was Menschen jeden Tag sagen, in jeder Sprache.

## Eine Engine für jede Sprache

Üblicherweise liest man Daten mit einer handgeschriebenen Regelschleife pro Sprache.
Das funktioniert für eine Sprache. Bei vielen Sprachen wird dieselbe Regel in jeder
Schleife neu geschrieben, und jede Kopie hat ihre eigenen Fehler: Eine Korrektur im
Portugiesischen nützt dem Deutschen nichts.

[**chronologia**](https://github.com/TigreGotico/chronologia) hat eine Engine, die
Daten für jede Sprache liest. Eine Korrektur in der Engine korrigiert alle Sprachen.
Die Zahlen innerhalb eines Datums, etwa „duas“ in „daqui a duas semanas“, kommen von
[numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text), dem Zahlenleser aus dem vorigen Beitrag.

```bash
uv pip install --prerelease=allow chronologia
```

```python
import datetime as dt
from chronologia import extract_timespan

anchor = dt.datetime(2026, 11, 27, 10, 0)
r = extract_timespan("tenho uma reunião às três e meia", "pt-PT", anchor)
# start 2026-11-27 15:30, end 15:31, remainder 'tenho uma reunião'
```

Alle Ausgaben in diesem Beitrag stammen von chronologia 0.48.2a2 mit diesem Ankerzeitpunkt.

## Ein Ausdruck benennt eine Zeitspanne

Ein einfacher Leser gibt einen einzelnen Zeitpunkt zurück. Aber „Juni“ ist kein
Zeitpunkt, sondern ein Monat. „15 Uhr“ ist eine Minute. „Die 1990er“ sind zehn Jahre.
Gibt ein Leser für „Juni“ einen Zeitpunkt zurück, kann der Aufrufer nicht erkennen, ob
die erste Sekunde des Juni oder der ganze Monat gemeint ist.

chronologia gibt eine **halboffene Zeitspanne** `[start, end)` zurück. Die Breite der
Spanne ist die Unschärfe. „Às três e meia“ ist eine Minute breit. „Von Juni bis
August“ beginnt am 1. Juni und endet am 1. September, enthält also den ganzen August.
Die Spanne kennt ihre eigene Auflösung aus ihrer Breite, sodass kein getrenntes Label
dem Wert widersprechen kann.

Der Text, der kein Datum ist, kommt als **Rest** zurück. „The meeting is on the second
of may“ ergibt die Spanne und den Rest „the meeting is“. Ein Skill kann den Rest als
Titel der Erinnerung verwenden.

## Daten ohne Jahresgrenze

Pythons `datetime` endet bei Jahr 1 und Jahr 9999. Das genügt für eine Kalender-App,
aber nicht für „den Jura“ oder „vor 66 Millionen Jahren“. chronologia hat einen
eigenen Datumstyp, `AstroDate`. Er verhält sich wie ein `datetime`, hat aber keine
Jahresgrenze. Er verwendet die astronomische Jahreszählung, in der 1 v. Chr. das Jahr 0 ist.

```python
extract_timespan("66 million years ago", "en", anchor)
# start year -65998050, end year -64998050: a span one million years wide
```

Die Spanne ist eine Million Jahre breit. Ist eine Spanne zu breit für `timedelta`
(etwa 2,74 Millionen Jahre), gibt chronologia stattdessen eine `WideDuration` zurück.

## 18 Kalender

Jeder Kalender in chronologia wird über die Julianische Tagesnummer umgerechnet, eine
Tageszählung, die alle Kalender teilen. Es gibt 18 Kalender, darunter den
hebräischen, islamischen (bürgerlich und Umm al-Qura), chinesischen, koptischen,
äthiopischen, bahaʼi-, französischen Revolutions- und den Maya-Langen-Zählung-Kalender.

```python
from datetime import date
from chronologia import CALENDARS

CALENDARS["hebrew"].from_astro(date(2026, 11, 27))       # 5787-09-17
CALENDARS["umm_al_qura"].from_astro(date(2026, 11, 27))  # 1448-06-17

extract_timespan("the 15th of Ramadan 1446", "en", anchor)
# 2025-03-15
```

Jede Spanne trägt außerdem eine **Basis**: exakt, tabelliert, rekonstruiert oder
vorhergesagt. Ein islamischer Monat, der beginnt, wenn Menschen den Neumond sehen, hat
in der Zukunft kein exaktes Datum. chronologia gibt ihn als zweitägige Spanne mit der
Basis `predicted` zurück. Die Iden des März, 44 v. Chr., im proleptischen
julianischen Kalender, sind der 13. März im gregorianischen Kalender.

## Grammatik, nicht nur Wörter

Im Hindi bedeutet कल sowohl „gestern“ als auch „morgen“. Eine Wortliste kann nicht
entscheiden, welches gemeint ist. Das Verb entscheidet:

```python
extract_timespan("कल की दावत कैसी थी", "hi", anchor)       # 2026-11-26
extract_timespan("कल की दावत में आना ज़रूर", "hi", anchor)  # 2026-11-28
```

Im ersten Satz ist das Verb थी eine Vergangenheitsform von होना („sein“), also ist कल
gestern. Im zweiten ist आना ein Imperativ, also ist कल morgen. Gibt es kein Verb oder
Verben in beiden Zeiten, rät chronologia nicht und gibt kein Datum zurück, denn ein
Muttersprachler des Hindi sagte, das bloße Wort hänge vom Kontext ab. Die Listen der
Vergangenheits- und Zukunftsverben sind Datendateien, kein Code.

## Sprache ist Daten

Die meisten Sprachen in chronologia bestehen aus einer JSON-Datei, Wortlisten und
einem Gold-Testsatz. Einige, etwa Hindi, haben zusätzlich einen kleinen Python-Hook in
der Engine für Regeln, die das Datenformat nicht ausdrückt. Das Repo hat 62
Locale-Ordner, und in ihnen steht kein Python. Zahlen innerhalb von Daten („duas
semanas“, „vinte e sete“) kommen von [numtag](https://github.com/TigreGotico/numtag),
das Zahlen in vielen Sprachen liest.

Die schwierigen Fälle sind als Entscheidungen festgeschrieben. Zum Beispiel ist „in
zwei Stunden“, um 13:04 gesagt, 15:04, und es auf 15:00 zu runden ist ein Fehler.
„Nächste“ bedeutet das erste Vorkommen streng nach jetzt. Ein Monat ohne Tag („im
März“) ist der laufende Monat, wenn „jetzt“ darin liegt, der des nächsten Jahres,
wenn er vorbei ist, und sonst der des laufenden Jahres.

## Daten sprechen

Neben dem Leser gibt es einen Schreiber. Für Portugiesisch schreibt `chronologia.spoken`
ein Datum oder eine Uhrzeit in Worten aus, nach europäischer oder brasilianischer Norm:

```python
from chronologia.spoken import spoken_date
spoken_date("pt-BR", day=27, month=11, year=2026, weekday=4)
# 'sexta-feira vinte e sete de novembro de dois mil e vinte e seis'
```

[text2spoken](https://github.com/TigreGotico/text2spoken) verwendet diesen Schreiber,
wenn eine Stimme ein portugiesisches Datum vorliest.

## Im Vergleich mit anderen Datumsbibliotheken

Wir haben chronologia 0.55.8a1 mit drei Python-Paketen verglichen, die Daten lesen:
[dateparser](https://pypi.org/project/dateparser/) 1.5.1,
[parsedatetime](https://pypi.org/project/parsedatetime/) 2.6 und
[dateutil](https://pypi.org/project/python-dateutil/) 4.0.0. Der Testsatz hat 15.145
Sätze in 12 Sprachen. Sie decken Wochentage, Tageszeiten, Uhrzeiten, Feiertage,
zweiteilige Daten, gebeugte Formen und häufige Wörter ab, die nur wie Daten aussehen.
Ein Modell schrieb jeden Satz, ein zweites Modell prüfte ihn. Python berechnete jedes
korrekte Datum von einem festen Anker aus. Ein Sprachmodell schrieb die Sätze, und
chronologia ist darauf abgestimmt, das ist also ein Regressionssatz und keine
zurückgehaltenen Daten. Der Satz bevorzugt chronologia.

Die Pakete erledigen nicht dieselbe Aufgabe:

| Paket | Eingabe | Ausgabe | Positionen |
| :--- | :--- | :--- | :--- |
| chronologia `extract_timespans` | ein Satz | jedes Datum, als Zeitspanne | ja |
| dateparser `search_dates` | ein Satz | jeder Treffer, als Zeitpunkt | nur Text |
| parsedatetime `nlp` | ein Satz | jeder Treffer, als Zeitpunkt | ja |
| dateutil `parse(fuzzy=True)` | ein Satz | ein Zeitpunkt | nein |

dateutil liest nur englische Monats- und Wochentagsnamen, deshalb lief es im Test
nicht mit. Der Test gibt jedem Paket den ganzen Satz und prüft sein erstes Datum:

<picture>
  <source srcset="/blog/chronologia/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-sentence-light.svg" alt="Balkendiagramm des Anteils der Sätze, bei denen das Datum richtig gelesen wurde. chronologia: pt-PT 0,98, pt-BR 0,97, es-CO 0,88, fr 0,99, it 0,92, de 0,92, nl 0,97, da 0,86, hi 0,80, bn 0,80, kab 0,60, mwr 0,49. dateparser: 0,18 bis 0,36, kein kab oder mwr. parsedatetime: 0,11 bis 0,45 in pt-PT, pt-BR, es-CO, fr, de und nl." width="900" loading="lazy">
</picture>

In den acht europäischen Sprachen liest chronologia 86 bis 99 % der Daten, dateparser
24 bis 36 % und parsedatetime 11 bis 45 %. In Hindi und Bengalisch liest chronologia
80 % und dateparser 25 % und 18 %. Für Kabylisch und Marwari ist chronologia das
einzige Paket. Es liest 60 % der kabylischen und 49 % der Marwari-Sätze.

Die andere Seite zählt ebenfalls: Ein Datumsleser darf keine Daten finden, wo keine
sind. „Verão“ ist „Sommer“, aber in „eles verão o filme“ ist es ein Verb: „sie werden
den Film sehen“. Eine bloße Zahl ist meistens kein Tag.

<picture>
  <source srcset="/blog/chronologia/thirdparty-false-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-false-light.svg" alt="Balkendiagramm des Anteils der Sätze ohne Datum, bei denen ein Paket ein Datum liefert, niedriger ist besser. chronologia: pt-PT 0,05, pt-BR 0,03, es-CO 0,30, fr 0,28, it 0,03, de 0,02, nl 0,06, da 0,15, hi 0,05, bn 0,01, kab 0,03, mwr 0,02. dateparser: pt-PT 0,14, pt-BR 0,08, es-CO 0,56, fr 0,60, it 0,00, de 0,69, nl 0,16, da 0,47, hi 0,39, bn 0,24. parsedatetime: pt-PT 0,08, pt-BR 0,03, es-CO 0,26, fr 0,29, de 0,42, nl 0,28." width="900" loading="lazy">
</picture>

Hier liefert chronologia in den meisten Sprachen die wenigsten falschen Daten, aber
nicht in allen. Im Italienischen sind es 3 % gegenüber 0 % bei dateparser. Im
Spanischen sind es 30 % gegenüber 26 % bei parsedatetime. Spanisch (30 %) und
Französisch (28 %) sind außerdem seine höchsten Raten. Die meisten dieser Sätze sind
Fallen, die wir absichtlich geschrieben haben, aber jeder davon ist ein echter Fehler.

chronologia ist auch das langsamste Paket: etwa 12 ms pro Satz auf einem Laptop-Kern,
gegenüber 1,6 ms bei dateparser und 0,2 ms bei parsedatetime. Es liest jedes Datum in
einem Satz als Spanne, mit seiner Grammatik. Für einen Sprachbefehl sind 12 ms wenig.
Für Millionen Logzeilen mit festen Datumsformaten ist ein einfacherer Parser schneller.

### Im Vergleich mit der Standardbibliothek

Pythons `datetime` endet bei Jahr 1 und Jahr 9999:

| Eingabe | `datetime` | chronologia |
| :--- | :--- | :--- |
| the year 10000 | `date(10000, 1, 1)`: ValueError | +010000-01-01 |
| the year 0 | `date(0, 1, 1)`: ValueError | 0000-01-01 |
| "44 a.C." (44 v. Chr.) | kein Jahr vor 1 | Jahr -43, in astronomischer Zählung |
| "27 de junho de 2017" | `strptime(..., "%d de %B de %Y")`: ValueError in der Standard-Locale | 27. Juni 2017 |
| "amanhã às cinco da tarde" | `fromisoformat`: ValueError | 2017-06-28 17:00 |

## Wie sicher ist es?

Jede Lesart trägt eine `confidence`. Ein Sprachassistent nutzt sie, um zu entscheiden,
ob er ein Datum umsetzt oder zuerst nachfragt: „Morgen um 15:00, ist das richtig?“.
Der Wert ist ein Rang, keine Wahrscheinlichkeit, und chronologia exportiert zwei
Schwellen, `medium` und `high`:

```python
from datetime import datetime
from chronologia.extract import extract_candidates
from chronologia.extract.confidence import SETTINGS

print(SETTINGS)
# {'low': 0.0, 'medium': 0.4846, 'high': 0.7572}

now = datetime(2026, 12, 1, 10, 0)
for text, lang in [("le 14 juillet", "fr"), ("in two weeks", "en"), ("next summer", "en")]:
    best = extract_candidates(text, lang, now)[0]
    print(text, best.construction, round(best.confidence, 3))
# le 14 juillet holiday_ref 0.845
# in two weeks relative_offset 0.776
# next summer season_ref 0.048
```

Eine einfache Strategie: bei `high` handeln, zwischen `medium` und `high` bestätigen
lassen und unter `medium` erneut nachfragen. Jahreszeiten-Lesarten waren im Benchmark
nie richtig, weil der Beginn einer Jahreszeit von der Konvention abhängt, daher
bekommt „next summer“ einen niedrigen Wert.

Der Wert einer Lesart geht von einem Prior für ihre Konstruktion aus: ein Kalenderdatum,
eine Uhrzeit, eine Jahreszeit und so weiter. Diese Priors stammen aus der gemessenen
Genauigkeit jeder Konstruktion auf einem Fünftel der Benchmark-Zeilen. Das Ergebnis
haben wir auf den anderen vier Fünfteln gemessen (16.198 Zeilen), wo nichts angepasst
wurde. Zuvor, mit von Hand gesetzten Priors, ordnete der Wert richtige Lesarten nicht
besser als der Zufall über falschen ein: AUROC 0,508. Jetzt liegt der AUROC bei 0,789.
Er steigt in allen 12 gemessenen Sprachen, und der Anstieg ist in 11 davon signifikant.
Im Bengalischen ordnete der Wert schon vorher gut, und der Anstieg von 0,06 ist nicht
signifikant.

<picture>
  <source srcset="/blog/chronologia-confidence/risk-coverage-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia-confidence/risk-coverage-light.svg" alt="Risiko gegen Abdeckung für alle 11.312 Test-Lesarten. Vor der Korrektur schwankt das Risiko zwischen 0,07 und 0,24 und sinkt nicht, wenn die Abdeckung sinkt. Danach liegt es bei 0,04 bei 20 % Abdeckung, 0,05 bei 50 % und 0,08 bei 80 %, und beide Kurven treffen sich bei voller Abdeckung bei 0,15." width="900" loading="lazy">
</picture>

Die Kurve sortiert die Lesarten nach Konfidenz, behält den obersten Anteil und zählt
darin die falschen. In der Hälfte mit den höchsten Werten sind 5,2 % falsch, zuvor
waren es 16,5 %. Bei `high` sind 96,2 % der behaltenen Lesarten richtig, und `high`
behält eine Lesart von fünf statt eine von zwölf. Hindi (87,6 %) und Kabylisch
(88,3 %) liegen bei `high` weiter unter dem Ziel von 90 %. Lesarten von „bis
Weihnachten“ sind bei hohem Wert weiterhin falsch: Der Fehler liegt in der Lesart,
nicht im Wert. Der Benchmark ist ein Regressionssatz überwiegend modellgeschriebener
Sätze, echter Text kann also andere Zahlen ergeben.

## Was man damit bauen kann

- **Skills für Sprachassistenten.** Die Skills für Datum und Uhrzeit, Alarme und
  Wetter von OpenVoiceOS verwenden chronologia, um Daten und Uhrzeiten in Anfragen zu
  lesen.
- **Kalenderwerkzeuge.** Ein Datum in den hebräischen oder islamischen Kalender
  umrechnen, das gregorianische Datum eines Festes finden oder ein Datum in zwei
  Kalendern nebeneinander anzeigen.
- **Geschichte und Wissenschaft.** „Den Jura“, „44 v. Chr.“ oder „vor 66 Millionen
  Jahren“ in Text lesen und eine Spanne erhalten, die sich sortieren und mit modernen
  Daten vergleichen lässt.
- **Gesprochene Ausgabe.** Einer portugiesischen Stimme für jedes Datum einen
  korrekten Satz geben.

## Wo es scheitert

Der größte offene Fehler ist ein falsches Datum in Text, der kein Datum enthält. Ein
häufiges Wort kann auch ein Zeitwort sein. „I had a bad fall“ ergibt September bis
Dezember, weil „fall“ auch Herbst heißt. „May I come in“ ergibt Mai.

## Ausprobieren

Der [chronologia Space](https://huggingface.co/spaces/TigreGotico/chronologia) führt das
Paket mit Pyodide in Ihrem Browser aus. Es geht kein Text an einen Server.
