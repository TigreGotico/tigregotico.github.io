---
title: "Tradurre in barranquenho e in mirandese"
description: "Due piccole lingue del Portogallo hanno quasi nessun testo su cui addestrare un modello di traduzione. pt2barranquenho e pt2mirandese traducono dal portoghese con regole che citano le proprie fonti e funzionano in un browser, senza server."
date: 2026-11-06
updated: 2026-12-21
lang: it
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Barranquenho"
  - "Mirandese"
  - "machine translation"
  - "low-resource languages"
draft: false
---

Il Portogallo ha due lingue oltre al portoghese, ed entrambe sono piccole.

Il **barranquenho** è la lingua di Barrancos, una cittadina di circa 1.500 abitanti al
confine con la Spagna. Ha una base portoghese con tratti dello spagnolo andaluso ed
estremegno. Il Portogallo l'ha riconosciuta come patrimonio culturale nel 2021, e la
sua prima convenzione ortografica, la prima grammatica e il primo dizionario sono
comparsi solo nel 2025.

Il **mirandese** (*lhéngua mirandesa*) è una lingua asturo-leonese della Terra de
Miranda, nel nordest. Ha meno di 4.000 parlanti ed è co-ufficiale con il portoghese
nella sua regione.

Un modello di traduzione impara da testo parallelo: molte frasi insieme alle loro
traduzioni. Per il barranquenho non esiste alcun corpus parallelo. Per il mirandese
esiste un po' di testo di Wikipedia, un sistema neurale (MADLAD-400 3B, un modello
di Google da 3 miliardi di parametri usato dal servizio di traduzione di Wikimedia) e
uno strumento più vecchio, basato su regole, in JavaScript. Apertium, la consueta
piattaforma basata su regole per le lingue piccole, non ha una coppia per nessuna delle
due lingue. Abbiamo cercato su GitHub, Hugging Face e sul web e non abbiamo trovato altri traduttori verso il
barranquenho, quindi `pt2barranquenho` è, per quanto ne sappiamo, il primo.

In precedenza abbiamo scritto [g2p_barranquenho](https://github.com/TigreGotico/g2p_barranquenho), un
modello di pronuncia per la lingua. Questi due traduttori sono il passo successivo:
scrivono il testo.

## Cosa fanno

```bash
uv pip install --prerelease=allow pt2barranquenho pt2mirandese
```

```python
from pt2barranquenho import translate as to_barranquenho
from pt2mirandese import translate as to_mirandese

to_barranquenho("Ontem fomos à feira e comprámos três quilos de feijão.")
# 'Onten fomu à fêra i compramu trêh quilu de fejãu.'

to_mirandese("Ela foi com o irmão para a escola e começou a escrever um poema.")
# 'Eilha fui cul armano pa la scola i ampeçou a screbir un poema.'
```

Le stesse frasi portoghesi, nelle due lingue (pt2barranquenho 1.0.4a1,
pt2mirandese 0.5.2a1):

| Portoghese | Barranquenho | Mirandese |
| :--- | :--- | :--- |
| A minha mãe disse-me que o leite estava frio. | A minha mãi me dissi que a lêti ehtaba friu. | La mie mai dixo-me que l lheite staba friu. |
| O livro do meu pai está na mesa. | U libru du mê pai ehtá na mesa. | L lhibro de l miu pai stá na mesa. |
| As meninas brincavam. | Ah menina brincabon. | Las ninas gaiában. |
| Ele disse que não. | Eli dissi que nãu. | El dixo que nó. |
| Lisboa é a capital de Portugal. | Lihboa é a capitá de Portugá. | Lisboua ye la capital de Pertual. |

Le due lingue vanno in direzioni diverse. Il barranquenho cambia la *s* davanti a
consonante in *h* (*Lihboa*), elimina una *-l* o *-r* finale dopo la vocale tonica
(*capitá*) e sposta il pronome prima del verbo (*me dissi*). Il suo *leite* è femminile,
*a lêti*, perché il genere segue lo spagnolo *la leche*. Il mirandese scrive *lh-* nelle
parole tradizionali (*lhibro*, *lheite*), usa articoli propri (*l*, *la*) e ha parole
proprie: *gaiar* per "giocare".

Entrambi i traduttori lasciano invariati i segnaposto dei modelli, come `{name}`, e
quindi possono convertire i file di messaggi di un'applicazione:

```python
to_mirandese("Olá {name}, o alarme está ligado.")
# 'Oulá {name}, l'alarme stá ligado.'
```

## Barranquenho: regole tratte da due libri

Senza un corpus, le uniche fonti sono i due libri di riferimento del 2025,
dell'Università di Évora: la *Convenção Ortográfica do Barranquenho* e la *Gramática
Básica de Barranquenho*, di M. F. Gonçalves, M. V. Navas e
V. M. D. Correia.

Ogni regola in `pt2barranquenho` indica la sezione del libro da cui proviene. Una
tabella cita quella sezione con la pagina, e un test fallisce se la regola e la
citazione non concordano. Dove i due libri sono in disaccordo prevale la Convenção, e il
repository elenca ogni caso.

Le regole riguardano l'ortografia (*viva* → *biba*), le vocali finali (*tempo* →
*tempu*), le sibilanti, le desinenze verbali (*-ava* → *-aba*), la posizione del
pronome, le perifrasi, i possessivi e le classi di parole chiuse. Alcune regole sono di
grammatica, non di ortografia. Il barranquenho usa un pronome con alcuni verbi con cui
il portoghese non ne usa nessuno:

```python
to_barranquenho("O meu avô já morreu.")
# 'U mê abô já se morreu.'
```

Alcuni nomi prendono l'altro genere, come in spagnolo: *as laranjeiras* → *uh
laranjêru*. E 13 nomi sono una parola diversa: *cócegas* → *cohquilha*, *javali* →
*jabardu*.

## Mirandese: regole, elenchi di parole e un parlante nativo

Il mirandese ha più testo, quindi il suo traduttore usa tre livelli. Una parola va al
primo livello che la contiene.

1. **Le correzioni di un parlante nativo** prevalgono su tutto. Alcune sono falsi
   amici. Il portoghese *brincar* ("giocare") in mirandese è *gaiar*, perché in
   mirandese *brincar* significa "saltare". Il portoghese *bolo* ("torta") è *bolho*,
   perché in mirandese *bolo* significa "volo".
2. **Elenchi di parole.** 1.699 parole stampate dalla convenzione ortografica del 1999,
   poi 10.106 parole apprese da 113.593 righe parallele, per lo più da Wikipedia. Dove
   gli autori non concordano (*lhéngua* e *léngua*), vince la forma più frequente, ma la
   forma della convenzione prevale su quella del corpus.
3. **Regole ortografiche** per il resto: *v* → *b*, *-ção* → *-çon*, *es-* → *s-* e le
   desinenze verbali della convenzione.

Alcune regole guardano le parole intorno a una parola. *Não* è *nun* davanti a un verbo
e *nó* prima di una pausa: *el dixo que nó*.

## Quanto sono buoni?

chrF2 misura quante sequenze di caratteri una traduzione ha in comune con il
riferimento, da 0 a 100. La base di confronto è copiare il portoghese senza modifiche.

Per il barranquenho:

| Insieme di test | Righe | Copia del portoghese | pt2barranquenho |
| :--- | ---: | ---: | ---: |
| Il testo di esempio della stessa Convenção | 8 | 59,1 | 94,8 |
| Gli esempi nei due libri (le regole derivano da essi) | 321 | 40,3 | 85,2 |
| Frasi da altre fonti, riscritte secondo la norma del 2025 | 34 | 34,2 | 61,7 |

Il primo insieme è il test migliore sul testo continuo: le regole non sono state scritte
a partire da esso. Il terzo è parlato mai visto, tratto da fonti più vecchie. È
difficile, perché le parole e la grammatica di quei parlanti differiscono da quelle dei
libri.

Per il mirandese, a confronto con MADLAD-400:

| Insieme di test | Righe | Copia del portoghese | MADLAD-400 3B | Solo regole | pt2mirandese |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Traduzioni di Wikimedia (test split) | 1.489 | 62,4 | 89,0 | 87,2 | 94,7 |
| Tatoeba, frasi quotidiane | 35 | 35,1 | 48,0 | 50,1 | 64,3 |

"Solo regole" disattiva gli elenchi di parole. È il punteggio onesto su testo mai visto,
perché gli elenchi di parole imparano da tutto il testo parallelo, insiemi di test
compresi. Sul testo enciclopedico le sole regole si avvicinano a un modello da 3
miliardi di parametri. Sulle frasi quotidiane sono migliori. Con gli elenchi,
pt2mirandese è un wheel Python da 408 KB che funziona su qualsiasi CPU, mentre MADLAD
richiede circa 5 GB.

## Cosa puoi farci

- **Provarli in un browser.** Entrambi hanno una demo su Hugging Face:
  [pt2barranquenho](https://huggingface.co/spaces/TigreGotico/pt2barranquenho) e
  [pt2mirandese](https://huggingface.co/spaces/TigreGotico/pt2mirandese). La pagina
  carica il pacchetto con Pyodide, quindi le regole girano nel tuo browser e nessun
  server vede il tuo testo.
- **Tradurre un'applicazione.** Dagli in ingresso i file di messaggi in portoghese. I
  segnaposto restano intatti e un parlante corregge la bozza, il che è più rapido che
  tradurre da zero.
- **Produrre dati di addestramento.** Il traduttore mirandese esiste in parte per
  produrre testo parallelo sintetico per un successivo modello neurale.
- **Tradurre da altre lingue.** [linguonnx](https://github.com/TigreGotico/linguonnx)
  instrada il portoghese verso il mirandese attraverso pt2mirandese, così l'inglese può
  arrivare al mirandese passando per il portoghese.

## Cosa non possono fare

- **Nessun parlante ha rivisto l'output in barranquenho.** Le sue regole derivano solo
  dai libri.
- **Il testo quotidiano mai visto resta difficile.** Il punteggio del barranquenho sulle
  frasi esterne è 61,7, e il mirandese sbaglia parole quotidiane come *teç* per *pele*
  ("pelle") e le espressioni idiomatiche.
- **I cambi di genere non sono completi in mirandese.** Quando l'elenco di parole cambia
  il genere di un nome, l'articolo non sempre lo segue.
- **Solo in un senso.** Entrambi traducono dal portoghese europeo, non in senso inverso.

## Dove trovarli

- [pt2barranquenho su GitHub](https://github.com/TigreGotico/pt2barranquenho) e
  [su PyPI](https://pypi.org/project/pt2barranquenho/)
- [pt2mirandese su GitHub](https://github.com/TigreGotico/pt2mirandese) e
  [su PyPI](https://pypi.org/project/pt2mirandese/)
