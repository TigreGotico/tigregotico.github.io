---
title: "linguonnx: traduzione offline e identificazione della lingua su ONNX"
description: "linguonnx traduce testi e identifica le lingue sulla CPU, senza torch e senza cloud. 225 modelli di traduzione int8 e 6 modelli di identificazione della lingua, 592 lingue instradabili e un router che concatena piccoli modelli quando nessun modello singolo copre una coppia."
date: 2026-08-21
lang: it
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguonnx"
  - "translation"
  - "language identification"
  - "ONNX"
  - "self-hosted"
  - "OVOS"
draft: false
---

Un assistente vocale a Bilbao riceve una domanda in portoghese e la risposta deve essere in
basco. Un ricercatore deve tradurre un corpus di testi in cabilo su un portatile senza GPU.
Un ospedale non può inviare le note dei pazienti a un servizio di traduzione cloud. In ogni caso
le stesse tre domande vengono per prime: quale lingua è questo testo, quale modello lo traduce
e può funzionare qui, offline, sulla CPU?

La maggior parte delle coppie di lingue non ha un modello dedicato. Esistono buoni modelli per
inglese e portoghese, e per inglese e basco, ma pochi per portoghese e basco. I grandi modelli
multilingue (NLLB-200, MADLAD-400) coprono centinaia di lingue, ma pesano gigabyte e alcuni
hanno licenze che vietano l'uso commerciale. Un host piccolo ha bisogno di un modo per scegliere:
il modello più piccolo che fa il lavoro, una catena di piccoli modelli quando non ce n'è uno
diretto e un rifiuto chiaro quando nulla è abbastanza valido.

[**linguonnx**](https://github.com/TigreGotico/linguonnx) fa questa scelta. È una
libreria Python per la traduzione automatica e l'identificazione della lingua su
`onnxruntime`, sulla CPU, offline. Non usa torch in nessun punto: il ciclo di generazione
encoder-decoder, la beam search e la KV cache sono scritti direttamente sui grafi ONNX grezzi.

```bash
uv pip install --prerelease=allow linguonnx
```

Tutti i numeri e gli output provengono da linguonnx 0.26.5a2.

```python
from linguonnx import load_translator, load_detector

tx = load_translator()
print(tx.translate("bom dia, como estás?", src="pt", tgt="en"))
# 'Good morning, how are you?'   via opus-mt-pt-en-int8, 172 MB

det = load_detector()
print(det.detect("Egun on, zer moduz?"))    # 'eu'
```

È rilasciata con licenza Apache-2.0 e non scarica nessun modello che non sia stato richiesto.

## Cosa include

Il registro contiene 453 voci di traduzione (fp32 e int8 della maggior parte dei modelli) e 12
voci di identificazione della lingua. `load_translator()` usa int8 come impostazione predefinita,
quindi 225 modelli di traduzione quantizzati e 6 classificatori quantizzati sono ciò su cui
instrada un'installazione predefinita. Ognuno di essi è una conversione ONNX pubblicata
sotto [`TigreGotico/`](https://huggingface.co/TigreGotico) su HuggingFace.

Sul grafo predefinito, 592 lingue sono instradabili.

I sei classificatori sono esportazioni ONNX di cinque modelli fastText (GlotLID, `lid.176` di
fastText, OpenLID, OpenLID-v2 e `lid218e` di NLLB) e di AfroLID, un transformer XLM-R.
GlotLID etichetta 2102 *varietà*, quindi l'arabo colloquiale
viene restituito come najdi (`ars`) e il cinese può essere restituito come cantonese. Questa è
identificazione dei dialetti quando la si vuole, e `collapse_varieties=True` quando
non la si vuole.

## Una coppia senza modello è una catena di modelli

La maggior parte delle coppie di lingue non ha un modello bilingue. Il router tratta un modello come un
insieme di capacità anziché come un arco fisso e, quando serve, concatena più passaggi:

```python
tx = load_translator(prefer="dedicated", max_model_mb=500, oversize_fallback=True)

route = tx.route("pt", "eu")
print(route.model_ids)   # ('opus-mt-pt-en-int8', 'mt-hitz-en-eu-int8')
print(route.pivots)      # ('en',) — it went through English
```

Con questa politica, dal portoghese al basco si passa per l'inglese, tramite due piccoli
modelli: un modello OPUS-MT e un modello HiTZ. Il pivot non è mai silenzioso: la `Route` viene restituita
insieme alla traduzione e indica quali modelli ha usato e per quali lingue è passata.

Una route non è un fatto fisso di una coppia di lingue. È ciò che i vincoli del chiamante
fanno del registro: cambiando il budget di dimensione o la preferenza sui passaggi,
la stessa coppia può passare per un'altra lingua, oppure ridursi a un singolo
passaggio attraverso un grande modello multilingue. La `Route` dice quale hai ottenuto.

Il ranking privilegia l'istituzione che possiede la lingua. HiTZ addestra il basco,
Proxecto Nós addestra il galego, Projecte AINA addestra il catalano, AI4Bharat addestra le
coppie indiane, Masakhane addestra quelle dell'Africa occidentale, TartuNLP addestra quelle
ugro-finniche. Un modello dello specialista vince il pareggio contro un modello
multilingue generico.

## La politica a runtime, mai al momento dell'indicizzazione

Questa è la legge di progettazione del registro: elenca ogni modello pubblicato, qualunque siano
la sua dimensione, la sua licenza o il suo punteggio. Il filtraggio e il ranking avvengono a runtime, nel
processo del chiamante, secondo le regole del chiamante. Un modello che l'indice omette
non può essere scelto in alcun modo, quindi l'indice non omette nulla.

Il chiamante imposta la politica tramite `load_translator`: `max_model_mb`,
`oversize_fallback`, `count_cached_as_free`, `prefer`, `max_hops`, `precision`,
`model_cache_size`, `exclude_flagged` e `min_chrf`. Ognuno di essi può anche essere
sovrascritto per singola chiamata.

## Un limite di dimensione preferisce i modelli piccoli, non elimina le lingue

Un budget di dimensione è la manopola ovvia per un host piccolo, e l'implementazione ovvia
è sbagliata. Usato come filtro, `max_model_mb=500` riduce le 592 lingue instradabili
a 235 su un'installazione nuova, perché la coda lunga vive dentro i grandi modelli multilingue e nessuna
catena di piccoli modelli li sostituisce.

Un modello già presente nella cache locale conta come 0 MB rispetto al budget
(`count_cached_as_free=True`, il valore predefinito), quindi un host con modelli in cache instrada
più lingue con lo stesso budget.

`oversize_fallback=True` rende il budget una preferenza:

```python
tx = load_translator(max_model_mb=500, oversize_fallback=True)

print(tx.route("en", "ca").model_ids)        # ('opus-mt-en-ca-int8',)    157 MB
print(tx.route("en", "tt").model_ids)        # ('madlad400-3b-mt-int8',) 4945 MB
print(tx.route("en", "tt").waived_size_cap)  # 500
print(len(tx.available_languages))           # 592, not 235
```

Dall'inglese al catalano si resta sul modello piccolo, perché esiste un modello piccolo. Dall'inglese
al tataro si passa a MADLAD, perché nessun modello piccolo né catena di piccoli modelli
raggiunge il tataro, e l'alternativa non è una route più economica ma nessuna route.
`waived_size_cap` indica quale limite la route ha potuto superare, così un host che
aveva fissato un budget di 500 MB scopre di aver scaricato 4945 MB.

Quattro regole lo mantengono onesto. La ricerca più ampia viene eseguita solo per la coppia che
è risultata vuota. Il limite sale una dimensione di modello alla volta, quindi una coppia servita sia da
NLLB-200 sia da MADLAD ottiene NLLB-200. Il limite riguarda un singolo modello, non una route, quindi una
catena di due passaggi con modelli da 237 MB viene trovata dalla normale ricerca con limite. E
l'escalation non supera mai il budget di download.

## Instradabile non significa utilizzabile

`madlad400-3b-mt` copre il ciuvascio. Se gli si chiede `en -> cv` risponde in russo:
`"Good day, my friend."` diventa `"Добрый день, мой друг."`. L'instradamento è
corretto (il tag ciuvascio è un pezzo SentencePiece distinto) e il modello scrive comunque
la lingua sbagliata.

Perciò una voce del registro porta `language_flags`, una lingua alla volta, con l'osservazione
che la motiva: l'input, l'output, il verdetto del rilevatore (`glotlid=ru`),
la data e il metodo. Il ciuvascio è instradabile e non è utilizzabile, e il
registro dice entrambe le cose. Il router agisce sul flag: `route("en", "cv")` solleva
`NoRouteError`, e il messaggio nomina il flag: `madlad400-3b-mt-int8 covers cv
but is flagged: answers in ru`.

La qualità dell'intero modello viene registrata allo stesso modo. Un campo `quality` riporta un punteggio
chrF rispetto al riferimento **umano** FLORES-200 devtest, con il corpus, la modalità di decodifica
e la dimensione del campione accanto, perché un punteggio senza la dimensione del campione
non significa nulla. L'assenza del campo significa non misurato, che non è lo stesso stato di
scadente, e nulla inventa un numero per un modello non misurato. Due controlli
alzano un flag: chrF inferiore a 40 in entrambe le precisioni, e int8 sotto fp32
di più di 2 chrF.

Un flag non rimuove nulla dal registro. Dà a `exclude_flagged=True` e
`min_chrf=` qualcosa su cui agire, e dà a una persona un motivo per leggere:

```python
for reason in tx.quality_flag_reasons("opus-mt-az-en"):
    print(reason)
# chrF-vs-reference 25.9 is below the 40 floor (flores200-devtest, n=20)
```

Una scansione dell'intero registro fa passare una frase reale attraverso ogni modello registrato
e fallisce in caso di output vuoto, output composto solo da spazi o output identico all'input.
Le frasi di esempio sono per lingua di origine e verificate a mano; una lingua senza
esempio viene saltata anziché testata con un testo di un'altra lingua.

## Confronto con altri pacchetti

Abbiamo confrontato linguonnx 0.26.5a2 con i consueti pacchetti Python su NTREX-128: 1.997 frasi
di notizie, tradotte da persone in 128 lingue.

**Identificazione della lingua.** 300 frasi per ciascuna di 39 lingue:

| Pacchetto | 39 lingue | 30 lingue coperte da tutti i pacchetti | Dimensione del modello |
| :--- | ---: | ---: | ---: |
| linguonnx, GlotLID (predefinito) | 0,958 | 0,994 | 405 MB |
| linguonnx, OpenLID-v2 | 0,951 | 0,987 | 292 MB |
| linguonnx, lid.176 | 0,906 | 0,979 | 32 MB |
| [lingua-py](https://pypi.org/project/lingua-language-detector/) 2.2.0 | 0,862 | 0,974 | 292 MB |
| [langdetect](https://pypi.org/project/langdetect/) 1.0.9 | 0,784 | 0,986 | 2,5 MB |

Sulle lingue comuni, tutti i pacchetti vanno bene. La differenza è nella coda lunga:
langdetect non dà mai la risposta giusta per basco, galego, islandese, faroese o
malese, e lingua-py mai per faroese, galego, nepalese o serbo. GlotLID legge
galego, faroese, islandese e basco con 0,98-1,00. Tutti i pacchetti sono deboli su
bosniaco, croato e serbo in alfabeto latino, e sul malese rispetto all'indonesiano.

**Traduzione.** 100 frasi in ogni direzione tra l'inglese e 9 lingue,
valutate con chrF rispetto alla traduzione umana, a confronto con
[argos-translate](https://pypi.org/project/argostranslate/) 1.11.0:

| Lingua | linguonnx en→x | argos en→x | linguonnx x→en | argos x→en |
| :--- | ---: | ---: | ---: | ---: |
| Portoghese | 58,6 | 57,7 | 63,6 | 63,6 |
| Spagnolo | 62,5 | 58,5 | 64,5 | 60,9 |
| Francese | 49,8 | 49,9 | 52,2 | 51,7 |
| Italiano | 59,0 | 58,1 | 64,4 | 63,0 |
| Tedesco | 55,6 | 57,3 | 61,4 | 61,8 |
| Olandese | 53,9 | 53,6 | 58,3 | 58,3 |
| Danese | 62,5 | 61,5 | 66,0 | 65,1 |
| Hindi | 28,0 | 39,6 | 39,8 | 49,3 |
| Bengalese | 31,0 | 31,6 | 44,2 | 0,0 |

Sulle lingue europee i due sono entro 2 punti, tranne lo spagnolo, dove linguonnx
è in vantaggio di 4. Sull'hindi, argos-translate è nettamente migliore, di 10-12 punti. Il
bengalese→inglese di argos fallisce su ogni frase, perché il suo divisore di frasi fallisce sul bengalese.

argos-translate è anche da 5 a 10 volte più veloce. linguonnx richiede circa 75 MB di runtime
(onnxruntime) e nessun torch. argos-translate richiede CTranslate2, stanza e torch, circa
1,3 GB.

## Cosa si può fare

- **Tradurre offline.** Installa la libreria, scegli un budget di dimensione e traduci su un
  portatile o su un server senza accesso alla rete. I modelli
  vengono scaricati una sola volta e poi eseguiti dalla cache locale.
- **Trovare prima la lingua.** Esegui `detect` prima di instradare un testo, un comando vocale
  o un documento verso uno strumento specifico per lingua. Con GlotLID la risposta può essere
  un dialetto: arabo najdi, non solo «arabo».
- **Mostrare all'utente come è stata prodotta la risposta.** `translate(..., return_route=True)` restituisce
  ogni passaggio, il suo modello e la sua licenza. Un assistente può dire che una risposta
  dal portoghese al basco è passata per il catalano.
- **Rifiutare invece di tirare a indovinare.** Quando gli unici modelli per una coppia sono
  non commerciali, il router predefinito solleva `NoRouteError` e li nomina:

  ```python
  tx.route("en", "kab")
  # NoRouteError: ... excluded non-commercial model(s) cover this pair:
  #   nllb-600M, nllb-600M-int8; pass include_noncommercial
  ```

  Decide il chiamante, con la licenza davanti agli occhi.
- **Tradurre un dataset.** Fai passare un corpus a lotti attraverso lo stesso router e conserva la route
  di ogni riga, così sai quali righe sono passate per una lingua pivot.

## Da OpenVoiceOS

[`ovos-plugin-linguonnx`](https://github.com/OpenVoiceOS/ovos-plugin-linguonnx)
incapsula la libreria come due plugin da un'unica installazione: un rilevatore di lingua
(`opm.lang.detect`, id `ovos-lang-detect-plugin-linguonnx`) e un traduttore
(`opm.lang.translate`, id `ovos-translate-plugin-linguonnx`). Entrambi caricano i modelli al
primo utilizzo, e ogni argomento di `load_detector` e `load_translator` è raggiungibile da
`mycroft.conf`.

La libreria documenta il resto: [instradamento](https://github.com/TigreGotico/linguonnx/blob/dev/docs/routing.md)
per le politiche e il budget di dimensione, [modelli](https://github.com/TigreGotico/linguonnx/blob/dev/docs/models.md)
per il registro e [licenze](https://github.com/TigreGotico/linguonnx/blob/dev/docs/licences.md)
per i livelli: nell'indice esistono modelli GPL-3.0 e CC-BY-NC-4.0 che vanno
richiesti per nome.
