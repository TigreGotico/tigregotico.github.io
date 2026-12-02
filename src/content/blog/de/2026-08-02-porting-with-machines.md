---
title: "Portieren mit Maschinen, und die Lizenzfrage, die wir nicht beantworten konnten"
description: "Wir haben mehrere C-, C++- und Java-Programme (das G2P von espeak-ng, Cotovía, AhoTTS, HermiT) als reines Python neu geschrieben, mit einer KI als Leserin des Quellcodes und einem Menschen als Dirigenten. Niemand auf unserer Seite hat die Originale gelesen. Das wirft zwei Fragen auf: Kann das Ergebnis überhaupt Eigentum sein, und ist es ein abgeleitetes Werk? Wir behielten die ursprünglichen Lizenzen, weil das billiger war als die Antwort. Wir halten die Frage weiterhin für offen."
date: 2026-08-02
lang: de
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "FOSS"
  - "Licensing"
  - "Open Source"
  - "Python"
  - "G2P"
draft: false
---

Wir haben einige alte Programme in Python neu geschrieben. Jedes ist hier neben dem
Original verlinkt, aus dem es entstand. Das G2P-Frontend von
[espeak-ng](https://github.com/espeak-ng/espeak-ng) wurde zu
[espyak](https://github.com/TigreGotico/espyak). Die galicischen und spanischen
Transkriptionsregeln von [Cotovia](https://gtm.uvigo.es/en/transfer/software/cotovia/)
wurden zu [pycotovia](https://github.com/TigreGotico/pycotovia). Die baskische
Sprachverarbeitung von [AhoTTS](https://github.com/aholab/AhoTTS) wurde zu
[ahotts-g2p](https://github.com/TigreGotico/ahotts-g2p) und
[pyAhoTTS-Iparrahotsa](https://github.com/TigreGotico/pyAhoTTS-Iparrahotsa). Der
N3-Reasoner [EYE](https://github.com/eyereasoner/eye) wurde zu
[pyeye](https://github.com/TigreGotico/pyeye), und der OWL-2-DL-Reasoner
[HermiT](http://www.hermit-reasoner.com/) wurde zu
[pyhermit](https://github.com/TigreGotico/pyhermit). C, C++ und Java, die meisten
älter als zehn Jahre.

Der Grund war gewöhnlich. Ein C-Programm, das Galicisch phonemisiert, ist
ausgezeichnet, bis man es in einem Python-Sprachstack auf einem ARM-Board einsetzen
will: ein Compiler, eine Toolchain, Cross-Kompilierung, eine Subprozess-Grenze, über
die man Text übergeben muss. Ein Java-Reasoner braucht eine JVM; reines Python
braucht `pip install`, und man kann die Datei öffnen, die entscheidet, wo die
Betonung liegt, und sie ändern.

Die Portierungen liefen halbautonom: Eine KI las den Originalquelltext und schrieb
das Python, ein Mensch lenkte die Arbeit und prüfte die Ausgabe gegen die
Original-Binärdatei. Bei mehreren Portierungen hat auf unserer Seite nie jemand den
Originalquelltext gelesen. Das Modell hat ihn gelesen, und wir haben die Diffs und
die Paritätstests gelesen.

Daraus folgt eine Frage, die wir nicht beantworten konnten: **Ist das Ergebnis ein
abgeleitetes Werk, und wem gehört es?**

Wir sind Ingenieure. Nichts hier ist Rechtsberatung, und wir sind nicht qualifiziert,
sie zu geben: Dies ist die Beschreibung einer Entscheidung, die wir getroffen haben,
und der Gründe dafür.

## Zwei Fragen, die ständig vermischt werden

Eine Neuimplementierung durch Lesen des Quelltextes ist nicht neu. Neu ist die
Anordnung: Der Leser ist eine Maschine, der Implementierer ist dieselbe Maschine,
und die Menschen im Ablauf haben das Original nie gesehen.

Es gibt hier zwei unabhängige Fragen, die fast immer zu einer verschmolzen werden,
obwohl man die eine mit Ja und die andere mit Nein beantworten kann.

1. **Kann die Ausgabe überhaupt jemandem gehören?** Das Urheberrecht knüpft an
   Werke mit Urhebern an. Wenn eine Maschine den Code erzeugt hat, wer ist dann der
   Urheber?
2. **Ist die Ausgabe eine Ableitung der Eingabe?** Wer auch immer der Urheber ist,
   falls es einen gibt: Verletzt das Ergebnis das Original?

Ein **abgeleitetes Werk** ist ein Werk, das auf einem bestehenden Werk beruht, etwa
eine Übersetzung oder eine Portierung. **Copyleft**-Lizenzen (die GPL-Familie)
erlauben es, Code zu verwenden und zu ändern, unter der Bedingung, dass das
Weitergegebene unter denselben Bedingungen bleibt. **Permissive** Lizenzen (MIT,
Apache-2.0, BSD) erlauben es, das Ergebnis in proprietärer Software auszuliefern.
Die **LGPL** liegt zwischen beiden.

## Erste Frage: Gibt es einen Urheber?

Das Urheberrecht braucht einen menschlichen Urheber. Das US Copyright Office
vertritt das durchgehend in seinen
[Leitlinien zu KI](https://copyright.gov/ai/ai_policy_guidance.pdf), und in
[*Thaler v. Perlmutter*](https://media.cadc.uscourts.gov/opinions/docs/2025/03/23-5233.pdf)
stimmte der D.C. Circuit zu: Der Copyright Act „verlangt, dass jedes schutzfähige
Werk zunächst von einem Menschen geschaffen wird" (No. 23-5233, D.C. Cir., 18. März
2025). Der Supreme Court [lehnte die Annahme der Revision ab](https://www.scotusblog.com/cases/thaler-v-perlmutter/)
(certiorari denied) am 2. März 2026 und ließ diese Entscheidung bestehen. Der
europäische Maßstab kommt zu einem ähnlichen Ergebnis: Schutz setzt die „eigene
geistige Schöpfung des Urhebers" voraus, und die setzt einen Urheber voraus, der
schöpft.

Keine der beiden Quellen sagt, KI-gestützte Werke seien nicht schützbar. Sie sagen
nur, dass nicht geschützt ist, was eine Maschine allein erzeugt, und wo die Grenze
liegt, hängt davon ab, wie viel ein Mensch beigetragen hat: In unseren Portierungen
war der Beitrag real, aber gering. Wir wählten das Ziel, strukturierten das Paket
und beurteilten die Paritätsfehler. Es ist nicht offensichtlich, dass uns das zu
Urhebern der Transkriptionsregeln macht.

Daraus entsteht ein unbequemer Gegenstand: Eine Lizenz ist die Erteilung einer
Erlaubnis durch einen Rechteinhaber. Wenn niemand Rechte an der Ausgabe hält, ist die
Lizenzdatei im Wurzelverzeichnis des Repositorys Dekoration, und das Argument beißt
sich in den Schwanz. Wer argumentiert, maschinell erzeugter Code gehöre niemandem,
argumentiert, dass seine eigenen Veröffentlichungsbedingungen nicht durchsetzbar
sind, noch bevor er in die Nähe der Bedingungen des Originals kommt.

## Zweite Frage: Ist es abgeleitet?

Diese Frage kümmert sich nicht darum, wer der Urheber ist. Eine Verletzung hängt vom
Zugang zum Original ab und von einer wesentlichen Ähnlichkeit mit seinem
geschützten **Ausdruck**, also der besonderen Art, wie das Ding geschrieben wurde,
nicht mit dem, was es tut. Wir hatten Zugang: Das Modell las den Quelltext, und
dieser Teil ist unstrittig.

Beim Teil der Ähnlichkeit wiegt der Wechsel der Sprache weniger, als man erwartet.
Die Übersetzung eines Romans ist ein abgeleitetes Werk; der Sprachwechsel entkräftet
den Vorwurf des wörtlichen Kopierens, aber nicht den Vorwurf, Struktur übernommen zu
haben: die Reihenfolge der Transformationen, die Zerlegung in Funktionen, die Form
der Regeltabellen.

Auch ein Werkzeug wäscht nichts rein: Wer eine Kopie anordnet und das Ergebnis
ausliefert, hat sie gemacht, und „das Modell hat es geschrieben" ist keine bessere
Verteidigung als „der Compiler hat es ausgegeben".

## Das stärkste Argument der Gegenseite

Es gibt ein ernstes Argument dafür, dass eine sprachübergreifende Neuimplementierung
in Ordnung ist. In
[*SAS Institute v World Programming*](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62010CJ0406)
(EuGH, C-406/10, 2. Mai 2012) entschied das Gericht, dass „weder die Funktionalität
eines Computerprogramms noch die Programmiersprache und das Format der
Datendateien, die in einem Computerprogramm verwendet werden, um bestimmte seiner
Funktionen zu nutzen, eine Ausdrucksform dieses Programms darstellen". Die
[Softwarerichtlinie](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32009L0024)
sagt in Artikel 1 Absatz 2 dasselbe: „Ideen und Grundsätze, die irgendeinem Element
eines Computerprogramms zugrunde liegen, einschließlich der Ideen und Grundsätze,
die seinen Schnittstellen zugrunde liegen, sind nicht im Sinne dieser Richtlinie
urheberrechtlich geschützt." Das Gericht entschied auch, dass ein Lizenznehmer das
Funktionieren eines Programms beobachten, untersuchen oder testen darf, um die
zugrunde liegenden Ideen zu ermitteln, und sie neu implementieren darf.

Das heißt: Was ein Phonemisierer *tut*, nämlich diese Graphemfolge in jenes Phonem
umzuwandeln, gehört niemandem. Die galicischen Betonungsregeln sind Tatsachen über
das Galicische, und die direkte Semantik von OWL 2 ist eine veröffentlichte
W3C-Spezifikation. Eine Neuimplementierung, die Verhalten statt Ausdruck
reproduziert, ist rechtmäßig, und ein Neuschreiben über Sprachgrenzen liegt viel
weiter von einer Verletzung entfernt als ein Copy-and-paste.

Die Lücke zwischen diesem Argument und unserer Lage ist der Quelltext: *SAS* handelt
vom Untersuchen des Verhaltens, und unser Modell hat den Code gelesen.

## Der Präzedenzfall, den es schon gibt, und wie weit er reicht

Das Argument „Maschinenausgabe hat keinen Urheber, also entsteht kein Urheberrecht"
ist kein Gedankenexperiment: Modelldestillation und synthetische Trainingsdaten
beruhen beide darauf, branchenweit. Die klarste öffentliche Aussage ist
[Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), ein weit verbreitetes
offenes TTS-Modell, dessen Karte angibt, es sei ausschließlich mit permissiven oder
nicht urheberrechtlich geschützten Audiodaten trainiert worden. Unter den zulässigen
Quellen steht:

> Synthetic audio generated by closed TTS models from large providers

mit einer Fußnote auf die
[KI-Leitlinien](https://copyright.gov/ai/ai_policy_guidance.pdf) des US Copyright
Office: Maschinenausgabe hat keinen menschlichen Urheber, also besteht nichts, was
man durch Training darauf verletzen könnte. Das Modell erscheint unter Apache-2.0,
und die Karte schließt auch synthetisches Audio von *offenen* TTS-Modellen und
eigene Stimmklone aus, ein Zeichen, dass die Autoren herausgearbeitet haben, wo das
Argument endet.

Dieser Präzedenzfall löst die andere Hälfte des Problems nicht. Das Argument von
Kokoro betrifft die **Eingabe**: Was sie verbrauchten, war selbst maschinell erzeugt,
also trug es nach ihrer Behauptung von Anfang an kein Urheberrecht. Unsere Lage ist
das Spiegelbild: Was wir verbrauchten, das C von espeak-ng, das C++ von Cotovia und
das Java von HermiT, ist von Menschen geschrieben und urheberrechtlich geschützt,
mit benannten Urhebern an benannten Universitäten. Was herauskam, ist maschinell
geschrieben. Das Argument trifft also unsere Ausgabe, nicht unsere Eingabe, und
reicht nicht flussaufwärts.

Es gibt eine weitere Asymmetrie: Kokoros verbleibendes Risiko, wenn überhaupt, ist
vertraglich und nicht urheberrechtlich, und diese Pflicht besteht auch dort fort,
wo das Urheberrecht endet. Copyleft funktioniert nicht so. Niemand klickt bei der
GPL auf „Ich stimme zu", und sie bindet nur, wenn das, was man gemacht hat, ein
abgeleitetes Werk ist.

Es fällt also auf die Frage zurück, die niemand beantwortet hat. Wenn eine
sprachübergreifende, maschinell geschriebene Neuimplementierung kein abgeleitetes
Werk ist, wurde die GPL nie berührt. Wenn sie eines ist, galt sie von der ersten
Zeile an. Einen dritten Zustand gibt es nicht.

## Clean Rooms, und ob zwei Modelle einen ergeben

Die klassische Antwort auf dieses Problem ist das Clean-Room-Verfahren: Ein Team
liest das Original und schreibt eine funktionale Spezifikation dessen, was das
Programm tut, und ein zweites Team, das das Original nie gesehen hat, implementiert
nur nach dieser Spezifikation. So wurde das PC-BIOS neu implementiert, und deshalb
hielt es stand.

Der naheliegende moderne Schritt lässt ein Modell lesen und beschreiben und ein
anderes Modell mit frischem Kontext implementieren, strukturell dasselbe Verfahren.
Es hat die richtige Form, aber ein Clean Room ist kein technisches Konstrukt, sondern
ein **Beweiskonstrukt**, dessen ganzer Wert darin besteht, jemandem, der von Betrug
ausgeht, die Trennung nachzuweisen. Die Zwei-Modelle-Version bedeutet nur dann etwas,
wenn die Disziplin hält:

- Die beiden Seiten teilen nie Kontext. Nicht „wir haben ihm gesagt, es soll
  vergessen", sondern getrennte Läufe, getrennte Protokolle.
- Die Spezifikation enthält Verhalten und sonst nichts. Kein Pseudocode, der den
  Kontrollfluss des Originals spiegelt. Keine Bezeichnernamen. Keine Funktionsreihenfolge.
  Das ist Ausdruck, und eine Spezifikation voller solcher Dinge ist das Original im
  Kostüm.
- Die Aufzeichnungen beider Seiten werden aufbewahrt, denn ein Clean Room, den man
  nicht belegen kann, ist eine Geschichte.

Wenn die lesende Seite Struktur ausgibt, geht die Kontamination direkt durch, und man
hat ein abgeleitetes Werk mit zusätzlichen Schritten und einer größeren Token-Rechnung.

Wir haben das nicht getan: Das implementierende Modell las den Quelltext direkt.
Deshalb steht in der README von pycotovia öffentlich:

> Because the implementing AI **read the GPL source**, this is **not a
> clean-room reimplementation** and we make no such claim. It is a
> source-derived port.

Wir haben das lieber aufgeschrieben, als es später beantworten zu müssen.

## Was wir getan haben

Wir behielten die Lizenzen der Originale: Copyleft hinein, Copyleft heraus;
permissiv hinein, permissiv heraus. `espyak` steht unter GPL-3.0-or-later wie
espeak-ng; das ist nicht einmal ein schwieriger Fall, denn es enthält die eigenen
Datendateien von espeak-ng unverändert (`dictsource`, `phsource`, `lang`), und keine
Theorie der Urheberschaft berührt unverändert kopierte Dateien. `pycotovia` steht
unter GPL-3.0 wie Cotovia (GPL-3.0+). `ahotts-g2p` und `pyAhoTTS-Iparrahotsa` stehen
unter GPL-3.0 wie AhoTTS. `pyeye` steht unter MIT wie EYE. `pyhermit` steht unter
LGPL-3.0 wie HermiT.

Wir taten das nicht, weil wir festgestellt hätten, dass es nötig war, sondern weil
die Asymmetrie die Entscheidung traf, ohne die Antwort zu brauchen: Copyleft kostet
uns hier fast nichts, während eine permissive Lizenz auf etwas, das Copyleft hätte
sein müssen, der schlimmere Fehler ist, spät und öffentlich entdeckt, nachdem andere
auf Bedingungen aufgebaut haben, die wir nicht anbieten durften.

Auf diese Asymmetrie lohnt es sich allgemein zu achten: Niemand beschwert sich, wenn
eine strukturelle Portierung eines LGPL-Originals bei der Übersetzung stillschweigend
zu Apache-2.0 wird. Beim Durchgang durch die ganze Menge fanden wir zwei solche
Fälle, beide undramatisch: einen Wrapper, der Apache-2.0 angab, obwohl das Original
MIT ist, und Repositorys, deren README eine Lizenz nannte, zu der es keine Datei gab.
Man prüft, korrigiert, was zu korrigieren ist, und die interessante Frage bleibt
offen.

Man muss das Recht nicht klären, um diese Entscheidung zu treffen; man nimmt den
Zweig, auf dem ein Irrtum verkraftbar ist.

## Dieselbe Frage, in die andere Richtung

Dieselbe Logik gilt für Code, den wir erhalten: Jemand öffnet einen Pull Request, den
ein Modell geschrieben hat, und die Frage ist, was er uns damit gewährt.

Die meisten Projekte lösen das mit dem
[Developer Certificate of Origin](https://developercertificate.org/): die Zeile
`Signed-off-by:`, die bescheinigt, dass man den Beitrag selbst geschrieben hat oder
dass er aus einer kompatiblen Quelle stammt, die einzureichen man berechtigt ist. So
stellen der Linux-Kernel und QEMU fest, woher ihr Code kommt.

Bei einem maschinell geschriebenen Patch trifft keine der beiden Alternativen ohne
Weiteres zu: Wenn Maschinenausgabe kein Urheberrecht trägt, hält der Beitragende
keine Rechte daran. Wenn sie stattdessen aus Trainingsdaten abgeleitet ist, gehören
die Rechte demjenigen, der diese Daten geschrieben hat. So oder so kann man nicht
gewähren, was man nicht hält, und die Unterschrift, obwohl nicht unehrlich,
überträgt etwas, das nie das Eigene war.

Die Folgen unterscheiden sich stark. Im ersten Fall kann Material, das niemandem
gehört, von jedem verwendet werden, aber Copyleft kann nicht an Material haften, das
kein Urheberrecht trägt. Ein GPL-Projekt, das maschinell geschriebene Patches
aufnimmt, sammelt also stillschweigend Teile an, die seine eigene Lizenz
möglicherweise nicht erreicht. Der zweite Fall hat Zähne: Wenn ein Modell
auswendig gelernte Trainingsdaten wörtlich wiedergibt, was bei Redewendungen häufiger
vorkommt als bei neuer Logik, hat man fremden urheberrechtlich geschützten Code auf
die Zusicherung eines Beitragenden hin akzeptiert, der keine Möglichkeit hatte, ihn
zu prüfen, und das trifft die Projekte mit der sorgfältigsten Herkunftsprüfung am
härtesten.

Debian arbeitet daran. Eine
[allgemeine Abstimmung über die Nutzung von LLMs](https://www.debian.org/vote/2026/vote_002)
erreichte im Juli 2026 die Diskussionsphase, mit Optionen vom völligen Verbot
LLM-gestützter Beiträge bis zur Erlaubnis unter Offenlegung und Verantwortung, und
nichts ist entschieden. Auch ein
[früherer Versuch 2024](https://lwn.net/Articles/972331/) endete ohne Beschluss: Der
Einwand war nicht, dass die Sorge unbegründet sei, sondern dass eine Regel, die
niemand durchsetzen kann, nicht annehmenswert ist.

Wir sind schlecht platziert, um streng zu sein: Wir liefern Portierungen aus, die ein
Modell geschrieben hat, und ein Projekt, das maschinell geschriebenen Code
veröffentlicht, aber maschinell geschriebene Beiträge ablehnt, vertritt zwei
unvereinbare Positionen zugleich.

Lizenzierung ist nicht die einzige Achse, entlang der dieses Argument läuft, auch
wenn sie die ist, um die es in diesem Beitrag geht. Codeberg nahm im Juli 2026 zwei
von den Mitgliedern gebilligte Anträge an und
[legte seine Begründung dar](https://blog.codeberg.org/protecting-our-floss-commons-from-llms.html),
fast ohne Lizenzen zu erwähnen: Energie- und Hardwarekosten, Crawler-Verkehr,
unbetreute Wegwerfprojekte und die Prüflast, die Patches mit geringem Aufwand den
Betreuern aufbürden. Das ist getrennt von der Frage, ob der Code lizenziert werden
kann. Debian stimmt über die erste ab und ist zu keinem Schluss gekommen; Codeberg
hat zur zweiten gehandelt.

## Der Teil, den wir nicht als geklärt ausgeben werden

Vielleicht hätten wir nichts davon tun müssen.

Man nehme die drei Argumente zusammen. Funktionalität ist nicht geschützt; der EuGH
hat das direkt gesagt. Rein maschinell erzeugte Ausgabe hat womöglich keinen
menschlichen Urheber, also gibt es womöglich kein neues Urheberrecht, um das man sich
sorgen müsste, und, unangenehm, auch keines von uns. Und ein Zwei-Modelle-Verfahren,
das mit echter Disziplin läuft, könnte ein echter Clean Room sein, wobei die
Portierung nie geschützten Ausdruck berührt hätte.

Wenn alle drei zutreffen, hätten sich einige dieser Portierungen mit gutem Gewissen
permissiv lizenzieren lassen. Wenn keines zutrifft, war unsere vorsichtige Wahl
schlicht richtig. Wir wissen nicht, was gilt, wir haben es nicht getestet, und wir
wollen nicht der Fall sein, der es entscheidet.

Die Frage verschwindet nicht, wenn man sie ignoriert. Diese Art des Portierens wird
alltäglich, und es gibt sehr viel unbetreutes C, das es wert ist, dorthin gebracht zu
werden, wo man es pflegen kann. Jede dieser Portierungen steht vor denselben zwei
Fragen, und die meisten werden antworten, indem sie nicht fragen. So wird es jedes
Projekt halten, das einen Patch übernimmt, den es nicht selbst geschrieben hat, also
alle.
