---
title: "Jevásio e Jevhakim: faça uma pergunta a um modelo pequeno e obtenha uma probabilidade"
description: "A maioria das perguntas que um assistente de voz ou um serviço de apoio ao cliente faz é de escolha múltipla. O Jevásio (português europeu) e o Jevhakim (árabe) respondem-lhes numa única passagem, com uma probabilidade calibrada por opção e sem texto para interpretar. Porque os treinámos, como e para que servem."
date: 2026-10-26
lang: pt
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Jevásio"
  - "Jevhakim"
  - "NLP"
  - "Portuguese"
  - "Arabic"
draft: false
---

Um cliente escreve a uma loja em Lisboa:

> Fui cobrado duas vezes pela encomenda 1182. Podem devolver uma das cobranças?

Antes de uma pessoa ler esta mensagem, o software toma algumas pequenas decisões sobre ela.
Que equipa a recebe: faturação, expedição ou devoluções? Precisa de resposta hoje? O
cliente está zangado? Um assistente de voz toma o mesmo tipo de decisão muitas vezes por
dia. O utilizador diz «acorda-me às sete». Qual das cinquenta intenções instaladas é
esta: um alarme, um temporizador ou um lembrete?

Nenhuma destas perguntas é aberta. Cada uma tem um conjunto fixo de respostas. É um
teste de escolha múltipla, mas a ferramenta habitual para o resolver é um modelo de conversação que escreve texto.

## O problema de perguntar a um modelo de conversação

Se der a mensagem da loja a um LLM de conversação com a instrução «Responda billing, shipping ou
returns», recebe texto como resposta. Normalmente o texto é «billing». Às vezes é
«Billing.», ou «Isto parece um problema de faturação», ou um parágrafo cortês. Depois
tem de escrever um analisador para encontrar a resposta no texto. Também quer saber
quão seguro está o modelo, para que uma pessoa possa verificar os casos duvidosos. Um modelo de conversação não
lho diz. Um número de confiança que o modelo escreve no seu texto não é uma
medição.

Paga também pelas palavras geradas. Cada token da resposta é mais uma passagem
pelo modelo, e num dispositivo pequeno sem GPU esse custo é elevado.

## Modelos de decisão

O [Kev](https://github.com/jaredpalmer/kev), de Jared Palmer, adota uma abordagem diferente.
Um modelo Kev lê um **estado** (um texto ou um objeto JSON) e um conjunto de
**perguntas tipadas** sobre ele:

- `choice`: escolher uma de várias opções;
- `score`: um nível ordenado, por exemplo quão urgente;
- `noul`: sim ou não.

Para cada pergunta, o modelo devolve uma probabilidade por opção. Não gera
texto. Uma pequena cabeça de ponteiros pontua cada opção face à pergunta numa
**única passagem** do modelo. As probabilidades são calibradas: quando o modelo diz
0,9, acerta cerca de nove vezes em dez.

O Kev-0.8B é bom em inglês. Em português e em árabe não é. Nas intenções de um assistente
de voz em português, escolhe a intenção correta em 51 % dos pedidos.
Nos pedidos em árabe do conjunto de dados MASSIVE, escolhe a intenção correta em
43,5 %. Precisávamos da mesma ferramenta nas duas línguas em que mais trabalhamos, por isso treinámos
dois modelos: o **Jevásio** para português europeu e o **Jevhakim** para árabe.

## Como os treinámos

Os dois modelos partem da mesma base, `Qwen/Qwen3.5-0.8B-Base`. A base
permanece congelada. Um adaptador LoRA (11,3 milhões de parâmetros treináveis no Jevásio)
e a cabeça de ponteiros do Kev aprendem a tarefa. Treinar um pequeno adaptador sobre um modelo congelado
tem uma vantagem: o treino do modelo de 0.8B demora horas numa só GPU de consumo, e não
dias num cluster.

O verdadeiro trabalho foram os dados. Um modelo de decisão aprende com perguntas com respostas
conhecidas, e ninguém publica um conjunto de dados de perguntas tipadas em português europeu.
Mas existem muitos conjuntos de dados etiquetados que podemos transformar em perguntas:

- Um conjunto de dados de intenções torna-se uma pergunta `choice`: «Qual destes pedidos
  o utilizador está a fazer?», com uma opção por intenção.
- Um conjunto de dados de sentimento torna-se uma pergunta `score`.
- Um arquivo de notícias com secções torna-se «De que secção é este artigo?»
- Um registo parlamentar torna-se «Como votou este partido?»
- Um conjunto de dados de variedades do português torna-se «Este texto é de Portugal ou do Brasil?»

O Jevásio-0.8B-V2 lê 267 950 pedidos em português feitos desta forma, mais 12 576
registos em inglês. Os registos em inglês evitam que o modelo esqueça o que o Kev
já sabia. 63 das fontes trazem as suas próprias etiquetas. Um modelo professor,
o AMALIA-9B, etiquetou as restantes.

Para o Jevhakim definimos uma regra mais estrita: **nenhum modelo escreve uma etiqueta**. Os 442 627
pedidos de treino vêm de 58 fontes públicas em árabe com etiquetas escritas por pessoas
ou pelo desenho da fonte. As fontes abrangem o árabe padrão moderno e os
dialetos: identificação de dialetos, sarcasmo, linguagem ofensiva e discurso de ódio,
verificação de factos, propaganda, sentimento, implicação, pares de tradução e encaminhamento
de intenções.

Algumas fontes partilham linhas. Vários conjuntos de dados do Twitter em árabe contêm os mesmos tweets
com etiquetas diferentes. Se um tweet estiver nos dados de treino de uma fonte e nos dados
de teste reservados de outra, a pontuação de teste é falsa. A construção encontrou 9800
linhas deste tipo e removeu-as da divisão de treino.

## Funciona?

Num conjunto de teste reservado em português com 37 972 pedidos, o Jevásio-0.8B-V2 acerta
em 77,5 % das perguntas. A primeira versão acertava em 66,0 %. O erro
de calibração (ECE) é 0,016, o que significa que as suas probabilidades são honestas.

Para o Jevhakim, o conjunto de teste em árabe tem 141 217 perguntas. Inclui 22 fontes que
o modelo nunca viu durante o treino.

| | Kev-0.8B | Jevhakim-0.8B |
| :--- | ---: | ---: |
| Exatidão | 0,503 | 0,661 |
| Proporção de perguntas respondidas com confiança ≥ 0,9 | 0,050 | 0,366 |
| Exatidão nessas perguntas | 0,926 | 0,940 |

As duas últimas linhas são as importantes para a utilização real. O Jevhakim está seguro (0,9 ou
mais) em uma pergunta em cada três, e quando está seguro acerta 94 % das vezes. O Kev está seguro
em uma pergunta em cada vinte. Assim, pode encaminhar diretamente as respostas seguras
e enviar apenas as restantes a uma pessoa.

<picture>
  <source srcset="/blog/jevasio/jevhakim-per-source-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/jevasio/jevhakim-per-source-light.svg" alt="Gráfico de pontos da exatidão por fonte de teste em árabe para o Kev-0.8B e o Jevhakim-0.8B. O Jevhakim é superior em todas as fontes treinadas, por exemplo arafacts de 0,097 para 0,763, e ligeiramente inferior em belebele_ar e arabic_mmlu, que não viu no treino." width="800" loading="lazy">
</picture>

Algumas tarefas mudaram muito. Algumas fontes verificam se uma afirmação em árabe é verdadeira:
o Kev obteve 0,097 em arafacts e o Jevhakim obtém 0,763. A deteção de instruções
inseguras (guardrail) passou de 0,392 para 0,894. Os pares de tradução em árabe egípcio
passaram de 0,614 para 0,980. Em duas fontes que nunca viu no treino, belebele_ar e
arabic_mmlu (compreensão de leitura e perguntas de exame), o Jevhakim fica ligeiramente abaixo
do Kev.

## O que pode fazer com eles

### Triar uma caixa de entrada de apoio ao cliente

Aqui está a mensagem da loja, com duas perguntas. O código usa o cliente Kev e um
servidor Kev local que executa o Jevásio:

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

Escreva as chaves em inglês e os valores em português, como nos dados de treino.
O [cartão do modelo](https://huggingface.co/TigreGotico/jevasio-0.8b-v2) mostra como
iniciar o servidor.

### Moderar e verificar texto em árabe

As fontes de treino do Jevhakim incluem linguagem ofensiva, ciberassédio, discurso de ódio,
propaganda e afirmações que merecem verificação, em árabe padrão moderno e nos dialetos. Um só modelo
responde a todas estas perguntas. Não é preciso treinar e implementar um classificador por
tarefa. O conjunto de treino é público em
[jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions),
pelo que pode ver exatamente que tarefas conhece.

## Experimente

Cada modelo tem um Space de demonstração:
[Jevásio](https://huggingface.co/spaces/Jarbas/jevasio) e
[Jevhakim](https://huggingface.co/spaces/Jarbas/jevhakim). Enviámos pedidos reais
com quatro opções (meteorologia, temporizador, música, alarme):

| Pedido | Resposta | Probabilidade |
| :--- | :--- | ---: |
| Vai chover amanhã em Lisboa? | weather | 0,983 |
| Põe um temporizador de dez minutos | timer | 0,989 |
| Acorda-me às sete da manhã | alarm | 0,994 |
| كيف الطقس في الرياض اليوم؟ | weather | 1,000 |
| شغل لي أغنية لفيروز | music | 1,000 |
| صحيني الساعة سبعة الصبح | alarm | 0,982 |

Um pedido com o modelo já carregado demora entre 243 e 323 ms na GPU do Space. Um arranque a frio demora alguns segundos.

## Onde falham

As perguntas de sim ou não são o ponto fraco. Para «quero trocar», o Jevásio dá 0,514 a
«O cliente pede um reembolso?». Isso é lançar uma moeda ao ar, não é uma resposta. O Jevhakim dá 0,318 a «O cliente está zangado?» para
um texto claramente zangado.

O Jevásio quase nada ganha em tipos de tarefa em que não treinou (0,477 para
0,479). O Jevhakim é demasiado confiante em novos tipos de tarefa (ECE de 0,09 a 0,21), por isso verifique
as suas probabilidades antes de confiar nelas numa tarefa nova. Não temos um valor de exatidão
para cada dialeto árabe.

A licença também é um limite. Os dados de treino são de partilha nos mesmos termos e de uso não comercial,
por isso ambos os modelos têm licença CC BY-NC-SA 4.0. Para uso comercial, o Kev-0.8B (Apache-2.0) é
o caminho.

## Obtenha-os

- Modelos: [jevasio-0.8b-v2](https://huggingface.co/TigreGotico/jevasio-0.8b-v2),
  [jevasio-4b-v2](https://huggingface.co/TigreGotico/jevasio-4b-v2),
  [jevhakim-0.8b](https://huggingface.co/TigreGotico/jevhakim-0.8b) e
  [jevhakim-4b](https://huggingface.co/TigreGotico/jevhakim-4b).
- Conjuntos de dados: [jevasio-decisions-v2](https://huggingface.co/datasets/TigreGotico/jevasio-decisions-v2)
  e [jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions).
- Todos os valores acima referem-se aos modelos de 0.8B.
