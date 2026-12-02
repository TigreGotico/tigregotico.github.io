---
title: "text2spoken: perché una voce dice “Pound Three Point Five Zero”"
description: "Una voce di sintesi vocale legge caratteri, quindi '£3.50' e '12/03/2024' diventano nonsenso. text2spoken trova numeri, date, importi, unità e abbreviazioni e li scrive come li pronuncia un parlante, con il genere e il caso corretti. Perché esiste, come funziona e dove puoi usarlo."
date: 2026-11-22
lang: it
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "text2spoken"
  - "TTS"
  - "text normalisation"
  - "phoonnx"
  - "OVOS"
draft: false
---

Dai a una voce di sintesi vocale questa frase:

> Dr Smith paid £3.50 on 21 May.

Una persona legge "Doctor Smith paid three pounds and fifty pence on the twenty-first of
May". La voce dice qualcos'altro. Prima che una voce neurale emetta un suono, un
**fonemizzatore** trasforma il testo in fonemi. Un fonemizzatore come espeak-ng legge i
caratteri che riceve, nell'ordine in cui li riceve. Ecco che cosa fa espeak-ng del testo
grezzo, riportato qui in inglese:

> doctor Smith paid **pound three point five zero** on **twenty one** May

Il simbolo della valuta viene per primo perché è il primo sulla pagina. "3.50" diventa
un numero decimale. "21 May" perde il suo ordinale. Con le date va peggio:

| Testo scritto | Che cosa dice la voce senza aiuto |
| :--- | :--- |
| `12/03/2024` | "twelve slash zero three slash two thousand and twenty four" |
| `1/2 kg` | "one slash two K G" |
| `3,50 € 12/03/2024` (portoghese) | "três vírgula cinquenta euro doze zero três dois mil e vinte e quatro" |

Il modello vocale può essere perfetto e pronunciare comunque le parole sbagliate. Il
difetto sta nel testo, prima che la voce parta. La soluzione si chiama
**normalizzazione del testo**: riscrivere ogni forma scritta come le parole che dice un
parlante. È il compito di [**text2spoken**](https://github.com/TigreGotico/text2spoken).
Si basa sui due post precedenti: [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) scrive i numeri a parole, e
[chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) scrive le date in un insieme crescente di lingue.

```bash
uv pip install --prerelease=allow "text2spoken[pt]"
```

L'extra `pt` installa [tugalex](https://github.com/TigreGotico/tugalex), il lessico
portoghese che fornisce il genere di ogni nome. Senza di esso, i numeri portoghesi non
concordano con il nome: "Comprei 2 maçãs" diventa "Comprei dois maçãs".

## Le stesse frasi, dopo text2spoken

```text
en-GB  Dr Smith paid £3.50 for 2 tickets on 21 May.
       Doctor Smith paid three pounds and fifty pence for two tickets on the twenty-first of May.

pt-PT  A reunião é a 12/03/2024 às 14h30 e custa 3,50 €.
       A reunião é a doze de março de dois mil e vinte e quatro às catorze horas
       e trinta minutos e custa três euros e cinquenta cêntimos.

de-DE  Am 3. Mai kostet es 25 €.
       Am dritten Mai kostet es fünfundzwanzig Euro.

en-GB  St. Patrick's Day, 3rd floor, 5km
       St. Patrick's Day, third floor, five kilometres
```

Nell'ultima riga, "5km" non ha spazio, ma resta comunque cinque chilometri, e "3rd" è
"third". Tutti gli output provengono da text2spoken 0.0.2a172.

## La parte difficile: un numero non è una sola parola

In inglese, "2" è "two" davanti a qualsiasi nome. Nella maggior parte delle altre lingue
non è così.

```text
pt-PT  Comprei 2 maçãs e 1 laranja.
       Comprei duas maçãs e uma laranja.

fr-FR  Il a 21 pages et 1 minute de retard.
       Il a vingt et une pages et une minute de retard.

ru-RU  о 3 квинтиллионах книг
       о трёх квинтиллионах книг
```

"Maçã" (mela) è femminile, quindi 2 è *duas*, non *dois*. "Page" è femminile in
francese, quindi 21 è *vingt et une*. In russo, la preposizione *о* ("su, riguardo a")
mette il nome al caso prepositivo, e il numero deve seguirlo: *трёх*, non *три*. Un
fonemizzatore che legge la cifra grezza sbaglia tutti questi casi.

Quindi text2spoken non converte un numero da solo. Legge la parola che segue il numero,
ne cerca il genere e il caso nel file della lingua e chiede al writer dei numeri la forma
che concorda con essa.

## Come funziona

text2spoken lavora in due passi: **trovare**, poi **pronunciare**.

1. **Trovare.** Dei riconoscitori marcano nel testo gli intervalli che non sono parole:
   numeri, date, orari, importi di denaro, unità, abbreviazioni ed emoji.
2. **Pronunciare.** Uno speller scrive ogni intervallo in parole, con il genere e il caso
   del nome accanto.

text2spoken non contiene writer propri per numeri o date. I numeri vengono da
[numtag](https://github.com/TigreGotico/numtag), e le date e gli orari portoghesi
vengono da [chronologia](https://github.com/TigreGotico/chronologia). Le stesse
librerie *leggono* anche numeri e date nei comandi vocali. Quindi una correzione a
"doze de março" nel lettore è anche la correzione per la voce. Ogni motore legge tutte
le forme che le persone scrivono e pronuncia quella standard.

Ogni lingua è un file di dati: le sue abbreviazioni, le sue unità, il genere e il caso
dei suoi nomi e le librerie che la scrivono. La suite di test ha più di 4.400 righe.
Ogni riga cita una grammatica, un dizionario o una guida di stile, oppure è marcata
*silver* quando nessuna fonte enuncia la regola, così che nessuno la scambi per un fatto
verificato.

Una forma che text2spoken non sa leggere resta come scritta. Non tira a indovinare. Per
esempio, `1/2` nell'inglese britannico e la forma bengalese con classificatore `3টি`
restano come scritti. Una parola sbagliata è peggio di un carattere grezzo, perché chi
ascolta non può accorgersi che è sbagliata.

### Che cosa non abbiamo costruito

I grandi normalizzatori per il parlato sono grammatiche FST.
[NeMo](https://github.com/NVIDIA/NeMo-text-processing) costruisce le sue grammatiche con
Pynini, ed esse girano in C++ tramite Sparrowhawk. È una build pesante. Un file di
lingua in semplici dati Python è più facile da estendere, e la libreria si installa con
`uv pip` e nient'altro.

## Contro i casi di test di NeMo

Come se la cava text2spoken con i test di qualcun altro? Il
[NeMo text processing](https://github.com/NVIDIA/NeMo-text-processing) di NVIDIA include
casi di test per il suo normalizzatore: forme scritte con la forma parlata che NeMo si
aspetta. Ne abbiamo presi 1.483 in 7 lingue, da 8 classi: cardinali, ordinali, decimali,
frazioni, date, orari, denaro e misure. I casi portoghesi sono brasiliani.

Il piccolo strumento abituale è [num2words](https://pypi.org/project/num2words/), con
un'espressione regolare che trova le cifre. Scrive un numero isolato in parole e non fa
altro. Abbiamo dato ogni input di test a entrambi e confrontato l'output con il testo
atteso da NeMo:

<picture>
  <source srcset="/blog/text2spoken/nemo-cases-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/text2spoken/nemo-cases-light.svg" alt="Grafico a barre della quota di casi di test NeMo in cui l'output coincide con il testo atteso da NeMo. text2spoken 0.0.2a187: pt-BR 0,77, fr 0,77, es 0,57, ru 0,48, de 0,43, it 0,34, en 0,33. num2words con una regex per le cifre: pt-BR 0,38, fr 0,30, es 0,14, ru 0,17, de 0,14, it 0,23, en 0,09." width="850" loading="lazy">
</picture>

text2spoken risolve correttamente più casi di num2words in ogni lingua: da due a quattro
volte tanti in sei lingue e 1,5 volte tanti in italiano. Impiega anche più tempo: circa
1,2 ms per caso contro 0,1 ms.

I punteggi sembrano bassi, quindi leggi gli errori. Molti sono una convenzione diversa,
in cui entrambe le forme sono corrette:

| Input | NeMo si aspetta | text2spoken scrive |
| :--- | :--- | :--- |
| `14h30` | catorze horas e trinta | quatorze horas e trinta minutos |
| `0,15` | zero vírgula um cinco | zero vírgula quinze |
| `$1,50` | un dólar cincuenta centavos | un dólar con cincuenta centavos |

In inglese, trattini, virgole e "and" causano la maggior parte delle differenze. Se il
test li ignora, il punteggio per l'inglese passa da 0,33 a 0,60.

Altri errori nascono da una regola di text2spoken: legge una forma solo quando il
contesto rende chiara la lettura. Un `2.` tedesco alla fine di una frase è un numero e
un punto fermo, non "zweiter". Un `100.` tedesco è un ordinale solo dopo una parola come
*zum*, perché il numero di un elenco e il nome del club "1. FC Köln" si somigliano. Un
semplice `14:30` può essere un punteggio o un orario, quindi resta come scritto;
`Às 14:30` si legge "Às quatorze e trinta".

Il normalizzatore NeMo stesso non è nel grafico: la sua installazione non è andata a
buon fine nel nostro ambiente di test.

## Tenere onesta la cache

Un sistema vocale mette in cache l'audio. Se la frase "3,50 €" è stata sintetizzata ieri,
la cache riproduce lo stesso audio oggi. Ma se una nuova versione di numtag cambia il
modo in cui si pronuncia "3,50 €", il vecchio audio è sbagliato.

text2spoken dà a ogni lingua una **revisione**: le versioni esatte delle librerie che
stanno dietro di essa. phoonnx e scriptconv inseriscono questa revisione nelle loro
chiavi di cache. Quando un writer cambia, la chiave cambia, e il vecchio audio non viene
usato.

## Che cosa puoi farci

### Dare a una voce un input corretto

[phoonnx](https://github.com/TigreGotico/phoonnx) fa passare ogni input per text2spoken
prima del fonemizzatore. Quando è stato fatto il passaggio, 8.336 input di test hanno
dato lo stesso output del vecchio normalizzatore di phoonnx. Il vecchio normalizzatore è
stato poi deprecato. Se addestri o esegui una voce phoonnx, text2spoken è già davanti
ad essa.

### Far dire correttamente le risposte a un assistente

In OpenVoiceOS, una skill scrive una risposta come "O alarme toca às 7h30". Il
`ovos-dialog-normalizer-plugin` (dalla 0.1.0a1) fa passare ogni risposta per
text2spoken prima del TTS, così l'assistente dice "às sete horas e trinta minutos".

### Ripulire i dati per TTS e ASR

Per addestrare una voce, le trascrizioni devono contenere le parole che il parlante ha
detto. Per valutare un riconoscitore vocale, "21" e "twenty-one" devono contare come la
stessa parola. Fai passare entrambi i lati per text2spoken e confronta parole con parole.

### Metterlo davanti a un fonemizzatore

L'extra `normalize` di
[scriptconv](https://github.com/TigreGotico/scriptconv) esegue text2spoken prima di ogni
fonemizzatore, con la revisione nella chiave di cache.

## Usalo

```python
from text2spoken import normalize

normalize("Comprei 2 maçãs e 1 laranja.", "pt-PT")
# 'Comprei duas maçãs e uma laranja.'
```

text2spoken ha 19 file di lingua. Le regole di ciascuna lingua, le fonti e le lacune note
sono nella
[documentazione](https://github.com/TigreGotico/text2spoken/tree/dev/docs).

Provalo nel browser: [text2spoken](https://huggingface.co/spaces/TigreGotico/text2spoken), [numtag](https://huggingface.co/spaces/TigreGotico/numtag), [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia).
