---
title: "Un tag è più di una lingua: regioni e macrolingue in linguatag"
description: "I tag di lingua come ar-EG, zh-HK e mwr nascondono delle scelte. Che lingua indica l'arabo in Egitto? Quale membro rappresenta una macrolingua? linguatag legge regione e macrolingua come dati da CLDR, Glottolog e IANA. In una verifica su 13.888 tag, 25 sono passati dalla macrolingua al lecto parlato dalla maggioranza della regione."
date: 2026-12-02
lang: it
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Language Tags"
  - "NLP"
  - "Multilingual"
  - "FOSS"
  - "Python"
draft: false
---

## Un tag è più di una lingua: regioni e macrolingue in linguatag

Un sistema vocale riceve un tag di lingua e deve agire di conseguenza. Un selettore di voci, un fonemizzatore e un normalizzatore di testo pongono la stessa domanda: che lingua è questa? Un tag come `ar-EG` sembra semplice. Dice arabo, in Egitto. Ma "arabo" in una tabella di ricerca è l'arabo standard moderno. Una persona al Cairo parla arabo egiziano. Se la tabella non conosce la differenza, il sistema sceglie i dati sbagliati e nessuno vede un errore.

[linguatag](https://github.com/TigreGotico/linguatag) è una piccola libreria Python di fatti sulle lingue: analisi dei tag, lignaggio, regioni, distanze tra lingue. Questo articolo descrive tre gruppi di correzioni. Riguardano tutte lo stesso punto debole: il luogo in cui un tag indica un gruppo e i dati indicano un membro.

### Perché: una macrolingua è un gruppo, non una lingua

ISO 639 ha le macrolingue. `ar` (arabo), `zh` (cinese), `ms` (malese) e `sq` (albanese) coprono ciascuna diverse lingue individuali. `zh` copre il mandarino (`cmn`), il cantonese (`yue`) e altre. Ne derivano tre problemi.

1. **Un membro non ha dati.** `cmn` è il mandarino, ma una tabella di lignaggio con chiave `zh` non ha una riga per `cmn`. Il membro non ottiene né famiglia né antenati.
2. **Una regione sceglie il membro.** `zh-HK` indica il cinese a Hong Kong. La maggior parte degli abitanti di Hong Kong parla cantonese, non mandarino. Una tabella che legge `zh-HK` come mandarino sbaglia per loro.
3. **Una macrolingua e il suo membro non coincidono mai.** `mwr` è il marwari. `rwr` è uno dei suoi membri. Un matcher che cerca una voce per `mwr` e ne ha una per `rwr` dovrebbe accettarla. Un semplice confronto di codici no.

### Come: tre regole, tutte basate sui dati

**Un membro senza nodo legge la sua macrolingua.** Se un tag non ha un nodo di lignaggio, linguatag lo riporta alla macrolingua con la regola CLDR e legge quel nodo. Il tag `cmn` ha ora una famiglia. La verifica ha coperto tutti gli 8.276 sottotag di lingua del registro IANA. 35 sono cambiati, tutti da nessun lignaggio al nodo della propria macrolingua, e nessun tag che avesse già un nodo si è spostato (commit `f254e0a` di linguatag, PR 211).

```python
>>> import linguatag
>>> linguatag.family("cmn")
'Sino-Tibetan > Sinitic'
>>> linguatag.standardize_lang("cmn", macro=True)
'zh'
>>> linguatag.standardize_lang("yue", macro=True)
'yue'
```

L'ultima riga è voluta. CLDR non riporta `yue` a `zh`, e nemmeno linguatag.

**Una regione legge il membro che la maggioranza parla.** Quando una macrolingua è accompagnata da una regione priva di un proprio nodo, linguatag legge i dati sui territori di CLDR. Se una lingua membro ha in quella regione una quota del 50 per cento o più, il tag legge quel membro. La soglia impedisce a una piccola minoranza di appropriarsi di un tag: CLDR assegna all'arabo najdi il 3 per cento dell'Arabia Saudita, quindi `ar-SA` resta arabo standard moderno. CLDR copre 258 territori. Il file di dati riporta una quota dei membri per 59 di essi, e in 19 di questi un membro ha il 50 per cento o più (commit `02698ff`, PR 199).

```python
>>> linguatag.catalog_ids("ar-EG")
{'glottolog_code': 'egyp1253', 'wikidata_qid': 'Q29919'}
>>> linguatag.catalog_ids("ar-MA")
{'glottolog_code': 'moro1292', 'wikidata_qid': 'Q56426'}
>>> linguatag.catalog_ids("ar-SA")
{'glottolog_code': 'stan1318'}
>>> linguatag.catalog_ids("zh-HK")
{'glottolog_code': 'cant1236', 'wikidata_qid': 'Q9186'}
>>> linguatag.catalog_ids("zh-TW")
{'glottolog_code': 'mand1415', 'wikidata_qid': 'Q7850'}
```

`egyp1253` è l'arabo egiziano, `moro1292` l'arabo marocchino, `stan1318` l'arabo standard moderno, `cant1236` il cantonese e `mand1415` il mandarino. Taiwan resta mandarino perché CLDR non indica alcuna lingua membro per quel territorio.

La verifica alla base di questa regola ha eseguito cinque ricerche su 13.888 tag: ogni nodo della genealogia, tutte le 63 macrolingue IANA con ogni regione e tre forme di `zh` e `ar` con indicazione di script, con ogni regione. 25 tag sono cambiati. Tutti e 25 sono passati dalla macrolingua a un lecto membro. Nell'elenco compaiono nove regioni arabe, per esempio Egitto (quota CLDR del 64 per cento), Marocco (87), Algeria (83) e Tunisia (90). Hong Kong e Macao passano al cantonese (90 e 86 per cento) e il Kosovo passa all'albanese ghego (commit `02698ff`).

**Una macrolingua e i suoi membri coincidono.** Un matcher ha bisogno di un membro predefinito per una macrolingua, e deve essere una scelta documentata, non un'ipotesi. linguatag mantiene una piccola tabella con per ora una sola voce: `mwr` ha come membro predefinito `rwr`, secondo Glottolog 5.4 (`marw1260`, Marwari (India) [rwr]) e il record ISO 639-3 della SIL (commit `d4f53bb`, PR 253).

```python
>>> linguatag.default_member("mwr")
'rwr'
>>> sorted(linguatag.macrolanguage_members("mwr"))
['dhd', 'mtr', 'mve', 'rwr', 'swv', 'wry']
>>> linguatag.lang_distance("mwr", "rwr")
4
>>> linguatag.closest_lang("mwr", ["dhd", "rwr", "hi"])
'rwr'
```

Prima della modifica, la distanza tra `mwr` e `rwr` era 80, e tra `mwr` e `mve` era 134. Dopo la modifica, da `mwr` a `rwr` è 4 e da `mwr` a `mve` è 58. Per `closest_lang("mwr", ["dhd","rwr","hi"])`, la vecchia risposta era `dhd` e la nuova è `rwr`, in tutti i 6 ordinamenti dell'elenco dei candidati. La modifica lascia invariate le altre coppie di macrolingue. La PR ha confrontato `no`, `sq`, `ms`, `sw`, `fa`, `zh` e `ar` con i loro vecchi risultati (commit `d4f53bb`).

### A cosa serve: regioni come dati e una prima chiamata veloce

Lo stesso lavoro sui dati ha reso pubblica un'altra chiamata. `region_members` e `region_contains` leggono la tabella di contenimento dei territori di CLDR inclusa nel pacchetto. Il software che gestisce lo spagnolo latinoamericano ha bisogno delle 52 regioni di `419` e prima manteneva un elenco manuale.

```python
>>> len(linguatag.region_members("419"))
52
>>> linguatag.region_contains("419", "MX")
True
>>> linguatag.region_contains("419", "US")
False
```

I 52 codici corrispondono all'elenco UN M.49 di un file di dati spagnoli indipendente di espeak. Quel file elenca anche `US` per es-US. M.49 e CLDR non lo includono in `419`, quindi il test lo esclude (commit `3b21add`, PR 252).

Una regola di velocità pone un limite a tutto questo. Un confronto tra due lingue non deve leggere da disco il grande registro delle lingue. La ricerca delle macrolingue all'inizio lo faceva alla prima chiamata, e un test lo ha scoperto su `dev`. La correzione legge invece la tabella dei membri predefiniti, di 395 byte. Un primo confronto come `closest_lang("es-MX", ["es", "es-419"])` non legge alcun registro, e i test su avvio a freddo, macrolingue e confronto passano (1.350 test superati nella PR, commit `8de2c8b`, PR 260).

```python
>>> linguatag.closest_lang("es-MX", ["es", "es-419"])
'es-419'
```

### Dove è utile

Un front end TTS che sceglie una voce per `ar-EG` guarda i dati dell'arabo egiziano, non quelli dell'arabo standard moderno. Uno strumento che dispone di una voce cantonese può servire `zh-HK`. Uno strumento che ha una voce marwari con il codice del membro `rwr` soddisfa una richiesta per `mwr`. E un pacchetto che ha bisogno delle regioni di `419` le chiede a linguatag e non mantiene un elenco proprio.

Ogni numero di questo articolo proviene da una pull request del repository di linguatag, indicata con il suo commit. Gli esempi sono stati eseguiti con linguatag 0.23.3a1 dal canale alpha. La libreria è software libero e le tabelle di dati elencano le proprie fonti.
