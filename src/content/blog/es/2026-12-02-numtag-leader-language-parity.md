---
title: "numtag: ¿qué tan cerca están los idiomas con responsable nativo de la paridad completa?"
description: "numtag lee y escribe números en 56 léxicos. Doce idiomas tienen un responsable nativo que revisa las formas. Los doce leen cardinales, ordinales y fracciones, y tienen escritor. En el conjunto gold leen 2720 de 2737 filas. En un benchmark aparte, 50 de 138 celdas tienen aún un umbral por debajo de 0,95, sobre todo en formas habladas."
date: 2026-12-02
lang: es
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "numtag"
  - "NLP"
  - "numbers"
  - "TTS"
  - "Localization"
  - "FOSS"
draft: false
---

## Por qué una biblioteca de números necesita un hablante nativo

Un asistente de voz debe decir «3500» con palabras, y debe leer «tres mil quinientos» como 3500. En inglés ambas direcciones parecen sencillas. En otros idiomas no lo son. El francés dice 93 como «quatre-vingt-treize» (cuatro veintes trece). El cabilio pone una palabra pequeña, «d», entre las decenas y las unidades. El hindi usa «साढ़े तीन हजार» para 3500, que significa «tres y medio mil».

Una biblioteca puede copiar esas reglas de una gramática. Aun así, un hablante nativo encuentra las formas que el libro pasa por alto. Por eso, doce idiomas de numtag tienen un responsable nativo. El responsable revisa las formas, y cada forma del léxico indica su fuente. Esta entrada plantea una sola pregunta: en estos doce idiomas, ¿qué tan cerca está numtag de la paridad completa? Paridad significa que cada idioma lee cardinales, ordinales, fracciones y decimales, y que además los escribe con palabras.

## Cómo lo medimos

Usamos dos mediciones.

1. **El conjunto gold.** Cada idioma tiene un archivo de filas en `tests/gold/`. Una fila es correcta cuando numtag encuentra las mismas menciones, con la misma posición y el mismo valor, que la fila gold. Los valores esperados vienen de fuentes y de aritmética hecha a mano.
2. **El conjunto de datos del benchmark.** Un conjunto aparte, `TigreGotico/numtag-benchmark`, fijado en una revisión, tiene dos tipos de tarea. En una tarea de *lectura* (*read*), numtag debe encontrar el número en una frase. En una tarea de *escritura hablada* (*speak*), numtag debe escribir el valor como lo hace la frase. Una fila *canonical* de *speak* tiene una forma tomada de una fuente, y la primera ortografía de numtag debe coincidir con ella. Una fila *variant* de *speak* tiene una forma natural que ninguna fuente elige, y cualquier ortografía puede coincidir. Cada grupo de filas (idioma, tarea, tipo, nivel) tiene un umbral mínimo en `tests/hf_benchmark_floor.json`. Una prueba falla cuando una puntuación baja de su umbral, y un umbral solo puede subir.

Un umbral es una cota inferior. No es la puntuación del día. Usamos umbrales aquí porque son los valores medidos que conserva el repositorio.

## Cobertura: los doce tienen las cuatro capacidades

La tabla de idiomas de numtag lista primero los doce idiomas con responsable. Los doce leen cardinales, ordinales y fracciones, y los doce tienen escritor. Su puntuación en el conjunto gold:

| Idioma | Filas gold | Filas correctas | Porcentaje |
|---|---|---|---|
| pt-PT | 479 | 474 | 99,0% |
| pt-BR | 470 | 465 | 98,9% |
| es-CO | 237 | 235 | 99,2% |
| fr-FR | 205 | 203 | 99,0% |
| it-IT | 194 | 191 | 98,5% |
| de-DE | 200 | 200 | 100,0% |
| nl-NL | 187 | 187 | 100,0% |
| da-DK | 181 | 181 | 100,0% |
| kab | 199 | 199 | 100,0% |
| hi-IN | 284 | 284 | 100,0% |
| bn-IN | 75 | 75 | 100,0% |
| mwr | 26 | 26 | 100,0% |

Entre los doce idiomas suman 2737 filas gold, y numtag lee 2720. Los conjuntos gold de bn-IN y mwr tienen solo 75 y 26 filas, así que su 100% se apoya en cifras pequeñas. Quedan abiertas cinco filas en pt-PT, cinco en pt-BR, tres en it-IT, dos en fr-FR y dos en es-CO.

Un 100% en un conjunto gold escrito por el propio equipo no prueba la paridad completa. Las filas gold también sirvieron de guía para las reglas. El conjunto de datos del benchmark es la prueba más exigente.

## Dónde están las brechas

El archivo del benchmark tiene 163 grupos de filas. De ellos, 138 pertenecen a los idiomas con responsable. De estos, 88 tienen un umbral de 0,95 o más, y 50 tienen un umbral menor. Los 50 están en idiomas con responsable.

<picture>
  <source srcset="/blog/numtag/leader-parity-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/numtag/leader-parity-light.svg" alt="Barras horizontales de grupos del benchmark por idioma con responsable, divididas por umbral. Grupos con umbral por debajo de 0,95: pt-PT 3 de 12, pt-BR 1 de 11, es-CO 4 de 13, fr 4 de 11, it 4 de 10, de 4 de 12, nl 5 de 12, da 3 de 12, hi 4 de 12, bn 5 de 12, kab 7 de 10, mwr 6 de 11." width="900" loading="lazy">
</picture>

La brecha no es igual entre idiomas ni entre tareas.

- **El portugués es el más cercano.** pt-BR tiene un grupo por debajo de 0,95, y su umbral es 0,857 (speak, fracción, variant). pt-PT tiene tres, el más bajo en 0,925.
- **La lectura va por delante de la escritura hablada.** Los umbrales más bajos están sobre todo en grupos de speak. Un hablante escribe el mismo número de varias maneras naturales, y numtag todavía no ofrece todas.
- **Los decimales hablados son el punto débil común.** El umbral de los decimales variant es 0,098 en es-CO, 0,142 en it, 0,209 en fr, 0,234 en nl y 0,5 en da. La solución para es, fr, it y nl es una tarea planificada: escribir el decimal hablado como un solo número después de la coma.
- **El cabilio y el marwari tienen más grupos abiertos.** kab tiene 7 de 10 grupos por debajo de 0,95, y su umbral de decimales variant es 0,0. mwr tiene 6 de 11, y su umbral más bajo es 0,306. En ambos idiomas, muchas formas están marcadas como SILVER, lo que significa que ninguna fuente guardada respalda todavía la forma. El siguiente paso planificado es enviar a los responsables la lista SILVER en orden, para que cada respuesta se convierta en una entrada de léxico con cita.
- **El bengalí y el hindi** tienen grupos bajos en el nivel que no tiene fuente. El bengalí tiene tres, en 0,285, 0,808 y 0,925; el más bajo es el grupo de cardinales de lectura. El hindi tiene uno, en 0,911.

## Lo que puede ejecutar hoy

Los ejemplos siguientes se ejecutan en la alfa 0.59.1a1.

```python
from numtag import spell, tag_numbers

tag_numbers("tres mil quinientos", "es-CO")[0].value        # 3500
tag_numbers("quatre-vingt-treize", "fr-FR")[0].value       # 93
tag_numbers("साढ़े तीन हजार", "hi-IN")[0].value             # 3500
tag_numbers("wis tesɛin d tlata", "kab")[0].kind           # ordinal, value 93
tag_numbers("duas dúzias e meia", "pt-PT")[0].value        # 30
spell("1500", "es-CO")[0].text                              # 'mil quinientos'
spell("1.5", "nl")                                          # 'één komma vijf', 'een komma vijf'
```

`spell` devuelve todas las ortografías aceptadas por orden de rango. Para 3500 en hindi devuelve tres formas, y la primera es la forma estándar «तीन हज़ार पाँच सौ».

## Para qué sirve

Un front end de TTS necesita el escritor para decir los números con palabras, y necesita el lector para convertir el texto de nuevo en valores. Cuando un idioma no tiene paridad, la voz dice los dígitos uno por uno, o los omite. Cada grupo con un umbral por debajo de 0,95 es una lista concreta de frases en las que un usuario aún puede oír un resultado erróneo o extraño. Como los umbrales solo pueden subir, cada corrección que aporta un responsable de idioma queda corregida para siempre.

## Fuentes

- numtag `dev` en el commit `e909aa8`: `docs/languages/index.md` (cobertura y tabla gold), `benchmarks/results.json` (filas correctas), `tests/hf_benchmark_floor.json` (umbrales, revisión del conjunto de datos `48cf2fff`).
- Alfa instalada: numtag 0.59.1a1 desde el índice de paquetes.
