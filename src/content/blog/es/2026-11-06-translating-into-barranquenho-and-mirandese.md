---
title: "Traducir al barranqueño y al mirandés"
description: "Dos lenguas pequeñas de Portugal casi no tienen texto con el que entrenar un modelo de traducción. pt2barranquenho y pt2mirandese traducen desde el portugués con reglas que citan sus fuentes, y se ejecutan en el navegador sin servidor."
date: 2026-11-06
updated: 2026-12-21
lang: es
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Barranquenho"
  - "Mirandese"
  - "machine translation"
  - "low-resource languages"
draft: false
---

Portugal tiene dos lenguas además del portugués, y ambas son pequeñas.

El **barranqueño** (*barranquenho*) es la lengua de Barrancos, una localidad de unos 1500 habitantes en la
frontera con España. Tiene una base portuguesa con rasgos del español andaluz y extremeño.
Portugal la reconoció como patrimonio cultural en 2021, y su primera convención
ortográfica, su gramática y su diccionario no aparecieron hasta 2025.

El **mirandés** (*lhéngua mirandesa*) es una lengua asturleonesa de la Terra de
Miranda, en el noreste. Tiene menos de 4000 hablantes y es cooficial con el
portugués en su región.

Un modelo de traducción aprende de texto paralelo: muchas frases junto con sus
traducciones. Para el barranqueño no existe ningún corpus paralelo. Para el mirandés hay algo de texto
de Wikipedia, un sistema neuronal (MADLAD-400 3B, un modelo de Google de 3000 millones de parámetros
que usa el servicio de traducción de Wikimedia) y una herramienta antigua basada en reglas
en JavaScript. Apertium, la plataforma habitual basada en reglas
para lenguas pequeñas, no tiene par para ninguna de las dos. Buscamos en GitHub, Hugging Face y la web y no encontramos ningún otro traductor al
barranqueño, así que `pt2barranquenho` es, hasta donde sabemos, el primero.

Antes escribimos [g2p_barranquenho](https://github.com/TigreGotico/g2p_barranquenho), un
modelo de pronunciación para la lengua. Estos dos traductores son el siguiente paso:
escriben el texto.

## Qué hacen

```bash
uv pip install --prerelease=allow pt2barranquenho pt2mirandese
```

```python
from pt2barranquenho import translate as to_barranquenho
from pt2mirandese import translate as to_mirandese

to_barranquenho("Ontem fomos à feira e comprámos três quilos de feijão.")
# 'Onten fomu à fêra i compramu trêh quilu de fejãu.'

to_mirandese("Ela foi com o irmão para a escola e começou a escrever um poema.")
# 'Eilha fui cul armano pa la scola i ampeçou a screbir un poema.'
```

Las mismas frases en portugués, en ambas lenguas (pt2barranquenho 1.0.4a1,
pt2mirandese 0.5.2a1):

| Portugués | Barranqueño | Mirandés |
| :--- | :--- | :--- |
| A minha mãe disse-me que o leite estava frio. | A minha mãi me dissi que a lêti ehtaba friu. | La mie mai dixo-me que l lheite staba friu. |
| O livro do meu pai está na mesa. | U libru du mê pai ehtá na mesa. | L lhibro de l miu pai stá na mesa. |
| As meninas brincavam. | Ah menina brincabon. | Las ninas gaiában. |
| Ele disse que não. | Eli dissi que nãu. | El dixo que nó. |
| Lisboa é a capital de Portugal. | Lihboa é a capitá de Portugá. | Lisboua ye la capital de Pertual. |

Las dos lenguas siguen caminos distintos. El barranqueño cambia la *s* ante consonante
por *h* (*Lihboa*), pierde una *-l* o *-r* final tras la vocal tónica
(*capitá*) y coloca el pronombre antes del verbo (*me dissi*). Su *leite* es femenino,
*a lêti*, porque el género sigue al español *la leche*. El mirandés escribe *lh-* en
las palabras tradicionales (*lhibro*, *lheite*), usa sus propios artículos (*l*, *la*) y tiene sus propias
palabras: *gaiar* para «jugar».

Ambos traductores dejan intactos los marcadores de plantilla como `{name}`, de modo que pueden convertir
los archivos de mensajes de una aplicación:

```python
to_mirandese("Olá {name}, o alarme está ligado.")
# 'Oulá {name}, l'alarme stá ligado.'
```

## Barranqueño: reglas de dos libros

Sin corpus, las únicas fuentes son los dos libros de referencia de 2025, de la
Universidad de Évora: la *Convenção Ortográfica do Barranquenho* y la *Gramática
Básica de Barranquenho*, de M. F. Gonçalves, M. V. Navas y
V. M. D. Correia.

Cada regla de `pt2barranquenho` indica la sección del libro de la que procede. Una tabla
cita esa sección con su página, y una prueba falla si la regla y la cita no coinciden.
Cuando los dos libros discrepan, prevalece la Convenção, y el repositorio enumera cada caso.

Las reglas abarcan la ortografía (*viva* → *biba*), las vocales finales (*tempo* → *tempu*), las
sibilantes, las terminaciones verbales (*-ava* → *-aba*), la posición del pronombre, las
perífrasis, los posesivos y las clases de palabras cerradas. Algunas reglas son de gramática, no de
ortografía. El barranqueño usa un pronombre con algunos verbos donde el portugués no usa ninguno:

```python
to_barranquenho("O meu avô já morreu.")
# 'U mê abô já se morreu.'
```

Algunos sustantivos toman el otro género, como en español: *as laranjeiras* → *uh laranjêru*. Y
13 sustantivos son una palabra distinta: *cócegas* → *cohquilha*, *javali* → *jabardu*.

## Mirandés: reglas, listas de palabras y un hablante nativo

El mirandés tiene más texto, así que su traductor usa tres capas. Cada palabra va a la
primera capa que la contiene.

1. **Las correcciones de un hablante nativo** prevalecen sobre todo lo demás. Algunas son falsos
   amigos. El portugués *brincar* («jugar») es *gaiar* en mirandés, porque el
   *brincar* mirandés significa «saltar». El portugués *bolo* («pastel») es *bolho*, porque el
   *bolo* mirandés significa «vuelo».
2. **Listas de palabras.** 1699 palabras que recoge la convención ortográfica de 1999, y luego
   10 106 palabras aprendidas de 113 593 filas paralelas, sobre todo de Wikipedia. Cuando los
   autores discrepan (*lhéngua* y *léngua*), gana la forma más frecuente, pero la forma de la
   convención prevalece sobre la del corpus.
3. **Reglas de ortografía** para el resto: *v* → *b*, *-ção* → *-çon*, *es-* → *s-* y las terminaciones
   verbales de la convención.

Algunas reglas miran las palabras que rodean a una palabra. *Não* es *nun* ante un verbo y *nó*
ante una pausa: *el dixo que nó*.

## ¿Qué tal funcionan?

chrF2 mide cuántas secuencias de caracteres comparte una traducción con la referencia,
de 0 a 100. La línea base es copiar el portugués sin cambios.

Para el barranqueño:

| Conjunto de prueba | Filas | Copiar el portugués | pt2barranquenho |
| :--- | ---: | ---: | ---: |
| El texto de muestra de la propia Convenção | 8 | 59,1 | 94,8 |
| Los ejemplos de los dos libros (de ahí salen las reglas) | 321 | 40,3 | 85,2 |
| Frases de otras fuentes, reescritas según la norma de 2025 | 34 | 34,2 | 61,7 |

El primer conjunto es la mejor prueba con texto continuo: las reglas no se escribieron a partir de él.
El tercero es habla no vista de fuentes más antiguas. Es difícil, porque las
palabras y la gramática de esos hablantes difieren de las de los libros.

Para el mirandés, frente a MADLAD-400:

| Conjunto de prueba | Filas | Copiar el portugués | MADLAD-400 3B | Solo reglas | pt2mirandese |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Traducciones de Wikimedia (partición de prueba) | 1489 | 62,4 | 89,0 | 87,2 | 94,7 |
| Tatoeba, frases cotidianas | 35 | 35,1 | 48,0 | 50,1 | 64,3 |

«Solo reglas» desactiva las listas de palabras. Es la puntuación honesta sobre texto no visto,
porque las listas de palabras aprenden de todo el texto paralelo, incluidos los conjuntos de prueba. En
texto enciclopédico, las reglas solas se acercan a un modelo de 3000 millones de parámetros. En
frases cotidianas lo superan. Con las listas, pt2mirandese es un paquete wheel de Python de 408 KB
que se ejecuta en cualquier CPU, mientras que MADLAD necesita unos 5 GB.

## Qué puedes hacer con ellos

- **Probarlos en un navegador.** Ambos tienen una demo en Hugging Face:
  [pt2barranquenho](https://huggingface.co/spaces/TigreGotico/pt2barranquenho) y
  [pt2mirandese](https://huggingface.co/spaces/TigreGotico/pt2mirandese). La página
  carga el paquete con Pyodide, de modo que las reglas se ejecutan en tu navegador y ningún servidor ve
  tu texto.
- **Traducir una aplicación.** Dale los archivos de mensajes en portugués. Los marcadores
  quedan intactos, y un hablante corrige el borrador, lo cual es más rápido que traducir desde
  cero.
- **Generar datos de entrenamiento.** El traductor de mirandés existe en parte para generar texto
  paralelo sintético para un futuro modelo neuronal.
- **Traducir desde otras lenguas.** [linguonnx](https://github.com/TigreGotico/linguonnx)
  encamina del portugués al mirandés mediante pt2mirandese, de modo que el inglés puede llegar al
  mirandés pasando por el portugués.

## Lo que no pueden hacer

- **Ningún hablante ha revisado la salida en barranqueño.** Sus reglas proceden
  solo de los libros.
- **El texto cotidiano no visto sigue siendo difícil.** La puntuación del barranqueño en frases
  externas es 61,7, y el mirandés falla en palabras cotidianas como *teç* por *pele*
  («piel») y en expresiones idiomáticas.
- **Los cambios de género no están completos en mirandés.** Cuando la lista de palabras cambia el
  género de un sustantivo, el artículo no siempre lo sigue.
- **Solo en un sentido.** Ambos traducen desde el portugués europeo, no al revés.

## Cómo obtenerlos

- [pt2barranquenho en GitHub](https://github.com/TigreGotico/pt2barranquenho) y
  [en PyPI](https://pypi.org/project/pt2barranquenho/)
- [pt2mirandese en GitHub](https://github.com/TigreGotico/pt2mirandese) y
  [en PyPI](https://pypi.org/project/pt2mirandese/)
