---
title: "chronologia: da «venerdì prossimo alle 3» a 66 milioni di anni fa"
description: "Un assistente vocale deve trasformare 'daqui a duas semanas' o 'von Juni bis August' in un intervallo sul calendario. chronologia lo fa con un solo motore, dati linguistici, 18 calendari e date senza limite di anno. Perché, come e cosa si può costruire con questa libreria."
date: 2026-11-19
lang: it
updated: 2026-12-02
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "chronologia"
  - "NLP"
  - "dates"
  - "calendars"
  - "OVOS"
draft: false
---

Dì queste quattro frasi a un assistente vocale:

- "The meeting is on the second of May." ("La riunione è il due maggio.")
- "Daqui a duas semanas." ("Tra due settimane.")
- "Tenho uma reunião às três e meia." ("Ho una riunione alle tre e mezza.")
- "Von Juni bis August." ("Da giugno ad agosto.")

Ognuna indica un momento sul calendario. Un assistente vocale deve trovarlo prima di
poter impostare un promemoria, rispondere a "che giorno è?" o leggere il meteo di
quel giorno. Con l'ora attuale fissata al 27 novembre 2026, 10:00:

| Frase | Significato |
| :--- | :--- |
| the meeting is on the second of may | 2 maggio 2027 |
| daqui a duas semanas | 11 dicembre 2026, 10:00 |
| tenho uma reunião às três e meia | oggi, 15:30 |
| von Juni bis August | dal 1° giugno al 1° settembre 2027 |

Non sono forme rare. Sono quello che le persone dicono ogni giorno, in ogni lingua.

## Un solo motore per tutte le lingue

Il modo consueto di leggere le date è un ciclo di regole scritte a mano per ogni
lingua. Funziona per una lingua. Con molte lingue, la stessa regola viene riscritta in
ogni ciclo, e ogni copia ha i propri bug: una correzione in portoghese non cambia
nulla per il tedesco.

[**chronologia**](https://github.com/TigreGotico/chronologia) ha un solo motore che
legge i dati di ciascuna lingua. Una correzione nel motore corregge tutte le lingue. I
numeri dentro una data, come "duas" in "daqui a duas semanas", arrivano da
[numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text), il lettore di numeri
del post precedente.

```bash
uv pip install --prerelease=allow chronologia
```

```python
import datetime as dt
from chronologia import extract_timespan

anchor = dt.datetime(2026, 11, 27, 10, 0)
r = extract_timespan("tenho uma reunião às três e meia", "pt-PT", anchor)
# start 2026-11-27 15:30, end 15:31, remainder 'tenho uma reunião'
```

Tutti i risultati di questo post provengono da chronologia 0.48.2a2, con quella data di
riferimento.

## Una frase indica un tratto di tempo

Un lettore semplice restituisce un solo istante. Ma "giugno" non è un istante. È un
mese. "Le 15" è un minuto. "Gli anni Novanta" sono dieci anni. Se un lettore
restituisce un solo istante per "giugno", chi lo chiama non può sapere se si tratta del
primo secondo di giugno o dell'intero mese.

chronologia restituisce un **intervallo semiaperto**, `[start, end)`. L'ampiezza
dell'intervallo è l'incertezza. "Às três e meia" è largo un minuto. "Von Juni bis
August" inizia il 1° giugno e finisce il 1° settembre, quindi contiene tutto agosto.
L'intervallo conosce la propria risoluzione dalla sua ampiezza, quindi nessuna etichetta
separata può contraddire il valore.

Il testo che non è una data viene restituito come **resto**. "The meeting is on the
second of may" dà l'intervallo e il resto "the meeting is". Una skill può usare il
resto come titolo del promemoria.

## Date senza limite di anno

Il `datetime` di Python si ferma all'anno 1 e all'anno 9999. Basta per
un'applicazione di calendario, ma non per "il Giurassico" o "66 milioni di anni fa".
chronologia ha un proprio tipo di data, `AstroDate`. Si comporta come un `datetime`, ma
non ha limite di anno. Usa la numerazione astronomica degli anni, in cui l'1 a.C. è
l'anno 0.

```python
extract_timespan("66 million years ago", "en", anchor)
# start year -65998050, end year -64998050: a span one million years wide
```

L'intervallo è largo un milione di anni. Quando un intervallo è troppo ampio per
`timedelta` (circa 2,74 milioni di anni), chronologia restituisce invece un
`WideDuration`.

## 18 calendari

Ogni calendario in chronologia converte passando dal Numero del Giorno Giuliano, un
conteggio di giorni condiviso da tutti i calendari. I calendari sono 18, tra cui
l'ebraico, l'islamico (civile e Umm al-Qura), il cinese, il copto, l'etiope, il bahá'í,
il repubblicano francese e il Lungo Computo maya.

```python
from datetime import date
from chronologia import CALENDARS

CALENDARS["hebrew"].from_astro(date(2026, 11, 27))       # 5787-09-17
CALENDARS["umm_al_qura"].from_astro(date(2026, 11, 27))  # 1448-06-17

extract_timespan("the 15th of Ramadan 1446", "en", anchor)
# 2025-03-15
```

Ogni intervallo porta anche una **base**: esatta, tabulata, ricostruita o prevista
(`predicted`). Un mese islamico che inizia quando la gente vede la luna nuova non ha
una data esatta nel futuro. chronologia lo restituisce come intervallo di due giorni con
la base `predicted`. Le idi di marzo del 44 a.C., nel calendario giuliano proletticο,
corrispondono al 13 marzo nel calendario gregoriano.

## La grammatica, non solo le parole

In hindi, कल significa sia "ieri" sia "domani". Un elenco di parole non può decidere
quale dei due. Lo decide il verbo:

```python
extract_timespan("कल की दावत कैसी थी", "hi", anchor)       # 2026-11-26
extract_timespan("कल की दावत में आना ज़रूर", "hi", anchor)  # 2026-11-28
```

Nella prima frase il verbo थी è una forma passata di होना ("essere"), quindi कल è
"ieri". Nella seconda, आना è un imperativo, quindi कल è "domani". Se non c'è nessun
verbo, o se ci sono verbi in entrambi i tempi, chronologia non tira a indovinare e non
restituisce nessuna data, perché un madrelingua hindi ha detto che la parola da sola
dipende dal contesto. Gli elenchi dei verbi al passato e al futuro sono file di dati,
non codice.

## La lingua sono dati

La maggior parte delle lingue in chronologia è un file JSON, elenchi di parole e un
insieme di test di riferimento. Alcune, come l'hindi, hanno anche un piccolo hook Python
nel motore per le regole che il formato dei dati non riesce a esprimere. Il repository
ha 62 cartelle di locale, e in esse non c'è Python. I numeri dentro le date ("duas
semanas", "vinte e sete") arrivano da [numtag](https://github.com/TigreGotico/numtag),
che legge i numeri in molte lingue.

I casi difficili sono scritti come decisioni. Per esempio, "tra due ore" detto alle
13:04 è le 15:04, e arrotondarlo alle 15:00 è un difetto. "Prossimo" significa la
prima occorrenza strettamente successiva a ora. Un mese senza giorno ("a marzo") è
questo mese se ci siamo dentro, quello dell'anno prossimo se è già finito, e altrimenti
quello di quest'anno.

## Dire le date a voce

Il lettore ha accanto uno scrittore. Per il portoghese, `chronologia.spoken` scrive una
data o un'ora come parole, secondo la norma europea o quella brasiliana:

```python
from chronologia.spoken import spoken_date
spoken_date("pt-BR", day=27, month=11, year=2026, weekday=4)
# 'sexta-feira vinte e sete de novembro de dois mil e vinte e seis'
```

[text2spoken](https://github.com/TigreGotico/text2spoken) usa questo scrittore quando
una voce legge una data in portoghese.

## Confronto con altre librerie di date

Abbiamo confrontato chronologia 0.55.8a1 con tre pacchetti Python che leggono date:
[dateparser](https://pypi.org/project/dateparser/) 1.5.1,
[parsedatetime](https://pypi.org/project/parsedatetime/) 2.6 e
[dateutil](https://pypi.org/project/python-dateutil/) 4.0.0. L'insieme di test ha
15.145 frasi in 12 lingue. Coprono giorni della settimana, parti del giorno, ore,
festività, date in due parti, forme flesse e parole comuni che somigliano solo a date.
Un modello ha scritto ogni frase e un secondo modello l'ha controllata. Python ha
calcolato ogni data corretta a partire da una data di riferimento fissa. Un modello
linguistico ha scritto le frasi e chronologia è calibrata su di esse, quindi questo è
un insieme di regressione e non dati tenuti da parte. L'insieme favorisce chronologia.

I pacchetti non fanno lo stesso lavoro:

| Pacchetto | Input | Output | Posizioni |
| :--- | :--- | :--- | :--- |
| chronologia `extract_timespans` | una frase | ogni data, come intervallo | sì |
| dateparser `search_dates` | una frase | ogni corrispondenza, come istante | solo testo |
| parsedatetime `nlp` | una frase | ogni corrispondenza, come istante | sì |
| dateutil `parse(fuzzy=True)` | una frase | un istante | no |

dateutil legge solo i nomi inglesi dei mesi e dei giorni della settimana, quindi il
test non l'ha eseguito. Il test dà a ogni pacchetto l'intera frase e controlla la sua
prima data:

<picture>
  <source srcset="/blog/chronologia/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-sentence-light.svg" alt="Grafico a barre della quota di frasi con la data letta correttamente. chronologia: pt-PT 0,98, pt-BR 0,97, es-CO 0,88, fr 0,99, it 0,92, de 0,92, nl 0,97, da 0,86, hi 0,80, bn 0,80, kab 0,60, mwr 0,49. dateparser: da 0,18 a 0,36, senza kab né mwr. parsedatetime: da 0,11 a 0,45 in pt-PT, pt-BR, es-CO, fr, de e nl." width="900" loading="lazy">
</picture>

In otto lingue europee, chronologia legge dall'86 al 99% delle date, dateparser dal 24
al 36% e parsedatetime dall'11 al 45%. In hindi e bengalese, chronologia ne legge l'80%
e dateparser il 25% e il 18%. Per il cabilo e il marwari, chronologia è l'unico
pacchetto. Legge il 60% delle frasi in cabilo e il 49% di quelle in marwari.

Conta anche l'altro lato: un lettore di date non deve trovare date dove non ce ne sono.
"Verão" è "estate", ma in "eles verão o filme" è un verbo: "vedranno". Un numero da
solo di solito non è un giorno.

<picture>
  <source srcset="/blog/chronologia/thirdparty-false-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-false-light.svg" alt="Grafico a barre della quota di frasi senza data in cui un pacchetto restituisce comunque una data; più basso è meglio. chronologia: pt-PT 0,05, pt-BR 0,03, es-CO 0,30, fr 0,28, it 0,03, de 0,02, nl 0,06, da 0,15, hi 0,05, bn 0,01, kab 0,03, mwr 0,02. dateparser: pt-PT 0,14, pt-BR 0,08, es-CO 0,56, fr 0,60, it 0,00, de 0,69, nl 0,16, da 0,47, hi 0,39, bn 0,24. parsedatetime: pt-PT 0,08, pt-BR 0,03, es-CO 0,26, fr 0,29, de 0,42, nl 0,28." width="900" loading="lazy">
</picture>

Qui chronologia dà meno date false nella maggior parte delle lingue, ma non in tutte.
In italiano ne dà il 3% contro lo 0% di dateparser. In spagnolo ne dà il 30% contro il
26% di parsedatetime. Spagnolo (30%) e francese (28%) sono anche i suoi tassi più alti.
La maggior parte di queste frasi sono trappole scritte apposta da noi, ma ognuna è un
difetto reale.

chronologia è anche la più lenta: circa 12 ms per frase su un core di un portatile,
contro 1,6 ms per dateparser e 0,2 ms per parsedatetime. Legge ogni data in una frase
come intervallo, con la sua grammatica. Per un comando vocale, 12 ms sono pochi. Per
milioni di righe di log con formati di data fissi, un parser più semplice è più veloce.

### Confronto con la libreria standard

Il `datetime` di Python si ferma all'anno 1 e all'anno 9999:

| Input | `datetime` | chronologia |
| :--- | :--- | :--- |
| l'anno 10000 | `date(10000, 1, 1)`: ValueError | +010000-01-01 |
| l'anno 0 | `date(0, 1, 1)`: ValueError | 0000-01-01 |
| "44 a.C." | nessun anno prima dell'1 | anno -43, in numerazione astronomica |
| "27 de junho de 2017" | `strptime(..., "%d de %B de %Y")`: ValueError con la locale predefinita | 27 giugno 2017 |
| "amanhã às cinco da tarde" | `fromisoformat`: ValueError | 2017-06-28 17:00 |

## Quanto è sicuro?

Ogni lettura porta un valore `confidence`. Un assistente vocale lo usa per decidere se
agire su una data o chiedere prima: "Domani alle 15:00, è giusto?". Il punteggio è una
graduatoria, non una probabilità, e chronologia esporta due soglie, `medium` e `high`:

```python
from datetime import datetime
from chronologia.extract import extract_candidates
from chronologia.extract.confidence import SETTINGS

print(SETTINGS)
# {'low': 0.0, 'medium': 0.4846, 'high': 0.7572}

now = datetime(2026, 12, 1, 10, 0)
for text, lang in [("le 14 juillet", "fr"), ("in two weeks", "en"), ("next summer", "en")]:
    best = extract_candidates(text, lang, now)[0]
    print(text, best.construction, round(best.confidence, 3))
# le 14 juillet holiday_ref 0.845
# in two weeks relative_offset 0.776
# next summer season_ref 0.048
```

Una politica semplice: agire a `high`, chiedere conferma tra `medium` e `high`, e
chiedere di nuovo sotto `medium`. Le letture delle stagioni non erano mai giuste nel
benchmark, perché il punto in cui inizia una stagione dipende dalla convenzione, quindi
"next summer" ottiene un punteggio basso.

Il punteggio di una lettura parte da un a priori per la sua costruzione: una data di
calendario, un'ora, una stagione e così via. Questi a priori derivano dall'accuratezza
misurata di ogni costruzione su un quinto delle righe del benchmark. Abbiamo misurato il
risultato sugli altri quattro quinti (16.198 righe), dove nulla è stato calibrato. Prima,
con a priori impostati a mano, il punteggio ordinava le letture giuste sopra quelle
sbagliate non meglio del caso: AUROC 0,508. Ora l'AUROC è 0,789. Sale in tutte le 12
lingue misurate, e l'aumento è significativo in 11 di esse. In bengalese il punteggio
ordinava già bene, e l'aumento di 0,06 non è significativo.

<picture>
  <source srcset="/blog/chronologia-confidence/risk-coverage-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia-confidence/risk-coverage-light.svg" alt="Rischio rispetto alla copertura per tutte le 11.312 letture di test. Prima della correzione il rischio sale e scende tra 0,07 e 0,24 e non diminuisce quando la copertura diminuisce. Dopo la correzione è 0,04 al 20% di copertura, 0,05 al 50% e 0,08 all'80%, e le due curve si incontrano a 0,15 con copertura totale." width="900" loading="lazy">
</picture>

La curva ordina le letture per confidenza, tiene la quota più alta e conta quelle
sbagliate tra di esse. Tra la metà con i punteggi più alti, il 5,2% è sbagliato, contro
il 16,5% di prima. A `high`, il 96,2% delle letture mantenute è giusto, e `high`
mantiene una lettura su cinque invece di una su dodici. L'hindi (87,6%) e il cabilo
(88,3%) sono ancora sotto l'obiettivo del 90% a `high`. Le letture di "until Christmas"
sono ancora sbagliate con un punteggio alto: l'errore è nella lettura, non nel
punteggio. Il benchmark è un insieme di regressione di frasi per lo più scritte da
modelli, quindi il testo reale può dare altri numeri.

## Cosa si può costruire

- **Skill per assistenti vocali.** Le skill di data e ora, avvisi e meteo di
  OpenVoiceOS usano chronologia per leggere date e ore nelle richieste.
- **Strumenti di calendario.** Convertire una data nel calendario ebraico o islamico,
  trovare la data gregoriana di una festa, o mostrare una data in due calendari
  affiancati.
- **Storia e scienza.** Leggere "il Giurassico", "44 a.C." o "66 milioni di anni fa"
  in un testo, e ottenere un intervallo che si può ordinare e confrontare con le date
  moderne.
- **Output parlato.** Dare a una voce portoghese una frase corretta per qualsiasi data.

## Dove sbaglia

Il difetto aperto più grande è una data falsa in un testo che non ha date. Una parola
comune può essere anche una parola di tempo. "I had a bad fall" dà da settembre a
dicembre, perché "fall" è anche l'autunno. "May I come in" dà maggio.

## Provalo

Lo [Space di chronologia](https://huggingface.co/spaces/TigreGotico/chronologia) esegue
il pacchetto nel tuo browser con Pyodide. Nessun testo viene inviato a un server.
