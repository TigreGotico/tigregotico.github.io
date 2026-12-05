---
title: "Una famiglia di librerie vocali in puro ONNX"
description: "TigreGótico mantiene un insieme di librerie per l'elaborazione del parlato — estensione di banda, clonazione della voce, embedding del parlante, VAD, accento tonico delle parole, fonemizzazione, TTS e una libreria di metriche per valutarle tutte — che condividono un'unica regola di runtime: solo onnxruntime e numpy, niente PyTorch, nessuna GPU richiesta."
date: 2026-08-03
lang: it
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "ONNX"
  - "TTS"
  - "voice cloning"
  - "VAD"
  - "self-hosted"
  - "phoonnx"
draft: false
---

ONNX è un formato di file per una rete neurale addestrata: i pesi e il grafo di calcolo, congelati, senza dipendenze dal framework che li ha addestrati. Un modello esportato in ONNX può essere eseguito tramite **ONNX Runtime**, un piccolo motore di inferenza che si limita a eseguire quel grafo.

Non sa come il modello sia stato addestrato, non supporta l'addestramento e non richiede l'installazione di PyTorch o TensorFlow.

Diverse nostre librerie rispettano una regola: a runtime, le uniche dipendenze sono `onnxruntime` e `numpy`. Non "per lo più": l'import del pacchetto stesso non carica mai un framework di addestramento.

`audiosronnx` (estensione di banda e riduzione del rumore), `voiceclonnx` (clonazione della voce), `speakeronnx` (embedding del parlante), `speechonnxmetrics` (valutazione), `stressonnx` (accento tonico delle parole), `vadonnx` (rilevamento dell'attività vocale) e `phoonnx` (fonemizzazione e sintesi vocale) la seguono tutte, ciascuna nel proprio pacchetto PyPI. Altre due, `phoonnx.js` e `precise-onnx-js`, applicano la stessa idea nel browser usando invece `onnxruntime-web`.

## Perché farlo

Il modo più ovvio di distribuire un modello vocale è mantenere il framework di addestramento anche per l'inferenza. È comodo durante lo sviluppo, ma in produzione è una zavorra.

- **Dimensione dell'installazione.** Un'installazione di PyTorch + CUDA arriva a diversi gigabyte prima ancora di caricare un modello. `onnxruntime` e `numpy` insieme pesano qualche decina di megabyte.
- **Nessun CUDA da gestire.** Far coincidere driver della GPU, versione del toolkit CUDA e build del framework è una fonte ricorrente di problemi. ONNX Runtime solo CPU li evita del tutto, e continua a eseguire lo stesso grafo su una GPU quando ce n'è una.
- **Funziona su hardware modesto.** Un Raspberry Pi o un portatile di dieci anni fa può eseguire `onnxruntime` senza problemi. Di solito non riesce a eseguire uno stack PyTorch completo a una velocità utilizzabile, né a installarlo su una scheda a 32 bit o con poca memoria.
- **Un solo artefatto, ogni piattaforma.** Lo stesso file `.onnx` gira senza modifiche su Linux, macOS, Windows e, tramite `onnxruntime-web`, dentro una scheda del browser. Non serve un passaggio di esportazione separato per ogni destinazione.
- **Nessun conflitto di versioni tra addestramento e serving.** Uno stack di addestramento fissa versioni specifiche di framework e CUDA. Uno stack di serving vuole l'insieme di dipendenze più piccolo e stabile possibile. Separarli permette di aggiornare uno senza rompere l'altro.

## Quanto costa

Il vincolo è reale e non è gratuito.

### Non si può fare fine-tuning nello stesso processo

Un grafo ONNX non ha ottimizzatore né passo all'indietro. Tutte queste librerie trattano i modelli come artefatti fissi: li si carica e li si esegue. L'addestramento o il fine-tuning avvengono separatamente, con il framework originale, e il risultato viene poi esportato in ONNX. `stressonnx` e `speechonnxmetrics` mantengono entrambe un extra opzionale `export` che installa `torch` esclusivamente per quel passaggio di conversione offline, mai per l'inferenza.

### Non tutte le architetture si esportano senza problemi

Flusso di controllo dinamico, kernel CUDA personalizzati o operatori senza equivalente ONNX possono bloccare un'esportazione lineare. Il README di `audiosronnx` lo documenta apertamente: mantiene una [lista dei modelli non inclusi](https://github.com/TigreGotico/audiosronnx), cioè valutati e scartati, con le motivazioni, invece di far finta che ogni modello di ricerca sia portabile.

### Il preprocessing va reimplementato a mano

Un framework come PyTorch o Kaldi offre implementazioni veloci e collaudate di STFT (che trasforma una forma d'onda in uno spettrogramma), feature da banco di filtri mel e ricampionamento. Quando il modello non dipende più da quel framework, non può farlo nemmeno il suo preprocessing.

`speakeronnx` reimplementa in puro NumPy un banco di filtri log-mel a 80 bande esattamente per questo motivo, e `audiosronnx` fa lo stesso per STFT e ricampionamento. È più codice da scrivere correttamente e richiede test di parità propri rispetto all'originale.

## Un compito, più motori, una sola API

I modelli vocali addestrati variano enormemente in base a lingua, condizioni di registrazione e dominio di destinazione. Un modello di verifica del parlante addestrato su parlato letto e pulito può fallire sull'audio telefonico. Un modello di clonazione della voce ottimizzato per il trasferimento del timbro in inglese può perdere intelligibilità nelle lingue tonali.

Non esiste un modello che vinca ovunque, quindi impegnarsi in anticipo su uno solo è una scommessa.

Ogni libreria di questa famiglia sceglie un singolo compito e racchiude più modelli pubblicati indipendenti dietro un'unica interfaccia, così cambiare motore è una modifica di una riga invece di una riscrittura.

`audiosronnx` separa i suoi due compiti — riduzione del rumore ed estensione di banda (trasformare una registrazione a banda stretta, come l'audio telefonico a 8 kHz, in un segnale dal suono più pieno e con frequenza di campionamento più alta) — dietro due loader, ciascuno supportato da più motori:

```python
from audiosronnx import load_denoise, load_sr

clean, rate = load_denoise("dpdfnet").denoise("noisy_call.wav")   # remove noise
wide, _ = load_sr("lavasr").upscale(clean, rate)                  # extend to 48 kHz
```

`load_denoise` registra attualmente dieci denoiser (`dpdfnet`, `mossformer2`, `frcrn`, `mpsenet`, `gtcrn`, `cmgan`, `metadenoiser`, `mossformergan`, `voicefixer`, `deepfilternet`), da un modello di 0,54 MB a uno di 415 MB, con licenze diverse. `load_sr` registra sette estensori di banda (`lavasr`, `novasr`, `flowhigh`, `hifiganbwe`, `apbwe`, `sidon`, `callenhancer`).

I modelli dominati, quelli che un altro motore batte su ogni asse misurato, restano comunque nel registro, così i risultati dei benchmark pubblicati rimangono riproducibili a richiesta.

`voiceclonnx` adotta lo stesso approccio per la clonazione della voce — convertire la voce di una registrazione esistente in modo che suoni come quella di un altro parlante di riferimento, senza passare dal testo:

```python
from voiceclonnx import VoiceCloner

cloner = VoiceCloner(engine="facodec")
out = cloner.clone_voice("source.wav", "reference.wav", "out.wav")
```

Sono registrati dieci motori (`facodec`, `openvoice`, `chatterbox`, `triaan`, `cosyvoice`, `bicodec`, `knnvc`, `focalcodec`, `lscodec`, `rvc`), che coprono sei famiglie di modelli distinte: scambio di feature kNN, codec fattorizzato, flow-matching, trasferimento del colore tonale, codec-LM autoregressivo e codec con parlante disaccoppiato.

Ciascuno è corredato da valori pubblicati di intelligibilità e similarità del parlante, quindi scegliere un motore è un confronto, non un lancio di moneta.

`vadonnx` applica lo schema al rilevamento dell'attività vocale — decidere quali parti di un flusso audio contengono parlato:

```python
from vadonnx import load_vad

vad = load_vad("silero")
segments = vad.get_speech_segments(audio, sample_rate=16000)
# -> [SpeechSegment(start=0.32, end=2.27), SpeechSegment(start=3.27, end=4.45), ...]
```

Sono registrate sei famiglie di modelli (`silero`, `marblenet`, `pyannote`, `fsmn`, `speechbrain`, `ten`), e un `IOSignature` dichiarativo permette a un unico motore generico di pilotarne la maggior parte, o di puntare a qualsiasi file `.onnx` VAD personalizzato.

`speakeronnx` estrae un **embedding del parlante** — un vettore di lunghezza fissa che riassume chi sta parlando, indipendentemente da ciò che dice — e confronta due embedding tramite similarità del coseno per verificare se due clip appartengono allo stesso parlante:

```python
from speakeronnx import SpeakerEmbedder, cosine

embedder = SpeakerEmbedder(model="wespeaker-resnet34")
alice1 = embedder.embed("alice_clip1.wav")
alice2 = embedder.embed("alice_clip2.wav")
print(cosine(alice1, alice2))   # e.g. 0.82 - same speaker
```

Registra nove modelli in quattro famiglie di architetture (WeSpeaker, CAM++, ERes2Net, ReDimNet), con dimensioni degli embedding e licenze pubblicate.

`stressonnx` assegna l'accento tonico delle parole per i front-end di sintesi vocale — quale sillaba di una parola porta l'enfasi, un'informazione che molte lingue non scrivono (in russo *за́мок*, castello, e *замо́к*, serratura, hanno tutte le lettere in comune). Registra una pipeline neurale per il russo, una seconda per ucraino e bielorusso, e un backend basato su regole e vocabolario che copre 26 lingue senza alcuna inferenza neurale:

```python
from stressonnx import stress

stress("старинный замок стоит на горе", "ru")
# 'стари́нный за́мок сто́ит на горе́'
```

`phoonnx` fonemizza il testo (trasforma le parole scritte nelle unità sonore che un modello TTS consuma) ed esegue la sintesi vocale con 17 motori di sintesi registrati e voci esportate da diversi ecosistemi (phoonnx nativo, Piper, Mimic3, Coqui, MMS, Transformers):

```python
import wave
from phoonnx.voice import TTSVoice

voice = TTSVoice.load("model.onnx", "model.json")
with wave.open("hello.wav", "wb") as wav_file:
    voice.synthesize_wav("Hello world!", wav_file)
```

`phoonnx.js` porta gli stessi percorsi di tokenizzazione nel browser con `onnxruntime-web`, e `precise-onnx-js` porta in JavaScript il rilevamento della wake word (estrazione di feature MFCC più un classificatore ONNX, compatibile con i modelli Mycroft Precise), entrambi senza server:

```ts
import { loadVoice, synthesizeWav } from "phoonnx";
import { getVoice } from "phoonnx/voices";

const voice = await loadVoice(getVoice("phoonnx_eu-ES_dii_unicode")!);
const blob = await synthesizeWav(voice, "Kaixo mundua!");
```

I pesi di `audiosronnx` (18 modelli pubblicati) e `voiceclonnx` (10 modelli pubblicati) sono disponibili come download separati nell'[organizzazione TigreGótico su Hugging Face](https://huggingface.co/TigreGotico), scaricati al primo utilizzo e salvati in cache localmente, così scegliere un motore diverso è una modifica di configurazione, non un nuovo deployment.

## Misurare quale motore vince davvero

Registrare molti motori dietro un'unica API ha senso solo se si può capire quale sia davvero il migliore per il proprio input. A questo serve `speechonnxmetrics`: una libreria di metriche costruita sullo stesso vincolo `numpy` + `onnxruntime`, quindi valutare un modello non richiede nulla di più da installare.

Raggruppa le metriche in tre tipi. Gli stimatori **MOS senza riferimento** (UTMOS, DNSMOS, NISQA, SIGMOS) prevedono un **Mean Opinion Score**, la valutazione di naturalezza da 1 a 5 che darebbe un gruppo di ascoltatori umani a una clip, senza bisogno di un riferimento pulito con cui confrontarla.

Le **metriche intrusive** (STOI, short-time objective intelligibility; SI-SDR, rapporto segnale-distorsione invariante alla scala; MCD, distorsione mel-cepstrale) richiedono un riferimento pulito corrispondente e misurano quanto l'output gli sia vicino. Le **metriche testuali basate su ASR**, WER (word error rate) e CER (character error rate), eseguono un riconoscitore vocale sull'output e confrontano la trascrizione con il testo atteso, individuando i casi in cui un modello produce audio che suona bene ma dice parole sbagliate.

```python
import speechonnxmetrics as s

print(s.score("degraded.wav", ["utmos"]))
# -> {'utmos': 4.41...}

print(s.score("clone_output.wav", ["stoi", "mcd", "si_sdr"], ref="source.wav"))
# -> {'stoi': 0.662..., 'mcd': 10.459..., 'si_sdr': -26.937...}
```

Questo trasforma la scelta del motore da test di ascolto a tabella. `voiceclonnx` pubblica esattamente questo confronto per i suoi dieci motori di clonazione: WER rispetto alla trascrizione della sorgente più un punteggio separato di similarità del parlante per ciascuno, così affermazioni come "facodec dà 0% di WER" o "lscodec sacrifica WER per un trasferimento del timbro più forte" sono dati misurati, non impressioni.

Moltiplicando tutto ciò per lingue e condizioni di registrazione, il confronto manuale smette di essere realistico. Una metrica oggettiva è ciò che rende gestibile un registro di dieci motori.

## Dove è utile

Se hai bisogno di elaborazione vocale offline (ripulire una registrazione, clonare una voce, rilevare chi sta parlando o sintetizzarne una) su hardware che non vedrà mai una GPU, questa è la forma da cercare: una piccola dipendenza di runtime, una scelta di modelli pubblicati invece di un unico default fisso e un modo per misurare quale funziona davvero nel tuo caso.

Ogni libreria sopra citata è a un `pip install` di distanza, con licenza MIT o Apache a livello di codice (i pesi dei singoli modelli hanno le proprie licenze upstream, documentate per ciascun motore) e funziona allo stesso modo su un portatile, un server o un Raspberry Pi.

Mettiti in contatto tramite [/contact](/contact) o scopri cos'altro sviluppiamo su [/services](/services).
