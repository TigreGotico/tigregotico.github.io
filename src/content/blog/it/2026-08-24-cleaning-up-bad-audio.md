---
title: "Ripulire l'audio di scarsa qualità: denoising ed estensione della banda in audiosronnx"
description: "audiosronnx tratta il denoising e l'estensione della banda come due compiti distinti: il registro reale dei motori, dimensioni e licenze dei modelli, l'elenco dei modelli scartati e come verificare se l'output è davvero migliorato."
date: 2026-08-24
lang: it
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "ONNX"
  - "denoising"
  - "bandwidth extension"
  - "speech"
draft: false
---

Una registrazione può essere di scarsa qualità in due modi diversi, e le soluzioni non si sovrappongono.

Il primo modo: il rumore di fondo si sovrappone al parlato, per esempio traffico, una ventola, il ronzio di una stanza. Il segnale che conta c'è; a esso è mescolato qualcos'altro. Rimuovere questo rumore è **denoising**.

Il secondo modo: la registrazione non ha mai catturato il segnale completo. L'audio telefonico è campionato a 8.000 campioni al secondo (8 kHz); una registrazione di qualità piena è di solito a 48 kHz. La **frequenza di campionamento** stabilisce la frequenza più alta che un segnale digitale può rappresentare, quindi una chiamata a 8 kHz non contiene alcun contenuto sopra i 4 kHz: non è attenuato, non è filtrato, semplicemente non è mai stato registrato. Far suonare di nuovo pieno quell'audio significa inventare frequenze alte plausibili che non sono mai state catturate. Questa è l'**estensione della banda** (bandwidth extension).

`audiosronnx` tratta i due casi come problemi diversi, con due punti di ingresso diversi, perché usare quello sbagliato produce il risultato sbagliato. Se si esegue un estensore di banda su un segnale rumoroso, ricostruirà fedelmente una versione ad alta frequenza del rumore. Il denoising deve avvenire per primo.

```python
from audiosronnx import load_denoise, load_sr

clean, rate = load_denoise("dpdfnet").denoise("noisy_call.wav")   # remove noise
wide, _     = load_sr("lavasr").upscale(clean, rate)              # extend to 48 kHz
```

`load_denoise()` e `load_sr()` rifiutano i motori l'una dell'altra: chiedere a `load_denoise` un estensore di banda genera un errore invece di svolgere in silenzio il compito sbagliato.

## Dove è davvero utile

L'ipotesi più ovvia è che ripulire l'audio prima del riconoscimento vocale debba migliorare la trascrizione. In pratica non è affidabile. I riconoscitori moderni sono addestrati su grandi quantità di parlato reale, rumoroso e a banda stretta, quindi spesso gestiscono meglio una registrazione rumorosa che la stessa registrazione dopo il passaggio in un enhancer. Il miglioramento (enhancement) comporta perdite. Rimuove ciò che il modello giudica rumore e può portarsi via anche dettagli acustici che il riconoscitore stava usando, oppure lasciare artefatti che il riconoscitore non ha mai sentito in addestramento. Se aiuti o danneggi dipende dal modello specifico, dai dati su cui è stato addestrato e da cosa non va nella registrazione. Va misurato modello per modello, non dato per scontato.

I due ambiti in cui questi strumenti rendono in modo costante riguardano entrambi la sintesi vocale.

Il primo è la **preparazione dei dati di addestramento**. Una voce di sintesi vocale (text-to-speech) eredita il carattere dell'audio con cui è stata addestrata, compresa la stanza in cui è stato registrato. Fruscio, ronzio e una bassa frequenza di campionamento nel corpus diventano fruscio, ronzio e un suono ovattato in ogni frase che la voce finita pronuncerà. Ripulire un corpus prima dell'addestramento, e portarlo a un 48 kHz uniforme, è un lavoro svolto una sola volta che migliora ogni output successivo. Conta soprattutto per le lingue prive di un corpus da studio, dove le uniche registrazioni esistenti non sono mai state fatte per la sintesi vocale.

Il secondo è il **post-processing del parlato sintetizzato**. Un vocoder può lasciare un tono metallico o una qualità a banda limitata, in particolare con un modello addestrato su un dataset piccolo o a bassa frequenza di campionamento. Far passare l'output in un estensore di banda lo migliora senza riaddestrare nulla.

Un ascoltatore umano è il terzo caso, e il più semplice: una registrazione che una persona deve ascoltare per intero trae vantaggio dall'essere più pulita, a prescindere da come la gestirebbe un riconoscitore.

## Il registro dei motori

`audiosronnx` include dieci denoiser e sette estensori di banda, tutti caricabili per nome tramite `load_denoise()` / `load_sr()`, tutti in puro ONNX e senza torch a runtime.

Denoiser:

| Motore | Frequenza | Dimensione | Licenza |
|--------|-----------|------------|---------|
| dpdfnet (predefinito) | 8/16/48 kHz | 8,7–14,9 MB | Apache-2.0 |
| mossformer2 | 48 kHz | 229 MB | Apache-2.0 |
| frcrn | 16 kHz | 57,5 MB | Apache-2.0 |
| mpsenet | 16 kHz | 9,7 MB | MIT |
| gtcrn | 16 kHz | 0,54 MB | MIT |
| cmgan | 16 kHz | 7,8 MB | MIT |
| metadenoiser | 16 kHz | 19–34 MB | CC-BY-NC-4.0 |
| mossformergan | 16 kHz | 17,7 MB | Apache-2.0 |
| voicefixer | 44,1 kHz | 415 MB | MIT |
| deepfilternet | 48 kHz | ~2 MB | MIT |

Estensori di banda:

| Motore | Ingresso | Dimensione | Licenza |
|--------|----------|------------|---------|
| lavasr (predefinito) | 8–48 kHz | ~52 MB | Apache-2.0 |
| novasr | 16 kHz | ~0,2 MB | Apache-2.0 |
| flowhigh | qualsiasi | ~200 MB | MIT |
| hifiganbwe | qualsiasi | ~4 MB | MIT |
| apbwe | qualsiasi (banda a 12 kHz) | ~120 MB | MIT |
| sidon | 16 kHz | ~410 MB | MIT |
| callenhancer | 8–16 kHz | ~3 GB / ~1,3 GB int8 | CC-BY-NC-4.0 |

Il modello più piccolo della libreria, `gtcrn`, pesa 0,54 MB. Il più grande, `voicefixer`, pesa 415 MB, quasi 800 volte di più, e svolge un compito diverso: è un modello di *restauro* che gestisce insieme rumore, riverbero, clipping e banda mancante, invece di un problema alla volta.

La maggior parte dei pesi è MIT o Apache-2.0. Due non lo sono: `metadenoiser` e `callenhancer` sono distribuiti con licenza CC-BY-NC-4.0, non commerciale. Quella licenza riguarda i pesi, non l'audio elaborato con essi, e la libreria la indica in ogni punto di utilizzo: `audiosronnx list` la riporta per ogni motore. Nulla impedisce a chi chiama la libreria di scegliere `metadenoiser` per la sua architettura nel dominio del tempo, ma la scelta deve essere consapevole.

Il registro esiste perché nessun modello è il migliore su ogni registrazione. `dpdfnet` è il predefinito perché non richiede dipendenze aggiuntive e copre 8, 16 e 48 kHz con un solo modello. `mossformer2` è la scelta con i migliori risultati misurati su input a banda piena. `mossformergan` ottiene il punteggio PESQ pubblicato più alto (3,47) tra i denoiser inclusi. `gtcrn` è la scelta quando il vincolo decisivo è l'ingombro, con 0,54 MB. Su un clip di prova con rumore gaussiano a banda larga, i denoiser hanno recuperato da 3,5 a 5,9 dB di SNR con un SNR in ingresso di 19 dB, fino a 7,5–13,7 dB con un ingresso più difficile a 5 dB. È un caso di rumore sintetico e ostile: ordina i motori in modo coerente, ma dice poco sul rumore di folla (babble) o sugli artefatti dei codec, ed è esattamente per questo che il registro conserva dieci modelli invece di includere solo il migliore.

`cmgan` è il caso più chiaro di un modello conservato di proposito pur essendo battuto: è dominato da `gtcrn` sia in PESQ sia in SNR, con dimensioni quattordici volte maggiori, eppure resta, così che i risultati pubblicati ottenuti con `cmgan` restino riproducibili e un'architettura distinta rimanga disponibile per i confronti.

Sul fronte dell'estensione della banda, `sidon` e `callenhancer` svolgono un compito diverso da `lavasr` o `novasr`: invece di aggiungere una banda alta plausibile al segnale esistente, risintetizzano il parlato da zero tramite un vocoder neurale, il che può riparare danni da codec che un estensore di banda non può toccare, a un costo computazionale molto più alto. `callenhancer` è addestrato specificamente su audio telefonico, ed è per questo che i suoi pesi hanno la licenza non commerciale.

## Cosa non è entrato

`audiosronnx` include un motore solo se si esporta in un singolo grafo ONNX statico, gira su CPU tramite onnxruntime, ha una licenza chiara ed è stato validato end to end rispetto all'implementazione originale, non solo rispetto al modello grezzo, perché un grafo che corrisponde alla rete ma non alla normalizzazione che la circonda produce audio che suona bene ed è sbagliato in modo silenzioso.

Il file `docs/not-shipped.md` del progetto documenta ogni candidato valutato e scartato, con il motivo specifico. È uno dei documenti più utili del repository perché mostra i confini reali di ciò che "puro ONNX, solo CPU" può fare oggi, invece di limitarsi ad affermarli.

### I campionatori iterativi non hanno un grafo statico da esportare

I modelli di diffusione e di flow matching eseguono una rete molte volte per enunciato, con un ciclo la cui lunghezza non è fissata al momento dell'esportazione. AudioSR (una pipeline di diffusione latente da circa 6 GB, con VAE, LDM e vocoder separati) e SGMSE rientrano in questo caso. Anche il seguito di SGMSE del 2025 per lo streaming raggiunge il tempo reale solo su una GPU consumer, figuriamoci su CPU.

### Le convoluzioni a variabile di posizione sembrano escludenti, ma per lo più non lo sono

`resemble-enhance` è stato a lungo scartato in questo documento a causa di LVCNet, la convoluzione a variabile di posizione del vocoder, sulla base dell'ipotesi che kernel predetti per posizione tramite `unfold` ed `einsum` non possano confluire in un grafo statico. Provata direttamente, l'ipotesi si è rivelata sbagliata: entrambe le operazioni hanno equivalenti in ONNX. Il vero errore è un altro, un errore di tracing ben noto ("ONNX export of convolution for kernel of unknown shape") già risolto altrove nella codebase per i resampler di BigVGAN. Ciò che tiene ancora fuori `resemble-enhance` è la scala: quattro reti, tra cui un campionatore ODE CFM e un autoencoder, a 44,1 kHz. È una decisione di perimetro, non un'impossibilità.

### Per alcuni modelli non c'è nulla di addestrato da esportare

RNNoise è distribuito come C scritto a mano, non come grafo in un framework addestrabile, quindi portarlo significherebbe riaddestrare da zero una rete equivalente. Fast-ULCNet pubblica solo il codice dell'architettura, nessun checkpoint.

### Una licenza restrittiva è una questione di etichettatura, non una squalifica automatica

È esattamente il motivo per cui `callenhancer` e `metadenoiser` sono inclusi. Ciò che *squalifica* sono i pesi pubblicati senza alcuna licenza: mdctGAN è stato scartato proprio per questo, oltre che per un front end basato su `torch.fft` che non si esporta in modo affidabile.

### `torch.stft` chiamato dentro il modello è un vero ostacolo strutturale

Il ciclo del campionatore di NU-Wave2 non è il problema: potrebbe girare in numpy fuori dal grafo, come fa la STFT di ogni altro motore. Ciò che lo blocca è che il suo metodo `forward` chiama internamente `torch.stft` e `torch.istft`, che la libreria tiene deliberatamente fuori da ogni grafo distribuito e che è anche, in generale, l'operatore che si esporta con meno affidabilità. Risolverlo significherebbe dividere il modello al confine della trasformata, una vera ristrutturazione e non una sostituzione di operatore.

### Riprodurre l'architettura di un modello non equivale a riprodurne l'output

LiSenNet ha 56 K parametri, meno di 300 KB, il che lo renderebbe il motore più piccolo della libreria. Il suo port ONNX pubblicamente disponibile funziona e produce audio attenuato dall'aspetto plausibile, ma misurato end to end distrugge il segnale: −10,8 dB di SNR con 11 dB in ingresso. Riprodurre esattamente l'implementazione di riferimento del port dà lo stesso risultato negativo, il che significa che l'implementazione di riferimento stessa non corrisponde al front end descritto dalla propria documentazione. Non esiste ancora un bersaglio corretto rispetto a cui validare.

Questi scarti raramente dipendono da dimensioni o velocità. Ognuno ha una causa specifica e circoscritta: un operatore non supportato con un sostituto esatto (`torch.complex` non ha un'operazione ONNX, ma `atan2(im, re)` calcola lo stesso angolo di fase), un tensore costruito dalla forma a runtime di un input che un tracer non riesce a determinare, oppure una trasformata collocata dal lato sbagliato di un confine del grafo.

## Verificare che l'output sia davvero migliorato

Un file ONNX che gira non è la prova che una registrazione sia migliorata. Due modalità di errore diverse sembrano identiche dall'esterno: un denoiser che silenzia il parlato insieme al rumore e un estensore di banda che aggiunge una banda alta con contenuto armonico sbagliato producono entrambi audio che si riproduce senza errori e che a un ascolto distratto può persino suonare più pulito.

La libreria sorella `speechonnxmetrics` trasforma quel giudizio in un numero invece che in un'impressione. Valuta l'audio in termini di **MOS** (Mean Opinion Score, un punteggio da 1 a 5 della qualità percepita) in due modi: predittori neurali senza riferimento come DNSMOS e UTMOS, che valutano una registrazione senza un originale pulito con cui confrontarla, e metriche intrusive come STOI e SI-SDR, che richiedono il riferimento pulito e misurano quanto l'output gli sia effettivamente vicino.

```python
import speechonnxmetrics as s

s.score("clean.wav", ["utmos"])
# -> {'utmos': 4.41}

s.score("denoised.wav", ["stoi", "si_sdr"], ref="clean.wav")
# -> {'stoi': 0.66, 'si_sdr': -26.9}
```

Eseguendo le misure prima e dopo un denoiser o un estensore emerge la forma di un vero confronto: DNSMOS o UTMOS sull'audio grezzo e su quello elaborato per vedere se la qualità percepita si è mossa, e, quando esiste un riferimento pulito, cosa che accade nei test con rumore sintetico ma raramente per una vera telefonata, SI-SDR o STOI per vedere se il segnale elaborato è effettivamente convergito verso di esso invece di suonare solo diverso. È la stessa disciplina che sta dietro alle cifre di SNR nella tabella dei denoiser qui sopra: un numero legato a una condizione di rumore specifica, non un aggettivo. La famiglia più ampia di librerie in puro ONNX in cui questo si inserisce, compresa la stessa `speechonnxmetrics`, è trattata in [A Family of Pure-ONNX Speech Libraries](/blog/2026-08-03-a-family-of-pure-onnx-speech-libraries).

Ripulire l'audio per un corpus di addestramento, per una voce sintetizzata o per una persona che deve ascoltarlo è un problema ingegneristico a sé, con i propri compromessi tra i modelli e il proprio elenco di approcci che non hanno retto al confronto con un segnale reale.

Domande su come applicare tutto questo a una pipeline specifica: [contattaci](/contact).
