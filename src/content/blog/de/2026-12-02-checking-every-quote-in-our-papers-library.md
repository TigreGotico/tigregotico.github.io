---
title: "Jedes Zitat in einer Papers-Bibliothek prüfen"
description: "Unsere Sprachregeln verweisen auf Wörterbücher, Grammatiken und Fachaufsätze, die wir als Dateien gespeichert haben. Eine Quellenangabe ist nur so gut wie das Zitat, das sie trägt. Wir haben jedes geprüfte Zitat in seiner gespeicherten Datei gesucht: 164 von 164 Prüfstrings waren vorhanden. Das Audit hat auch gezeigt, wo Bibliothek und Index falsch waren."
date: 2026-12-02
lang: de
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Linguistics"
  - "Citations"
  - "Datasets"
  - "Quality"
  - "FOSS"
draft: false
---

## Jedes Zitat in einer Papers-Bibliothek prüfen

Eine Regel für eine Sprache sagt zum Beispiel, wie ein Wort betont oder wie eine Zahl laut gelesen wird. Wir vertrauen einer solchen Regel erst, wenn sie eine Quelle hat. Die Quelle ist eine Seite aus einem Wörterbuch, einer Grammatik oder einem Fachaufsatz. Wir speichern diese Seite als Datei in einer Papers-Bibliothek und ergänzen eine Indexzeile mit dem Zitat und seiner Fundstelle.

Die Bibliothek ist nur nützlich, wenn die Zitate stimmen. Ein falsches Zitat schickt eine Regel in die falsche Richtung, und niemand bemerkt es, weil die Quellenangabe vollständig aussieht. Deshalb haben wir die Bibliothek und die Urteile geprüft, die wir an die Verantwortlichen der Regeln geschickt haben.

### Wie die Prüfung funktioniert

Die Prüfung ist eine Suche, kein Urteil. Jedes Zitat wird in der gespeicherten Datei gesucht.

- **HTML-Seiten.** Wir entfernen die Script- und Style-Blöcke und die Tags, dekodieren die Entitäten und fassen Leerraum zusammen. Dann suchen wir. Eine zweite Suche ignoriert den Leerraum vor Satzzeichen und die Art des Apostrophs.
- **Wörterbuchseiten mit Tabs.** Eine französische Wörterbuchseite hält alle ihre Tabs als Daten in einem Script-Block. Eine Suche im bereinigten Text findet sie nicht, deshalb durchsuchen wir zusätzlich die Rohdatei.
- **PDF-Dateien.** Wir extrahieren den Text seitenweise. So erhalten wir sowohl die PDF-Seite als auch die gedruckte Seitenzahl, und beide unterscheiden sich oft.
- **Seitenbilder.** Eine Person liest das gespeicherte Bild.
- **Der Index.** Wir lösen jeden Link in jeder Ordnernotiz zu einer Datei auf.

### Was die Zahlen sagen

Die Tabelle zeigt den Stand der Bibliothek am Tag des Audits. Spätere Korrekturen verändern die Zahlen, daher liefert der Lint heute andere Werte.

| Prüfung | Einträge | Ergebnis |
| :--- | :--- | :--- |
| Prüfstrings aus Urteilsmeldungen | 164 | 164 in der gespeicherten Datei gefunden |
| Seitenzahlen von PDF-Zitaten in Urteilen | 16 | 13 richtig, 3 falsch |
| Zitate und Seiten in einer Quellentabelle | 15 | 15 Zitate gefunden; 2 Zeilen nennen eine PDF-Seite als gedruckte Seite |
| Urteile, die an Seitenbildern gelesen wurden | 6 | 4 richtig, 1 nicht belegt, 1 nicht entschieden |
| Zitate in «» in Indexzeilen | 537 | 467 gefunden; 31 weitere gefunden, wenn Satzzeichen und Markup ignoriert werden; 39 vom Skript nicht gefunden |
| Links in Ordnernotizen | 3305 | 8 ohne Datei, 2 auf eine Datei in einem anderen Ordner |
| Dateien ohne Indexzeile | 124 | zu beheben |

Die Zitate selbst halten gut stand. Alle 164 Prüfstrings stehen in den gespeicherten Dateien. Von den 39 Indexzitaten, die das Skript nicht gefunden hat, haben wir 15 von Hand gelesen. Eines ist ein echtes Fehlzitat. Die anderen sind OCR-Text, Beschriftungen oder verneinende Aussagen. Die übrigen 24 waren beim Audit nicht gelesen.

Die Schwachstellen liegen rund um die Zitate. Drei von 16 Seitenzahlen waren falsch, weil eine PDF-Seite nicht die gedruckte Seite ist. Eines von sechs Urteilen, die auf einem Seitenbild beruhten, sagte mehr, als die Seite zeigt. Unter 2936 Indexzeilen enthalten 523 nur einen Link, ohne Quellenangabe, URL oder Aussage.

Das Audit fand vier schwerwiegende Mängel. Erstens ein Urteil, das sagte, ein Zitat stehe nicht auf einer Seite, obwohl es dort stand. Es steckte in den rohen Tab-Daten, die der bereinigte Text verbirgt. Zweitens ein Zitat in einer Indexzeile, das nicht in seiner Datei steht. Drittens eine Fehlerseite („403 - Forbidden“), die als Beleg dafür indexiert war, dass ein Wort keinen Eintrag hat. Viertens ein Konflikturteil, das die gespeicherte Seite nur zum Teil stützt.

### Wozu das dient

Das Audit gibt jedem Mangel einen Pfad, den gesuchten String und das Ergebnis, sodass die Verantwortlichen die Suche in einer Minute wiederholen können. Jeder Befund wurde zu einer Aufgabe für die Arbeit an `citations`. Nach jeder Änderung an der Bibliothek führen wir den Lint `papers_lint.py --quotes` aus. Er gibt die Zitate aus, die er nicht findet.

Der Grundsatz hinter dem Audit ist einfach. Eine Quellenangabe ist eine Behauptung, die eine Person prüfen kann. Wenn die Prüfung fehlschlägt, korrigieren wir das Urteil, nicht das Zitat.
