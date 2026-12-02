---
title: "numtag: perché “Duas Dúzias” fa 24, non 2"
description: "I numeri si nascondono nel testo come cifre, parole, ordinali, frazioni e misti come '2 milhões e meio'. numtag li trova tutti, restituisce il valore esatto come stringa, il tipo e la posizione, e riscrive i valori a parole. Perché esiste, come funziona e cosa farne."
date: 2026-11-16
lang: it
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "numtag"
  - "NLP"
  - "numbers"
  - "OVOS"
  - "TTS"
draft: false
---

Un numero in un testo raramente è solo fatto di cifre:

| Testo | Valore |
| :--- | :--- |
| o vigésimo terceiro lugar ("ventitreesimo posto") | 23º |
| tenho duas dúzias de ovos ("ho due dozzine di uova") | 24 |
| dreihundertzweiundvierzig Bücher | 342 |
| un milione e duecentomila | 1.200.000 |
| 2 milhões e meio | 2.500.000 |

Un assistente vocale deve leggere questi numeri nei comandi. Un sintetizzatore
vocale deve pronunciarli. Uno script che estrae dati deve trovarli nei documenti.
Ogni compito richiede il valore esatto, e quasi tutti hanno bisogno di sapere dove
si trova il numero nel testo.

## Un miliardo non è sempre un miliardo

Un articolo di Lisbona dice "um bilião de euros". Un articolo di San Paolo dice "um
bilhão de reais". Le due parole sembrano la stessa parola, ed entrambe somigliano
all'inglese "billion". Ma non sono lo stesso numero:

| Testo | Lingua | Valore |
| :--- | :--- | ---: |
| one billion dollars | en | 1.000.000.000 |
| um bilhão de reais | pt-BR | 1.000.000.000 |
| um bilião de euros | pt-PT | 1.000.000.000.000 |
| un milliard d'euros | fr-FR | 1.000.000.000 |
| un billion | fr-FR | 1.000.000.000.000 |
| eine Billion | de-DE | 1.000.000.000.000 |

L'inglese e il portoghese brasiliano usano la **scala corta**: ogni nuova parola
(billion, trillion) vale mille volte la precedente. Il portoghese europeo, il
francese e il tedesco usano la **scala lunga**: ogni nuova parola vale un *milione*
di volte la precedente, e i passi intermedi hanno un nome proprio (milliard,
Milliarde) o una locuzione ("mil milhões"). Un traduttore che associa "bilião" a
"billion" sbaglia di un fattore 1.000.

numtag legge la parola secondo la scala del tag di lingua che gli passi, e scrive i
valori allo stesso modo:

```python
from numtag import spell

for lang in ["en", "pt-BR", "pt-PT", "fr-FR", "de-DE", "es-ES", "it-IT"]:
    print(lang, spell("1" + "0" * 9, lang)[0].text, "|", spell("1" + "0" * 12, lang)[0].text)
```

```text
en one billion | one trillion
pt-BR um bilhão | um trilhão
pt-PT mil milhões | um bilião
fr-FR un milliard | un billion
de-DE eine Milliarde | eine Billion
es-ES mil millones | un billón
it-IT un miliardo | un bilione
```

Portogallo e Brasile mostrano il problema all'interno di una sola lingua. Non
contano solo diversamente i numeri grandi, scrivono diversamente anche quelli
piccoli:

| Valore | pt-PT | pt-BR |
| ---: | :--- | :--- |
| 14 | catorze | quatorze |
| 16 | dezasseis | dezesseis |
| 19 | dezanove | dezenove |
| 10^9 | mil milhões | um bilhão |
| 10^12 | um bilião | um trilhão |
| 10^30 | um quintilião | um nonilhão |

Il lettore accetta ogni grafia in entrambe le varietà: "dezesseis" in un testo
europeo vale comunque 16. Lo scrittore usa la forma della varietà richiesta. Una
voce brasiliana dice "dezesseis" e una voce europea dice "dezasseis".

La differenza cresce con la dimensione del numero. 10^30 è "one nonillion" in
inglese e "um quintilião" in portoghese europeo. Poiché numtag conserva i valori come
stringhe di cifre, non ha un limite superiore: 10^39 in russo è "дуодециллион".

## Perché ne abbiamo scritto uno nostro

Il progetto abituale prevede un modulo per lingua, con il proprio lettore e il
proprio scrittore, e restituisce un `int` o un `float`. Questo approccio ha tre
limiti:

- **Ogni lingua aveva i suoi bug.** La stessa idea era riscritta per ogni lingua,
  quindi una correzione in portoghese non serviva a nulla per l'italiano.
- **Un solo valore per testo.** Restituiva un numero per l'intero testo, senza
  posizione. "Imposta un timer di 5 minuti e chiama mamma alle 6" contiene due
  numeri.
- **Float binari.** Un float non può rappresentare esattamente 0,1, quindi 0,1 + 0,2
  dà 0,30000000000000004, e uno scrittore legge quell'errore ad alta voce. Un float
  inoltre conserva solo circa 16 cifre significative.

[**numtag**](https://github.com/TigreGotico/numtag) parte da un progetto diverso.

```bash
uv pip install --prerelease=allow numtag
```

## Ogni numero, con la sua posizione nel testo

```python
from numtag import tag_numbers

text = "Chegou em vigésimo terceiro lugar, com 2 milhões e meio de votos e um quarto dos lugares."
for m in tag_numbers(text, "pt-PT"):
    print(m.text, m.char_span, m.value, m.kind)
```

```text
vigésimo terceiro  (10, 27)  '23'       ORDINAL
2 milhões e meio   (39, 55)  '2500000'  CARDINAL
um quarto          (67, 76)  '0.25'     FRACTION
```

Ogni occorrenza ha il suo testo, l'intervallo di caratteri, il valore, il tipo
(cardinale, ordinale o frazione), la forma (cifre o parole) e una confidenza. "2
milhões e meio" mescola cifre e parole, ed è comunque un solo numero. Tutti gli output
provengono da numtag 0.50.0a1.

La posizione è importante. [chronologia](https://github.com/TigreGotico/chronologia),
il lettore di date, la usa per trovare i numeri dentro "daqui a duas semanas" o
"vinte e sete de novembro". [text2spoken](https://github.com/TigreGotico/text2spoken)
chiama `spell` per pronunciare ogni numero a parole.

## I valori sono stringhe

numtag restituisce ogni valore come stringa di cifre: `"1200000"`, `"0.25"`, `"3/4"`.
Non converte mai in float, quindi non entra alcun arrotondamento binario. Inoltre una
stringa non ha un tetto massimo.

```python
from numtag import spell

spell("0.3", "en")[0].text            # 'zero point three'
spell("1" + "0" * 30, "pt-PT")[0].text  # 'um quintilião'
spell("1" + "0" * 39, "ru")[0].text     # 'дуодециллион'
```

Se chi chiama ha bisogno di un numero, converte la stringa da sé: `int(m.value)` o
`Decimal(m.value)`. Questa scelta spetta a chi chiama, non al parser.

## L'ambiguità è reale

I numeri si nascondono nelle parole comuni. In portoghese "segundo" significa
"secondo" (ordinale), ma anche "secondo (quanto dice)":

```python
tag_numbers("segundo o jornal choveu", "pt-PT")
# []    "according to the newspaper, it rained"
```

Qui numtag non restituisce nulla, ed è la risposta corretta. Un lettore di numeri che
vede un numero in ogni "segundo" rovina ogni frase che cita una fonte.

Alcune regole sembravano corrette e sono state scartate prima dell'integrazione.
Una regola trattava "só um" ("solo uno") come un conteggio sicuro pari a 1. Allora
"É só um exemplo" ("è solo un esempio") diventava un 1 certo, e la regola è stata
rimossa. Anche una regola cabila per le frazioni ("N seg M") leggeva "uno dei tre"
come una frazione, e anch'essa è stata rimossa. Per entrambi i casi ora esistono test
che devono restare negativi.

## La lingua è dato

In numtag ogni lingua è un unico lessico JSON: le sue parole numeriche, le parole di
scala, gli ordinali e le frazioni. Un solo motore le legge tutte, e un solo scrittore
le pronuncia. Nessuna lingua ha codice Python proprio.

Ogni forma di un lessico cita una fonte: una grammatica, un dizionario o un parlante
nativo. Una forma che segue solo uno schema, senza una fonte che la attesti, è
marcata SILVER. Il lettore accetta ogni grafia usata dalle persone. Lo scrittore
fornisce prima la grafia standard, poi le varianti. Il cabilo mostra perché
entrambe contano. Un parlante nativo scrive 100 come "mya". Il dizionario di Dallet
del 1982 scrive "meyya". numtag legge entrambe, scrive "mya" ed elenca "meyya" come
variante.

### Cosa non abbiamo fatto

- **Confrontare con num2words o babel.** Un'altra libreria può sbagliare nello
  stesso modo. I test confrontano con righe citate, non con altro codice.

## Confronto con altre librerie per i numeri

Come si confronta numtag con i pacchetti per i numeri che le persone già usano? L'abbiamo
messo alla prova contro [text2num](https://pypi.org/project/text2num/) 3.1.0 e
[number-parser](https://pypi.org/project/number-parser/) 0.3.2 su 3.510 frasi in 12
lingue, circa 300 per lingua. Un modello ha scritto ogni frase attorno a un numero
(cardinali, ordinali, decimali e frazioni), e un secondo modello l'ha verificata. È un
insieme di regressione, non dati esclusi dall'addestramento.

I pacchetti svolgono compiti diversi, quindi abbiamo confrontato cose omogenee:

| Pacchetto | Input | Output | Posizioni |
| :--- | :--- | :--- | :--- |
| numtag `tag_numbers` | una frase | ogni numero, con il suo tipo | sì |
| text2num `text2num` | solo le parole del numero | un valore | no |
| text2num `alpha2digit` | una frase | la frase, con le cifre | no |
| number-parser `parse` | una frase | la frase, con le cifre | no |

Il test dà a ogni pacchetto la frase intera e verifica il valore trovato:

<picture>
  <source srcset="/blog/numtag/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/numtag/thirdparty-sentence-light.svg" alt="Grafico a barre della quota di frasi lette correttamente per lingua. numtag: pt-PT 0,97, pt-BR 0,98, es-CO 0,95, fr 0,94, it 0,93, de 0,98, nl 0,89, da 1,00, hi 0,86, kab 0,60, bn 0,47, mwr 0,73. text2num: da 0,76 a 0,85 nelle otto lingue europee, nessun supporto per hi, kab, bn e mwr. number-parser: es-CO 0,34, hi 0,37." width="900" loading="lazy">
</picture>

numtag legge dal 93 al 100 % delle frasi in sette lingue europee, e l'89 % in
olandese. text2num legge dal 76 all'85 % nelle stesse lingue. number-parser supporta
due delle dodici lingue, e ne legge circa un terzo. Per cabilo, bengalese e marwari,
numtag è l'unico pacchetto che le legge. Le sue lingue più deboli sono il bengalese
(0,47) e il cabilo (0,60).

Solo numtag fornisce la posizione di ogni numero. Gli altri pacchetti riscrivono la
frase con le cifre, quindi chi chiama deve ritrovare il numero.

Il test sulle scale mostra la differenza nel modo più netto:

| Testo | Valore corretto | numtag | text2num |
| :--- | ---: | :--- | :--- |
| um bilião (pt-PT) | 10^12 | 10^12 | 10^9, errato |
| um bilhão (pt-BR) | 10^9 | 10^9 | 10^9 |
| un billion (fr) | 10^12 | 10^12 | errore |
| eine Milliarde (de) | 10^9 | 10^9 | errore |
| eine Billion (de) | 10^12 | 10^12 | errore |

numtag legge correttamente tutti i 27 casi di scala e di grafia, e li scrive
correttamente. Per la scrittura, anche [num2words](https://pypi.org/project/num2words/)
è corretto in tutti i casi che supporta.

C'è un costo. numtag impiega circa 2,1 ms per frase su un core di un portatile, e
text2num circa 0,02 ms. numtag cerca ogni tipo di numero con la sua posizione e il suo
tipo, e legge lingue che gli altri non supportano. Per un comando vocale o un
documento, 2 ms sono pochi. Per un lotto di milioni di frasi solo in inglese o
francese, text2num è più veloce.

### Confronto con la libreria standard

Python legge le stringhe di cifre con `float` e `Decimal`. Un float è binario, quindi
non può rappresentare esattamente la maggior parte dei valori decimali:

| Input | float | valore numtag |
| :--- | :--- | :--- |
| "zero vírgula um", poi somma 0,2 | `0.1 + 0.2` = 0,30000000000000004 | "0.1", esatto |
| 2,675, arrotondato a 2 cifre | `round(2.675, 2)` = 2,67 | "2.675", esatto |
| un numero con 17 cifre significative | la 17ª cifra si perde | tutte le 17 cifre conservate |
| one nonillion (10^30) | `int(float(10**30))` = 1000000000000000019884624838656 | "1" seguito da 30 zeri |
| 10^309 | `float("1e309")` = inf | una stringa di cifre, senza limite |

Anche `Decimal` è esatto, ma legge solo cifre. Non sa leggere "dois milhões e meio".

## Cosa farne

- **Leggere comandi.** Un assistente vocale legge "imposta un timer di venti minuti"
  con `tag_numbers`, e ottiene il valore e la sua posizione nel comando.
- **Pronunciare numeri.** Le skill per avvisi, conteggi e diagnostica chiamano
  direttamente `spell`. text2spoken usa `spell` per pronunciare i numeri.
- **Leggere date.** chronologia trova i numeri nelle date con `tag_numbers`.
- **Estrarre dati.** Estrai ogni quantità da un documento, con la sua posizione e un
  valore esatto. Prezzi, conteggi e percentuali conservano tutte le cifre.
- **Ripulire trascrizioni.** Trasforma "twenty-one" e "21" nello stesso valore prima
  di confrontare due trascrizioni.

## Dove fallisce

Il lettore copre più lingue dello scrittore: `spell` scrive 29 lessici (24 lingue). Le
frazioni con nome in hindi non vengono ancora lette. ढाई सौ ("duecentocinquanta",
letteralmente "due e mezzo cento") non restituisce nulla.

## Provalo

Lo [Space di numtag](https://huggingface.co/spaces/TigreGotico/numtag) gira nel tuo
browser. Installa l'ultima alpha da PyPI e offre frasi di esempio per circa 50
lingue.
