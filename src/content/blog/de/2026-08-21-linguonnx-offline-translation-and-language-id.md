---
title: "linguonnx: Offline-Übersetzung und Spracherkennung auf ONNX"
description: "linguonnx übersetzt Text und erkennt Sprachen auf der CPU, ohne torch und ohne Cloud. 225 int8-Übersetzungsmodelle und 6 Modelle zur Spracherkennung, 592 routbare Sprachen und ein Router, der kleine Modelle verkettet, wenn kein einzelnes Modell ein Sprachpaar abdeckt."
date: 2026-08-21
lang: de
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguonnx"
  - "translation"
  - "language identification"
  - "ONNX"
  - "self-hosted"
  - "OVOS"
draft: false
---

Ein Sprachassistent in Bilbao erhält eine Frage auf Portugiesisch, und die Antwort muss auf
Baskisch kommen. Eine Forscherin muss auf einem Laptop ohne GPU einen Korpus kabylischer Texte
übersetzen. Ein Krankenhaus darf Patientennotizen nicht an einen Cloud-Übersetzungsdienst
schicken. In jedem dieser Fälle stehen zuerst dieselben drei Fragen: Welche Sprache ist dieser
Text, welches Modell übersetzt ihn, und kann es hier laufen, offline, auf der CPU?

Für die meisten Sprachpaare gibt es kein eigenes Modell. Es gibt gute Modelle für Englisch und
Portugiesisch und für Englisch und Baskisch, aber kaum welche für Portugiesisch und Baskisch.
Die großen mehrsprachigen Modelle (NLLB-200, MADLAD-400) decken Hunderte von Sprachen ab, sind
aber mehrere Gigabyte groß, und manche haben Lizenzen, die eine kommerzielle Nutzung verbieten.
Ein kleiner Host braucht deshalb eine Möglichkeit zur Auswahl: das kleinste Modell, das die
Aufgabe erfüllt, eine Kette kleiner Modelle, wenn es kein direktes gibt, und eine klare
Absage, wenn nichts gut genug ist.

[**linguonnx**](https://github.com/TigreGotico/linguonnx) trifft diese Auswahl. Es ist eine
Python-Bibliothek für maschinelle Übersetzung und Spracherkennung auf `onnxruntime`, auf der
CPU, offline. Sie verwendet an keiner Stelle torch: Die Generierungsschleife des
Encoder-Decoders, die Beam Search und der KV-Cache sind direkt gegen die rohen ONNX-Graphen
geschrieben.

```bash
uv pip install --prerelease=allow linguonnx
```

Alle Zahlen und Ausgaben stammen aus linguonnx 0.26.5a2.

```python
from linguonnx import load_translator, load_detector

tx = load_translator()
print(tx.translate("bom dia, como estás?", src="pt", tgt="en"))
# 'Good morning, how are you?'   via opus-mt-pt-en-int8, 172 MB

det = load_detector()
print(det.detect("Egun on, zer moduz?"))    # 'eu'
```

Die Bibliothek steht unter Apache-2.0 und lädt kein Modell herunter, das Sie nicht angefordert
haben.

## Was enthalten ist

Die Registry enthält 453 Übersetzungseinträge – fp32 und int8 der meisten Modelle – und 12
Einträge zur Spracherkennung. `load_translator()` verwendet standardmäßig int8, daher bilden
225 quantisierte Übersetzungsmodelle und 6 quantisierte Klassifikatoren das, worüber eine
Standardinstallation routet. Jedes davon ist eine ONNX-Konvertierung, veröffentlicht unter
[`TigreGotico/`](https://huggingface.co/TigreGotico) auf HuggingFace.

Über den Standardgraphen sind 592 Sprachen routbar.

Die sechs Klassifikatoren sind ONNX-Exporte von fünf fastText-Modellen (GlotLID, fastText
`lid.176`, OpenLID, OpenLID-v2 und NLLBs `lid218e`) sowie von AfroLID, einem XLM-R-Transformer.
GlotLID unterscheidet 2102 *Varietäten*, daher wird umgangssprachliches Arabisch als Najdi
(`ars`) zurückgegeben und Chinesisch möglicherweise als Kantonesisch. Das ist
Dialekterkennung, wenn Sie sie wollen, und mit `collapse_varieties=True` lässt sie sich
abschalten.

## Ein Paar ohne Modell ist eine Kette von Modellen

Für die meisten Sprachpaare gibt es kein zweisprachiges Modell. Der Router behandelt ein Modell
als Menge von Fähigkeiten statt als feste Kante und verkettet bei Bedarf mehrere Schritte:

```python
tx = load_translator(prefer="dedicated", max_model_mb=500, oversize_fallback=True)

route = tx.route("pt", "eu")
print(route.model_ids)   # ('opus-mt-pt-en-int8', 'mt-hitz-en-eu-int8')
print(route.pivots)      # ('en',) — it went through English
```

Mit dieser Richtlinie läuft Portugiesisch–Baskisch über Englisch, mit zwei kleinen Modellen:
einem OPUS-MT-Modell und einem HiTZ-Modell. Der Pivot geschieht nie stillschweigend: Die
`Route` wird zusammen mit der Übersetzung zurückgegeben und nennt die verwendeten Modelle und
die durchlaufenen Sprachen.

Eine Route ist keine feste Eigenschaft eines Sprachpaars. Sie ergibt sich daraus, was die
Vorgaben des Aufrufers aus der Registry machen: Ändern Sie das Größenbudget oder die
Präferenz für die Zahl der Schritte, und dasselbe Paar kann über eine andere Sprache pivotieren
oder in einem einzigen Schritt über ein großes mehrsprachiges Modell laufen. Die `Route` zeigt,
welche Variante Sie erhalten haben.

Das Ranking bevorzugt die Institution, die für die Sprache zuständig ist. HiTZ trainiert
Baskisch, Proxecto Nós Galicisch, Projecte AINA Katalanisch, AI4Bharat die indischen Paare,
Masakhane die westafrikanischen Paare, TartuNLP die finno-ugrischen. Ein Modell des
Spezialisten gewinnt bei Gleichstand gegen ein allgemeines mehrsprachiges Modell.

## Richtlinie zur Laufzeit, nie zur Indexzeit

Das ist das Grundgesetz der Registry: Sie listet jedes veröffentlichte Modell auf, unabhängig
von Größe, Lizenz oder Bewertung. Filtern und Ranking finden zur Laufzeit statt, im Prozess des
Aufrufers, nach dessen Regeln. Ein Modell, das der Index auslässt, lässt sich gar nicht mehr
freischalten, deshalb lässt der Index nichts aus.

Der Aufrufer legt die Richtlinie über `load_translator` fest: `max_model_mb`,
`oversize_fallback`, `count_cached_as_free`, `prefer`, `max_hops`, `precision`,
`model_cache_size`, `exclude_flagged` und `min_chrf`. Jeder dieser Parameter lässt sich auch
pro Aufruf überschreiben.

## Ein Größenlimit bevorzugt kleine Modelle, es löscht keine Sprachen

Ein Größenbudget ist der naheliegende Regler für einen kleinen Host, und die naheliegende
Umsetzung ist falsch. Als Filter verwendet, schrumpft `max_model_mb=500` die 592 routbaren
Sprachen bei einer frischen Installation auf 235, weil der lange Schwanz in den großen
mehrsprachigen Modellen liegt und keine Kette kleiner Modelle sie ersetzt.

Ein Modell, das bereits im lokalen Cache liegt, zählt mit 0 MB gegen das Budget
(`count_cached_as_free=True`, der Standard), sodass ein Host mit gecachten Modellen bei
gleichem Budget mehr Sprachen routet.

`oversize_fallback=True` macht aus dem Budget stattdessen eine Präferenz:

```python
tx = load_translator(max_model_mb=500, oversize_fallback=True)

print(tx.route("en", "ca").model_ids)        # ('opus-mt-en-ca-int8',)    157 MB
print(tx.route("en", "tt").model_ids)        # ('madlad400-3b-mt-int8',) 4945 MB
print(tx.route("en", "tt").waived_size_cap)  # 500
print(len(tx.available_languages))           # 592, not 235
```

Englisch–Katalanisch bleibt beim kleinen Modell, weil es ein kleines Modell gibt.
Englisch–Tatarisch weicht auf MADLAD aus, weil kein kleines Modell und keine Kette kleiner
Modelle Tatarisch erreicht und die Alternative keine billigere Route wäre, sondern gar keine.
`waived_size_cap` gibt an, über welches Limit die Route hinausgehen durfte, sodass ein Host mit
einem Budget von 500 MB erfährt, dass er 4945 MB geladen hat.

Vier Regeln sorgen dafür, dass das ehrlich bleibt. Die erweiterte Suche läuft nur für das Paar,
das leer zurückkam. Das Limit steigt jeweils um eine Modellgröße, sodass ein Paar, das sowohl
NLLB-200 als auch MADLAD bedienen, NLLB-200 erhält. Das Limit begrenzt ein einzelnes Modell,
nicht eine Route, sodass eine zweistufige Kette aus 237-MB-Modellen von der normalen begrenzten
Suche gefunden wird. Und die Eskalation überschreitet nie das Download-Budget.

## Routbar heißt nicht brauchbar

`madlad400-3b-mt` deckt Tschuwaschisch ab. Fragt man es nach `en -> cv`, antwortet es auf
Russisch: Aus `"Good day, my friend."` wird `"Добрый день, мой друг."`. Das Routing ist
korrekt – das Tschuwaschisch-Tag ist ein eigenes SentencePiece-Token –, und das Modell schreibt
trotzdem die falsche Sprache.

Deshalb trägt ein Registry-Eintrag `language_flags`, je Sprache eines, mit der zugrunde
liegenden Beobachtung: Eingabe, Ausgabe, Urteil des Detektors (`glotlid=ru`), Datum und
Methode. Tschuwaschisch ist routbar und nicht brauchbar, und die Registry sagt beides. Der
Router richtet sich nach dem Flag: `route("en", "cv")` löst `NoRouteError` aus, und die
Meldung nennt das Flag: `madlad400-3b-mt-int8 covers cv but is flagged: answers in ru`.

Die Qualität eines ganzen Modells wird auf dieselbe Weise festgehalten. Ein Feld `quality`
enthält einen chrF-Wert gegen die **menschliche** FLORES-200-devtest-Referenz, daneben Korpus,
Dekodiermodus und Stichprobengröße, denn ein Wert ohne Stichprobengröße bedeutet nichts. Fehlt
das Feld, ist das Modell nicht gemessen, was etwas anderes ist als schlecht, und für ein nicht
gemessenes Modell wird keine Zahl erfunden. Zwei Prüfungen setzen ein Flag: chrF unter 40 in
einer der beiden Präzisionen und int8 mehr als 2 chrF hinter fp32.

Ein Flag entfernt nichts aus der Registry. Es gibt `exclude_flagged=True` und `min_chrf=`
etwas, worauf sie reagieren können, und es gibt einem Menschen einen Grund zum Nachlesen:

```python
for reason in tx.quality_flag_reasons("opus-mt-az-en"):
    print(reason)
# chrF-vs-reference 25.9 is below the 40 floor (flores200-devtest, n=20)
```

Ein Sweep über die gesamte Registry schickt einen echten Satz durch jedes registrierte Modell
und schlägt fehl bei leerer Ausgabe, bei reiner Leerzeichen-Ausgabe oder bei einer Ausgabe, die
mit der Eingabe identisch ist. Die Beispielsätze gelten je Quellsprache und sind von Hand
geprüft; eine Sprache ohne Beispiel wird übersprungen, statt mit Text aus einer anderen Sprache
getestet zu werden.

## Im Vergleich zu anderen Paketen

Wir haben linguonnx 0.26.5a2 mit den üblichen Python-Paketen auf NTREX-128 verglichen: 1.997
Nachrichtensätze, von Menschen in 128 Sprachen übersetzt.

**Spracherkennung.** 300 Sätze in jeder von 39 Sprachen:

| Paket | 39 Sprachen | 30 Sprachen, die alle Pakete abdecken | Modellgröße |
| :--- | ---: | ---: | ---: |
| linguonnx, GlotLID (Standard) | 0,958 | 0,994 | 405 MB |
| linguonnx, OpenLID-v2 | 0,951 | 0,987 | 292 MB |
| linguonnx, lid.176 | 0,906 | 0,979 | 32 MB |
| [lingua-py](https://pypi.org/project/lingua-language-detector/) 2.2.0 | 0,862 | 0,974 | 292 MB |
| [langdetect](https://pypi.org/project/langdetect/) 1.0.9 | 0,784 | 0,986 | 2,5 MB |

Bei den verbreiteten Sprachen sind alle Pakete gut. Der Unterschied liegt im langen Schwanz:
langdetect liefert für Baskisch, Galicisch, Isländisch, Färöisch oder Malaiisch nie die
richtige Antwort, und lingua-py nie für Färöisch, Galicisch, Nepalesisch oder Serbisch. GlotLID
erkennt Galicisch, Färöisch, Isländisch und Baskisch mit 0,98 bis 1,00. Alle Pakete sind
schwach bei Bosnisch, Kroatisch und Serbisch in lateinischer Schrift sowie bei Malaiisch im
Unterschied zu Indonesisch.

**Übersetzung.** 100 Sätze in jeder Richtung zwischen Englisch und 9 Sprachen, bewertet mit
chrF gegen die menschliche Übersetzung, im Vergleich zu
[argos-translate](https://pypi.org/project/argostranslate/) 1.11.0:

| Sprache | linguonnx en→x | argos en→x | linguonnx x→en | argos x→en |
| :--- | ---: | ---: | ---: | ---: |
| Portugiesisch | 58,6 | 57,7 | 63,6 | 63,6 |
| Spanisch | 62,5 | 58,5 | 64,5 | 60,9 |
| Französisch | 49,8 | 49,9 | 52,2 | 51,7 |
| Italienisch | 59,0 | 58,1 | 64,4 | 63,0 |
| Deutsch | 55,6 | 57,3 | 61,4 | 61,8 |
| Niederländisch | 53,9 | 53,6 | 58,3 | 58,3 |
| Dänisch | 62,5 | 61,5 | 66,0 | 65,1 |
| Hindi | 28,0 | 39,6 | 39,8 | 49,3 |
| Bengalisch | 31,0 | 31,6 | 44,2 | 0,0 |

Bei den europäischen Sprachen liegen beide innerhalb von 2 Punkten, mit Ausnahme von
Spanisch, wo linguonnx um 4 vorn liegt. Bei Hindi ist argos-translate deutlich besser, um 10
bis 12 Punkte. argos Bengalisch→Englisch scheitert bei jedem Satz, weil sein Satztrenner bei
Bengalisch versagt.

argos-translate ist außerdem 5- bis 10-mal schneller. linguonnx braucht etwa 75 MB Laufzeit
(onnxruntime) und kein torch. argos-translate braucht CTranslate2, stanza und torch, etwa
1,3 GB.

## Was Sie damit tun können

- **Offline übersetzen.** Installieren Sie die Bibliothek, wählen Sie ein Größenbudget und
  übersetzen Sie auf einem Laptop oder einem Server ohne Netzzugang. Die Modelle werden einmal
  heruntergeladen und laufen danach aus dem lokalen Cache.
- **Zuerst die Sprache bestimmen.** Rufen Sie `detect` auf, bevor Sie einen Text, einen
  Sprachbefehl oder ein Dokument an ein sprachspezifisches Werkzeug weiterleiten. Mit GlotLID
  kann die Antwort ein Dialekt sein: Najdi-Arabisch, nicht nur „Arabisch“.
- **Dem Nutzer zeigen, wie die Antwort entstanden ist.** `translate(..., return_route=True)`
  liefert jeden Schritt mit Modell und Lizenz. Ein Assistent kann sagen, dass eine Antwort von
  Portugiesisch auf Baskisch über Katalanisch lief.
- **Ablehnen, statt zu raten.** Wenn die einzigen Modelle für ein Paar nichtkommerziell sind,
  löst der Standard-Router `NoRouteError` aus und nennt sie:

  ```python
  tx.route("en", "kab")
  # NoRouteError: ... excluded non-commercial model(s) cover this pair:
  #   nllb-600M, nllb-600M-int8; pass include_noncommercial
  ```

  Der Aufrufer entscheidet, mit der Lizenz vor Augen.
- **Einen Datensatz übersetzen.** Schicken Sie einen Korpus stapelweise durch denselben Router
  und behalten Sie die Route jeder Zeile, damit Sie wissen, welche Zeilen über eine
  Pivot-Sprache liefen.

## Von OpenVoiceOS aus

[`ovos-plugin-linguonnx`](https://github.com/OpenVoiceOS/ovos-plugin-linguonnx) bindet die
Bibliothek als zwei Plugins aus einer Installation ein: einen Spracherkenner
(`opm.lang.detect`, ID `ovos-lang-detect-plugin-linguonnx`) und einen Übersetzer
(`opm.lang.translate`, ID `ovos-translate-plugin-linguonnx`). Beide laden Modelle bei der
ersten Verwendung, und jedes Argument von `load_detector` und `load_translator` ist aus
`mycroft.conf` erreichbar.

Den Rest dokumentiert die Bibliothek: [Routing](https://github.com/TigreGotico/linguonnx/blob/dev/docs/routing.md)
für die Richtlinien und das Größenbudget, [Modelle](https://github.com/TigreGotico/linguonnx/blob/dev/docs/models.md)
für die Registry und [Lizenzen](https://github.com/TigreGotico/linguonnx/blob/dev/docs/licences.md)
für die Stufen – Modelle unter GPL-3.0 und CC-BY-NC-4.0 sind im Index vorhanden und müssen
ausdrücklich per Namen angefordert werden.
