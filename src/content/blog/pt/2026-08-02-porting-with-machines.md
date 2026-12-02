---
title: "Portar com Máquinas, e a Questão de Licenciamento que Não Conseguimos Responder"
description: "Reescrevemos vários programas em C, C++ e Java (o G2P do espeak-ng, o Cotovía, o AhoTTS, o HermiT) como Python puro, com uma IA a ler o código-fonte original e um humano a orquestrar. Ninguém do nosso lado leu os originais. Isso levanta duas questões separadas: o resultado pode sequer ser propriedade de alguém, e é derivado do que lhe deu origem? Mantivemos as licenças a montante porque isso saiu mais barato do que responder. Continuamos a achar que a questão está em aberto."
date: 2026-08-02
lang: pt
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "FOSS"
  - "Licensing"
  - "Open Source"
  - "Python"
  - "G2P"
draft: false
---

Reescrevemos um punhado de programas antigos em Python, cada um ligado aqui ao lado
do original de onde saiu. O front-end de G2P do
[espeak-ng](https://github.com/espeak-ng/espeak-ng) tornou-se o
[espyak](https://github.com/TigreGotico/espyak). As regras de transcrição galegas e
espanholas do [Cotovia](https://gtm.uvigo.es/en/transfer/software/cotovia/)
tornaram-se o [pycotovia](https://github.com/TigreGotico/pycotovia). O processamento
linguístico do basco do [AhoTTS](https://github.com/aholab/AhoTTS) tornou-se o
[ahotts-g2p](https://github.com/TigreGotico/ahotts-g2p) e o
[pyAhoTTS-Iparrahotsa](https://github.com/TigreGotico/pyAhoTTS-Iparrahotsa). O
raciocinador N3 [EYE](https://github.com/eyereasoner/eye) tornou-se o
[pyeye](https://github.com/TigreGotico/pyeye), e o raciocinador OWL 2 DL
[HermiT](http://www.hermit-reasoner.com/) tornou-se o
[pyhermit](https://github.com/TigreGotico/pyhermit). C, C++ e Java, a maioria com
mais de uma década.

O motivo era banal. Um programa em C que fonemiza galego é excelente até ao momento em
que o queremos dentro de uma pilha de voz em Python numa placa ARM: um compilador, uma
cadeia de ferramentas, compilação cruzada, uma fronteira de subprocesso por onde
passar o texto. Um raciocinador em Java precisa de uma JVM; o Python puro precisa de
`pip install`, e podemos abrir o ficheiro que decide onde cai o acento e alterá-lo.

Os ports foram feitos de forma semiautónoma: uma IA leu o código-fonte original e
escreveu o Python, um humano dirigiu o trabalho e verificou o resultado contra o
binário original. Em vários deles, ninguém do nosso lado leu alguma vez o
código-fonte original; leu-o o modelo, e nós lemos os diffs e os testes de paridade.

Isso deixa uma pergunta a que não conseguimos responder: **o resultado é uma obra
derivada, e a quem pertence?**

Somos engenheiros. Nada aqui é aconselhamento jurídico, e não estamos qualificados
para o dar: é a descrição de uma decisão que tomámos e do raciocínio por trás dela.

## Duas questões que continuam a ser confundidas

Reimplementar um programa lendo o seu código-fonte não é novidade. O que é novo é o
arranjo: o leitor é uma máquina, o implementador é a mesma máquina, e os humanos do
processo nunca viram o original.

Há aqui duas questões independentes, quase sempre fundidas numa só, embora se possa
responder sim a uma e não à outra.

1. **O resultado pode sequer ser propriedade de alguém?** O direito de autor aplica-se
   a obras com autores. Se uma máquina produziu o código, quem é o autor?
2. **O resultado é um derivado do que lhe deu origem?** Seja quem for o autor, se
   houver algum, o resultado infringe o original?

Uma **obra derivada** é uma obra baseada numa obra preexistente, como uma tradução ou
um port. As licenças **copyleft** (a família GPL) permitem usar e modificar o código
com a condição de que o que se distribui continue sob os mesmos termos. As licenças
**permissivas** (MIT, Apache-2.0, BSD) permitem incluir o resultado em software
proprietário. A **LGPL** fica entre as duas.

## Primeira questão: há um autor?

O direito de autor exige um autor humano. O Gabinete de Direitos de Autor dos EUA tem-no
sustentado de forma consistente nas suas
[orientações sobre IA](https://copyright.gov/ai/ai_policy_guidance.pdf), e em
[*Thaler v. Perlmutter*](https://media.cadc.uscourts.gov/opinions/docs/2025/03/23-5233.pdf)
o Circuito de D.C. concordou: a Lei dos Direitos de Autor «exige que toda a obra
protegível seja criada, em primeira instância, por um ser humano» (No. 23-5233, D.C.
Cir., 18 de março de 2025). O Supremo Tribunal [recusou o certiorari](https://www.scotusblog.com/cases/thaler-v-perlmutter/)
a 2 de março de 2026, deixando essa decisão intacta. O critério europeu chega a um
ponto semelhante: a proteção exige a «criação intelectual própria do autor», o que
pressupõe um autor que cria.

Nenhum dos dois diz que o trabalho assistido por IA não é protegível, apenas que o que
uma máquina gera sozinha não o é, e onde cai a linha depende de quanto um humano
contribuiu: nos nossos ports, algo real mas escasso, como escolher o destino,
estruturar o pacote e avaliar as falhas de paridade. Não é óbvio que isso nos faça
autores das regras de transcrição.

Isso produz um objeto incómodo: uma licença é a concessão de uma permissão por um
titular de direitos, pelo que, se ninguém detém direitos sobre o resultado, o ficheiro
de licença na raiz do repositório é decoração, e o argumento morde a própria cauda.
Quem sustenta que o código gerado por máquina não é de ninguém está a sustentar que os
seus próprios termos de publicação são inexequíveis, antes sequer de se aproximar dos
do original.

## Segunda questão: é derivado?

Esta não quer saber quem é o autor. A infração depende do acesso ao original mais uma
semelhança substancial com a sua **expressão** protegida, a maneira particular como a
coisa foi escrita, e não o que faz. Nós tivemos acesso: o modelo leu o código-fonte, e
essa metade não está em disputa.

Na metade da semelhança, a mudança de linguagem pesa menos do que as pessoas esperam.
Traduzir um romance produz uma obra derivada; mudar de linguagem afasta uma alegação
de cópia literal, mas não uma alegação sobre a estrutura, a ordem das transformações,
a decomposição em funções, a forma das tabelas de regras.

Uma ferramenta também não branqueia nada: se dirigimos uma cópia e distribuímos o
resultado, fomos nós que a fizemos, e «foi o modelo que escreveu» não é melhor defesa
do que «foi o compilador que o emitiu».

## O argumento mais forte do outro lado

Há um caso sério de que uma reimplementação entre linguagens é legítima. Em
[*SAS Institute v World Programming*](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62010CJ0406)
(TJUE, C-406/10, 2 de maio de 2012), o Tribunal entendeu que «nem a funcionalidade de
um programa de computador nem a linguagem de programação e o formato dos ficheiros de
dados utilizados num programa de computador para explorar certas das suas funções
constituem uma forma de expressão desse programa». A
[Diretiva Programas de Computador](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32009L0024)
diz o mesmo no artigo 1.º, n.º 2: «As ideias e princípios subjacentes a qualquer
elemento de um programa de computador, incluindo os que estão na base das respetivas
interfaces, não são protegidos pelos direitos de autor nos termos da presente
diretiva.» O Tribunal entendeu ainda que um licenciado pode observar, estudar ou
testar o funcionamento de um programa para determinar as ideias subjacentes, e
reimplementá-las.

Isso significa que o que um fonemizador *faz*, converter esta sequência de grafemas
naquele fonema, não é de ninguém: as regras de acentuação do galego são factos sobre o
galego, e a semântica direta do OWL 2 é uma especificação publicada do W3C. Uma
reimplementação que reproduz comportamento e não expressão é lícita, e uma reescrita
entre linguagens fica muito mais longe da infração do que um copiar e colar.

A distância entre esse argumento e a nossa situação é o código-fonte: o *SAS* trata de
estudar o comportamento, e o nosso modelo leu o código.

## O precedente que já existe, e até onde chega

O argumento de que «o resultado de uma máquina não tem autor, logo não há direito de
autor» não é uma experiência mental: a destilação de modelos e os dados de treino
sintéticos assentam ambos nele, em todo o setor. A declaração pública mais clara é o
[Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), um modelo TTS aberto muito
usado, cuja ficha diz que foi treinado exclusivamente com áudio permissivo ou não
protegido por direitos de autor, e que lista entre as fontes admissíveis:

> Synthetic audio generated by closed TTS models from large providers

com uma nota de rodapé que remete para as
[orientações sobre IA](https://copyright.gov/ai/ai_policy_guidance.pdf) do Gabinete de
Direitos de Autor dos EUA: o resultado de uma máquina não tem autor humano, logo não
subsiste nada que se possa infringir ao treinar com ele. O modelo é publicado sob
Apache-2.0, e a ficha exclui também o áudio sintético de modelos TTS *abertos* e
clones de voz personalizados, sinal de que os autores perceberam onde o argumento
pára.

Esse precedente resolve a outra metade do problema. O argumento do Kokoro é sobre a
**entrada**: o que consumiram era já gerado por máquina, logo a alegação é que não
tinha direitos de autor desde o início. A nossa situação é a imagem no espelho: o que
consumimos, o C do espeak-ng, o C++ do Cotovia e o Java do HermiT, foi escrito por
humanos e está protegido por direitos de autor de pessoas identificadas em
universidades identificadas, e o que *saiu* foi escrito por uma máquina, pelo que o
argumento recai sobre a nossa saída, não sobre a nossa entrada, e não viaja a
montante.

Há mais uma assimetria: a exposição residual do Kokoro, se existir, é contratual e não
de direito de autor, e essa obrigação subsiste mesmo onde o direito de autor não
chega. O copyleft não funciona assim; ninguém clica em «Aceito» perante a GPL, e ela só
vincula se o que fizemos for uma obra derivada.

Por isso tudo volta à pergunta a que ninguém respondeu. Se uma reimplementação entre
linguagens, escrita por uma máquina, não é uma obra derivada, a GPL nunca foi
acionada. Se é, aplicou-se desde a primeira linha. Não há um terceiro estado.

## Salas limpas, e se dois modelos fazem uma

A resposta clássica a este problema é o protocolo de sala limpa: uma equipa lê o
original e escreve uma especificação funcional do que o programa faz, e uma segunda
equipa, que nunca viu o original, implementa apenas a partir dessa especificação. Foi
assim que a BIOS do PC foi reimplementada, e é por isso que resistiu.

O movimento moderno óbvio faz um modelo ler e descrever, e outro modelo com contexto
novo implementar, estruturalmente o mesmo protocolo. Tem a forma certa, mas uma sala
limpa não é uma construção técnica, é uma construção **probatória**, cujo valor
inteiro está em demonstrar a separação a alguém que presume que fizemos batota. A
versão de dois modelos só significa alguma coisa se a disciplina se mantiver:

- Os dois lados nunca partilham contexto. Não «dissemos-lhe para esquecer», mas
  execuções separadas, transcrições separadas.
- A especificação contém comportamento e mais nada. Sem pseudocódigo que espelhe o
  fluxo de controlo do original. Sem nomes de identificadores. Sem a ordem das
  funções. Isso é expressão, e uma especificação cheia disso é o original disfarçado.
- Os registos de ambos os lados são guardados, porque uma sala limpa que não se
  consegue provar é uma história.

Se o lado leitor emite estrutura, a contaminação passa direta, e temos uma obra
derivada com passos extra e uma fatura de tokens maior.

Nós não fizemos isto: o modelo implementador leu o código-fonte diretamente, e é por
isso que o README do pycotovia diz, em público:

> Because the implementing AI **read the GPL source**, this is **not a
> clean-room reimplementation** and we make no such claim. It is a
> source-derived port.

Preferimos tê-lo escrito a ter de responder mais tarde.

## O que fizemos

Mantivemos as licenças a montante: copyleft à entrada, copyleft à saída; permissiva à
entrada, permissiva à saída. O `espyak` é GPL-3.0-or-later, tal como o espeak-ng; nem
sequer é um caso difícil, pois inclui os ficheiros de dados do próprio espeak-ng tal e
qual (`dictsource`, `phsource`, `lang`), e nenhuma teoria de autoria toca ficheiros
copiados sem alterações. O `pycotovia` é GPL-3.0, tal como o Cotovia (GPL-3.0+). O
`ahotts-g2p` e o `pyAhoTTS-Iparrahotsa` são GPL-3.0, tal como o AhoTTS. O `pyeye` é
MIT, tal como o EYE. O `pyhermit` é LGPL-3.0, tal como o HermiT.

Fizemo-lo não por termos estabelecido que era obrigatório, mas porque a assimetria
tomou a decisão sem precisar da resposta: o copyleft custa-nos quase nada aqui,
enquanto uma licença permissiva sobre algo que devia ser copyleft é o erro pior,
descoberto tarde e em público, depois de as pessoas terem construído sobre termos que
não tínhamos direito de oferecer.

Vale a pena estar atento a essa assimetria em geral: ninguém se queixa quando um port
estrutural de um original LGPL passa discretamente a Apache-2.0 na tradução. Ao rever
todo o conjunto apareceram dois casos assim, ambos sem drama: um wrapper que declarava
Apache-2.0 cujo original é MIT, e repositórios cujo README nomeava uma licença sem o
ficheiro correspondente. Verifica-se, corrige-se o que houver a corrigir, e a pergunta
interessante fica em aberto.

Não é preciso resolver o direito para tomar esta decisão; escolhe-se o ramo em que
errar é sobrevivível.

## A mesma questão, apontada para o outro lado

A mesma lógica aplica-se ao código que recebemos: alguém abre um pull request escrito
por um modelo, e a questão é o que nos está a conceder.

A maioria dos projetos resolve isto com o
[Developer Certificate of Origin](https://developercertificate.org/): a linha
`Signed-off-by:` que certifica que escrevemos a contribuição, ou que ela vem de uma
fonte compatível que temos o direito de submeter. É assim que o kernel do Linux e o
QEMU estabelecem de onde vem o seu código.

Para um patch escrito por máquina, nenhum dos dois ramos é claramente verdadeiro: se o
resultado de uma máquina não tem direito de autor, o contribuidor não tem direitos
sobre ele; se, em vez disso, deriva dos dados de treino, os direitos pertencem a quem
escreveu esses dados. Seja como for, não pode conceder o que não detém, e a
assinatura, embora não seja desonesta, transfere algo que nunca foi seu para
transferir.

As consequências diferem muito. No primeiro ramo, o material que ninguém possui pode
ser usado por qualquer pessoa, mas o copyleft não consegue prender-se a material que
não tem direitos, pelo que um projeto GPL que aceita patches escritos por máquina vai
acumulando discretamente partes que a sua própria licença talvez não alcance. O
segundo tem dentes: se um modelo reproduz literalmente dados de treino memorizados,
mais comum com expressões idiomáticas do que com lógica nova, aceitámos código
protegido de outrem com base na garantia de um contribuidor que não tinha forma de o
verificar, e isso atinge mais duramente os projetos com a proveniência mais cuidada.

O Debian está a trabalhar nisto. Uma
[resolução geral sobre o uso de LLM](https://www.debian.org/vote/2026/vote_002)
chegou ao seu período de discussão em julho de 2026, com opções que vão de proibir
totalmente as contribuições assistidas por LLM a permiti-las mediante divulgação e
responsabilização, e nada está decidido. Uma
[tentativa anterior em 2024](https://lwn.net/Articles/972331/) também terminou sem
resolução: a objeção não era que a preocupação fosse infundada, mas que uma regra que
ninguém consegue fazer cumprir não vale a pena adotar.

Estamos mal colocados para ser estritos: distribuímos ports escritos por um modelo, e
um projeto que publica código escrito por máquina mas recusa contribuições escritas
por máquina mantém duas posições incompatíveis ao mesmo tempo.

O licenciamento não é o único eixo por onde corre este argumento, embora seja o deste
texto. O Codeberg adotou duas moções aprovadas pelos membros em julho de 2026 e
[expôs o seu raciocínio](https://blog.codeberg.org/protecting-our-floss-commons-from-llms.html)
quase sem mencionar licenças: custo de energia e de hardware, tráfego de crawlers,
projetos descartáveis sem manutenção e o encargo de revisão que os patches feitos sem
esforço impõem aos mantenedores. Isso é distinto de saber se o código pode ser
licenciado. O Debian vota o primeiro e não concluiu; o Codeberg agiu sobre o segundo.

## A parte que não vamos fingir que está resolvida

Talvez não precisássemos de ter feito nada disso.

Tomem-se os três argumentos em conjunto. A funcionalidade não é protegida; o TJUE
disse-o diretamente. O resultado puramente gerado por máquina pode não ter autor
humano, pelo que pode não haver direito de autor novo com que nos preocuparmos e,
incomodamente, nenhum nosso também. E um protocolo de dois modelos executado com
disciplina real pode ser uma sala limpa genuína, caso em que o port nunca tocou em
expressão protegida.

Se os três se verificarem, alguns destes ports poderiam ter sido licenciados de forma
permissiva com a consciência tranquila. Se nenhum se verificar, a nossa escolha
conservadora foi simplesmente a certa. Não sabemos qual, não o testámos, e não temos
interesse em ser o caso que o decide.

A questão não desaparece por ser ignorada. Este tipo de port está a tornar-se
corrente, e há muito C sem manutenção que vale a pena levar para um sítio onde possa
ser mantido. Cada um desses ports enfrenta as mesmas duas questões, e a maioria
responderá não perguntando. Fará o mesmo cada projeto que integra um patch que não
escreveu, ou seja, todos.
