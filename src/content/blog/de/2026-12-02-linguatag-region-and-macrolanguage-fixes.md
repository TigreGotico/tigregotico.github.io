---
title: "Ein Tag ist mehr als eine Sprache: Regionen und Makrosprachen in linguatag"
description: "Sprach-Tags wie ar-EG, zh-HK und mwr verbergen Entscheidungen. Welche Sprache meint Arabisch in Ägypten? Wofür steht eine Makrosprache? linguatag liest Region und Makrosprache als Daten aus CLDR, Glottolog und IANA. In einem Durchlauf über 13.888 Tags wechselten 25 von der Makrosprache zu der Varietät, die die meisten in der Region sprechen."
date: 2026-12-02
lang: de
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Language Tags"
  - "NLP"
  - "Multilingual"
  - "FOSS"
  - "Python"
draft: false
---

## Ein Tag ist mehr als eine Sprache: Regionen und Makrosprachen in linguatag

Ein Sprachsystem erhält einen Sprach-Tag und muss danach handeln. Eine Stimmauswahl, ein Phonemisierer und ein Text-Normalisierer stellen alle dieselbe Frage: Welche Sprache ist das? Ein Tag wie `ar-EG` wirkt einfach. Er sagt: Arabisch, in Ägypten. Doch „Arabisch" ist in einer Nachschlagetabelle Modernes Hocharabisch. Ein Mensch in Kairo spricht Ägyptisch-Arabisch. Kennt die Tabelle den Unterschied nicht, wählt das System die falschen Daten, und niemand sieht einen Fehler.

[linguatag](https://github.com/TigreGotico/linguatag) ist eine kleine Python-Bibliothek mit Fakten über Sprachen: Tag-Parsing, Abstammung, Regionen, Abstände zwischen Sprachen. Dieser Beitrag beschreibt drei Gruppen von Korrekturen darin. Sie betreffen alle dieselbe Schwachstelle: die Stelle, an der ein Tag eine Gruppe benennt und die Daten ein Mitglied.

### Warum: Eine Makrosprache ist eine Gruppe, keine Sprache

ISO 639 kennt Makrosprachen. `ar` (Arabisch), `zh` (Chinesisch), `ms` (Malaiisch) und `sq` (Albanisch) umfassen jeweils mehrere Einzelsprachen. `zh` umfasst Mandarin (`cmn`), Kantonesisch (`yue`) und weitere. Daraus ergeben sich drei Probleme.

1. **Ein Mitglied hat keine Daten.** `cmn` ist Mandarin, aber eine Abstammungstabelle mit dem Schlüssel `zh` hat keine Zeile für `cmn`. Das Mitglied erhält weder Familie noch Vorfahren.
2. **Eine Region wählt das Mitglied.** `zh-HK` heißt Chinesisch in Hongkong. Die meisten Menschen in Hongkong sprechen Kantonesisch, nicht Mandarin. Eine Tabelle, die `zh-HK` als Mandarin liest, liegt für sie falsch.
3. **Eine Makrosprache und ihr Mitglied stimmen nie überein.** `mwr` ist Marwari. `rwr` ist eines seiner Mitglieder. Ein Matcher, der eine Stimme für `mwr` braucht und eine für `rwr` hat, sollte sie akzeptieren. Ein einfacher Codevergleich tut das nicht.

### Wie: drei Regeln, alle aus Daten

**Ein Mitglied ohne Knoten liest seine Makrosprache.** Hat ein Tag keinen Abstammungsknoten, faltet linguatag ihn mit der CLDR-Makrosprachenregel und liest diesen Knoten. Der Tag `cmn` hat damit eine Familie. Der Durchlauf umfasste alle 8.276 Sprach-Subtags des IANA-Registers. 35 änderten sich, jeweils von „keine Abstammung" zum Knoten ihrer Makrosprache, und kein Tag, der schon einen Knoten hatte, wurde verschoben (linguatag-Commit `f254e0a`, PR 211).

```python
>>> import linguatag
>>> linguatag.family("cmn")
'Sino-Tibetan > Sinitic'
>>> linguatag.standardize_lang("cmn", macro=True)
'zh'
>>> linguatag.standardize_lang("yue", macro=True)
'yue'
```

Die letzte Zeile ist Absicht. CLDR faltet `yue` nicht in `zh`, also tut linguatag es auch nicht.

**Eine Region liest das Mitglied, das die meisten dort sprechen.** Kommt eine Makrosprache mit einer Region, die keinen eigenen Knoten hat, liest linguatag die CLDR-Territoriumsdaten. Hat eine Mitgliedssprache in dieser Region einen Anteil von mindestens 50 Prozent, liest der Tag dieses Mitglied. Die Schwelle verhindert, dass eine kleine Minderheit einen Tag an sich zieht: CLDR gibt Najdi-Arabisch 3 Prozent von Saudi-Arabien, also bleibt `ar-SA` Modernes Hocharabisch. CLDR deckt 258 Territorien ab. Die Datendatei nennt für 59 davon einen Mitgliedsanteil, und in 19 davon hat ein Mitglied 50 Prozent oder mehr (Commit `02698ff`, PR 199).

```python
>>> linguatag.catalog_ids("ar-EG")
{'glottolog_code': 'egyp1253', 'wikidata_qid': 'Q29919'}
>>> linguatag.catalog_ids("ar-MA")
{'glottolog_code': 'moro1292', 'wikidata_qid': 'Q56426'}
>>> linguatag.catalog_ids("ar-SA")
{'glottolog_code': 'stan1318'}
>>> linguatag.catalog_ids("zh-HK")
{'glottolog_code': 'cant1236', 'wikidata_qid': 'Q9186'}
>>> linguatag.catalog_ids("zh-TW")
{'glottolog_code': 'mand1415', 'wikidata_qid': 'Q7850'}
```

`egyp1253` ist Ägyptisch-Arabisch, `moro1292` Marokkanisch-Arabisch, `stan1318` Modernes Hocharabisch, `cant1236` Kantonesisch und `mand1415` Mandarin. Taiwan bleibt bei Mandarin, weil CLDR dafür keine Mitgliedssprache nennt.

Der Durchlauf hinter dieser Regel führte fünf Abfragen über 13.888 Tags aus: jeden Genealogie-Knoten, alle 63 IANA-Makrosprachen mit jeder Region und drei Formen von `zh` und `ar` mit Schrift-Angabe und jeder Region. 25 Tags änderten sich. Alle 25 wechselten von der Makrosprache zu einer Mitgliedsvarietät. Neun arabische Regionen stehen auf der Liste, etwa Ägypten (CLDR-Anteil 64 Prozent), Marokko (87), Algerien (83) und Tunesien (90). Hongkong und Macau wechseln zu Kantonesisch (90 und 86 Prozent), und der Kosovo wechselt zu Gegisch (Commit `02698ff`).

**Eine Makrosprache und ihre Mitglieder passen zusammen.** Ein Matcher braucht für eine Makrosprache ein Standardmitglied, und es muss eine belegte Wahl sein, keine Vermutung. linguatag führt eine kleine Tabelle mit bisher einem Eintrag: `mwr` hat das Standardmitglied `rwr`, nach Glottolog 5.4 (`marw1260`, Marwari (India) [rwr]) und dem SIL-ISO-639-3-Eintrag (Commit `d4f53bb`, PR 253).

```python
>>> linguatag.default_member("mwr")
'rwr'
>>> sorted(linguatag.macrolanguage_members("mwr"))
['dhd', 'mtr', 'mve', 'rwr', 'swv', 'wry']
>>> linguatag.lang_distance("mwr", "rwr")
4
>>> linguatag.closest_lang("mwr", ["dhd", "rwr", "hi"])
'rwr'
```

Vor der Änderung betrug der Abstand zwischen `mwr` und `rwr` 80, zwischen `mwr` und `mve` 134. Danach liegt `mwr` zu `rwr` bei 4 und `mwr` zu `mve` bei 58. Bei `closest_lang("mwr", ["dhd","rwr","hi"])` lautete die alte Antwort `dhd`, die neue ist `rwr`, und zwar in allen 6 Reihenfolgen der Kandidatenliste. Die Änderung lässt andere Makrosprachen-Paare unberührt. Der PR verglich `no`, `sq`, `ms`, `sw`, `fa`, `zh` und `ar` mit ihren alten Ergebnissen (Commit `d4f53bb`).

### Wozu: Regionen als Daten und ein schneller erster Aufruf

Dieselbe Datenarbeit machte einen weiteren Aufruf öffentlich. `region_members` und `region_contains` lesen die CLDR-Tabelle der Territorien-Hierarchie, die das Paket mitliefert. Software für lateinamerikanisches Spanisch braucht die 52 Regionen von `419` und führte dafür bisher eine Liste von Hand.

```python
>>> len(linguatag.region_members("419"))
52
>>> linguatag.region_contains("419", "MX")
True
>>> linguatag.region_contains("419", "US")
False
```

Die 52 Codes stimmen mit der UN-M.49-Liste in einer unabhängigen espeak-Datei für Spanisch überein. Diese Datei führt für es-US auch `US` auf. M.49 und CLDR ordnen es nicht `419` zu, deshalb lässt der Test es weg (Commit `3b21add`, PR 252).

Eine Geschwindigkeitsregel setzt dem Ganzen Grenzen. Ein Abgleich zweier Sprachen darf das große Sprachregister nicht von der Platte lesen. Die Makrosprachen-Abfrage tat genau das beim ersten Aufruf, und ein Test fing es auf `dev` ab. Die Korrektur liest stattdessen die 395 Byte große Tabelle der Standardmitglieder. Ein erster Abgleich wie `closest_lang("es-MX", ["es", "es-419"])` liest kein Register, und die Tests für Kaltstart, Makrosprachen und Abgleich bestehen (1.350 bestanden im PR, Commit `8de2c8b`, PR 260).

```python
>>> linguatag.closest_lang("es-MX", ["es", "es-419"])
'es-419'
```

### Wo das hilft

Ein TTS-Frontend, das eine Stimme für `ar-EG` wählt, schaut auf Daten zu Ägyptisch-Arabisch, nicht auf Modernes Hocharabisch. Ein Werkzeug mit einer kantonesischen Stimme kann `zh-HK` bedienen. Ein Werkzeug mit einer Marwari-Stimme unter dem Mitgliedscode `rwr` bedient eine Anfrage für `mwr`. Und ein Paket, das die Regionen von `419` braucht, fragt linguatag und führt keine eigene Liste.

Jede Zahl in diesem Beitrag stammt aus einem Pull Request des linguatag-Repositorys, genannt mit seinem Commit. Die Beispiele liefen mit linguatag 0.23.3a1 aus dem Alpha-Kanal. Die Bibliothek ist freie Software, und die Datentabellen nennen ihre Quellen.
