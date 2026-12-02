---
title: "Jevásio en Jevhakim: stel een klein model een vraag en krijg een kans terug"
description: "De meeste vragen van een spraakassistent of een helpdesk zijn meerkeuzevragen. Jevásio (Europees Portugees) en Jevhakim (Arabisch) beantwoorden ze in één forward pass, met per optie een gekalibreerde kans en zonder tekst om te parsen. Waarom we ze hebben getraind, hoe, en waar ze goed voor zijn."
date: 2026-10-26
lang: nl
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Jevásio"
  - "Jevhakim"
  - "NLP"
  - "Portuguese"
  - "Arabic"
draft: false
---

Een klant schrijft naar een winkel in Lissabon:

> Fui cobrado duas vezes pela encomenda 1182. Podem devolver uma das cobranças?

("Ik ben twee keer gefactureerd voor bestelling 1182. Kunnen jullie een van de betalingen terugstorten?")

Voordat een mens dit bericht leest, neemt software er al een paar kleine beslissingen over.
Welk team krijgt het: facturatie, verzending of retouren? Moet er vandaag antwoord komen? Is
de klant boos? Een spraakassistent neemt dit soort beslissingen vele malen per
dag. De gebruiker zegt "acorda-me às sete" ("maak me wakker om zeven uur"). Welke van de vijftig
geïnstalleerde intenties is dat: een wekker, een timer of een herinnering?

Geen van deze vragen is open. Elke vraag heeft een vaste set antwoorden. Het is
een meerkeuzetoets, maar het gebruikelijke gereedschap ervoor is een chatmodel dat tekst schrijft.

## Het probleem met een chatmodel vragen

Geef het bericht van de winkel aan een chat-LLM met de prompt "Antwoord billing, shipping of
returns" en je krijgt tekst terug. Meestal is die tekst "billing". Soms is het
"Billing.", of "Dit lijkt een factureringsprobleem", of een beleefde alinea. Dan
schrijf je een parser om het antwoord in de tekst te vinden. Je wilt ook weten hoe zeker het
model is, zodat een mens de twijfelgevallen kan controleren. Een chatmodel
vertelt je dat niet. Een zekerheidsgetal dat het model in zijn tekst schrijft is
geen meting.

Je betaalt ook voor de gegenereerde woorden. Elk token van het antwoord is een extra pass
door het model, en op een klein apparaat zonder GPU zijn die kosten hoog.

## Beslissingsmodellen

[Kev](https://github.com/jaredpalmer/kev), van Jared Palmer, kiest een andere
aanpak. Een Kev-model leest een **toestand** (een tekst of een JSON-object) en een set
**getypeerde vragen** daarover:

- `choice`: kies een van meerdere opties;
- `score`: een geordend niveau, bijvoorbeeld hoe urgent iets is;
- `noul`: ja of nee.

Voor elke vraag geeft het model per optie één kans terug. Het genereert
geen tekst. Een kleine pointer head beoordeelt elke optie ten opzichte van de vraag in **één
forward pass** van het model. De kansen zijn gekalibreerd: als het model 0,9
zegt, heeft het ongeveer negen van de tien keer gelijk.

Kev-0.8B is goed in het Engels. In het Portugees en het Arabisch niet. Bij de intenties van een
Portugese spraakassistent kiest het bij 51 % van de verzoeken de juiste intentie.
Bij de Arabische verzoeken van de MASSIVE-dataset kiest het bij 43,5 % de juiste intentie.
We hadden hetzelfde gereedschap nodig in de twee talen waarin we het meest werken, dus hebben we
twee modellen getraind: **Jevásio** voor Europees Portugees en **Jevhakim** voor Arabisch.

## Hoe we ze hebben getraind

Beide modellen starten vanaf dezelfde backbone, `Qwen/Qwen3.5-0.8B-Base`. De backbone
blijft bevroren. Een LoRA-adapter (11,3 miljoen trainbare parameters voor Jevásio) en
de pointer head van Kev leren de taak. Het trainen van een kleine adapter op een bevroren model heeft
een voordeel: het trainen van het 0.8B-model duurt uren op één consumenten-GPU, niet
dagen op een cluster.

Het echte werk zat in de data. Een beslissingsmodel leert van vragen met bekende
antwoorden, en niemand publiceert een dataset met getypeerde vragen in Europees Portugees.
Maar er zijn veel gelabelde datasets die we kunnen omzetten in vragen:

- Een intentiedataset wordt een `choice`-vraag: "Welk van deze verzoeken doet de
  gebruiker?", met één optie per intentie.
- Een sentimentdataset wordt een `score`-vraag.
- Een nieuwsarchief met rubrieken wordt "Uit welke rubriek komt dit artikel?"
- Een parlementair verslag wordt "Hoe heeft deze partij gestemd?"
- Een dataset met Portugese variëteiten wordt "Komt deze tekst uit Portugal of Brazilië?"

Jevásio-0.8B-V2 leest 267.950 Portugese verzoeken die op deze manier zijn gemaakt, plus 12.576
Engelse records. De Engelse records zorgen ervoor dat het model niet vergeet wat Kev
al wist. 63 van de bronnen hebben hun eigen labels. Een leraarmodel,
AMALIA-9B, labelde de rest.

Voor Jevhakim hanteerden we een strengere regel: **geen enkel model schrijft een label**. De 442.627
trainingsverzoeken komen uit 58 openbare Arabische bronnen met labels die door mensen
of door het ontwerp van de bron zijn gemaakt. De bronnen omvatten Modern Standaard Arabisch en de
dialecten: dialectherkenning, sarcasme, aanstootgevende taal en haatzaaiende taal, factchecking, propaganda, sentiment, entailment, vertaalparen en intentieroutering.

Sommige bronnen delen rijen. Verschillende Arabische Twitter-datasets bevatten dezelfde tweets
onder verschillende labels. Als een tweet in de trainingsdata van de ene bron zit en in
de achtergehouden data van een andere, is de testscore onjuist. De build vond 9.800
van zulke rijen en verwijderde ze uit de trainingssplit.

## Werkt het?

Op een achtergehouden Portugese testset van 37.972 verzoeken is Jevásio-0.8B-V2 correct
bij 77,5 % van de vragen. De eerste versie was correct bij 66,0 %. De
kalibratiefout (ECE) is 0,016, wat betekent dat de kansen eerlijk zijn.

Voor Jevhakim heeft de Arabische testset 141.217 vragen. Die bevat 22 bronnen die
het model tijdens de training nooit heeft gezien.

| | Kev-0.8B | Jevhakim-0.8B |
| :--- | ---: | ---: |
| Nauwkeurigheid | 0,503 | 0,661 |
| Aandeel vragen beantwoord met zekerheid ≥ 0,9 | 0,050 | 0,366 |
| Nauwkeurigheid op die vragen | 0,926 | 0,940 |

De laatste twee rijen zijn de belangrijkste voor echt gebruik. Jevhakim is zeker (0,9
of hoger) bij een op de drie vragen, en als het zeker is, heeft het in 94 % van de
gevallen gelijk. Kev is zeker bij een op de twintig vragen. Je kunt de zekere antwoorden dus
direct doorsturen en alleen de rest naar een mens sturen.

<picture>
  <source srcset="/blog/jevasio/jevhakim-per-source-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/jevasio/jevhakim-per-source-light.svg" alt="Puntendiagram van de nauwkeurigheid per Arabische testbron voor Kev-0.8B en Jevhakim-0.8B. Jevhakim scoort hoger op elke getrainde bron, bijvoorbeeld arafacts 0,097 tot 0,763, en iets lager op de onbekende bronnen belebele_ar en arabic_mmlu." width="800" loading="lazy">
</picture>

Sommige taken zijn sterk veranderd. Bij sommige bronnen moet worden gecontroleerd of een Arabische bewering waar is:
Kev scoorde 0,097 op arafacts en Jevhakim scoort 0,763. Detectie van onveilige
prompts (guardrail) ging van 0,392 naar 0,894. Vertaalparen in Egyptisch Arabisch
gingen van 0,614 naar 0,980. Op twee bronnen die het tijdens de training nooit zag, belebele_ar en
arabic_mmlu (leesbegrip en examenvragen), scoort Jevhakim iets lager dan
Kev.

## Wat je ermee kunt doen

### Een supportinbox sorteren

Hier is het bericht van de winkel, met twee vragen. De code gebruikt de Kev-client en een
lokale Kev-server die Jevásio draait:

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

Schrijf de sleutels in het Engels en de waarden in het Portugees, zoals in de trainingsdata.
De [modelkaart](https://huggingface.co/TigreGotico/jevasio-0.8b-v2) laat zien hoe je de server
start.

### Arabische tekst modereren en controleren

De trainingsbronnen van Jevhakim omvatten aanstootgevende taal, cyberpesten, haatzaaiende taal,
propaganda en beweringen die gecontroleerd moeten worden, in MSA en in de dialecten. Eén model
beantwoordt al deze vragen. Je hoeft niet per taak een classifier te trainen en uit te rollen. De trainingsset is openbaar als
[jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions),
dus je kunt precies zien welke taken het model kent.

## Probeer het

Elk model heeft een demo-Space:
[Jevásio](https://huggingface.co/spaces/Jarbas/jevasio) en
[Jevhakim](https://huggingface.co/spaces/Jarbas/jevhakim). We stuurden echte verzoeken
met vier opties (weather, timer, music, alarm):

| Verzoek | Antwoord | Kans |
| :--- | :--- | ---: |
| Vai chover amanhã em Lisboa? | weather | 0,983 |
| Põe um temporizador de dez minutos | timer | 0,989 |
| Acorda-me às sete da manhã | alarm | 0,994 |
| كيف الطقس في الرياض اليوم؟ | weather | 1,000 |
| شغل لي أغنية لفيروز | music | 1,000 |
| صحيني الساعة سبعة الصبح | alarm | 0,982 |

Een warm verzoek duurt 243 tot 323 ms op de GPU van de Space. Een koude start duurt enkele
seconden.

## Waar ze falen

De ja-neevragen zijn het zwakke punt. Bij "quero trocar" ("ik wil het ruilen") geeft Jevásio 0,514 aan "Vraagt de klant om een terugbetaling?". Dat
is een muntworp, geen antwoord. Jevhakim geeft 0,318 aan "Is de klant boos?" bij
een tekst die duidelijk boos is.

Jevásio wint bijna niets bij soorten taken waarop het niet is getraind (0,477 naar
0,479). Jevhakim is te zelfverzekerd bij nieuwe soorten taken (ECE 0,09 tot 0,21), dus controleer
de kansen voordat je ze vertrouwt bij een nieuwe taak. We hebben geen nauwkeurigheidscijfer
per Arabisch dialect.

De licentie is ook een beperking. De trainingsdata is share-alike en niet-commercieel,
dus beide modellen zijn CC BY-NC-SA 4.0. Voor commercieel gebruik is Kev-0.8B (Apache-2.0)
de route.

## Download ze

- Modellen: [jevasio-0.8b-v2](https://huggingface.co/TigreGotico/jevasio-0.8b-v2),
  [jevasio-4b-v2](https://huggingface.co/TigreGotico/jevasio-4b-v2),
  [jevhakim-0.8b](https://huggingface.co/TigreGotico/jevhakim-0.8b) en
  [jevhakim-4b](https://huggingface.co/TigreGotico/jevhakim-4b).
- Datasets: [jevasio-decisions-v2](https://huggingface.co/datasets/TigreGotico/jevasio-decisions-v2)
  en [jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions).
- Alle cijfers hierboven gelden voor de 0.8B-modellen.
