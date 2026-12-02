---
title: "linguatag: quale lingua ha chiesto l'utente?"
description: "pt_br, pt-BR e por-BR sono la stessa lingua. iw è l'ebraico. Un semplice 'pt' deve indicare un solo paese. E una voce di Porto non è una voce di Lisbona. linguatag legge, standardizza e confronta i tag di lingua, e usa i subtag a uso privato per modellare i dialetti fino a una singola città."
date: 2026-11-24
lang: it
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguatag"
  - "BCP 47"
  - "dialects"
  - "NLP"
draft: false
---

Un programma che serve persone in molte lingue si pone ovunque la stessa domanda.
Un utente chiede una lingua. Voi avete un insieme di risorse: voci, modelli di traduzione,
elenchi di parole, layout di tastiera. Qual è la corrispondenza migliore, o non ce n'è nessuna?

La domanda sembra semplice, e un breve controllo sulle stringhe sembra bastare. Non è così.

## Cinque modi di sbagliare

**Lo stesso tag ha molte grafie.** `pt_br`, `PT-br` e `pt-BR` sono lo stesso tag. Lo è anche
`por-BR`, con il codice di tre lettere.

**Alcuni codici sono cambiati.** `iw` è il vecchio codice dell'ebraico, `in` dell'indonesiano e `mo`
del moldavo, che è rumeno. I dati più vecchi li usano ancora.

**Un tag semplice deve indicare un solo paese.** Un utente che chiede `pt` riceve una voce di un
solo luogo. Quale?

**Un prefisso non è una famiglia.** Un test diffuso per l'arabo è `tag.startswith("ar")`.
Non riconosce il levantino (`apc`), il mesopotamico (`acm`) e l'arabo tunisino (`aeb`), e
accetta il mapudungun (`arn`), l'aragonese (`arg`) e l'arabela (`arl`), che non sono arabo.

**Un paese non è un dialetto.** `pt-PT` comprende Lisbona, Porto, le Azzorre e Madeira.
Suonano in modo diverso. Lo standard non ha un codice per una città.

[**linguatag**](https://github.com/TigreGotico/linguatag) risolve ciascuno di questi problemi con
i dati, non con trucchi sulle stringhe.

```bash
uv pip install --prerelease=allow linguatag
```

Tutti gli output seguenti provengono da linguatag 0.13.5a1.

## Una sola forma per ogni tag

```python
from linguatag import standardize_lang

standardize_lang("pt_br")   # 'pt-BR'
standardize_lang("por-BR")  # 'pt-BR'
standardize_lang("iw")      # 'he'
standardize_lang("mo")      # 'ro'
standardize_lang("sh")      # 'sr-Latn'
```

Le regole provengono dall'IANA Language Subtag Registry e da CLDR, i dati locali di
Unicode. linguatag include entrambi nel pacchetto, quindi non ha bisogno della rete e non ha
dipendenze.

## Un tag semplice e la corrispondenza più vicina

A un tag semplice vengono assegnati una regione predefinita e uno script probabile:

```python
from linguatag import with_default_region, likely_script

with_default_region("pt")  # 'pt-PT'
with_default_region("en")  # 'en-GB'
likely_script("zh-TW")     # 'Hant'
```

linguatag assegna a un tag semplice la regione in cui la lingua è nata e in cui è ancora parlata:
`pt` è il Portogallo e `en` è la Gran Bretagna. È una scelta, non uno standard.
[langcodes](https://pypi.org/project/langcodes/), la libreria Python più nota per i
tag, fa la scelta opposta: `pt` è il Brasile e `en` sono gli Stati Uniti. Entrambe sono
ragionevoli. Un programma deve sapere quale ottiene.

Per scegliere una risorsa, chiedete il tag più vicino nel vostro elenco:

```python
from linguatag import closest_lang

closest_lang("pt-AO", ["pt-BR", "pt-PT"])                # 'pt-PT'
closest_lang("zh-HK-HiuMaanNeural", ["zh-CN", "zh-HK"])  # 'zh-HK'
closest_lang("de", ["fr", "it"])                         # None
```

Il portoghese angolano segue la norma europea, quindi ottiene la voce `pt-PT`. Il nome di una voce
dopo il tag viene ignorato. Quando nulla è abbastanza vicino, la risposta è `None`, non
una lingua sbagliata.

## L'arabo è una famiglia

L'arabo è una macrolingua: un nome unico per circa 30 lingue, dal marocchino
all'arabo del Golfo. ISO 639-3 elenca i suoi membri e linguatag legge quell'elenco:

```python
from linguatag import is_arabic_variety

[is_arabic_variety(t) for t in ["apc", "acm", "aeb", "arz"]]  # [True, True, True, True]
[is_arabic_variety(t) for t in ["arn", "arg", "arl"]]         # [False, False, False]
```

## Dialetti con tag a uso privato

Lo standard dei tag di lingua, BCP 47, si ferma al paese. Per tutto ciò che sta sotto,
offre il subtag a uso privato `-x-`: ciò che segue `x` può essere definito da voi. La maggior parte
delle librerie lo ignora.

linguatag dà a questi subtag un significato. Include un albero di 189 dialetti (lecti),
tratto dalle specifiche linguistiche del nostro fonemizzatore
[orthography2ipa](https://github.com/TigreGotico/orthography2ipa). Ogni lecto ha
un genitore:

```python
from linguatag import parent, ancestors, family

parent("pt-PT-x-porto")         # 'pt-PT-x-minho'
ancestors("pt-PT-x-porto")[:3]  # ['pt-PT-x-minho', 'pt-PT', 'pt-PT-x-medieval']
family("pt-PT-x-porto")         # 'Indo-European > Italic > Romance > Ibero-Romance'
ancestors("ars-SA-x-qassim")[:2]  # ['ars-SA', 'ar-x-peninsul']
```

Il parlato di Porto appartiene al gruppo del Minho, nel nord del Portogallo, sotto il portoghese
europeo, che discende dal portoghese medievale. Il parlato di Qassim appartiene all'arabo
najdi dell'Arabia Saudita (`ars-SA`), che è un arabo peninsulare.

L'albero rende possibile la corrispondenza tra dialetti. Supponiamo di avere cinque voci portoghesi:

```python
voices = ["pt-PT", "pt-BR", "pt-PT-x-porto", "pt-PT-x-lisbon", "pt-PT-x-acores"]
```

Un utente di Braga chiede il proprio parlato. Non esiste una voce di Braga. Quale voce è
la più vicina? Dipende da ciò che l'utente vuole, quindi linguatag lo chiede:

```python
closest_lang("pt-PT-x-braga", voices)                     # 'pt-PT'
closest_lang("pt-PT-x-braga", voices, lects="dialect")    # 'pt-PT-x-porto'
closest_lang("pt-PT-x-braga", voices, lects="standard")   # 'pt-PT'
```

Con `lects="dialect"` vince il dialetto più vicino: Braga e Porto appartengono entrambe al gruppo
del Minho, a due passi di distanza nell'albero. Con `lects="standard"` vince la lingua
standard. Senza l'argomento, la parte a uso privato non ha peso, come stabilisce lo
standard.

Un tag può anche contenere una parte che l'albero non conosce, come il nome di un
parlante. In quel caso linguatag elimina un subtag alla volta dalla fine, come fa il metodo
di lookup della RFC 4647:

```python
from linguatag import lookup_tags

lookup_tags("pt-PT-x-porto-miro")
# ['pt-PT-x-porto-miro', 'pt-PT-x-porto', 'pt-PT', 'pt']
closest_lang("pt-PT-x-porto-miro", voices, lects="standard")  # 'pt-PT-x-porto'
```

Così potete indicare una risorsa con la precisione che volete: la lingua, il paese, il
dialetto, la città, il parlante. Una richiesta trova comunque la risorsa esistente più vicina.

Gli stessi tag funzionano in tutte le nostre librerie. orthography2ipa ha regole di pronuncia per
`pt-PT-x-porto`, e su di esse si può addestrare una voce. Uno strumento di testo può chiedere le
convenzioni ortografiche di Lisbona. Tutti leggono il tag allo stesso modo.

## linguatag e langcodes

langcodes è valida e, nei casi comuni, le due librerie concordano. Le abbiamo messe alla prova
entrambe su casi con una fonte (il registro IANA, CLDR e la tabella delle macrolingue
ISO 639-3):

| Compito | linguatag 0.13.1a1 | langcodes 3.5.1 | `startswith("ar")` |
| :--- | ---: | ---: | ---: |
| Standardizzare `pt_br`, `iw`, `in`, `mo`, `sh` | 5 su 5 | 5 su 5 | — |
| `zh-TW` corrisponde a `zh-Hant` | sì | sì | — |
| È arabo? 7 casi | 7 su 7 | 6 su 7 | 1 su 7 |

langcodes pone l'arabo mesopotamico (`acm`) a distanza 64 dall'arabo, oltre il proprio
limite di corrispondenza di 25. Quindi non associa un utente iracheno a una risorsa in arabo.

La differenza sta nei dialetti. langcodes, come lo standard, non dà alcun significato ai
subtag `-x-`. linguatag sì.

## Cosa non è fatto

- **La maggior parte dell'albero è scarna.** Molti lecti hanno solo un genitore e nessun gruppo più fine. Le
  isole Azzorre, per esempio, non stanno ancora sotto un unico nodo Azzorre, quindi
  `pt-PT-x-sao-miguel` non corrisponde per prima a `pt-PT-x-acores`.
- **I nomi dei lecti sono nostri.** I subtag a uso privato non sono un registro. Un altro
  programma può usare `-x-porto` per qualcos'altro.
- **La regione predefinita è una scelta.** Se i vostri utenti si aspettano che `pt` indichi il Brasile, indicate
  la regione in modo esplicito.

## Dove trovarlo

- [linguatag su GitHub](https://github.com/TigreGotico/linguatag), con la
  [documentazione](https://github.com/TigreGotico/linguatag/tree/dev/docs)
- [Provalo nel browser](https://huggingface.co/spaces/TigreGotico/linguatag)
