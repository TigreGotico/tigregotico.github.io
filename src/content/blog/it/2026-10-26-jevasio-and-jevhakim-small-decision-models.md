---
title: "Jevásio e Jevhakim: fai una domanda a un modello piccolo, ricevi una probabilità"
description: "La maggior parte delle domande che un assistente vocale o un help desk si pone sono a risposta multipla. Jevásio (portoghese europeo) e Jevhakim (arabo) rispondono in un solo passaggio in avanti, con una probabilità calibrata per ogni opzione e senza testo da analizzare. Perché li abbiamo addestrati, come, e a cosa servono."
date: 2026-10-26
lang: it
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Jevásio"
  - "Jevhakim"
  - "NLP"
  - "Portuguese"
  - "Arabic"
draft: false
---

Un cliente scrive a un negozio di Lisbona:

> Fui cobrado duas vezes pela encomenda 1182. Podem devolver uma das cobranças?

("Mi hanno addebitato due volte l'ordine 1182. Potete rimborsare uno dei due addebiti?")

Prima che una persona legga questo messaggio, un software prende alcune piccole decisioni al riguardo.
Quale team lo riceve: fatturazione, spedizioni o resi? Richiede una risposta oggi?
Il cliente è arrabbiato? Un assistente vocale prende lo stesso tipo di decisione molte volte
al giorno. L'utente dice "acorda-me às sete" ("svegliami alle sette"). Quale dei cinquanta
intenti installati è: una sveglia, un timer o un promemoria?

Nessuna di queste domande è aperta. Ognuna ha un insieme fisso di risposte. È un
test a risposta multipla, ma lo strumento abituale per risolverlo è un modello di chat che scrive testo.

## Il problema di chiedere a un modello di chat

Dai il messaggio del negozio a un LLM di chat con il prompt "Rispondi billing, shipping o
returns" e ottieni del testo. Di solito il testo è "billing". A volte è
"Billing.", oppure "Sembra un problema di fatturazione", oppure un paragrafo cortese. Poi
scrivi un parser per trovare la risposta nel testo. Vuoi anche sapere quanto è sicuro il
modello, in modo che una persona possa controllare i casi dubbi. Un modello di chat non
lo dice. Un numero di confidenza che il modello scrive nel proprio testo non è una
misura.

Paghi inoltre le parole generate. Ogni token della risposta è un ulteriore passaggio
nel modello, e su un dispositivo piccolo senza GPU quel costo è alto.

## Modelli decisionali

[Kev](https://github.com/jaredpalmer/kev), di Jared Palmer, adotta un approccio
diverso. Un modello Kev legge uno **stato** (un testo o un oggetto JSON) e un insieme di
**domande tipizzate** su di esso:

- `choice`: scegli una tra diverse opzioni;
- `score`: un livello ordinato, per esempio quanto è urgente;
- `noul`: sì o no.

Per ogni domanda, il modello restituisce una probabilità per ciascuna opzione. Non genera
testo. Una piccola testa a puntatore valuta ogni opzione rispetto alla domanda in **un solo
passaggio in avanti** del modello. Le probabilità sono calibrate: quando il modello dice
0,9, ha ragione circa nove volte su dieci.

Kev-0.8B è bravo in inglese. In portoghese e in arabo no. Sugli intenti di un assistente
vocale portoghese, sceglie l'intento corretto per il 51 % delle richieste.
Sulle richieste in arabo del dataset MASSIVE, sceglie l'intento corretto per il
43,5 %. Ci serviva lo stesso strumento nelle due lingue in cui lavoriamo di più, quindi abbiamo addestrato
due modelli: **Jevásio** per il portoghese europeo e **Jevhakim** per l'arabo.

## Come li abbiamo addestrati

I due modelli partono dallo stesso backbone, `Qwen/Qwen3.5-0.8B-Base`. Il backbone
resta congelato. Un adattatore LoRA (11,3 milioni di parametri addestrabili per Jevásio) e
la testa a puntatore di Kev imparano il compito. Addestrare un piccolo adattatore su un modello congelato
ha un vantaggio: l'addestramento del modello da 0.8B richiede ore su una sola GPU consumer, non
giorni su un cluster.

Il vero lavoro è stato sui dati. Un modello decisionale impara da domande con risposte
note, e nessuno pubblica un dataset di domande tipizzate in portoghese europeo.
Ma esistono molti dataset etichettati che possiamo trasformare in domande:

- Un dataset di intenti diventa una domanda `choice`: "Quale di queste richieste
  sta facendo l'utente?", con un'opzione per ogni intento.
- Un dataset di sentiment diventa una domanda `score`.
- Un archivio di notizie con le sezioni diventa "Da quale sezione proviene questo articolo?"
- Un resoconto parlamentare diventa "Come ha votato questo partito?"
- Un dataset di varietà del portoghese diventa "Questo testo proviene dal Portogallo o dal Brasile?"

Jevásio-0.8B-V2 legge 267.950 richieste in portoghese create in questo modo, più 12.576
record in inglese. I record in inglese evitano che il modello dimentichi ciò che Kev
sapeva già. 63 delle fonti hanno le proprie etichette. Un modello insegnante,
AMALIA-9B, ha etichettato il resto.

Per Jevhakim abbiamo fissato una regola più rigida: **nessun modello scrive un'etichetta**. Le 442.627
richieste di addestramento provengono da 58 fonti arabe pubbliche con etichette scritte da persone
o derivanti dalla struttura della fonte. Le fonti coprono l'arabo standard moderno e i
dialetti: identificazione del dialetto, sarcasmo, linguaggio offensivo e incitamento all'odio,
verifica dei fatti, propaganda, sentiment, implicazione, coppie di traduzione e
instradamento degli intenti.

Alcune fonti condividono delle righe. Diversi dataset di Twitter in arabo contengono gli stessi tweet
con etichette diverse. Se un tweet è nei dati di addestramento di una fonte e nei dati
di test di un'altra, il punteggio del test è falsato. La build ha trovato 9.800
righe di questo tipo e le ha rimosse dallo split di addestramento.

## Funziona?

Su un test set portoghese di 37.972 richieste, Jevásio-0.8B-V2 risponde correttamente
al 77,5 % delle domande. La prima versione rispondeva correttamente al 66,0 %. L'errore di
calibrazione (ECE) è 0,016, il che significa che le sue probabilità sono oneste.

Per Jevhakim, il test set arabo ha 141.217 domande. Comprende 22 fonti che
il modello non ha mai visto in addestramento.

| | Kev-0.8B | Jevhakim-0.8B |
| :--- | ---: | ---: |
| Accuratezza | 0,503 | 0,661 |
| Quota di domande con risposta a confidenza ≥ 0,9 | 0,050 | 0,366 |
| Accuratezza su quelle domande | 0,926 | 0,940 |

Le ultime due righe sono le più importanti per l'uso reale. Jevhakim è sicuro (0,9 o
più) su una domanda su tre, e quando è sicuro ha ragione il 94 % delle volte. Kev è sicuro su una domanda su venti. Così puoi far passare direttamente le risposte sicure
e inviare solo il resto a una persona.

<picture>
  <source srcset="/blog/jevasio/jevhakim-per-source-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/jevasio/jevhakim-per-source-light.svg" alt="Grafico a punti dell'accuratezza per ogni fonte del test arabo per Kev-0.8B e Jevhakim-0.8B. Jevhakim è più alto su ogni fonte di addestramento, per esempio arafacts da 0,097 a 0,763, ed è leggermente più basso su belebele_ar e arabic_mmlu, mai viste." width="800" loading="lazy">
</picture>

Alcuni compiti sono cambiati molto. Alcune fonti verificano se un'affermazione in arabo è vera:
Kev ha ottenuto 0,097 su arafacts e Jevhakim ottiene 0,763. Il rilevamento di prompt
non sicuri (guardrail) è passato da 0,392 a 0,894. Le coppie di traduzione in arabo egiziano
sono passate da 0,614 a 0,980. Su due fonti che non ha mai visto in addestramento, belebele_ar e
arabic_mmlu (comprensione del testo e domande d'esame), Jevhakim è leggermente sotto
Kev.

## Cosa puoi fare con loro

### Smistare una casella di posta del supporto

Ecco il messaggio del negozio, con due domande. Il codice usa il client Kev e un
server Kev locale che esegue Jevásio:

```python
from typesafe_sdk import Choice, Noul, TypeSafeClient

client = TypeSafeClient(api_key="local", base_url="http://127.0.0.1:8008", model="kev-latest")
response = client.system_one(
    state={"request": "Fui cobrado duas vezes pela encomenda 1182. Podem devolver uma das cobranças?"},
    questions={
        "team": Choice(instructions="Que equipa deve tratar deste pedido?",
                       criteria={"billing": "Cobranças e reembolsos",
                                 "shipping": "Entregas",
                                 "returns": "Trocas"}),
        "urgent": Noul(instructions="Este pedido precisa de resposta hoje?"),
    },
)
print(response.choices["team"].choice, response.nouls["urgent"].noul)
```

Scrivi le chiavi in inglese e i valori in portoghese, come nei dati di addestramento.
La [model card](https://huggingface.co/TigreGotico/jevasio-0.8b-v2) mostra come
avviare il server.

### Moderare e verificare testo arabo

Le fonti di addestramento di Jevhakim comprendono linguaggio offensivo, cyberbullismo, incitamento
all'odio, propaganda e affermazioni da verificare, in arabo standard moderno e nei dialetti. Un solo modello
risponde a tutte queste domande. Non devi addestrare e distribuire un classificatore per ogni
compito. Il training set è pubblico come
[jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions),
quindi puoi vedere esattamente quali compiti conosce.

## Provali

Ogni modello ha uno Space demo:
[Jevásio](https://huggingface.co/spaces/Jarbas/jevasio) e
[Jevhakim](https://huggingface.co/spaces/Jarbas/jevhakim). Abbiamo inviato richieste reali
con quattro opzioni (meteo, timer, musica, sveglia):

| Richiesta | Risposta | Probabilità |
| :--- | :--- | ---: |
| Vai chover amanhã em Lisboa? | weather | 0,983 |
| Põe um temporizador de dez minutos | timer | 0,989 |
| Acorda-me às sete da manhã | alarm | 0,994 |
| كيف الطقس في الرياض اليوم؟ | weather | 1,000 |
| شغل لي أغنية لفيروز | music | 1,000 |
| صحيني الساعة سبعة الصبح | alarm | 0,982 |

Una richiesta a caldo richiede da 243 a 323 ms sulla GPU dello Space. Un avvio a freddo richiede alcuni
secondi.

## Dove falliscono

Le domande sì o no sono il punto debole. Per "quero trocar" ("voglio sostituirlo"), Jevásio dà 0,514 a "Il cliente chiede un rimborso?". È
un lancio di moneta, non una risposta. Jevhakim dà 0,318 a "Il cliente è arrabbiato?" per
un testo chiaramente arrabbiato.

Jevásio non guadagna quasi nulla sui tipi di compito su cui non è stato addestrato (da 0,477 a
0,479). Jevhakim è troppo sicuro di sé sui nuovi tipi di compito (ECE da 0,09 a 0,21), quindi controlla
le sue probabilità prima di fidarti su un nuovo compito. Non abbiamo un dato di accuratezza
per ogni dialetto arabo.

Anche la licenza è un limite. I dati di addestramento sono share-alike e non commerciali,
quindi entrambi i modelli sono CC BY-NC-SA 4.0. Per l'uso commerciale, Kev-0.8B (Apache-2.0) è
la strada da seguire.

## Dove trovarli

- Modelli: [jevasio-0.8b-v2](https://huggingface.co/TigreGotico/jevasio-0.8b-v2),
  [jevasio-4b-v2](https://huggingface.co/TigreGotico/jevasio-4b-v2),
  [jevhakim-0.8b](https://huggingface.co/TigreGotico/jevhakim-0.8b) e
  [jevhakim-4b](https://huggingface.co/TigreGotico/jevhakim-4b).
- Dataset: [jevasio-decisions-v2](https://huggingface.co/datasets/TigreGotico/jevasio-decisions-v2)
  e [jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions).
- Tutti i dati sopra riportati si riferiscono ai modelli 0.8B.
