---
title: "De las pruebas unitarias a los conjuntos de datos"
description: "Nuestras bibliotecas de idiomas acumularon archivos de pruebas con miles de frases de ejemplo. Trasladamos esas filas a conjuntos de datos públicos de Hugging Face que las pruebas leen en una revisión fijada. Por qué lo hicimos, cómo una prueba usa un conjunto de datos, qué contienen los cuatro conjuntos y qué no son."
date: 2026-11-28
lang: es
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "datasets"
  - "testing"
  - "numtag"
  - "chronologia"
  - "orthography2ipa"
draft: false
---

Una prueba de una biblioteca de idiomas es una frase y la respuesta que la biblioteca debe dar. [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) debe leer "duas dúzias" como 24. [chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) debe leer "el próximo martes" como una fecha exacta. orthography2ipa debe convertir "O peixe está fresco" en `u ˈpɐjʃɨ ʃˈta ˈfɾɛʃku`.

Una prueba por frase funciona con decenas de frases. Nuestras bibliotecas tienen decenas de miles de frases en muchos idiomas. A ese tamaño, los archivos de pruebas causan problemas:

- Las filas están dentro de un repositorio de código, así que nadie ajeno al proyecto las encuentra ni las usa.
- Cada repositorio guarda su propia copia de las filas compartidas, y las copias se van desincronizando.
- Un resultado de éxito o fallo por frase no muestra el efecto general de un cambio. Una corrección de una regla puede arreglar 40 frases y romper 3, y una lista de 43 resultados de pruebas oculta ese balance.

Por eso sacamos las filas de los archivos de pruebas y las pasamos a conjuntos de datos públicos.

## Cómo lee una prueba un conjunto de datos

Cada conjunto es un dataset en Hugging Face, con un archivo por idioma. Una prueba no lee la última versión del conjunto. Lee un commit exacto, identificado por su hash completo. La suite de pruebas de numtag guarda el hash en un pequeño archivo JSON:

```json
{
  "repo": "TigreGotico/numtag-benchmark",
  "revision": "b8295e58588483d87fe54d588fc003d8c80cd429",
  "floors": {
    "read da cardinal gold": 1.0,
    "read bn cardinal gold": 0.968
  }
}
```

La prueba descarga esa revisión una sola vez y la guarda en una caché. Después puntúa la biblioteca en cada grupo de filas. Para la lectura, un grupo es un idioma, un tipo de número y un nivel de fuente. Para escribir números de vuelta en palabras, un grupo es un idioma, un tipo de número y la forma canónica o la variante. Cada grupo tiene un umbral mínimo, y una puntuación por debajo de ese umbral hace fallar la prueba.

El hash fijado hace la prueba repetible. Un cambio en el conjunto de datos no puede hacer fallar una prueba sin un cambio en el repositorio. Para usar una versión nueva del conjunto, un desarrollador cambia el hash, vuelve a medir los umbrales y lee la diferencia. Esa diferencia es el objetivo del método. Muestra, grupo por grupo, lo que las filas nuevas enseñan sobre la biblioteca.

## Qué contienen los cuatro conjuntos

| Dataset | Filas | Etiquetas de idioma | Qué es una fila |
| :--- | ---: | ---: | :--- |
| [numtag-benchmark](https://huggingface.co/datasets/TigreGotico/numtag-benchmark) | 3510 en la revisión `b8295e5` | 12 | una frase con un número escrito en palabras, su valor, su tipo y su posición |
| [chronologia-benchmark](https://huggingface.co/datasets/TigreGotico/chronologia-benchmark) | unas 96 000 | 55 | una frase, un instante de referencia y la fecha que indica, o ninguna fecha |
| [o2i-words-benchmark](https://huggingface.co/datasets/TigreGotico/o2i-words-benchmark) | 10 134 169 | 380 | una palabra y su pronunciación en AFI |
| [o2i-sentences-benchmark](https://huggingface.co/datasets/TigreGotico/o2i-sentences-benchmark) | 5060 | 176 | una frase y su pronunciación, con las reglas que actúan entre límites de palabra |

Las filas proceden de lugares distintos:

- **numtag y chronologia.** Un modelo de lenguaje escribió las frases, salvo 1049 filas de chronologia que provienen de las pruebas de su propio corpus. Las respuestas no vienen de un modelo ni de un analizador. Para las fechas, la respuesta es aritmética de calendario a partir de un instante de referencia fijo. Para numtag, una segunda pasada del modelo revisó cada frase. Algunas filas también coinciden con las palabras de una fuente citada, como las reglas numéricas de CLDR, y esas filas se marcan como `gold`.
- **orthography2ipa.** Cada fila viene de una fuente con nombre, y la columna `tier` indica la clase de esa fuente. Las clases van desde pronunciaciones publicadas por fonólogos y dialectólogos, pasando por léxicos y Wiktionary, hasta filas que un modelo corrigió y, por último, salida automática. El conjunto de frases tiene 874 filas de expertos y 4186 filas que un modelo corrigió.

## Qué no son

Estos cuatro conjuntos de datos son **conjuntos de regresión**. No son benchmarks de precisión.

Nuestras bibliotecas se ajustan con estas filas. Se escribe una regla porque una fila falló, y entonces la fila pasa. Una puntuación en un conjunto que dio forma a la biblioteca indica cuánto se ajusta la biblioteca al conjunto. No indica cómo lee la biblioteca un texto que nunca vio. Además, las frases escritas por un modelo son más limpias y más regulares que el texto real.

Por eso cada ficha de dataset empieza con esa advertencia, y usamos los conjuntos para un solo trabajo: ver qué hace un cambio entre dos versiones. Para afirmaciones de precisión usamos datos que las bibliotecas nunca vieron, como los casos de prueba de normalización de texto de NeMo o el conjunto de traducciones NTREX.

Los conjuntos de orthography2ipa incluyen una herramienta más para un uso honesto. La columna `tuned_on` marca las filas con las que se ajustaron las reglas, y la columna `split` coloca esas filas en `dev`. Calibra un umbral en `dev`, mide en `test` y da a cada nivel su propia puntuación.

## Qué puedes hacer con ellos

Carga un idioma con la biblioteca `datasets`:

```python
from datasets import load_dataset

rows = load_dataset("TigreGotico/o2i-sentences-benchmark", "pt-PT-x-porto", split="test")
print(rows[1]["text"], rows[1]["ipa"])
```

```
Viva a vida vivida ˈbibɐ ɐ ˈbidɐ biˈbidɐ
```

Las filas de Oporto muestran la fusión de /v/ y /b/ en el norte de Portugal, una de las 38 variedades del portugués del conjunto de frases.

Algunos usos:

- **Probar tu propia biblioteca.** Fija una revisión, puntúa tu analizador o fonemizador por grupo y observa el efecto de cada cambio.
- **Comparar dialectos.** Los conjuntos o2i contienen configuraciones separadas para variedades regionales, como las 55 variedades del español de América y de España.
- **Encontrar nuestros errores.** Una fila en la que la biblioteca falla muestra un defecto. Una fila que es errónea en sí misma muestra un defecto en los datos. Ambos son informes útiles.

numtag-benchmark y chronologia-benchmark tienen licencia Apache-2.0. Los conjuntos o2i indican la licencia por fila, en la columna `licence`. Unas pocas filas del conjunto de palabras tienen una licencia no comercial: filtra por esa columna cuando necesites derechos comerciales.

Pruébalos en tu navegador: [numtag](https://huggingface.co/spaces/TigreGotico/numtag), [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia), [orthography2ipa](https://huggingface.co/spaces/TigreGotico/orthography2ipa).
