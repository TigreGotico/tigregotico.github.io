---
title: "numtag: quanto sono vicine alla parità completa le lingue con un referente madrelingua?"
description: "numtag legge e scrive numeri in 56 lessici. Dodici lingue hanno un referente madrelingua che verifica le forme. Tutte e dodici leggono cardinali, ordinali e frazioni e hanno uno scrittore. Sul gold set leggono 2.720 righe su 2.737. In un benchmark separato, 50 celle su 138 hanno ancora una soglia minima sotto 0,95, per lo più nelle forme parlate."
date: 2026-12-02
lang: it
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "numtag"
  - "NLP"
  - "numbers"
  - "TTS"
  - "Localization"
  - "FOSS"
draft: false
---

## Perché una libreria di numeri ha bisogno di un madrelingua

Un assistente vocale deve dire "3500" in parole e deve leggere "tres mil quinientos" come 3500. In inglese entrambe le direzioni sembrano semplici. In altre lingue non lo sono. Il francese dice 93 come "quatre-vingt-treize" (quattro venti tredici). Il cabilo mette una piccola parola "d" tra le decine e le unità. L'hindi ha "साढ़े तीन हजार" per 3500, che significa "tre migliaia e mezzo".

Una libreria può copiare queste regole da una grammatica. Ma un madrelingua trova comunque le forme che il libro non riporta. Per questo dodici lingue di numtag hanno un referente madrelingua. Il referente verifica le forme, e ogni forma del lessico indica la propria fonte. Questo articolo pone una sola domanda: per queste dodici lingue, quanto è vicino numtag alla parità completa? Parità significa che ogni lingua legge cardinali, ordinali, frazioni e decimali, e che li scrive anche in parole.

## Come lo misuriamo

Usiamo due misure.

1. **Il gold set.** Ogni lingua ha un file di righe in `tests/gold/`. Una riga è corretta quando numtag trova le stesse menzioni, con la stessa posizione e lo stesso valore, della riga gold. I valori attesi provengono da fonti e da calcoli fatti a mano.
2. **Il dataset di benchmark.** Un dataset separato, `TigreGotico/numtag-benchmark`, fissato a una revisione, ha due tipi di compito. In un compito *read*, numtag deve trovare il numero in una frase. In un compito *speak*, numtag deve scrivere il valore come lo scrive la frase. Una riga speak *canonica* ha una sola forma tratta da una fonte, e la prima grafia di numtag deve coincidere con essa. Una riga speak *variante* ha una forma naturale che nessuna fonte sceglie, e può coincidere qualunque grafia. Ogni gruppo di righe (lingua, compito, tipo, livello) ha una soglia minima in `tests/hf_benchmark_floor.json`. Un test fallisce quando un punteggio scende sotto la sua soglia, e una soglia può solo salire.

Una soglia è un limite inferiore. Non è il punteggio del giorno. Qui usiamo le soglie perché sono i valori misurati che il repository conserva.

## Copertura: tutte e dodici hanno tutte e quattro le capacità

La tabella delle lingue di numtag elenca per prime le dodici lingue con referente. Tutte e dodici leggono cardinali, ordinali e frazioni, e tutte e dodici hanno uno scrittore. Il loro punteggio sul gold set:

| Lingua | Righe gold | Righe corrette | Quota |
|---|---|---|---|
| pt-PT | 479 | 474 | 99,0% |
| pt-BR | 470 | 465 | 98,9% |
| es-CO | 237 | 235 | 99,2% |
| fr-FR | 205 | 203 | 99,0% |
| it-IT | 194 | 191 | 98,5% |
| de-DE | 200 | 200 | 100,0% |
| nl-NL | 187 | 187 | 100,0% |
| da-DK | 181 | 181 | 100,0% |
| kab | 199 | 199 | 100,0% |
| hi-IN | 284 | 284 | 100,0% |
| bn-IN | 75 | 75 | 100,0% |
| mwr | 26 | 26 | 100,0% |

Insieme, le dodici lingue hanno 2.737 righe gold, e numtag ne legge correttamente 2.720. I gold set di bn-IN e mwr hanno solo 75 e 26 righe, quindi il loro 100% poggia su numeri piccoli. Restano aperte cinque righe in pt-PT, cinque in pt-BR, tre in it-IT, due in fr-FR e due in es-CO.

Un punteggio del 100% su un gold set scritto dal team non prova la parità completa. Le righe gold sono state anche la guida per le regole. Il dataset di benchmark è la prova più dura.

## Dove sono le lacune

Il file di benchmark ha 163 gruppi di righe. 138 di questi appartengono alle lingue con referente. Tra essi, 88 hanno una soglia di 0,95 o superiore e 50 hanno una soglia più bassa. Tutti e 50 sono in lingue con referente.

<picture>
  <source srcset="/blog/numtag/leader-parity-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/numtag/leader-parity-light.svg" alt="Barre orizzontali dei gruppi di benchmark per ogni lingua con referente, divise per soglia. Gruppi con soglia sotto 0,95: pt-PT 3 su 12, pt-BR 1 su 11, es-CO 4 su 13, fr 4 su 11, it 4 su 10, de 4 su 12, nl 5 su 12, da 3 su 12, hi 4 su 12, bn 5 su 12, kab 7 su 10, mwr 6 su 11." width="900" loading="lazy">
</picture>

Il divario non è uguale tra lingue e compiti.

- **Il portoghese è il più vicino.** pt-BR ha un solo gruppo sotto 0,95, con soglia 0,857 (speak, frazione, variante). pt-PT ne ha tre, il più basso a 0,925.
- **La lettura è più avanti della scrittura.** Le soglie più basse sono per lo più nei gruppi speak. Un parlante scrive lo stesso numero in più modi naturali, e numtag non li offre ancora tutti.
- **I decimali parlati sono il punto debole comune.** La soglia per i decimali varianti è 0,098 in es-CO, 0,142 in it, 0,209 in fr, 0,234 in nl e 0,5 in da. La correzione per es, fr, it e nl è un compito pianificato: scrivere il decimale parlato come un unico numero dopo la virgola.
- **Cabilo e marwari hanno più gruppi aperti.** kab ha 7 gruppi su 10 sotto 0,95, e la sua soglia per i decimali varianti è 0,0. mwr ne ha 6 su 11, e la sua soglia più bassa è 0,306. Per entrambe le lingue molte forme sono marcate SILVER, il che significa che nessuna fonte salvata fornisce ancora la forma. Il passo successivo pianificato è inviare ai referenti l'elenco SILVER in ordine, così che ogni risposta diventi una voce di lessico con citazione.
- **Bengalese e hindi** hanno gruppi bassi nel livello senza fonte. Il bengalese ne ha tre, a 0,285, 0,808 e 0,925; il più basso è il gruppo dei cardinali in lettura. L'hindi ne ha uno, a 0,911.

## Cosa si può eseguire oggi

Gli esempi seguenti funzionano con l'alpha 0.59.1a1.

```python
from numtag import spell, tag_numbers

tag_numbers("tres mil quinientos", "es-CO")[0].value        # 3500
tag_numbers("quatre-vingt-treize", "fr-FR")[0].value       # 93
tag_numbers("साढ़े तीन हजार", "hi-IN")[0].value             # 3500
tag_numbers("wis tesɛin d tlata", "kab")[0].kind           # ordinal, value 93
tag_numbers("duas dúzias e meia", "pt-PT")[0].value        # 30
spell("1500", "es-CO")[0].text                              # 'mil quinientos'
spell("1.5", "nl")                                          # 'één komma vijf', 'een komma vijf'
```

`spell` restituisce tutte le grafie accettate in ordine di rango. Per 3500 in hindi restituisce tre forme, e la prima è la forma standard "तीन हज़ार पाँच सौ".

## A cosa serve

Un front end TTS ha bisogno dello scrittore per dire i numeri in parole e del lettore per trasformare di nuovo il testo in valori. Quando una lingua non ha parità, la voce pronuncia le cifre una per una, oppure le salta. Ogni gruppo con soglia sotto 0,95 è un elenco concreto di frasi in cui un utente può ancora sentire un risultato sbagliato o strano. Poiché le soglie possono solo salire, ogni correzione fornita da un referente di lingua resta corretta.

## Fonti

- numtag `dev` al commit `e909aa8`: `docs/languages/index.md` (copertura e tabella gold), `benchmarks/results.json` (righe corrette), `tests/hf_benchmark_floor.json` (soglie, revisione del dataset `48cf2fff`).
- Alpha installata: numtag 0.59.1a1 dall'indice dei pacchetti.
