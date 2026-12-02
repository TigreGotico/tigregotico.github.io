---
title: "Jevásio et Jevhakim : posez une question à un petit modèle, obtenez une probabilité"
description: "La plupart des questions posées par un assistant vocal ou un service d'assistance sont à choix multiple. Jevásio (portugais européen) et Jevhakim (arabe) y répondent en une seule passe avant, avec une probabilité calibrée par option et sans texte à analyser. Pourquoi nous les avons entraînés, comment, et à quoi ils servent."
date: 2026-10-26
lang: fr
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Jevásio"
  - "Jevhakim"
  - "NLP"
  - "Portuguese"
  - "Arabic"
draft: false
---

Un client écrit à une boutique de Lisbonne :

> Fui cobrado duas vezes pela encomenda 1182. Podem devolver uma das cobranças?

(« J'ai été facturé deux fois pour la commande 1182. Pouvez-vous rembourser l'un des deux paiements ? »)

Avant qu'une personne lise ce message, un logiciel prend quelques petites décisions à son sujet.
Quelle équipe le reçoit : facturation, livraison ou retours ? Faut-il y répondre aujourd'hui ? Le
client est-il en colère ? Un assistant vocal prend le même type de décision de nombreuses fois par
jour. L'utilisateur dit « acorda-me às sete » (« réveille-moi à sept heures »). Parmi les
cinquante intentions installées, laquelle est-ce : une alarme, un minuteur ou un rappel ?

Aucune de ces questions n'est ouverte. Chacune a un ensemble fixe de réponses. C'est un
questionnaire à choix multiple, mais l'outil habituel pour y répondre est un modèle de conversation qui écrit du texte.

## Le problème d'interroger un modèle de conversation

Donnez le message de la boutique à un LLM de conversation avec la consigne « Réponds : facturation, livraison ou
retours », et vous obtenez du texte. Le plus souvent, c'est « facturation ». Parfois c'est
« Facturation. », ou « Cela ressemble à un problème de facturation », ou un paragraphe poli. Vous
écrivez ensuite un analyseur pour trouver la réponse dans le texte. Vous voulez aussi savoir à quel point le
modèle est sûr de lui, afin qu'une personne puisse vérifier les cas douteux. Un modèle de conversation ne
vous le dit pas. Un chiffre de confiance que le modèle écrit dans son texte n'est pas une
mesure.

Vous payez aussi pour les mots générés. Chaque jeton de la réponse est une passe de plus
dans le modèle, et sur un petit appareil sans GPU ce coût est élevé.

## Les modèles de décision

[Kev](https://github.com/jaredpalmer/kev), de Jared Palmer, adopte une approche différente. Un modèle Kev lit un **état** (un texte ou un objet JSON) et un ensemble de
**questions typées** à son sujet :

- `choice` : choisir une option parmi plusieurs ;
- `score` : un niveau ordonné, par exemple le degré d'urgence ;
- `noul` : oui ou non.

Pour chaque question, le modèle renvoie une probabilité pour chaque option. Il ne génère
aucun texte. Une petite tête de pointeur évalue chaque option par rapport à la question en **une seule
passe avant** du modèle. Les probabilités sont calibrées : quand le modèle annonce
0,9, il a raison environ neuf fois sur dix.

Kev-0.8B est bon en anglais. En portugais et en arabe, il ne l'est pas. Sur les intentions d'un assistant vocal
portugais, il choisit la bonne intention pour 51 % des requêtes.
Sur les requêtes en arabe du jeu de données MASSIVE, il choisit la bonne intention dans
43,5 % des cas. Il nous fallait le même outil dans les deux langues avec lesquelles nous travaillons le plus, donc nous avons entraîné
deux modèles : **Jevásio** pour le portugais européen et **Jevhakim** pour l'arabe.

## Comment nous les avons entraînés

Les deux modèles partent du même socle, `Qwen/Qwen3.5-0.8B-Base`. Le socle
reste gelé. Un adaptateur LoRA (11,3 millions de paramètres entraînables pour Jevásio) et
la tête de pointeur de Kev apprennent la tâche. Entraîner un petit adaptateur sur un modèle gelé présente
un avantage : l'entraînement du modèle 0.8B prend quelques heures sur un seul GPU grand public, et non
des jours sur un cluster.

Le vrai travail a porté sur les données. Un modèle de décision apprend à partir de questions dont les réponses sont connues,
et personne ne publie de jeu de données de questions typées en portugais européen.
Mais il existe beaucoup de jeux de données annotés que nous pouvons transformer en questions :

- Un jeu de données d'intentions devient une question `choice` : « Laquelle de ces requêtes
  l'utilisateur formule-t-il ? », avec une option par intention.
- Un jeu de données de sentiments devient une question `score`.
- Une archive d'actualités avec des rubriques devient « De quelle rubrique vient cet article ? »
- Un compte rendu parlementaire devient « Comment ce parti a-t-il voté ? »
- Un jeu de données sur les variétés du portugais devient « Ce texte vient-il du Portugal ou du Brésil ? »

Jevásio-0.8B-V2 lit 267 950 requêtes en portugais construites de cette manière, plus 12 576
enregistrements en anglais. Les enregistrements en anglais empêchent le modèle d'oublier ce que Kev
savait déjà. 63 des sources portent leurs propres étiquettes. Un modèle enseignant,
AMALIA-9B, a étiqueté le reste.

Pour Jevhakim, nous avons fixé une règle plus stricte : **aucun modèle n'écrit d'étiquette**. Les 442 627
requêtes d'entraînement proviennent de 58 sources arabes publiques, avec des étiquettes écrites par des personnes
ou issues de la conception de la source. Les sources couvrent l'arabe standard moderne et les
dialectes : identification du dialecte, sarcasme, langage offensant et discours de haine,
vérification des faits, propagande, sentiment, implication, paires de traduction et routage
d'intentions.

Certaines sources partagent des lignes. Plusieurs jeux de données Twitter en arabe contiennent les mêmes tweets
sous des étiquettes différentes. Si un tweet figure dans les données d'entraînement d'une source et dans
les données de test d'une autre, le score de test est faussé. La construction a trouvé 9 800
lignes de ce type et les a retirées du jeu d'entraînement.

## Est-ce que ça marche ?

Sur un jeu de test portugais de 37 972 requêtes mis de côté, Jevásio-0.8B-V2 répond correctement à
77,5 % des questions. La première version répondait correctement à 66,0 %. L'erreur de
calibration (ECE) est de 0,016, ce qui signifie que ses probabilités sont honnêtes.

Pour Jevhakim, le jeu de test arabe compte 141 217 questions. Il inclut 22 sources que
le modèle n'a jamais vues pendant l'entraînement.

| | Kev-0.8B | Jevhakim-0.8B |
| :--- | ---: | ---: |
| Exactitude | 0,503 | 0,661 |
| Part des questions traitées avec une confiance ≥ 0,9 | 0,050 | 0,366 |
| Exactitude sur ces questions | 0,926 | 0,940 |

Les deux dernières lignes sont les plus importantes pour un usage réel. Jevhakim est sûr de lui (0,9 ou
plus) pour une question sur trois, et quand il est sûr, il a raison 94 % du
temps. Kev est sûr de lui pour une question sur vingt. Vous pouvez donc faire passer directement les réponses sûres
et n'envoyer que le reste à une personne.

<picture>
  <source srcset="/blog/jevasio/jevhakim-per-source-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/jevasio/jevhakim-per-source-light.svg" alt="Graphique en points de l'exactitude par source de test arabe pour Kev-0.8B et Jevhakim-0.8B. Jevhakim est meilleur sur chaque source d'entraînement, par exemple arafacts de 0,097 à 0,763, et légèrement moins bon sur belebele_ar et arabic_mmlu, non vues à l'entraînement." width="800" loading="lazy">
</picture>

Certaines tâches ont beaucoup progressé. Certaines sources vérifient si une affirmation en arabe est vraie :
Kev obtenait 0,097 sur arafacts et Jevhakim obtient 0,763. La détection de requêtes dangereuses (garde-fou) est passée de 0,392 à 0,894. Les paires de traduction en arabe égyptien
sont passées de 0,614 à 0,980. Sur deux sources qu'il n'a jamais vues pendant l'entraînement, belebele_ar et
arabic_mmlu (compréhension de lecture et questions d'examen), Jevhakim est légèrement en dessous de
Kev.

## Ce que vous pouvez en faire

### Trier une boîte de réception d'assistance

Voici le message de la boutique, avec deux questions. Le code utilise le client Kev et un
serveur Kev local qui exécute Jevásio :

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

Écrivez les clés en anglais et les valeurs en portugais, comme dans les données d'entraînement.
La [fiche du modèle](https://huggingface.co/TigreGotico/jevasio-0.8b-v2) explique comment
démarrer le serveur.

### Modérer et vérifier du texte arabe

Les sources d'entraînement de Jevhakim incluent le langage offensif, le cyberharcèlement, le discours
de haine, la propagande et les affirmations à vérifier, en arabe standard moderne et dans les dialectes. Un seul modèle
répond à toutes ces questions. Vous n'avez pas à entraîner et à déployer un classifieur par
tâche. Le jeu d'entraînement est public sous le nom de
[jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions),
ce qui vous permet de voir exactement quelles tâches il connaît.

## Essayez-les

Chaque modèle a un Space de démonstration :
[Jevásio](https://huggingface.co/spaces/Jarbas/jevasio) et
[Jevhakim](https://huggingface.co/spaces/Jarbas/jevhakim). Nous avons envoyé de vraies requêtes
avec quatre options (météo, minuteur, musique, alarme) :

| Requête | Réponse | Probabilité |
| :--- | :--- | ---: |
| Vai chover amanhã em Lisboa? | weather | 0,983 |
| Põe um temporizador de dez minutos | timer | 0,989 |
| Acorda-me às sete da manhã | alarm | 0,994 |
| كيف الطقس في الرياض اليوم؟ | weather | 1,000 |
| شغل لي أغنية لفيروز | music | 1,000 |
| صحيني الساعة سبعة الصبح | alarm | 0,982 |

Une requête à chaud prend de 243 à 323 ms sur le GPU du Space. Un démarrage à froid prend quelques
secondes.

## Où ils échouent

Les questions oui ou non sont le point faible. Pour « quero trocar » (« je veux l'échanger »), Jevásio donne 0,514 à « Le client demande-t-il un remboursement ? ». C'est
un pile ou face, pas une réponse. Jevhakim donne 0,318 à « Le client est-il en colère ? » pour
un texte manifestement en colère.

Jevásio ne gagne presque rien sur les types de tâches pour lesquels il n'a pas été entraîné (de 0,477 à
0,479). Jevhakim est trop confiant sur les nouveaux types de tâches (ECE de 0,09 à 0,21) ; vérifiez donc
ses probabilités avant de leur faire confiance sur une nouvelle tâche. Nous n'avons pas de chiffre d'exactitude
pour chaque dialecte arabe.

La licence est aussi une limite. Les données d'entraînement sont en partage à l'identique et non commerciales,
donc les deux modèles sont sous CC BY-NC-SA 4.0. Pour un usage commercial, Kev-0.8B (Apache-2.0) est
la voie à suivre.

## Les obtenir

- Modèles : [jevasio-0.8b-v2](https://huggingface.co/TigreGotico/jevasio-0.8b-v2),
  [jevasio-4b-v2](https://huggingface.co/TigreGotico/jevasio-4b-v2),
  [jevhakim-0.8b](https://huggingface.co/TigreGotico/jevhakim-0.8b) et
  [jevhakim-4b](https://huggingface.co/TigreGotico/jevhakim-4b).
- Jeux de données : [jevasio-decisions-v2](https://huggingface.co/datasets/TigreGotico/jevasio-decisions-v2)
  et [jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions).
- Tous les chiffres ci-dessus concernent les modèles 0.8B.
