---
title: "text2spoken: Warum eine Stimme „Pound Three Point Five Zero“ sagt"
description: "Eine Text-to-Speech-Stimme liest Zeichen, deshalb klingen „£3.50“ und „12/03/2024“ wie Unsinn. text2spoken findet Zahlen, Datumsangaben, Geldbeträge, Einheiten und Abkürzungen und schreibt sie so aus, wie ein Sprecher sie sagt, mit dem richtigen Genus und Kasus. Warum es das Projekt gibt, wie es funktioniert und wo du es einsetzen kannst."
date: 2026-11-22
lang: de
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "text2spoken"
  - "TTS"
  - "text normalisation"
  - "phoonnx"
  - "OVOS"
draft: false
---

Gib einer Text-to-Speech-Stimme diesen Satz:

> Dr Smith paid £3.50 on 21 May.

Ein Mensch liest: „Doctor Smith paid three pounds and fifty pence on the twenty-first of
May“. Die Stimme sagt etwas anderes. Bevor eine neuronale Stimme einen Laut erzeugt,
wandelt ein **Phonemizer** den Text in Phoneme um. Ein Phonemizer wie espeak-ng liest die
Zeichen, die er bekommt, in der Reihenfolge, in der er sie bekommt. So behandelt
espeak-ng den Rohtext, hier zurück ins Englische übertragen:

> doctor Smith paid **pound three point five zero** on **twenty one** May

Das Währungssymbol kommt zuerst, weil es auf der Seite zuerst steht. „3.50“ wird zu einer
Dezimalzahl. „21 May“ verliert seine Ordinalzahl. Bei Datumsangaben ist es noch schlimmer:

| Geschrieben | Was die Stimme ohne Hilfe sagt |
| :--- | :--- |
| `12/03/2024` | „twelve slash zero three slash two thousand and twenty four“ |
| `1/2 kg` | „one slash two K G“ |
| `3,50 € 12/03/2024` (Portugiesisch) | „três vírgula cinquenta euro doze zero três dois mil e vinte e quatro“ |

Das Stimmmodell kann perfekt sein und trotzdem die falschen Wörter sprechen. Der Fehler
steckt im Text, noch bevor die Stimme einsetzt. Die Lösung heißt **Textnormalisierung**:
Jede geschriebene Form wird in die Wörter umgeschrieben, die ein Sprecher sagt. Das ist
die Aufgabe von [**text2spoken**](https://github.com/TigreGotico/text2spoken). Es baut auf
den beiden vorherigen Beiträgen auf: [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) schreibt die Zahlen aus, und
[chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) schreibt
die Datumsangaben in einer wachsenden Zahl von Sprachen.

```bash
uv pip install --prerelease=allow "text2spoken[pt]"
```

Das Extra `pt` installiert [tugalex](https://github.com/TigreGotico/tugalex), das
portugiesische Lexikon, das das Genus jedes Substantivs liefert. Ohne es stimmen
portugiesische Zahlen nicht mit dem Substantiv überein: Aus „Comprei 2 maçãs“ wird
„Comprei dois maçãs“.

## Dieselben Sätze nach text2spoken

```text
en-GB  Dr Smith paid £3.50 for 2 tickets on 21 May.
       Doctor Smith paid three pounds and fifty pence for two tickets on the twenty-first of May.

pt-PT  A reunião é a 12/03/2024 às 14h30 e custa 3,50 €.
       A reunião é a doze de março de dois mil e vinte e quatro às catorze horas
       e trinta minutos e custa três euros e cinquenta cêntimos.

de-DE  Am 3. Mai kostet es 25 €.
       Am dritten Mai kostet es fünfundzwanzig Euro.

en-GB  St. Patrick's Day, 3rd floor, 5km
       St. Patrick's Day, third floor, five kilometres
```

In der letzten Zeile steht bei „5km“ kein Leerzeichen, trotzdem sind es fünf Kilometer,
und „3rd“ ist „third“. Alle Ausgaben stammen von text2spoken 0.0.2a172.

## Das Schwierige: Eine Zahl ist nicht ein Wort

Im Englischen ist „2“ vor jedem Substantiv „two“. In den meisten anderen Sprachen ist das
nicht so.

```text
pt-PT  Comprei 2 maçãs e 1 laranja.
       Comprei duas maçãs e uma laranja.

fr-FR  Il a 21 pages et 1 minute de retard.
       Il a vingt et une pages et une minute de retard.

ru-RU  о 3 квинтиллионах книг
       о трёх квинтиллионах книг
```

„Maçã“ (Apfel) ist feminin, also heißt 2 hier *duas*, nicht *dois*. „Page“ ist im
Französischen feminin, also ist 21 *vingt et une*. Im Russischen setzt die Präposition
*о* („über“) das Substantiv in den Präpositiv, und die Zahl muss folgen: *трёх*, nicht
*три*. Ein Phonemizer, der die rohe Ziffer liest, macht jedes dieser Beispiele falsch.

Deshalb wandelt text2spoken eine Zahl nicht für sich allein um. Es liest das Wort nach
der Zahl, schlägt dessen Genus und Kasus in der Sprachdatei nach und fragt den
Zahlenschreiber nach der Form, die dazu passt.

## Wie es funktioniert

text2spoken arbeitet in zwei Schritten: **Finden**, dann **Sprechen**.

1. **Finden.** Erkenner markieren die Textabschnitte, die keine Wörter sind: Zahlen,
   Datumsangaben, Uhrzeiten, Geldbeträge, Einheiten, Abkürzungen und Emoji.
2. **Sprechen.** Ein Speller schreibt jeden Abschnitt in Wörtern aus, mit Genus und Kasus
   des danebenstehenden Substantivs.

text2spoken enthält keine eigenen Zahlen- oder Datumsschreiber. Die Zahlen kommen von
[numtag](https://github.com/TigreGotico/numtag), und portugiesische Datumsangaben und
Uhrzeiten kommen von [chronologia](https://github.com/TigreGotico/chronologia). Dieselben
Bibliotheken *lesen* auch Zahlen und Datumsangaben in Sprachbefehlen. Eine Korrektur an
„doze de março“ im Leser ist deshalb auch die Korrektur für die Stimme. Jede Engine liest
alle Formen, die Menschen schreiben, und spricht die Standardform.

Jede Sprache ist eine Datendatei: ihre Abkürzungen, ihre Einheiten, Genus und Kasus ihrer
Substantive und die Bibliotheken, die sie ausschreiben. Die Testsuite hat mehr als 4.400
Zeilen. Jede Zeile nennt eine Grammatik, ein Wörterbuch oder einen Styleguide, oder sie
ist als *silver* markiert, wenn keine Quelle die Regel nennt, damit niemand sie für eine
geprüfte Tatsache hält.

Eine Form, die text2spoken nicht lesen kann, bleibt wie geschrieben. Es wird nicht
geraten. Zum Beispiel bleiben `1/2` im britischen Englisch und die bengalische
Zählform `3টি` unverändert. Ein falsches Wort ist schlimmer als ein rohes Zeichen, weil
der Hörer nicht merkt, dass es falsch ist.

### Was wir nicht gebaut haben

Die großen Normalisierer für Sprache sind FST-Grammatiken.
[NeMo](https://github.com/NVIDIA/NeMo-text-processing) baut seine Grammatiken mit
Pynini, und sie laufen über Sparrowhawk in C++. Das ist ein aufwendiger Build. Eine
Sprachdatei aus einfachen Python-Daten lässt sich leichter erweitern, und die Bibliothek
wird mit `uv pip` installiert, sonst braucht es nichts.

## Gegen die NeMo-Testfälle

Wie schlägt sich text2spoken bei fremden Tests? NVIDIAs
[NeMo text processing](https://github.com/NVIDIA/NeMo-text-processing) enthält Testfälle
für seinen Normalisierer: geschriebene Formen mit der gesprochenen Form, die NeMo
erwartet. Wir haben 1.483 davon in 7 Sprachen aus 8 Klassen genommen: Kardinalzahlen,
Ordinalzahlen, Dezimalzahlen, Brüche, Datumsangaben, Uhrzeiten, Geldbeträge und
Maßangaben. Die portugiesischen Fälle sind brasilianisch.

Das übliche kleine Werkzeug ist [num2words](https://pypi.org/project/num2words/) mit
einem regulären Ausdruck, der die Ziffern findet. Es schreibt eine einzelne Zahl in
Wörtern aus und sonst nichts. Wir haben jede Testeingabe an beide Werkzeuge gegeben und
die Ausgabe mit dem erwarteten Text von NeMo verglichen:

<picture>
  <source srcset="/blog/text2spoken/nemo-cases-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/text2spoken/nemo-cases-light.svg" alt="Balkendiagramm des Anteils der NeMo-Testfälle, bei denen die Ausgabe dem erwarteten Text von NeMo entspricht. text2spoken 0.0.2a187: pt-BR 0,77, fr 0,77, es 0,57, ru 0,48, de 0,43, it 0,34, en 0,33. num2words mit Ziffern-Regex: pt-BR 0,38, fr 0,30, es 0,14, ru 0,17, de 0,14, it 0,23, en 0,09." width="850" loading="lazy">
</picture>

text2spoken trifft in jeder Sprache mehr Fälle als num2words: in sechs Sprachen zwei- bis
viermal so viele, im Italienischen das 1,5-Fache. Es braucht auch länger: etwa 1,2 ms pro
Fall gegenüber 0,1 ms.

Die Werte wirken niedrig, also lies die Fehlschläge. Viele sind eine andere Konvention,
bei der beide Formen richtig sind:

| Eingabe | NeMo erwartet | text2spoken schreibt |
| :--- | :--- | :--- |
| `14h30` | catorze horas e trinta | quatorze horas e trinta minutos |
| `0,15` | zero vírgula um cinco | zero vírgula quinze |
| `$1,50` | un dólar cincuenta centavos | un dólar con cincuenta centavos |

Im Englischen verursachen Bindestriche, Kommas und „and“ die meisten Unterschiede. Wenn
der Test sie ignoriert, steigt der englische Wert von 0,33 auf 0,60.

Andere Fehlschläge folgen aus einer Regel von text2spoken: Es liest eine Form nur, wenn
der Kontext die Lesart eindeutig macht. Ein deutsches `2.` am Satzende ist eine Zahl mit
Punkt, nicht „zweiter“. Ein deutsches `100.` ist nur nach einem Wort wie *zum* eine
Ordinalzahl, denn eine Listennummer und der Vereinsname „1. FC Köln“ sehen gleich aus. Ein
bloßes `14:30` kann ein Spielstand oder eine Uhrzeit sein und bleibt deshalb unverändert;
`Às 14:30` wird zu „Às quatorze e trinta“.

Der NeMo-Normalisierer selbst steht nicht im Diagramm: Seine Installation wurde in
unserer Testumgebung nicht abgeschlossen.

## Den Cache ehrlich halten

Ein Sprachsystem speichert Audio im Cache. Wurde der Satz „3,50 €“ gestern synthetisiert,
spielt der Cache heute dasselbe Audio ab. Ändert aber eine neue Version von numtag, wie
„3,50 €“ gesprochen wird, ist das alte Audio falsch.

text2spoken gibt jeder Sprache eine **Revision**: die genauen Versionen der Bibliotheken
dahinter. phoonnx und scriptconv nehmen diese Revision in ihre Cache-Schlüssel auf. Ändert
sich ein Schreiber, ändert sich der Schlüssel, und das alte Audio wird nicht verwendet.

## Was du damit tun kannst

### Einer Stimme korrekte Eingaben geben

[phoonnx](https://github.com/TigreGotico/phoonnx) schickt jede Eingabe vor dem Phonemizer
durch text2spoken. Beim Umstieg lieferten 8.336 Testeingaben dieselbe Ausgabe wie der
alte phoonnx-Normalisierer. Der alte Normalisierer wurde danach als veraltet markiert.
Wenn du eine phoonnx-Stimme trainierst oder betreibst, steht text2spoken schon davor.

### Einen Assistenten seine Antworten richtig sagen lassen

In OpenVoiceOS schreibt ein Skill eine Antwort wie „O alarme toca às 7h30“. Das
`ovos-dialog-normalizer-plugin` (ab 0.1.0a1) schickt jede Antwort vor dem TTS durch
text2spoken, sodass der Assistent „às sete horas e trinta minutos“ sagt.

### Daten für TTS und ASR bereinigen

Zum Trainieren einer Stimme müssen die Transkripte die Wörter enthalten, die der Sprecher
gesagt hat. Um einen Spracherkenner zu bewerten, müssen „21“ und „twenty-one“ als
dasselbe Wort zählen. Schicke beide Seiten durch text2spoken und vergleiche Wörter mit
Wörtern.

### Vor einen Phonemizer setzen

Das Extra `normalize` von [scriptconv](https://github.com/TigreGotico/scriptconv) führt
text2spoken vor jedem Phonemizer aus, mit der Revision im Cache-Schlüssel.

## Benutzung

```python
from text2spoken import normalize

normalize("Comprei 2 maçãs e 1 laranja.", "pt-PT")
# 'Comprei duas maçãs e uma laranja.'
```

text2spoken hat 19 Sprachdateien. Die Regeln für jede Sprache, die Quellen und die
bekannten Lücken stehen in der
[Dokumentation](https://github.com/TigreGotico/text2spoken/tree/dev/docs).

Probiere es im Browser aus: [text2spoken](https://huggingface.co/spaces/TigreGotico/text2spoken), [numtag](https://huggingface.co/spaces/TigreGotico/numtag), [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia).
