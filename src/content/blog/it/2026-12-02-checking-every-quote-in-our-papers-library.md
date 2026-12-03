---
title: "Verificare ogni citazione in una biblioteca di articoli"
description: "Le nostre regole linguistiche citano dizionari, grammatiche e articoli che abbiamo salvato come file. Una citazione vale quanto la frase che riporta. Abbiamo cercato ogni citazione verificata nel file salvato: 164 stringhe di controllo su 164 erano presenti, e l'audit ha mostrato anche dove la biblioteca e il suo indice sbagliavano."
date: 2026-12-02
lang: it
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Linguistics"
  - "Citations"
  - "Datasets"
  - "Quality"
  - "FOSS"
draft: false
---

## Verificare ogni citazione in una biblioteca di articoli

Una regola per una lingua dice, per esempio, dove cade l'accento di una parola o come si legge ad alta voce un numero. Non ci fidiamo di una regola finché non ha una fonte. La fonte è una pagina di un dizionario, di una grammatica o di un articolo. Salviamo quella pagina come file in una biblioteca di articoli e aggiungiamo una riga di indice con la citazione e la sua posizione.

La biblioteca è utile solo se le citazioni sono vere. Una citazione errata porta una regola nella direzione sbagliata, e nessuno se ne accorge, perché la citazione sembra completa. Per questo abbiamo fatto un audit della biblioteca e dei verdetti che abbiamo inviato ai responsabili delle regole.

### Come funziona il controllo

Il controllo è una ricerca, non un giudizio. Ogni citazione viene cercata nel file salvato.

- **Pagine HTML.** Rimuoviamo i blocchi script e style, rimuoviamo i tag, decodifichiamo le entità e comprimiamo gli spazi. Poi cerchiamo. Una seconda ricerca ignora lo spazio prima della punteggiatura e il tipo di apostrofo.
- **Pagine di dizionario con schede.** Un sito di dizionario francese conserva tutte le sue schede come dati in un blocco script. Una ricerca nel testo ripulito non le trova, quindi cerchiamo anche nel file grezzo.
- **File PDF.** Estraiamo il testo una pagina alla volta. Così otteniamo sia la pagina del PDF sia il numero di pagina stampato, e i due spesso sono diversi.
- **Immagini di pagina.** Una persona legge l'immagine salvata.
- **L'indice.** Risolviamo ogni link di ogni nota di cartella in un file.

### Cosa dicono i numeri

La tabella riporta lo stato della biblioteca il giorno dell'audit. Le correzioni successive cambiano i conteggi, quindi oggi il lint dà numeri diversi.

| Controllo | Elementi | Risultato |
| :--- | :--- | :--- |
| Stringhe di controllo dei messaggi di verdetto | 164 | 164 trovate nel file salvato |
| Numeri di pagina delle citazioni PDF nei verdetti | 16 | 13 corretti, 3 errati |
| Citazioni e pagine in una tabella di fonte | 15 | 15 citazioni trovate; 2 righe indicano una pagina del PDF come pagina stampata |
| Verdetti letti su immagini di pagina | 6 | 4 corretti, 1 non supportato, 1 non deciso |
| Citazioni tra «» nelle righe di indice | 537 | 467 trovate; altre 31 trovate ignorando punteggiatura e markup; 39 non trovate dallo script |
| Link nelle note di cartella | 3305 | 8 senza file, 2 verso un file in un'altra cartella |
| File senza riga di indice | 124 | da correggere |

Le citazioni in sé reggono bene. Tutte le 164 stringhe di controllo sono nei file salvati. Delle 39 citazioni dell'indice che lo script non ha trovato, ne abbiamo lette 15 a mano. Una è una vera citazione errata. Le altre sono testo da OCR, etichette o affermazioni negative. Al momento dell'audit, le altre 24 non erano state lette.

I punti deboli sono intorno alle citazioni. Tre numeri di pagina su 16 erano sbagliati, perché una pagina del PDF non è la pagina stampata. Uno dei sei verdetti basati su un'immagine di pagina diceva più di quanto la pagina mostri. Tra le 2936 righe di indice, 523 contengono solo un link, senza citazione, URL o affermazione.

L'audit ha trovato quattro difetti gravi. Il primo è un verdetto che diceva che una citazione non era su una pagina, mentre c'era: si trovava nei dati grezzi delle schede, che il testo ripulito nasconde. Il secondo è una citazione in una riga di indice che non è nel suo file. Il terzo è una pagina di errore («403 - Forbidden») indicizzata come prova che una parola non ha voce. Il quarto è un verdetto di conflitto che la pagina salvata supporta solo in parte.

### A cosa serve

L'audit assegna a ogni difetto un percorso, la stringa cercata e il risultato, così un responsabile può ripetere la ricerca in un minuto. Ogni riscontro è diventato un compito per il lavoro sulle `citations`. Dopo ogni modifica alla biblioteca eseguiamo il lint `papers_lint.py --quotes`, che stampa le citazioni che non riesce a trovare.

La regola alla base dell'audit è semplice. Una citazione è un'affermazione che una persona può verificare. Quando la verifica fallisce, correggiamo il verdetto, non la citazione.
