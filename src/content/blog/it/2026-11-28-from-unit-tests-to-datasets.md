---
title: "Dai test unitari ai dataset"
description: "Le nostre librerie linguistiche avevano accumulato file di test con migliaia di frasi di esempio. Abbiamo spostato quelle righe in dataset pubblici su Hugging Face, che i test leggono a una revisione fissata. Perché lo abbiamo fatto, come un test usa un dataset, cosa contengono i quattro insiemi e cosa non sono."
date: 2026-11-28
lang: it
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "datasets"
  - "testing"
  - "numtag"
  - "chronologia"
  - "orthography2ipa"
draft: false
---

Un test per una libreria linguistica è una frase insieme alla risposta che la libreria deve dare. [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) deve leggere "duas dúzias" come 24. [chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) deve leggere "next Tuesday" come una data esatta. orthography2ipa deve trasformare "O peixe está fresco" in `u ˈpɐjʃɨ ʃˈta ˈfɾɛʃku`.

Un test per ogni frase funziona con qualche decina di frasi. Le nostre librerie ne hanno decine di migliaia, in molte lingue. A queste dimensioni, i file di test creano problemi:

- Le righe stanno dentro un repository di codice, quindi nessuno fuori dal progetto le trova o le usa.
- Ogni repository tiene la propria copia delle righe condivise, e le copie divergono nel tempo.
- Un esito positivo o negativo per ogni frase non mostra l'effetto generale di una modifica. La correzione di una regola può sistemare 40 frasi e romperne 3, e un elenco di 43 risultati di test nasconde questo bilancio.

Così abbiamo spostato le righe dai file di test a dataset pubblici.

## Come un test legge un dataset

Ogni insieme è un dataset su Hugging Face, con un file per lingua. Un test non legge l'ultima versione dell'insieme. Legge un commit preciso, indicato dal suo hash completo. La suite di test di numtag conserva l'hash in un piccolo file JSON:

```json
{
  "repo": "TigreGotico/numtag-benchmark",
  "revision": "b8295e58588483d87fe54d588fc003d8c80cd429",
  "floors": {
    "read da cardinal gold": 1.0,
    "read bn cardinal gold": 0.968
  }
}
```

Il test scarica quella revisione una sola volta e la salva in una cache. Poi valuta la libreria su ogni gruppo di righe. Per la lettura, un gruppo è una lingua, un tipo di numero e un livello di fonte. Per la scrittura dei numeri in lettere, un gruppo è una lingua, un tipo di numero e la forma canonica o la variante. Ogni gruppo ha una soglia minima, e un punteggio al di sotto di essa fa fallire il test.

L'hash fissato rende il test ripetibile. Una modifica al dataset non può far fallire un test senza una modifica nel repository. Per usare una nuova versione dell'insieme, uno sviluppatore cambia l'hash, misura di nuovo le soglie e legge la differenza. Quella differenza è lo scopo del metodo: mostra, gruppo per gruppo, cosa insegnano le nuove righe sulla libreria.

## Cosa contengono i quattro insiemi

| Dataset | Righe | Tag di lingua | Cos'è una riga |
| :--- | ---: | ---: | :--- |
| [numtag-benchmark](https://huggingface.co/datasets/TigreGotico/numtag-benchmark) | 3.510 alla revisione `b8295e5` | 12 | una frase con un numero scritto in lettere, il suo valore, il tipo e la posizione |
| [chronologia-benchmark](https://huggingface.co/datasets/TigreGotico/chronologia-benchmark) | circa 96.000 | 55 | una frase, un istante di riferimento e la data che ne risulta, oppure nessuna data |
| [o2i-words-benchmark](https://huggingface.co/datasets/TigreGotico/o2i-words-benchmark) | 10.134.169 | 380 | una parola e la sua pronuncia in IPA |
| [o2i-sentences-benchmark](https://huggingface.co/datasets/TigreGotico/o2i-sentences-benchmark) | 5.060 | 176 | una frase e la sua pronuncia, con le regole che agiscono oltre i confini di parola |

Le righe hanno origini diverse:

- **numtag e chronologia.** Le frasi sono state scritte da un modello linguistico, tranne 1.049 righe di chronologia che vengono dai test del suo stesso corpus. Le risposte non vengono da un modello né da un parser. Per le date, la risposta è un calcolo di calendario a partire da un istante di riferimento fisso. Per numtag, un secondo passaggio del modello ha controllato ogni frase. Alcune righe corrispondono anche alle parole di una fonte citata, come le regole numeriche CLDR, e sono contrassegnate come `gold`.
- **orthography2ipa.** Ogni riga viene da una fonte con nome, e la colonna `tier` indica la classe di quella fonte. Le classi vanno dalle pronunce pubblicate da fonologi e dialettologi, ai lessici e a Wiktionary, fino alle righe corrette da un modello e all'output automatico. L'insieme delle frasi ha 874 righe di esperti e 4.186 righe corrette da un modello.

## Cosa non sono

Questi quattro dataset sono **insiemi di regressione**. Non sono benchmark di accuratezza.

Le nostre librerie sono messe a punto su queste righe. Una regola viene scritta perché una riga falliva, e poi la riga passa. Un punteggio su un insieme che ha plasmato la libreria dice quanto bene la libreria si adatta all'insieme. Non dice quanto bene legge testi che non ha mai visto. Inoltre le frasi scritte da un modello sono più pulite e più regolari del testo reale.

Per questo ogni scheda di dataset si apre con questo avvertimento, e usiamo gli insiemi per un solo compito: vedere cosa fa una modifica tra due versioni. Per dichiarazioni di accuratezza usiamo dati che le librerie non hanno mai visto, come i casi di test di normalizzazione del testo di NeMo o l'insieme di traduzioni NTREX.

Gli insiemi di orthography2ipa offrono uno strumento in più per un uso onesto. La colonna `tuned_on` indica le righe su cui sono state messe a punto le regole, e la colonna `split` colloca quelle righe in `dev`. Calibra una soglia su `dev`, misura su `test` e dai a ogni livello il suo punteggio.

## Cosa puoi farci

Carica una lingua con la libreria `datasets`:

```python
from datasets import load_dataset

rows = load_dataset("TigreGotico/o2i-sentences-benchmark", "pt-PT-x-porto", split="test")
print(rows[1]["text"], rows[1]["ipa"])
```

```
Viva a vida vivida ˈbibɐ ɐ ˈbidɐ biˈbidɐ
```

Le righe di Porto mostrano la fusione di /v/ e /b/ nel nord del Portogallo, uno dei 38 lecti portoghesi dell'insieme di frasi.

Alcuni usi:

- **Testare la tua libreria.** Fissa una revisione, valuta il tuo parser o fonemizzatore per gruppo e osserva l'effetto di ogni modifica.
- **Confrontare i dialetti.** Gli insiemi o2i contengono configurazioni separate per i lecti regionali, come i 55 lecti dello spagnolo nelle Americhe e in Spagna.
- **Trovare i nostri errori.** Una riga su cui la libreria fallisce mostra un difetto. Una riga che è essa stessa sbagliata mostra un difetto nei dati. Entrambi sono segnalazioni utili.

numtag-benchmark e chronologia-benchmark sono sotto licenza Apache-2.0. Gli insiemi o2i indicano la licenza per ogni riga, nella colonna `licence`. Alcune righe dell'insieme di parole hanno una licenza non commerciale: filtra su quella colonna quando ti servono i diritti commerciali.

Provali nel browser: [numtag](https://huggingface.co/spaces/TigreGotico/numtag), [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia), [orthography2ipa](https://huggingface.co/spaces/TigreGotico/orthography2ipa).
