---
title: "Jevásio und Jevhakim: Stell einem kleinen Modell eine Frage und erhalte eine Wahrscheinlichkeit"
description: "Die meisten Fragen, die ein Sprachassistent oder ein Support-Team stellt, sind Multiple-Choice-Fragen. Jevásio (europäisches Portugiesisch) und Jevhakim (Arabisch) beantworten sie in einem einzigen Forward Pass, mit einer kalibrierten Wahrscheinlichkeit pro Option und ohne Text, der geparst werden muss. Warum wir sie trainiert haben, wie, und wofür sie taugen."
date: 2026-10-26
lang: de
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Jevásio"
  - "Jevhakim"
  - "NLP"
  - "Portuguese"
  - "Arabic"
draft: false
---

Ein Kunde schreibt an einen Shop in Lissabon:

> Fui cobrado duas vezes pela encomenda 1182. Podem devolver uma das cobranças?

(„Mir wurde die Bestellung 1182 doppelt berechnet. Können Sie eine der Abbuchungen erstatten?“)

Bevor ein Mensch diese Nachricht liest, trifft Software einige kleine Entscheidungen darüber.
Welches Team bekommt sie: Abrechnung, Versand oder Rücksendungen? Braucht sie heute eine
Antwort? Ist der Kunde verärgert? Ein Sprachassistent trifft dieselbe Art von Entscheidung
viele Male am Tag. Der Nutzer sagt „acorda-me às sete“ („weck mich um sieben“). Welche der
fünfzig installierten Intents ist das: ein Wecker, ein Timer oder eine Erinnerung?

Keine dieser Fragen ist offen. Jede hat eine feste Menge möglicher Antworten. Es ist ein
Multiple-Choice-Test, aber das übliche Werkzeug dafür ist ein Chatmodell, das Text schreibt.

## Das Problem, ein Chatmodell zu fragen

Gibt man die Nachricht des Shops mit dem Prompt „Antworte billing, shipping oder
returns“ an ein Chat-LLM, bekommt man Text zurück. Meistens lautet er „billing“.
Manchmal ist es „Billing.“ oder „Das sieht nach einem Abrechnungsproblem aus“ oder ein
höflicher Absatz. Dann schreibt man einen Parser, der die Antwort im Text findet. Man
möchte außerdem wissen, wie sicher sich das Modell ist, damit ein Mensch die unsicheren
Fälle prüfen kann. Das sagt ein Chatmodell nicht. Eine Konfidenzzahl, die das Modell in
seinen Text schreibt, ist keine Messung.

Hinzu kommt, dass man für die generierten Wörter bezahlt. Jedes Token der Antwort ist ein
weiterer Durchlauf durch das Modell, und auf einem kleinen Gerät ohne GPU sind die Kosten
dafür hoch.

## Entscheidungsmodelle

[Kev](https://github.com/jaredpalmer/kev) von Jared Palmer geht anders vor. Ein Kev-Modell
liest einen **Zustand** (einen Text oder ein JSON-Objekt) und eine Menge **typisierter
Fragen** dazu:

- `choice`: eine von mehreren Optionen wählen;
- `score`: eine geordnete Stufe, zum Beispiel wie dringend;
- `noul`: Ja oder Nein.

Für jede Frage gibt das Modell eine Wahrscheinlichkeit pro Option zurück. Es erzeugt
keinen Text. Ein kleiner Pointer-Head bewertet jede Option gegen die Frage in **einem
Forward Pass** des Modells. Die Wahrscheinlichkeiten sind kalibriert: Sagt das Modell
0,9, liegt es in etwa neun von zehn Fällen richtig.

Kev-0.8B ist auf Englisch gut. Auf Portugiesisch und Arabisch nicht. Bei den Intents
eines portugiesischen Sprachassistenten wählt es bei 51 % der Anfragen den richtigen
Intent. Bei den arabischen Anfragen des MASSIVE-Datensatzes wählt es bei 43,5 % den
richtigen Intent. Wir brauchten dasselbe Werkzeug in den beiden Sprachen, in denen wir
am meisten arbeiten, und haben deshalb zwei Modelle trainiert: **Jevásio** für
europäisches Portugiesisch und **Jevhakim** für Arabisch.

## Wie wir sie trainiert haben

Beide Modelle starten vom selben Backbone, `Qwen/Qwen3.5-0.8B-Base`. Das Backbone bleibt
eingefroren. Ein LoRA-Adapter (11,3 Millionen trainierbare Parameter bei Jevásio) und
Kevs Pointer-Head lernen die Aufgabe. Das Training eines kleinen Adapters auf einem
eingefrorenen Modell hat einen Vorteil: Das Training des 0.8B-Modells dauert Stunden auf
einer Consumer-GPU, nicht Tage auf einem Cluster.

Die eigentliche Arbeit lag bei den Daten. Ein Entscheidungsmodell lernt aus Fragen mit
bekannten Antworten, und niemand veröffentlicht einen Datensatz typisierter Fragen auf
europäischem Portugiesisch. Es gibt aber viele annotierte Datensätze, die wir in Fragen
umwandeln können:

- Ein Intent-Datensatz wird zu einer `choice`-Frage: „Welche dieser Anfragen stellt der
  Nutzer?“, mit einer Option pro Intent.
- Ein Sentiment-Datensatz wird zu einer `score`-Frage.
- Ein Nachrichtenarchiv mit Ressorts wird zu „Aus welchem Ressort stammt dieser Artikel?“
- Ein Parlamentsprotokoll wird zu „Wie hat diese Partei abgestimmt?“
- Ein Datensatz mit portugiesischen Varietäten wird zu „Stammt dieser Text aus Portugal
  oder aus Brasilien?“

Jevásio-0.8B-V2 liest 267.950 auf diese Weise erzeugte portugiesische Anfragen sowie
12.576 englische Datensätze. Die englischen Datensätze verhindern, dass das Modell
vergisst, was Kev bereits wusste. 63 der Quellen bringen ihre eigenen Labels mit. Ein
Teacher-Modell, AMALIA-9B, hat den Rest annotiert.

Für Jevhakim haben wir eine strengere Regel aufgestellt: **Kein Modell schreibt ein
Label**. Die 442.627 Trainingsanfragen stammen aus 58 öffentlichen arabischen Quellen,
deren Labels von Menschen oder durch das Design der Quelle stammen. Die Quellen decken
Modernes Hocharabisch und die Dialekte ab: Dialekterkennung, Sarkasmus, beleidigende
Sprache und Hassrede, Faktenprüfung, Propaganda, Sentiment, Entailment, Übersetzungspaare
und Intent-Routing.

Manche Quellen teilen sich Zeilen. Mehrere arabische Twitter-Datensätze enthalten
dieselben Tweets mit unterschiedlichen Labels. Steht ein Tweet in den Trainingsdaten
einer Quelle und in den zurückgehaltenen Daten einer anderen, ist der Testwert
verfälscht. Der Build hat 9.800 solcher Zeilen gefunden und aus dem Trainings-Split
entfernt.

## Funktioniert es?

Auf einem zurückgehaltenen portugiesischen Testset mit 37.972 Anfragen beantwortet
Jevásio-0.8B-V2 77,5 % der Fragen richtig. Die erste Version lag bei 66,0 %. Der
Kalibrierungsfehler (ECE) beträgt 0,016, das heißt, seine Wahrscheinlichkeiten sind
ehrlich.

Bei Jevhakim hat das arabische Testset 141.217 Fragen. Es enthält 22 Quellen, die das
Modell im Training nie gesehen hat.

| | Kev-0.8B | Jevhakim-0.8B |
| :--- | ---: | ---: |
| Genauigkeit | 0,503 | 0,661 |
| Anteil der Fragen, die mit Konfidenz ≥ 0,9 beantwortet werden | 0,050 | 0,366 |
| Genauigkeit bei diesen Fragen | 0,926 | 0,940 |

Die letzten beiden Zeilen sind für den praktischen Einsatz die wichtigen. Jevhakim ist
sich bei einer von drei Fragen sicher (0,9 oder mehr), und wenn es sich sicher ist, liegt
es in 94 % der Fälle richtig. Kev ist sich bei einer von zwanzig Fragen sicher. So kann
man die sicheren Antworten direkt durchleiten und nur den Rest an einen Menschen geben.

<picture>
  <source srcset="/blog/jevasio/jevhakim-per-source-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/jevasio/jevhakim-per-source-light.svg" alt="Punktdiagramm der Genauigkeit pro arabischer Testquelle für Kev-0.8B und Jevhakim-0.8B. Jevhakim liegt bei jeder trainierten Quelle höher, zum Beispiel arafacts von 0,097 auf 0,763, und etwas niedriger bei den ungesehenen belebele_ar und arabic_mmlu." width="800" loading="lazy">
</picture>

Einige Aufgaben haben sich stark verändert. Manche Quellen prüfen, ob eine arabische
Behauptung wahr ist: Kev erreichte bei arafacts 0,097, Jevhakim erreicht 0,763. Die
Erkennung unsicherer Prompts (Guardrail) stieg von 0,392 auf 0,894. Übersetzungspaare
auf Ägyptisch-Arabisch stiegen von 0,614 auf 0,980. Bei zwei Quellen, die es im Training
nie gesehen hat, belebele_ar und arabic_mmlu (Leseverständnis und Prüfungsfragen), liegt
Jevhakim leicht unter Kev.

## Was man damit tun kann

### Ein Support-Postfach sortieren

Hier ist die Nachricht des Shops, mit zwei Fragen. Der Code verwendet den Kev-Client und
einen lokalen Kev-Server, auf dem Jevásio läuft:

```python
from typesafe_sdk import Choice, Noul, TypeSafeClient

client = TypeSafeClient(api_key="local", base_url="http://127.0.0.1:8008", model="kev-latest")
response = client.system_one(
    state={"request": "Fui cobrado duas vezes pela encomenda 1182. Podem devolver uma das cobranças?"},
    questions={
        "team": Choice(instructions="Que equipa deve tratar deste pedido?",
                       criteria={"billing": "Cobranças e reembolsos",
                                 "shipping": "Entregas",
                                 "returns": "Trocas"}),
        "urgent": Noul(instructions="Este pedido precisa de resposta hoje?"),
    },
)
print(response.choices["team"].choice, response.nouls["urgent"].noul)
```

Die Schlüssel schreibt man auf Englisch und die Werte auf Portugiesisch, wie in den
Trainingsdaten. Die [Model Card](https://huggingface.co/TigreGotico/jevasio-0.8b-v2)
zeigt, wie man den Server startet.

### Arabischen Text moderieren und prüfen

Zu den Trainingsquellen von Jevhakim gehören beleidigende Sprache, Cybermobbing,
Hassrede, Propaganda und prüfenswerte Behauptungen, im Hocharabischen und in den
Dialekten. Ein einziges Modell beantwortet all diese Fragen. Man muss nicht pro Aufgabe
einen eigenen Klassifikator trainieren und bereitstellen. Der Trainingsdatensatz ist
öffentlich als
[jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions)
verfügbar, sodass man genau sehen kann, welche Aufgaben das Modell kennt.

## Ausprobieren

Jedes Modell hat einen Demo-Space:
[Jevásio](https://huggingface.co/spaces/Jarbas/jevasio) und
[Jevhakim](https://huggingface.co/spaces/Jarbas/jevhakim). Wir haben echte Anfragen mit
vier Optionen geschickt (Wetter, Timer, Musik, Wecker):

| Anfrage | Antwort | Wahrscheinlichkeit |
| :--- | :--- | ---: |
| Vai chover amanhã em Lisboa? | weather | 0,983 |
| Põe um temporizador de dez minutos | timer | 0,989 |
| Acorda-me às sete da manhã | alarm | 0,994 |
| كيف الطقس في الرياض اليوم؟ | weather | 1,000 |
| شغل لي أغنية لفيروز | music | 1,000 |
| صحيني الساعة سبعة الصبح | alarm | 0,982 |

Eine Anfrage bei warmem Start dauert auf der GPU des Space 243 bis 323 ms. Ein Kaltstart
dauert einige Sekunden.

## Wo sie scheitern

Die Ja/Nein-Fragen sind die Schwachstelle. Bei „quero trocar“ („ich möchte umtauschen“)
gibt Jevásio auf „Verlangt der Kunde eine Erstattung?“ 0,514. Das ist ein Münzwurf, keine
Antwort. Jevhakim gibt auf „Ist der Kunde verärgert?“ 0,318 bei einem Text, der
offensichtlich verärgert ist.

Jevásio gewinnt bei Aufgabentypen, auf die es nicht trainiert wurde, fast nichts (0,477
auf 0,479). Jevhakim ist bei neuen Aufgabentypen überkonfident (ECE 0,09 bis 0,21);
prüfen Sie seine Wahrscheinlichkeiten also, bevor Sie ihnen bei einer neuen Aufgabe
vertrauen. Für die einzelnen arabischen Dialekte haben wir keine Genauigkeitswerte.

Auch die Lizenz ist eine Grenze. Die Trainingsdaten stehen unter Share-Alike und sind
nicht kommerziell nutzbar, daher stehen beide Modelle unter CC BY-NC-SA 4.0. Für die
kommerzielle Nutzung ist Kev-0.8B (Apache-2.0) der richtige Weg.

## Herunterladen

- Modelle: [jevasio-0.8b-v2](https://huggingface.co/TigreGotico/jevasio-0.8b-v2),
  [jevasio-4b-v2](https://huggingface.co/TigreGotico/jevasio-4b-v2),
  [jevhakim-0.8b](https://huggingface.co/TigreGotico/jevhakim-0.8b) und
  [jevhakim-4b](https://huggingface.co/TigreGotico/jevhakim-4b).
- Datensätze: [jevasio-decisions-v2](https://huggingface.co/datasets/TigreGotico/jevasio-decisions-v2)
  und [jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions).
- Alle oben genannten Zahlen gelten für die 0.8B-Modelle.
