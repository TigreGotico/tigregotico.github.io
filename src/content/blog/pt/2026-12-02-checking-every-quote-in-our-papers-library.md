---
title: "Verificar Todas as Citações de uma Biblioteca de Artigos"
description: "As nossas regras de língua citam dicionários, gramáticas e artigos que guardámos como ficheiros. Uma citação vale tanto quanto a transcrição que contém. Procurámos cada citação verificada no respetivo ficheiro guardado: 164 de 164 cadeias de verificação estavam presentes, e a auditoria revelou também onde a biblioteca e o seu índice estavam errados."
date: 2026-12-02
lang: pt
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Linguistics"
  - "Citations"
  - "Datasets"
  - "Quality"
  - "FOSS"
draft: false
---

## Verificar Todas as Citações de uma Biblioteca de Artigos

Uma regra de uma língua diz, por exemplo, como se acentua uma palavra ou como se lê em voz alta um número. Não confiamos numa regra deste tipo enquanto não tiver uma fonte. A fonte é uma página de um dicionário, de uma gramática ou de um artigo. Guardamos essa página como ficheiro numa biblioteca de artigos e acrescentamos uma linha de índice com a citação e a sua localização.

A biblioteca só é útil se as citações forem verdadeiras. Uma citação errada leva uma regra na direção errada, e ninguém repara, porque a referência parece completa. Por isso, auditámos a biblioteca e os veredictos que enviámos aos responsáveis pelas regras.

### Como funciona a verificação

A verificação é uma pesquisa, não um juízo. Cada citação é procurada no ficheiro guardado.

- **Páginas HTML.** Removemos os blocos de script e de estilo, removemos as etiquetas, descodificamos as entidades e reduzimos os espaços em branco. Depois pesquisamos. Uma segunda pesquisa ignora o espaço antes da pontuação e o tipo de apóstrofo.
- **Páginas de dicionário com separadores.** Um site de dicionário de francês guarda todos os seus separadores como dados num bloco de script. Uma pesquisa no texto limpo não os encontra, por isso pesquisamos também o ficheiro em bruto.
- **Ficheiros PDF.** Extraímos o texto página a página. Isto dá-nos tanto a página do PDF como o número de página impresso, e os dois são muitas vezes diferentes.
- **Imagens de páginas.** Uma pessoa lê a imagem guardada.
- **O índice.** Resolvemos cada ligação de cada nota de pasta para um ficheiro.

### O que dizem os números

A tabela mostra o estado da biblioteca no dia da auditoria. Reparações posteriores alteram os números, pelo que o lint dá hoje valores diferentes.

| Verificação | Itens | Resultado |
| :--- | :--- | :--- |
| Cadeias de verificação das mensagens de veredicto | 164 | 164 encontradas no ficheiro guardado |
| Números de página das citações de PDF nos veredictos | 16 | 13 corretos, 3 errados |
| Citações e páginas numa tabela de uma fonte | 15 | 15 citações encontradas; 2 linhas indicam uma página do PDF como página impressa |
| Veredictos lidos em imagens de páginas | 6 | 4 corretos, 1 não sustentado, 1 por decidir |
| Citações entre «» nas linhas do índice | 537 | 467 encontradas; mais 31 encontradas ao ignorar pontuação e formatação; 39 não encontradas pelo script |
| Ligações nas notas de pasta | 3305 | 8 sem ficheiro, 2 para um ficheiro noutra pasta |
| Ficheiros sem linha de índice | 124 | a reparar |

As citações em si aguentam-se bem. Todas as 164 cadeias de verificação estão nos ficheiros guardados. Das 39 citações do índice que o script não encontrou, lemos 15 à mão. Uma é uma citação errada a sério. As restantes são texto de OCR, etiquetas ou afirmações negativas. À data da auditoria, as outras 24 não tinham sido lidas.

Os pontos fracos estão em redor das citações. Três de 16 números de página estavam errados, porque uma página do PDF não é a página impressa. Um de seis veredictos que assentavam numa imagem de página dizia mais do que a página mostra. Entre 2936 linhas de índice, 523 contêm apenas uma ligação, sem citação, URL ou afirmação.

A auditoria encontrou quatro defeitos graves. Um é um veredicto que dizia que uma citação não estava numa página, quando estava. Estava nos dados em bruto dos separadores, que o texto limpo oculta. Outro é uma citação numa linha de índice que não consta do respetivo ficheiro. Outro é uma página de erro («403 - Forbidden») que foi indexada como prova de que uma palavra não tem entrada. Outro é um veredicto de conflito que a página guardada só sustenta em parte.

### Para que serve

A auditoria dá a cada defeito um caminho, a cadeia que foi pesquisada e o resultado, para que um responsável possa repetir a pesquisa em um minuto. Cada descoberta tornou-se uma tarefa do trabalho de `citations`. Após cada alteração à biblioteca, executamos o lint `papers_lint.py --quotes`. Ele imprime as citações que não consegue encontrar.

A regra por trás da auditoria é simples. Uma citação é uma afirmação que uma pessoa pode testar. Quando o teste falha, corrigimos o veredicto, não a citação.
