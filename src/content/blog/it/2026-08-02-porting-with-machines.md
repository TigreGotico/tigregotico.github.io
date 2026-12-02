---
title: "Portare codice con le macchine, e la questione della licenza a cui non abbiamo saputo rispondere"
description: "Abbiamo riscritto in Python puro diversi programmi in C, C++ e Java (il G2P di espeak-ng, Cotovia, AhoTTS, HermiT), con un'IA che leggeva il sorgente originale e un umano a coordinare. Nessuno da parte nostra ha letto gli originali. Questo solleva due domande distinte: il risultato può essere di proprietà di qualcuno, e è un'opera derivata dell'input? Abbiamo mantenuto le licenze originali perché costava meno che rispondere. Pensiamo comunque che la questione resti aperta."
date: 2026-08-02
lang: it
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "FOSS"
  - "Licensing"
  - "Open Source"
  - "Python"
  - "G2P"
draft: false
---

Abbiamo riscritto in Python una manciata di vecchi programmi, ciascuno collegato qui accanto
all'originale da cui deriva. Il front-end G2P di
[espeak-ng](https://github.com/espeak-ng/espeak-ng) è diventato
[espyak](https://github.com/TigreGotico/espyak). Le regole di trascrizione per
galiziano e spagnolo di [Cotovia](https://gtm.uvigo.es/en/transfer/software/cotovia/)
sono diventate [pycotovia](https://github.com/TigreGotico/pycotovia). L'elaborazione
linguistica del basco di [AhoTTS](https://github.com/aholab/AhoTTS) è diventata
[ahotts-g2p](https://github.com/TigreGotico/ahotts-g2p) e
[pyAhoTTS-Iparrahotsa](https://github.com/TigreGotico/pyAhoTTS-Iparrahotsa). Il
reasoner N3 [EYE](https://github.com/eyereasoner/eye) è diventato
[pyeye](https://github.com/TigreGotico/pyeye), e il reasoner OWL 2 DL
[HermiT](http://www.hermit-reasoner.com/) è diventato
[pyhermit](https://github.com/TigreGotico/pyhermit). C, C++ e Java, per lo più
vecchi di oltre dieci anni.

Il motivo era banale. Un programma C che fonemizza il galiziano è eccellente finché non
lo vuoi dentro uno stack vocale in Python su una scheda ARM: un compilatore, una
toolchain, la cross-compilazione, un confine di sottoprocesso attraverso cui passare il
testo. Un reasoner in Java richiede una JVM; il Python puro richiede `pip install`, e
puoi aprire il file che decide dove cade l'accento e modificarlo.

I port sono stati realizzati in modo semi-autonomo: un'IA leggeva il sorgente originale e
scriveva il Python, un umano dirigeva il lavoro e verificava l'output rispetto al
binario originale. Per diversi port nessuno da parte nostra ha mai letto il sorgente
originale; lo ha fatto il modello, e noi abbiamo letto i diff e i test di parità.

Questo lascia una domanda a cui non abbiamo saputo rispondere: **il risultato è
un'opera derivata, e di chi è?**

Siamo ingegneri. Niente di quanto segue è consulenza legale, e non siamo qualificati per
darne: questa è la descrizione di una decisione che abbiamo preso e del ragionamento
che c'è dietro.

## Due domande che vengono continuamente confuse

Reimplementare un programma leggendone il sorgente non è una novità. La novità è la
configurazione: chi legge è una macchina, chi implementa è la stessa macchina, e gli
umani nel ciclo non hanno mai visto l'originale.

Ci sono qui due domande indipendenti, quasi sempre fuse in una sola, anche se si può
rispondere sì all'una e no all'altra.

1. **Il risultato può essere di proprietà di qualcuno?** Il diritto d'autore si applica
   a opere che hanno autori. Se il codice lo ha prodotto una macchina, chi è l'autore?
2. **Il risultato è un'opera derivata dell'input?** Chiunque ne sia l'autore, se ce n'è
   uno, il risultato viola l'originale?

Un'**opera derivata** è un'opera basata su una preesistente, come una traduzione o un
port. Le licenze **copyleft** (la famiglia GPL) permettono di usare e modificare il
codice a condizione che ciò che distribuisci resti sotto gli stessi termini. Le licenze
**permissive** (MIT, Apache-2.0, BSD) permettono di includere il risultato in software
proprietario. La **LGPL** sta a metà strada tra le due.

## Prima domanda: c'è un autore?

Il diritto d'autore richiede un autore umano. L'US Copyright Office lo ha sostenuto con
coerenza nelle sue [linee guida sulla politica per l'IA](https://copyright.gov/ai/ai_policy_guidance.pdf),
e in [*Thaler v. Perlmutter*](https://media.cadc.uscourts.gov/opinions/docs/2025/03/23-5233.pdf)
la D.C. Circuit si è espressa nello stesso senso: il Copyright Act «richiede che ogni
opera idonea sia stata, in prima istanza, creata da un essere umano» (n. 23-5233, D.C.
Cir., 18 marzo 2025). La Corte Suprema ha [respinto il certiorari](https://www.scotusblog.com/cases/thaler-v-perlmutter/)
il 2 marzo 2026, lasciando in vigore quella decisione. Lo standard europeo arriva a un
punto simile: la protezione richiede la «creazione intellettuale propria dell'autore»,
il che presuppone un autore che crea.

Nessuno dei due dice che il lavoro assistito dall'IA non sia proteggibile, solo che ciò
che una macchina genera da sola non lo è, e dove cada il confine dipende da quanto ha
contribuito un umano: nei nostri port, un contributo reale ma sottile, fatto di scelta
dell'obiettivo, struttura del pacchetto, valutazione dei fallimenti di parità. Non è
ovvio che questo ci renda autori delle regole di trascrizione.

Ne nasce un oggetto scomodo: una licenza è una concessione di permesso da parte di un
titolare di diritti, quindi se nessuno detiene diritti sull'output, il file di licenza
nella radice del repository è decorazione, e l'argomento si morde la coda. Chi sostiene
che il codice generato da una macchina non appartiene a nessuno sostiene che i propri
termini di rilascio non sono applicabili, ben prima di arrivare a quelli dell'upstream.

## Seconda domanda: è derivato?

Qui non importa chi sia l'autore. La violazione dipende dall'accesso all'originale più
una somiglianza sostanziale con la sua **espressione** protetta, cioè il modo particolare
in cui la cosa è stata scritta, non ciò che fa. L'accesso c'era: il modello ha letto il
sorgente, e quella metà non è in discussione.

La metà sulla somiglianza è il punto in cui il cambio di linguaggio conta meno di
quanto ci si aspetti. Tradurre un romanzo produce un'opera derivata; cambiare lingua
sconfigge una pretesa di copia letterale, ma non una pretesa sulla struttura, l'ordine
delle trasformazioni, la scomposizione in funzioni, la forma delle tabelle di regole.

Anche uno strumento non ripulisce nulla: se dirigi una copia e distribuisci il
risultato, l'hai fatta tu, e «l'ha scritto il modello» non è una difesa migliore di
«l'ha emesso il compilatore».

## L'argomento più forte dall'altra parte

Esiste un caso serio a favore del fatto che una reimplementazione tra linguaggi diversi
sia lecita. In [*SAS Institute v World Programming*](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62010CJ0406)
(CGUE, C-406/10, 2 maggio 2012), la Corte ha stabilito che «né la funzionalità di un
programma per elaboratore né il linguaggio di programmazione e il formato dei file di
dati utilizzati in un programma per elaboratore per sfruttare talune sue funzioni
costituiscono una forma di espressione di tale programma». La
[Direttiva Software](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32009L0024)
dice lo stesso all'articolo 1, paragrafo 2: «Le idee e i principi che stanno alla base
di qualsiasi elemento di un programma per elaboratore, compresi quelli alla base delle
sue interfacce, non sono protetti dal diritto d'autore a norma della presente
direttiva». La Corte ha inoltre stabilito che un licenziatario può osservare, studiare o
testare il funzionamento di un programma per determinarne le idee sottostanti, e
reimplementarle.

Ciò significa che quello che un fonemizzatore *fa*, trasformare questa sequenza di
grafemi in quel fonema, non è di proprietà di nessuno: le regole di accento del
galiziano sono fatti sul galiziano, e la semantica diretta di OWL 2 è una specifica W3C
pubblicata. Una reimplementazione che riproduce il comportamento anziché l'espressione
è lecita, e una riscrittura tra linguaggi è molto più lontana dalla violazione di un
copia-incolla.

Lo scarto tra quell'argomento e la nostra situazione è la fonte: *SAS* riguarda lo
studio del comportamento, mentre il nostro modello ha letto il codice.

## Il precedente che esiste già, e fin dove arriva

L'argomento «l'output di una macchina non ha autore, quindi non c'è diritto d'autore» non
è un esperimento mentale: la distillazione dei modelli e i dati di addestramento
sintetici si basano entrambi su di esso, in tutto il settore. La dichiarazione pubblica
più chiara è [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), un modello TTS
open molto usato, la cui scheda dice che è stato addestrato esclusivamente su audio
permissivo o non protetto da copyright, elencando tra le fonti ammesse:

> Audio sintetico generato da modelli TTS chiusi di grandi fornitori

con una nota che rimanda alle
[linee guida sulla politica per l'IA](https://copyright.gov/ai/ai_policy_guidance.pdf)
dell'US Copyright Office: l'output di una macchina non ha autore umano, quindi non c'è
nulla da violare addestrandosi su di esso. Il modello è distribuito con licenza
Apache-2.0, e la scheda esclude anche l'audio sintetico di modelli TTS *open* e i cloni
di voce personalizzati, segno che gli autori hanno capito dove l'argomento si ferma.

Quel precedente risolve l'altra metà del problema. L'argomento di Kokoro riguarda
l'**input**: ciò che hanno consumato era già generato da una macchina, quindi sostengono
che non portasse alcun copyright fin dall'inizio. La nostra situazione è l'immagine
speculare: ciò che abbiamo consumato, il C di espeak-ng, il C++ di Cotovia e il Java di
HermiT, è scritto da umani e protetto da copyright intestato a persone con nome e
cognome in università precise, mentre ciò che ne è *uscito* è scritto da una macchina,
quindi l'argomento ricade sul nostro output, non sul nostro input, e non risale a monte.

C'è un'ulteriore asimmetria: l'eventuale esposizione residua di Kokoro è contrattuale
anziché di diritto d'autore, e quell'obbligo sopravvive anche dove il diritto d'autore
non c'è. Il copyleft non funziona così; nessuno clicca «accetto» sulla GPL, e ti vincola
solo se ciò che hai creato è un'opera derivata.

Si ricade dunque sulla questione a cui nessuno ha risposto. Se una reimplementazione
tra linguaggi scritta da una macchina non è un'opera derivata, la GPL non è mai stata
chiamata in causa. Se lo è, si applicava fin dalla prima riga. Non esiste un terzo stato.

## Clean room, e se due modelli ne fanno una

La risposta classica a questo problema è il protocollo clean-room: un gruppo legge
l'originale e scrive una specifica funzionale di ciò che il programma fa, e un secondo
gruppo, che non ha mai visto l'originale, implementa solo a partire da quella specifica.
È così che fu reimplementato il BIOS dei PC, ed è per questo che resse.

La mossa moderna ovvia è usare un modello per leggere e descrivere, e un modello
diverso con un contesto nuovo per implementare, strutturalmente lo stesso protocollo.
Ha la forma giusta, ma una clean room non è un costrutto tecnico, è un costrutto
**probatorio**, il cui intero valore sta nel dimostrare la separazione a qualcuno che
presume che tu abbia barato. La versione a due modelli significa qualcosa solo se la
disciplina regge:

- I due lati non condividono mai davvero il contesto. Non «gli abbiamo detto di
  dimenticare», ma esecuzioni separate, trascrizioni separate.
- La specifica porta il comportamento e nient'altro. Niente pseudocodice che rispecchi il
  flusso di controllo dell'originale. Niente nomi di identificatori. Niente ordine delle
  funzioni. Quelli sono espressione, e una specifica piena di essi è l'originale in
  maschera.
- Si conservano i registri di entrambi i lati, perché una clean room di cui non puoi
  fornire le prove è una storia.

Se il lato che legge emette struttura, la contaminazione passa direttamente, e ottieni
un'opera derivata con passaggi in più e un conto di token più alto.

Noi non lo abbiamo fatto: il modello che implementava ha letto direttamente il sorgente,
ed è per questo che il README di pycotovia dice, pubblicamente:

> Poiché l'IA che implementava ha **letto il sorgente GPL**, questa **non è una
> reimplementazione clean-room** e non affermiamo che lo sia. È un port derivato dal
> sorgente.

Preferiamo averlo scritto che doverci rispondere più tardi.

## Che cosa abbiamo fatto

Abbiamo mantenuto le licenze originali: copyleft in ingresso, copyleft in uscita;
permissiva in ingresso, permissiva in uscita. `espyak` è GPL-3.0-or-later, come
espeak-ng; nemmeno un caso difficile, dato che include i file di dati di espeak-ng
senza modifiche (`dictsource`, `phsource`, `lang`), e nessuna teoria dell'autorialità
tocca file copiati invariati. `pycotovia` è GPL-3.0, come Cotovia (GPL-3.0+).
`ahotts-g2p` e `pyAhoTTS-Iparrahotsa` sono GPL-3.0, come AhoTTS. `pyeye` è MIT, come EYE.
`pyhermit` è LGPL-3.0, come HermiT.

Lo abbiamo fatto non perché avessimo stabilito che fosse obbligatorio, ma perché
l'asimmetria ha deciso al posto nostro senza bisogno di una risposta: il copyleft ci
costa quasi nulla, mentre una licenza permissiva su qualcosa che avrebbe dovuto essere
copyleft è l'errore peggiore, scoperto tardi e in pubblico, dopo che altri hanno
costruito su termini che non avevamo il diritto di offrire.

Vale la pena tenere d'occhio questa asimmetria in generale: nessuno protesta quando un
port strutturale di un originale LGPL diventa silenziosamente Apache-2.0 nella
traduzione. Ripassando l'intero insieme ne sono emersi due casi, entrambi poco
drammatici: un wrapper che dichiarava Apache-2.0 il cui upstream è MIT, e repository il
cui README nominava una licenza senza il file corrispondente. Si controlla, si corregge
ciò che va corretto, e la questione interessante resta aperta.

Non serve risolvere il diritto per prendere questa decisione; si sceglie il ramo in cui
sbagliarsi è sostenibile.

## La stessa domanda, rivolta nell'altra direzione

La stessa logica si applica al codice che riceviamo: qualcuno apre una pull request
scritta da un modello, e la domanda è che cosa ci stia concedendo.

La maggior parte dei progetti la gestisce con il
[Developer Certificate of Origin](https://developercertificate.org/): la riga
`Signed-off-by:` che certifica che hai scritto tu il contributo, o che proviene da una
fonte compatibile che hai il diritto di presentare. È il modo in cui il kernel Linux e
QEMU stabiliscono da dove viene il loro codice.

Per una patch scritta da una macchina nessuno dei due rami è chiaramente vero: se
l'output della macchina non porta copyright, il contributore non detiene diritti su di
esso; se invece deriva dai dati di addestramento, i diritti spettano a chi ha scritto
quei dati. In ogni caso non può concedere ciò che non detiene, e la firma, pur non
essendo disonesta, trasferisce qualcosa che non era mai suo da trasferire.

Le conseguenze differiscono nettamente. Nel primo ramo, il materiale che nessuno
possiede può essere usato da chiunque, ma il copyleft non può attaccarsi a un materiale
che non ne porta alcuno, quindi un progetto GPL che accoglie patch scritte da macchine
accumula silenziosamente parti che la sua stessa licenza potrebbe non raggiungere. Il
secondo ha i denti: se un modello riproduce alla lettera dati di addestramento
memorizzati, cosa più comune con gli idiomi che con la logica originale, hai accettato
codice protetto da copyright altrui sulla parola di un contributore che non aveva modo
di verificare, e questo colpisce più duramente i progetti con la provenienza più
curata.

Debian ci sta lavorando. Una
[risoluzione generale sull'uso degli LLM](https://www.debian.org/vote/2026/vote_002) è
arrivata al periodo di discussione a luglio 2026, con posizioni che vanno dal vietare
del tutto i contributi assistiti da LLM al permetterli con obblighi di divulgazione e
responsabilità, e nulla è deciso. Anche un
[tentativo precedente nel 2024](https://lwn.net/Articles/972331/) si è concluso senza
una risoluzione: l'obiezione non era che la preoccupazione fosse infondata, ma che una
regola che nessuno può far rispettare non vale la pena di adottarla.

Siamo mal posizionati per essere severi: distribuiamo port scritti da un modello, e un
progetto che pubblica codice scritto da macchine rifiutando contributi scritti da
macchine sostiene due posizioni incompatibili allo stesso tempo.

La licenza non è l'unico asse lungo cui corre questo discorso, anche se è quello di cui
parla questo post. Codeberg ha adottato due mozioni approvate dai membri a luglio 2026 e
[ha esposto le proprie ragioni](https://blog.codeberg.org/protecting-our-floss-commons-from-llms.html)
quasi senza menzionare le licenze: costo di energia e hardware, traffico dei crawler,
progetti monouso non mantenuti, e il carico di revisione che le patch di scarso impegno
scaricano sui manutentori. Questo è distinto dal chiedersi se il codice possa essere
licenziato. Debian sta votando sulla prima questione e non ha concluso; Codeberg ha
agito sulla seconda.

## La parte che non fingeremo sia risolta

Forse non avevamo bisogno di fare nulla di tutto questo.

Si considerino insieme i tre argomenti. La funzionalità non è protetta; la CGUE lo ha
detto in modo diretto. L'output puramente generato da una macchina può non avere autore
umano, quindi potrebbe non esserci alcun nuovo copyright di cui preoccuparsi e,
scomodamente, nemmeno uno nostro. E un protocollo a due modelli eseguito con vera
disciplina potrebbe essere una vera clean room, nel qual caso il port non ha mai toccato
l'espressione protetta.

Se tutti e tre reggono, alcuni di questi port avrebbero potuto essere rilasciati con
licenza permissiva a cuor leggero. Se nessuno regge, la nostra scelta prudente era
semplicemente giusta. Non sappiamo quale sia il caso, non l'abbiamo messo alla prova, e
non ci interessa essere il caso che lo stabilisce.

La questione non scompare ignorandola. Questo tipo di porting sta diventando ordinario,
e c'è moltissimo C non mantenuto che vale la pena spostare dove possa essere mantenuto.
Ognuno di quei port affronta le stesse due domande, e la maggior parte risponderà non
ponendosele. Lo stesso farà ogni progetto che accetta una patch che non ha scritto, il
che equivale a dire tutti.
