---
title: "Scegliere un motore di clonazione vocale"
description: "voiceclonnx esegue 10 motori di conversione vocale dietro un'unica API, dallo scambio di feature kNN al codec-LM autoregressivo. Questa è una guida alle famiglie di modelli che ci stanno dietro, al compromesso reale e misurato tra intelligibilità e somiglianza del parlante, e a come scegliere un motore per un compito specifico."
date: 2026-08-17
lang: it
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "ONNX"
  - "voice cloning"
  - "voice conversion"
  - "self-hosted"
draft: false
---

La conversione vocale prende una registrazione e un parlante di riferimento, e produce le stesse
parole con la voce del parlante di riferimento. In nessun punto della pipeline c'è del testo:
l'input è audio, l'output è audio, e il modello non legge né scrive mai una trascrizione.
È ciò che la distingue dalla sintesi vocale (text-to-speech, TTS), che parte dal testo e non ha
nessuna registrazione sorgente da preservare. La conversione vocale risponde a una domanda più
ristretta: data questa registrazione, farla suonare come qualcun altro, mantenendo intatte le parole.

Questo compito più ristretto ha usi concreti. Doppiare una registrazione con una voce coerente
senza ingaggiare un secondo doppiatore. Rendere anonimo un parlante in un'intervista o in una
chiamata di assistenza mantenendo le parole alla lettera. Dare all'output di un sistema TTS
un'unica identità stabile tra le lingue, quando le voci sottostanti di ciascuna lingua sono state
addestrate in modo indipendente e altrimenti suonerebbero come persone diverse.

[`voiceclonnx`](https://github.com/TigreGotico/voiceclonnx) implementa 10 di questi motori
dietro un'unica API Python, tutti eseguiti su `onnxruntime` senza bisogno di PyTorch in fase di
inferenza. I motori non sono intercambiabili. Provengono da famiglie di modelli diverse, e
sceglierne uno significa scegliere un compromesso, non un vincitore.

## L'API, in breve

```python
from voiceclonnx import VoiceCloner

cloner = VoiceCloner(engine="facodec")
out = cloner.clone_voice("source.wav", "reference.wav", "out.wav")
print(cloner.sample_rate)   # 16000
```

`clone_voice(audio, reference_voice, out_path)` accetta la registrazione sorgente, un clip di
riferimento del parlante di destinazione di 5-30 secondi e un percorso di output, e restituisce
il percorso del WAV convertito. Cambiare motore significa cambiare la stringa `engine=`; la forma
della chiamata non cambia. Un motore, `rvc`, fa eccezione: accetta il percorso di un modello
vocale `.onnx` invece di una registrazione di riferimento, come spiegato più avanti.
`pip install voiceclonnx` installa tutti e 10 i motori; i modelli vengono scaricati da Hugging
Face al primo utilizzo.

## Due assi, non un singolo punteggio

Due numeri descrivono quanto bene sia riuscita una conversione, e non si muovono insieme.

Il **word error rate (WER)** misura l'intelligibilità: quanta parte della frase originale è
sopravvissuta, giudicata passando l'output attraverso un riconoscitore vocale e confrontandolo
con la trascrizione sorgente. Un WER dello 0% significa che ogni parola è arrivata correttamente.

La **somiglianza del parlante** misura l'identità: se l'output suona davvero come il parlante di
destinazione e non come quello originale. Si calcola estraendo un embedding del parlante
(un'impronta numerica compatta del timbro di una voce, il colore tonale che fa suonare una voce
diversa da un'altra a parità di altezza e volume) dall'output e dal clip di riferimento, e
confrontandoli con la similarità del coseno.

Un punteggio di 1,0 indica un timbro identico. La baseline di `voiceclonnx`, una copia non
convertita della sorgente valutata rispetto al target, si colloca a 0,09, quindi qualsiasi valore
sensibilmente superiore indica un vero lavoro di conversione.

`voiceclonnx` pubblica entrambi i numeri per ogni motore, misurati sulla stessa frase convertita
in due voci di riferimento. Il WER viene da `faster-whisper`; la somiglianza del parlante viene da
un modello di embedding `wespeaker-resnet34` (verificato incrociando con altri due). Mettendoli
fianco a fianco emerge uno schema: nessun motore è primo in entrambe le colonne.

| Motore | Famiglia | WER | Somiglianza con il target |
|---|---|---|---|
| `focalcodec` | Scambio di feature kNN | 15-19% | **0,61** |
| `lscodec` | Codec con parlante disaccoppiato | ~35% | 0,54 |
| `chatterbox` | Codec-LM AR | 4-8% | 0,54 |
| `knnvc` | Scambio di feature kNN | 12-15% | 0,49 |
| `facodec` | Codec fattorizzato | **0%** | 0,44 |
| `openvoice` | Trasferimento del colore tonale | **0%** | 0,37 |
| `bicodec` | Token semantici + globali | 12% | 0,29 |
| `triaan` | Triple-AAN | 4% | 0,29 |
| `cosyvoice` | Flow-matching | 8% | 0,21 |

(`rvc` converte qualsiasi sorgente in un'unica voce fissa addestrata dalla comunità, anziché in
un clip di riferimento arbitrario, quindi non è confrontabile in questa tabella; vedi sotto.)

Leggete la tabella per riga, non cercando un'unica riga migliore. `facodec` e `openvoice` stanno
allo 0% di WER, quindi ogni parola sopravvive, con una somiglianza moderata. `focalcodec` e
`lscodec` stanno all'estremo opposto: il trasferimento di timbro più forte del gruppo, ottenuto
lasciando che il 15-35% delle parole esca sbagliato. `chatterbox` è l'unico motore che va bene
su entrambi gli assi contemporaneamente (WER 4-8%, somiglianza 0,54), una proprietà della sua
architettura, descritta di seguito.

## Perché le famiglie si comportano in modo diverso

I motori si dividono in approcci distinti, e l'approccio prevede dove un motore si collocherà
nella tabella qui sopra.

### Scambio di feature kNN (`knnvc`, `focalcodec`)

L'audio sorgente viene suddiviso in brevi frame, ciascuno trasformato in un vettore di feature
da un encoder auto-supervisionato preaddestrato. Per ogni frame sorgente, l'algoritmo trova i *k*
frame più vicini in un insieme di feature del parlante di destinazione e li media, sostituendo il
timbro della sorgente frame per frame e lasciando il contenuto fonetico dov'era, estratto dalla
rappresentazione dell'encoder stesso. Non c'è un decoder appreso che mappi una voce in un'altra;
lo scambio è una ricerca del vicino più prossimo, ed è per questo che il trasferimento di timbro
può essere aggressivo (`focalcodec` raggiunge una somiglianza di 0,61) al costo di rovinare
occasionalmente i frame che hanno una corrispondenza scarsa nell'insieme del target, il che si
manifesta come WER.

### Codec fattorizzato (`facodec`)

Un codec audio neurale (un modello che comprime il parlato in una sequenza compatta di token e lo
ricostruisce) addestrato a dividere esplicitamente quei token in flussi separati di contenuto e
di timbro. Poiché il contenuto è un flusso dedicato, il decoder ricostruisce le parole con alta
fedeltà; solo il flusso del timbro viene sostituito con quello del parlante di destinazione. Questa
separazione esplicita è il motivo per cui `facodec` raggiunge lo 0% di WER: la conservazione del
contenuto non è in competizione con nient'altro.

### Trasferimento del colore tonale (`openvoice`)

Un modulo di conversione modifica il colore tonale (andamento dell'altezza e timbro) dopo che un
encoder separato ha fissato il contenuto linguistico, simile nello spirito all'approccio del codec
fattorizzato, ma implementato come passo di trasferimento del colore su un mel-spettrogramma
anziché su token discreti. Raggiunge anch'esso lo 0% di WER, con una somiglianza un po' inferiore
a quella di `facodec`.

### Codec-LM AR (`chatterbox`)

Un modello linguistico autoregressivo che predice i token del codec uno alla volta, condizionato
sull'embedding del parlante di destinazione, molto simile a un modello linguistico di sintesi
vocale ma condizionato sui token di contenuto della registrazione sorgente invece che sul testo.
Poiché genera la prosodia (ritmo, accento, intonazione) all'interno dello stesso processo
autoregressivo anziché copiarla direttamente dalla sorgente, può trasportare lo stile di eloquio
insieme al timbro. Per questo la documentazione lo indica come quello con il "più forte
spostamento da sorgente a target", ed è l'unico motore che ottiene buoni punteggi sia in
intelligibilità sia in somiglianza.

### Flow-matching (`cosyvoice`)

Un processo generativo continuo che raffina iterativamente del rumore fino a ottenere il
mel-spettrogramma di destinazione, usando un risolutore di ODE (equazione differenziale
ordinaria) eseguito un numero configurabile di passi (`ode_steps`, predefinito 10). Il suo
encoder di contenuto è progettato per il trasferimento cross-linguistico, e questa generalità è
probabilmente il motivo per cui il suo punteggio di somiglianza con il target è il più basso del
gruppo: la rappresentazione ottimizza l'indipendenza dalla lingua, non la corrispondenza più
stretta con il parlante.

### Codec con parlante disaccoppiato (`lscodec`)

Come `facodec`, un codec addestrato a separare il contenuto dall'identità del parlante, ma
regolato per spingere ancora più in alto la somiglianza, a diretto scapito della precisione del
flusso di contenuto, arrivando a ~35% di WER con la seconda somiglianza più alta del gruppo.

### Codec Triple-AAN e codec con token semantici più globali (`triaan`, `bicodec`)

Si collocano nel mezzo su entrambi gli assi: WER moderato, somiglianza moderata, nessuna forte
inclinazione in una direzione o nell'altra.

### Codec + vocoder any-to-ONE (`rvc`)

Costruito su ContentVec (un encoder di contenuto) che alimenta un vocoder VITS, addestrato per
ciascuna voce di destinazione anziché accettare un clip di riferimento arbitrario.
`reference_voice` per questo motore è il percorso di un file di modello RVC `.onnx` o un ID di
repository Hugging Face, non un file audio:

```python
cloner = VoiceCloner(engine="rvc")
out = cloner.clone_voice("source.wav", "/path/to/myvoice.onnx", "out.wav")
```

Poiché ogni modello RVC è addestrato su una sola voce di destinazione, in inferenza non accetta
un clip di riferimento e non viene valutato con lo stesso benchmark di somiglianza dei motori
any-to-any. Il suo WER misurato del 38% riflette un singolo modello di esempio addestrato dalla
comunità, non l'architettura in generale: la qualità dipende da come quel modello specifico è
stato addestrato. Su Hugging Face esistono migliaia di voci RVC della comunità, che si caricano
direttamente tramite ID del repository.

## Decidere quale eseguire

Per una pipeline veloce e generica, iniziate con `facodec` o `openvoice`. Entrambi ottengono lo
0% di WER misurato con somiglianza moderata (0,44 e 0,37), ed entrambi sono forniti con una
variante quantizzata INT8 senza regressioni di qualità segnalate. Passate `quantized=True` per
un modello più piccolo e più veloce.

Per la massima somiglianza del parlante, usate `focalcodec` (somiglianza 0,61, la più alta
misurata) se il WER del 15-19% è accettabile per il caso d'uso, oppure `chatterbox`
(somiglianza 0,54, WER 4-8%) se non lo è. `chatterbox` funziona inoltre a 24 kHz, la frequenza
di uscita più alta del gruppo per la conversione any-to-any. `rvc` arriva fino a 48 kHz, ma solo
nella modalità any-to-ONE descritta sopra.

Per hardware con poche risorse, `knnvc` in INT8 occupa circa 123 MB su disco, l'ingombro più
piccolo del gruppo, con somiglianza 0,49 e WER 12-15%: un compromesso ragionevole per memoria
limitata. Non tutti i motori si quantizzano bene. Per `focalcodec` e `cosyvoice` è documentato
un degrado in INT8, quindi teneteli entrambi in fp32.

Per una lingua su cui il motore non è stato addestrato, l'encoder di contenuto di `cosyvoice` è
costruito per il trasferimento cross-linguistico, ed è il motivo documentato per sceglierlo al
posto di un motore ottimizzato per la conversione nella stessa lingua, anche se la sua
somiglianza misurata (0,21) è la più bassa dei nove motori direttamente confrontabili.

Quando l'identità vocale conta più delle parole esatte, `lscodec` offre il trasferimento di
timbro più forte tra i motori della famiglia dei codec (0,54, a pari merito con `chatterbox`) al
costo del WER più alto del gruppo confrontabile (~35%). Sceglietelo quando l'obiettivo è "suona
come il parlante di destinazione?" e qualche errore di parola nell'output è tollerabile.

Per un'unica voce fissa della comunità anziché un clip arbitrario, usate `rvc` con un modello
vocale `.onnx` preaddestrato al posto di una registrazione di riferimento.

Un vincolo di licenza da verificare per primo: i pesi di `bicodec` sono rilasciati con licenza CC
BY-NC-SA 4.0. I pesi di tutti gli altri motori sono MIT, Apache-2.0 o CC BY 4.0. Verificate la
licenza dei pesi specifici che distribuite prima di rilasciarli commercialmente.

## Cosa non fa bene, e su chi non andrebbe usato

Ogni numero qui sopra viene con la stessa avvertenza: i numeri descrivono una frase dimostrativa
in inglese convertita tra due specifiche voci di riferimento. Una lingua diversa, una
registrazione sorgente più rumorosa, un clip di riferimento più breve o di qualità inferiore, o
un parlante sorgente la cui voce è lontana da qualsiasi cosa presente nei dati di addestramento
di un motore, sposteranno tutti i numeri, di solito in peggio. Nessuno di questi motori è una
soluzione universale per una registrazione sorgente di bassa qualità: diversi convertono
volentieri il timbro portando il rumore della sorgente dritto nell'output, perché il rumore ha
una propria firma acustica che una divisione contenuto/timbro non sempre separa in modo netto.

La conversione vocale solleva anche un rischio reale che il suo stretto cugino, la clonazione
vocale per il TTS, aveva già costretto questo team a considerare: convertire una registrazione
perché suoni come una persona reale e identificabile è una tecnologia capace di impersonificare,
che fosse o meno l'intenzione. La regola che questo team applica in generale alle voci sintetiche
(ottenere il permesso esplicito prima di usare la voce di una persona reale come donatore o
target, e ripiegare su registrazioni di pubblico dominio o su una voce deliberatamente originale
quando il permesso non è possibile) qui vale senza eccezioni. Un clip di riferimento di una
persona reale non è diverso, dal punto di vista del consenso, da un intero set di addestramento
della sua voce; ne serve solo molto meno per ottenere un risultato utilizzabile, il che è una
ragione per più cautela, non per meno.

Contattateci tramite [contatti](/contact) o consultate [cosa offriamo](/services) se la
conversione vocale fa parte di una pipeline che state costruendo.
