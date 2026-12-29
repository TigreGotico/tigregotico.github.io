---
title: "Dirlo bene: disambiguare gli eterofoni portoghesi per il TTS"
description: "Molte parole portoghesi, in Portogallo e in Brasile, hanno una sola grafia e due pronunce, e il significato sceglie la vocale. Una vocale sbagliata fa dire a una voce TTS un'altra parola. bifonia sceglie il significato e scrive un accento che indica a qualsiasi fonemizzatore quale vocale leggere. Con gli accenti, tre fonemizzatori leggono correttamente la vocale tonica nel 92-96% delle frasi di test."
date: 2026-06-12
lang: it
updated: 2026-12-01
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Datasets"
  - "Portuguese"
  - "TTS"
  - "Grapheme-to-Phoneme"
  - "NLP"
  - "Accessibility"
  - "FOSS"
draft: false
---

## Dirlo bene: disambiguare gli eterofoni portoghesi per il TTS

Quando una voce di sintesi vocale legge "Tenho sede", un ascoltatore portoghese si aspetta di sentire *sete*. Ma la stessa grafia, `sede`, può anche significare *sede (di un'azienda)*, e le due parole hanno vocali diverse. Con la vocale sbagliata, la voce non suona solo strana. Dice un'altra parola. Per una persona che usa il TTS per leggere lo schermo, questa è la differenza tra un parlato chiaro e la confusione.

È un problema del front-end. La fase da grafema a fonema decide quali suoni riceve una parola, prima che un vocoder neurale ne produca l'audio. Un vocoder migliore non lo può correggere. Se il front-end sceglie la pronuncia sbagliata, la voce dice chiaramente la parola sbagliata.

### Omografi eterofoni: una grafia, due suoni, due significati

Il portoghese, in Portogallo e in Brasile, ha molte parole con una sola grafia e due pronunce. La differenza è una vocale *aperta* o una vocale *chiusa*, e la sceglie il **significato**, non solo la grammatica. Alcuni esempi:

| Parola | Significato | Forma marcata | Vocale |
| :--- | :--- | :--- | :--- |
| `sede` | *sete* | **sêde** | e chiusa, `ˈsedɨ` |
| `sede` | *sede, sede centrale* | **séde** | e aperta, `ˈsɛdɨ` |
| `forma` | *stampo, teglia* | **fôrma** | o chiusa, `ˈfoɾmɐ` |
| `forma` | *forma, modo* | **fórma** | o aperta, `ˈfɔɾmɐ` |
| `molho` | *salsa, sugo* | **môlho** | o chiusa, `ˈmoʎu` |
| `molho` | *mazzo* | **mólho** | o aperta, `ˈmɔʎu` |
| `colher` | *cogliere* (un verbo) | **colhêr** | e chiusa, `kuˈʎeɾ` |
| `colher` | *cucchiaio* (un nome) | **colhér** | e aperta, `kuˈʎɛɾ` |

L'accento circonflesso (ê, ô) marca una vocale chiusa, e l'accento acuto (é, ó) marca una vocale aperta. Entrambi i significati di `sede`, `forma` e `molho` sono nomi.

Un front-end TTS semplice dà una sola pronuncia a ogni grafia. Legge *sete* con la vocale di *sede centrale* ogni volta, e l'ascoltatore sente la parola sbagliata.

### Perché la parte del discorso non basta

Un etichettatore di parti del discorso separa `colher` nome da `colher` verbo. Ma non può separare due significati con la stessa parte del discorso. *Sete* e *sede centrale* sono entrambi nomi, quindi l'etichettatore dà a entrambi la stessa etichetta. Lo stesso problema si presenta con `forma` e `molho`. La pronuncia segue il significato, quindi il front-end deve scegliere il significato.

### Che cosa fa bifonia

[bifonia](https://github.com/TigreGotico/bifonia) è una piccola libreria Python. Legge la frase, sceglie con delle regole il significato di ogni omografo e scrive l'accento che quel significato richiede:

```python
from bifonia import add_extra_diacritics

add_extra_diacritics("Depois da corrida tinha tanta sede.", "pt-PT")
# 'Depois da corrida tinha tanta sêde.'
add_extra_diacritics("A sede da empresa fica em Lisboa.", "pt-PT")
# 'A séde da empresa fica em Lisboa.'
add_extra_diacritics("O molho de tomate.", "pt-PT")
# 'O môlho de tomate.'
add_extra_diacritics("Dá-me uma colher.", "pt-PT")
# 'Dá-me uma colhér.'
```

L'accento è l'output. *sêde* e *séde* hanno ciascuna una sola pronuncia, quindi un fonemizzatore che legge gli accenti standard del portoghese legge ora la vocale corretta. bifonia non sostituisce il fonemizzatore. Si mette davanti a qualsiasi fonemizzatore.

bifonia funziona anche per il portoghese brasiliano. Per la maggior parte delle sue 162 parole, il Brasile mantiene lo stesso contrasto sulla stessa vocale. Dove il Brasile è diverso, `lang="pt-BR"` applica gli accenti brasiliani. Per esempio, il portoghese brasiliano ha una vocale chiusa in *soma* per entrambi i significati:

```python
add_extra_diacritics("Ele soma os números.", "pt-PT")
# 'Ele sóma os números.'
add_extra_diacritics("Ele soma os números.", "pt-BR")
# 'Ele sôma os números.'
```

### I dati

Due dataset su Hugging Face mettono alla prova bifonia. Ogni riga indica la parola, il suo significato e la pronuncia di quel significato. Le etichette sono state scritte da agenti basati su modelli linguistici, e nessuna persona le ha etichettate a mano:

- [`bifonia-pt-homographs-gold`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-gold): 2.233 frasi per 40 parole. Ogni significato di una parola ha un numero simile di frasi.
- [`bifonia-pt-homographs-wild`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-wild): 7.628 frasi reali per 135 parole. I punteggi della sezione *Che cosa cambiano gli accenti* più sotto provengono da una versione precedente di questo set, con 6.640 frasi.

Un terzo dataset, [`bifonia-pt-homographs`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs), contiene 193.481 frasi etichettate per 159 parole, per chi vuole addestrare un proprio modello.

Sono **set di regressione**. bifonia usa regole, e nessun modello addestrato fa le sue scelte. Ma abbiamo regolato le regole su queste frasi mentre costruivamo i set. Quindi i set sono in gran parte circolari: un punteggio alto mostra che le regole si adattano a queste frasi. I set mostrano come una modifica alle regole cambia i risultati. Non misurano come bifonia legge altri testi.

### Che cosa cambiano gli accenti

Il benchmark dà ogni frase a tre fonemizzatori due volte: una volta così com'è scritta e una volta con gli accenti di bifonia. Per ogni frase, confronta la vocale tonica dell'omografo con la pronuncia del significato etichettato. Il benchmark legge le frasi come portoghese europeo. Le versioni sono bifonia 0.8.3a1, orthography2ipa 7.140.4a2, espeak-ng 1.52.0 ed epitran 1.35.3.

<picture>
  <source srcset="/blog/bifonia/accuracy-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/bifonia/accuracy-light.svg" alt="Grafico a barre della quota di frasi in cui il fonemizzatore legge correttamente la vocale tonica dell'omografo, senza e con gli accenti di bifonia. Set gold: orthography2ipa da 0,50 a 0,96, espeak-ng da 0,77 a 0,96, epitran da 0,62 a 0,94. Set wild: orthography2ipa da 0,38 a 0,95, espeak-ng da 0,64 a 0,94, epitran da 0,61 a 0,92." width="900" loading="lazy">
</picture>

| Set | Fonemizzatore | Senza bifonia | Con bifonia |
| :--- | :--- | ---: | ---: |
| gold | orthography2ipa | 49,7% | **96,4%** |
| gold | espeak-ng | 77,1% | **96,4%** |
| gold | epitran | 61,8% | **93,6%** |
| wild | orthography2ipa | 38,3% | **95,4%** |
| wild | espeak-ng | 64,5% | **93,6%** |
| wild | epitran | 60,5% | **92,3%** |

Senza gli accenti, ogni fonemizzatore legge una sola vocale per ogni grafia, quindi sbaglia per uno dei significati. Con gli accenti, orthography2ipa ed espeak-ng leggono correttamente le vocali accentate. epitran legge correttamente ó e ô, ma legge é come vocale chiusa, quindi una parte dei suoi errori su `sede` e `colher` viene da epitran e non dagli accenti. Gli errori restanti vengono da accenti sbagliati e da parole che un fonemizzatore legge male anche con l'accento.

Sono numeri interni al campione: le regole sono state regolate sulle stesse frasi. Il guadagno da "senza" a "con" mostra che gli accenti aiutano ogni fonemizzatore. Non misura come bifonia legge testi su cui non è stata regolata.

Sul set wild, il significato che bifonia sceglie è corretto nel 91,9% delle frasi. Se si sceglie sempre il significato più frequente di ogni parola, si ottiene il 52,7%. Entrambi i numeri vengono dallo script `scripts/benchmark_ood.py` nel repository di bifonia.

### Perché è importante

Una pronuncia corretta è un requisito di base. I lettori di schermo e gli assistenti vocali sono il modo in cui gli utenti ciechi e gli utenti che usano solo la voce leggono il testo. Un front-end che pronuncia male parole comuni rende ogni frase meno chiara. Quando il front-end sceglie il significato corretto, la voce dice ciò che il testo significa.

bifonia è piccola, veloce e aperta. Non richiede GPU, né il download di un modello, né accesso alla rete, e funziona davanti a qualsiasi fonemizzatore portoghese.

### Provala

Installa la libreria con `pip install --pre bifonia`, oppure usa la [demo di bifonia](https://huggingface.co/spaces/TigreGotico/bifonia) nel browser. Il codice sorgente è su [GitHub](https://github.com/TigreGotico/bifonia). bifonia è una parte del lavoro sulla fonetica portoghese di **[NLP classico per il portoghese](/blog/2026-02-28-classical-nlp-for-portuguese-syllables-and-phonemes)** e dello **[stack da grafema a IPA per oltre 350 lingue](/blog/2026-01-15-grapheme-to-ipa-for-350-languages)**.
