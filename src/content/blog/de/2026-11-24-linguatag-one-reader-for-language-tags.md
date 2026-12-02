---
title: "linguatag: Welche Sprache hat der Nutzer angefragt?"
description: "pt_br, pt-BR und por-BR sind eine Sprache. iw ist Hebräisch. Ein einfaches „pt“ muss ein einziges Land meinen. Und eine Stimme aus Porto ist nicht dasselbe wie eine Stimme aus Lissabon. linguatag liest, normalisiert und vergleicht Sprach-Tags und bildet mit Private-Use-Subtags Dialekte bis hinunter auf eine einzelne Stadt ab."
date: 2026-11-24
lang: de
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguatag"
  - "BCP 47"
  - "dialects"
  - "NLP"
draft: false
---

Ein Programm, das Menschen in vielen Sprachen bedient, steht überall vor derselben Frage.
Ein Nutzer fragt eine Sprache an. Sie haben eine Menge an Ressourcen: Stimmen, Übersetzungsmodelle,
Wortlisten, Tastaturlayouts. Welche passt am besten, oder passt keine?

Die Frage wirkt einfach, und ein kurzer String-Vergleich scheint sie zu beantworten. Das tut er nicht.

## Fünf Wege, es falsch zu machen

**Dasselbe Tag hat viele Schreibweisen.** `pt_br`, `PT-br` und `pt-BR` sind ein und dasselbe Tag. Das gilt auch für
`por-BR` mit dem Dreibuchstabencode.

**Manche Codes haben sich geändert.** `iw` ist der alte Code für Hebräisch, `in` für Indonesisch und `mo`
für Moldauisch, also Rumänisch. Alte Daten verwenden sie noch.

**Ein einfaches Tag muss ein Land meinen.** Wer `pt` anfragt, bekommt eine Stimme aus
einem bestimmten Land. Aus welchem?

**Ein Präfix ist keine Sprachfamilie.** Ein verbreiteter Test für Arabisch ist `tag.startswith("ar")`. Er
übersieht Levantinisch (`apc`), Mesopotamisch (`acm`) und Tunesisch-Arabisch (`aeb`) und
akzeptiert Mapudungun (`arn`), Aragonesisch (`arg`) und Arabela (`arl`), die nicht arabisch sind.

**Ein Land ist kein Dialekt.** `pt-PT` umfasst Lissabon, Porto, die Azoren und Madeira.
Sie klingen verschieden. Der Standard kennt keinen Code für eine Stadt.

[**linguatag**](https://github.com/TigreGotico/linguatag) löst jedes dieser Probleme mit
Daten statt mit String-Tricks.

```bash
uv pip install --prerelease=allow linguatag
```

Alle folgenden Ausgaben stammen von linguatag 0.13.5a1.

## Eine Form für jedes Tag

```python
from linguatag import standardize_lang

standardize_lang("pt_br")   # 'pt-BR'
standardize_lang("por-BR")  # 'pt-BR'
standardize_lang("iw")      # 'he'
standardize_lang("mo")      # 'ro'
standardize_lang("sh")      # 'sr-Latn'
```

Die Regeln stammen aus dem IANA Language Subtag Registry und aus CLDR, den Unicode-Locale-Daten.
linguatag bringt beide im Paket mit, braucht also kein Netzwerk und hat keine
Abhängigkeiten.

## Ein einfaches Tag und der nächste Treffer

Ein einfaches Tag erhält eine Standardregion und eine wahrscheinliche Schrift:

```python
from linguatag import with_default_region, likely_script

with_default_region("pt")  # 'pt-PT'
with_default_region("en")  # 'en-GB'
likely_script("zh-TW")     # 'Hant'
```

linguatag weist einem einfachen Tag die Region zu, in der die Sprache entstanden ist und noch gesprochen wird:
`pt` ist Portugal und `en` ist Großbritannien. Das ist eine Entscheidung, kein Standard.
[langcodes](https://pypi.org/project/langcodes/), die bekannteste Python-Bibliothek für
Tags, trifft die andere Wahl: `pt` ist Brasilien und `en` sind die Vereinigten Staaten. Beides ist
vertretbar. Ein Programm muss wissen, was es bekommt.

Um eine Ressource auszuwählen, fragen Sie nach dem nächsten Tag in Ihrer Liste:

```python
from linguatag import closest_lang

closest_lang("pt-AO", ["pt-BR", "pt-PT"])                # 'pt-PT'
closest_lang("zh-HK-HiuMaanNeural", ["zh-CN", "zh-HK"])  # 'zh-HK'
closest_lang("de", ["fr", "it"])                         # None
```

Angolanisches Portugiesisch folgt der europäischen Norm und bekommt deshalb die `pt-PT`-Stimme. Ein
Stimmenname hinter dem Tag wird ignoriert. Wenn nichts nahe genug liegt, lautet die Antwort `None` und
nicht eine falsche Sprache.

## Arabisch ist eine Familie

Arabisch ist eine Makrosprache: ein Name für etwa 30 Sprachen, vom Marokkanischen bis zum
Golfarabischen. ISO 639-3 listet die Mitglieder auf, und linguatag liest diese Liste:

```python
from linguatag import is_arabic_variety

[is_arabic_variety(t) for t in ["apc", "acm", "aeb", "arz"]]  # [True, True, True, True]
[is_arabic_variety(t) for t in ["arn", "arg", "arl"]]         # [False, False, False]
```

## Dialekte mit Private-Use-Tags

Der Standard für Sprach-Tags, BCP 47, hört beim Land auf. Für alles darunter sieht er
den Private-Use-Subtag `-x-` vor: Alles nach dem `x` dürfen Sie selbst definieren. Die meisten
Bibliotheken ignorieren ihn.

linguatag gibt diesen Subtags eine Bedeutung. Es bringt einen Baum aus 189 Dialekten (Lekten) mit,
übernommen aus den Sprachspezifikationen unseres Phonemizers
[orthography2ipa](https://github.com/TigreGotico/orthography2ipa). Jeder Lekt hat ein
Elternelement:

```python
from linguatag import parent, ancestors, family

parent("pt-PT-x-porto")         # 'pt-PT-x-minho'
ancestors("pt-PT-x-porto")[:3]  # ['pt-PT-x-minho', 'pt-PT', 'pt-PT-x-medieval']
family("pt-PT-x-porto")         # 'Indo-European > Italic > Romance > Ibero-Romance'
ancestors("ars-SA-x-qassim")[:2]  # ['ars-SA', 'ar-x-peninsul']
```

Die Sprache von Porto gehört zur Minho-Gruppe im Norden Portugals, unter dem Europäischen
Portugiesisch, das vom mittelalterlichen Portugiesisch abstammt. Die Sprache von Qassim gehört zum Nadschdi-
Arabischen Saudi-Arabiens (`ars-SA`), einem peninsularen Arabisch.

Der Baum macht den Dialektvergleich möglich. Angenommen, Sie haben fünf portugiesische Stimmen:

```python
voices = ["pt-PT", "pt-BR", "pt-PT-x-porto", "pt-PT-x-lisbon", "pt-PT-x-acores"]
```

Ein Nutzer aus Braga fragt nach seiner eigenen Sprechweise. Es gibt keine Stimme aus Braga. Welche Stimme ist
am nächsten? Das hängt davon ab, was der Nutzer will, also fragt linguatag nach:

```python
closest_lang("pt-PT-x-braga", voices)                     # 'pt-PT'
closest_lang("pt-PT-x-braga", voices, lects="dialect")    # 'pt-PT-x-porto'
closest_lang("pt-PT-x-braga", voices, lects="standard")   # 'pt-PT'
```

Mit `lects="dialect"` gewinnt der nächste Dialekt: Braga und Porto liegen beide in der
Minho-Gruppe, zwei Schritte voneinander entfernt im Baum. Mit `lects="standard"` gewinnt die Standard-
sprache. Ohne das Argument hat der Private-Use-Teil kein Gewicht, wie es der
Standard vorsieht.

Ein Tag kann auch einen Teil tragen, den der Baum nicht kennt, etwa den Namen eines
Sprechers. linguatag entfernt dann Subtag für Subtag vom Ende, so wie es die Lookup-
Methode aus RFC 4647 tut:

```python
from linguatag import lookup_tags

lookup_tags("pt-PT-x-porto-miro")
# ['pt-PT-x-porto-miro', 'pt-PT-x-porto', 'pt-PT', 'pt']
closest_lang("pt-PT-x-porto-miro", voices, lects="standard")  # 'pt-PT-x-porto'
```

So können Sie eine Ressource so genau benennen, wie Sie möchten: die Sprache, das Land, den
Dialekt, die Stadt, den Sprecher. Eine Anfrage findet trotzdem die nächste Ressource, die
existiert.

Dieselben Tags funktionieren in all unseren Bibliotheken. orthography2ipa hat Aussprachregeln für
`pt-PT-x-porto`, und darauf lässt sich eine Stimme trainieren. Ein Textwerkzeug kann die Rechtschreibkonventionen
von Lissabon anfragen. Alle lesen das Tag auf dieselbe Weise.

## linguatag und langcodes

langcodes ist gut, und in den häufigen Fällen stimmen beide Bibliotheken überein. Wir haben beide
an Fällen mit Quelle getestet (das IANA-Registry, CLDR und die ISO-639-3-Makrosprachen-
Tabelle):

| Aufgabe | linguatag 0.13.1a1 | langcodes 3.5.1 | `startswith("ar")` |
| :--- | ---: | ---: | ---: |
| `pt_br`, `iw`, `in`, `mo`, `sh` normalisieren | 5 von 5 | 5 von 5 | — |
| `zh-TW` passt zu `zh-Hant` | ja | ja | — |
| Ist es Arabisch? 7 Fälle | 7 von 7 | 6 von 7 | 1 von 7 |

langcodes setzt Mesopotamisch-Arabisch (`acm`) in Distanz 64 zu Arabisch, über seiner eigenen
Grenze von 25. Es ordnet daher einen irakischen Nutzer keiner arabischen Ressource zu.

Der Unterschied liegt bei den Dialekten. langcodes gibt `-x-`-Subtags, wie der Standard, keine Bedeutung.
linguatag schon.

## Was nicht abgedeckt ist

- **Der größte Teil des Baums ist dünn.** Viele Lekte haben nur ein Elternelement und keine feinere Gruppe. Die
  Azoreninseln hängen zum Beispiel noch nicht unter einem gemeinsamen Azoren-Knoten, daher
  passt `pt-PT-x-sao-miguel` nicht zuerst zu `pt-PT-x-acores`.
- **Die Lekt-Namen sind unsere eigenen.** Private-Use-Subtags sind kein Registry. Ein anderes
  Programm kann `-x-porto` für etwas anderes verwenden.
- **Die Standardregion ist eine Entscheidung.** Wenn Ihre Nutzer unter `pt` Brasilien verstehen, geben Sie die
  Region explizit an.

## Loslegen

- [linguatag auf GitHub](https://github.com/TigreGotico/linguatag), mit der
  [Dokumentation](https://github.com/TigreGotico/linguatag/tree/dev/docs)
- [Im Browser ausprobieren](https://huggingface.co/spaces/TigreGotico/linguatag)
