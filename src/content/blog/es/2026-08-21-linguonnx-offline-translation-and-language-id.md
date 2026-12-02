---
title: "linguonnx: traducción sin conexión e identificación de idioma sobre ONNX"
description: "linguonnx traduce texto e identifica idiomas en la CPU, sin torch y sin nube. 225 modelos de traducción int8 y 6 modelos de identificación de idioma, 592 idiomas enrutables y un enrutador que encadena modelos pequeños cuando ningún modelo cubre un par por sí solo."
date: 2026-08-21
lang: es
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguonnx"
  - "translation"
  - "language identification"
  - "ONNX"
  - "self-hosted"
  - "OVOS"
draft: false
---

Un asistente de voz en Bilbao recibe una pregunta en portugués y la respuesta debe darse
en euskera. Un investigador debe traducir un corpus de texto en cabila en un portátil sin
GPU. Un hospital no puede enviar notas de pacientes a un servicio de traducción en la
nube. En cada caso, las mismas tres preguntas van primero: qué idioma es este texto,
qué modelo lo traduce y si puede ejecutarse aquí, sin conexión, en la CPU.

La mayoría de los pares de idiomas no tienen un modelo propio. Hay buenos modelos para
inglés y portugués, y para inglés y euskera, pero pocos para portugués y euskera. Los
grandes modelos multilingües (NLLB-200, MADLAD-400) cubren cientos de idiomas, pero
ocupan gigabytes y algunos tienen licencias que prohíben el uso comercial. Un host
pequeño necesita una forma de elegir: el modelo más pequeño que haga el trabajo, una
cadena de modelos pequeños cuando no hay uno directo y una negativa clara cuando nada
es lo bastante bueno.

[**linguonnx**](https://github.com/TigreGotico/linguonnx) hace esa elección. Es una
biblioteca de Python para traducción automática e identificación de idioma sobre
`onnxruntime`, en la CPU y sin conexión. No usa torch en ningún punto: el bucle de
generación del codificador-decodificador, la búsqueda en haz (beam search) y la caché KV
están escritos directamente contra los grafos ONNX.

```bash
uv pip install --prerelease=allow linguonnx
```

Todas las cifras y salidas proceden de linguonnx 0.26.5a2.

```python
from linguonnx import load_translator, load_detector

tx = load_translator()
print(tx.translate("bom dia, como estás?", src="pt", tgt="en"))
# 'Good morning, how are you?'   via opus-mt-pt-en-int8, 172 MB

det = load_detector()
print(det.detect("Egun on, zer moduz?"))    # 'eu'
```

Tiene licencia Apache-2.0 y no descarga ningún modelo que no hayas pedido.

## Qué incluye

El registro contiene 453 entradas de traducción (fp32 e int8 de la mayoría de los
modelos) y 12 entradas de identificación de idioma. `load_translator()` usa int8 por
defecto, de modo que 225 modelos de traducción cuantizados y 6 clasificadores
cuantizados son sobre lo que enruta una instalación por defecto. Todos ellos son
conversiones a ONNX publicadas en [`TigreGotico/`](https://huggingface.co/TigreGotico)
de HuggingFace.

Sobre el grafo por defecto, 592 idiomas son enrutables.

Los seis clasificadores son exportaciones a ONNX de cinco modelos fastText (GlotLID,
`lid.176` de fastText, OpenLID, OpenLID-v2 y `lid218e` de NLLB) y de AfroLID, un
transformer XLM-R. GlotLID etiqueta 2102 *variedades*, de modo que el árabe coloquial
se devuelve como najdí (`ars`) y el chino puede devolverse como cantonés. Eso es
identificación de dialectos cuando la quieres, y `collapse_varieties=True` cuando no.

## Un par sin modelo es una cadena de modelos

La mayoría de los pares de idiomas no tienen un modelo bilingüe. El enrutador trata un
modelo como un conjunto de capacidades en lugar de una arista fija, y encadena saltos
cuando es necesario:

```python
tx = load_translator(prefer="dedicated", max_model_mb=500, oversize_fallback=True)

route = tx.route("pt", "eu")
print(route.model_ids)   # ('opus-mt-pt-en-int8', 'mt-hitz-en-eu-int8')
print(route.pivots)      # ('en',) — it went through English
```

Con esa política, del portugués al euskera se pasa por el inglés, mediante dos modelos
pequeños: uno de OPUS-MT y otro de HiTZ. El pivote nunca es silencioso: la `Route`
llega junto con la traducción e indica qué modelos usó y por qué idiomas pasó.

Una ruta no es un hecho fijo de un par de idiomas. Es lo que las restricciones del
llamador hacen con el registro: si cambias el presupuesto de tamaño o la preferencia de
saltos, el mismo par puede pivotar por otro idioma, o reducirse a un solo salto a
través de un modelo multilingüe grande. La `Route` indica cuál obtuviste.

La clasificación da preferencia a la institución que es dueña del idioma. HiTZ entrena
el euskera, Proxecto Nós entrena el gallego, Projecte AINA entrena el catalán,
AI4Bharat entrena los pares índicos, Masakhane entrena los pares del África
occidental y TartuNLP entrena los fino-ugrios. Un modelo del especialista gana un
empate frente a un modelo multilingüe general.

## La política se aplica en tiempo de ejecución, nunca al indexar

Esta es la ley de diseño del registro: lista todos los modelos publicados, sea cual sea
su tamaño, su licencia o su puntuación. El filtrado y la clasificación ocurren en
tiempo de ejecución, en el proceso del llamador y bajo las reglas del llamador. Un
modelo que el índice deja fuera no se puede activar de ninguna manera, así que el
índice no deja nada fuera.

El llamador fija la política mediante `load_translator`: `max_model_mb`,
`oversize_fallback`, `count_cached_as_free`, `prefer`, `max_hops`, `precision`,
`model_cache_size`, `exclude_flagged` y `min_chrf`. Todos ellos también se pueden
sobrescribir en cada llamada.

## Un límite de tamaño prefiere modelos pequeños, no elimina idiomas

Un presupuesto de tamaño es el control obvio para un host pequeño, y la implementación
obvia es errónea. Usado como filtro, `max_model_mb=500` reduce 592 idiomas enrutables a
235 en una instalación nueva, porque la cola larga vive dentro de los grandes modelos
multilingües y ninguna cadena de modelos pequeños los sustituye.

Un modelo que ya está en la caché local cuenta como 0 MB frente al presupuesto
(`count_cached_as_free=True`, el valor por defecto), de modo que un host con modelos en
caché enruta más idiomas con el mismo presupuesto.

`oversize_fallback=True` convierte el presupuesto en una preferencia:

```python
tx = load_translator(max_model_mb=500, oversize_fallback=True)

print(tx.route("en", "ca").model_ids)        # ('opus-mt-en-ca-int8',)    157 MB
print(tx.route("en", "tt").model_ids)        # ('madlad400-3b-mt-int8',) 4945 MB
print(tx.route("en", "tt").waived_size_cap)  # 500
print(len(tx.available_languages))           # 592, not 235
```

De inglés a catalán se queda en el modelo pequeño, porque existe un modelo pequeño. De
inglés a tártaro se escala a MADLAD, porque ningún modelo pequeño ni cadena de modelos
pequeños llega al tártaro, y la alternativa no es una ruta más barata sino ninguna
ruta. `waived_size_cap` indica qué límite se permitió superar a la ruta, de modo que un
host que presupuestó 500 MB sabe que descargó 4945 MB.

Cuatro reglas mantienen esto honesto. La búsqueda ampliada se ejecuta solo para el par
que volvió vacío. El límite sube un tamaño de modelo cada vez, de modo que un par
atendido por NLLB-200 y por MADLAD obtiene NLLB-200. El límite acota un modelo, no una
ruta, así que una cadena de dos saltos con modelos de 237 MB la encuentra la búsqueda
normal con límite. Y la escalada nunca supera el presupuesto de descarga.

## Enrutable no es utilizable

`madlad400-3b-mt` cubre el chuvasio. Si le pides `en -> cv`, responde en ruso:
`"Good day, my friend."` vuelve como `"Добрый день, мой друг."`. El enrutamiento es
correcto (la etiqueta del chuvasio es una pieza SentencePiece distinta) y aun así el
modelo escribe en el idioma equivocado.

Por eso una entrada del registro lleva `language_flags`, un idioma cada vez, con la
observación que la respalda: la entrada, la salida, el veredicto del detector
(`glotlid=ru`), la fecha y el método. El chuvasio es enrutable y no es utilizable, y el
registro dice ambas cosas. El enrutador actúa según la marca: `route("en", "cv")` lanza
`NoRouteError`, y el mensaje nombra la marca: `madlad400-3b-mt-int8 covers cv
but is flagged: answers in ru`.

La calidad de un modelo completo se registra del mismo modo. Un campo `quality` lleva
una puntuación chrF frente a la referencia **humana** de FLORES-200 devtest, con el
corpus, el modo de decodificación y el tamaño de la muestra al lado, porque una
puntuación sin tamaño de muestra no significa nada. La ausencia del campo significa no
medido, que no es lo mismo que malo, y nada inventa un número para un modelo no
medido. Dos comprobaciones levantan una marca: chrF por debajo de 40 en cualquiera de
las dos precisiones, e int8 por detrás de fp32 en más de 2 chrF.

Una marca no elimina nada del registro. Da a `exclude_flagged=True` y a `min_chrf=`
algo sobre lo que actuar, y da a una persona un motivo para leer:

```python
for reason in tx.quality_flag_reasons("opus-mt-az-en"):
    print(reason)
# chrF-vs-reference 25.9 is below the 40 floor (flores200-devtest, n=20)
```

Un barrido de todo el registro pasa una frase real por cada modelo registrado y falla
si la salida está vacía, solo tiene espacios en blanco o es idéntica a la entrada. Las
frases de muestra son por idioma de origen y están revisadas a mano; un idioma sin
muestra se omite en lugar de probarse con texto de otro idioma.

## Frente a otros paquetes

Comparamos linguonnx 0.26.5a2 con los paquetes habituales de Python en NTREX-128: 1997
frases de noticias, traducidas por humanos a 128 idiomas.

**Identificación de idioma.** 300 frases en cada uno de 39 idiomas:

| Paquete | 39 idiomas | 30 idiomas que cubren todos los paquetes | Tamaño del modelo |
| :--- | ---: | ---: | ---: |
| linguonnx, GlotLID (por defecto) | 0,958 | 0,994 | 405 MB |
| linguonnx, OpenLID-v2 | 0,951 | 0,987 | 292 MB |
| linguonnx, lid.176 | 0,906 | 0,979 | 32 MB |
| [lingua-py](https://pypi.org/project/lingua-language-detector/) 2.2.0 | 0,862 | 0,974 | 292 MB |
| [langdetect](https://pypi.org/project/langdetect/) 1.0.9 | 0,784 | 0,986 | 2,5 MB |

En los idiomas comunes, todos los paquetes son buenos. La diferencia está en la cola
larga: langdetect nunca acierta con el euskera, el gallego, el islandés, el feroés ni
el malayo, y lingua-py nunca con el feroés, el gallego, el nepalí ni el serbio. GlotLID
lee gallego, feroés, islandés y euskera entre 0,98 y 1,00. Todos los paquetes flojean
con el bosnio, el croata y el serbio en escritura latina, y con el malayo frente al
indonesio.

**Traducción.** 100 frases en cada dirección entre inglés y 9 idiomas, puntuadas con
chrF frente a la traducción humana, frente a
[argos-translate](https://pypi.org/project/argostranslate/) 1.11.0:

| Idioma | linguonnx en→x | argos en→x | linguonnx x→en | argos x→en |
| :--- | ---: | ---: | ---: | ---: |
| Portugués | 58,6 | 57,7 | 63,6 | 63,6 |
| Español | 62,5 | 58,5 | 64,5 | 60,9 |
| Francés | 49,8 | 49,9 | 52,2 | 51,7 |
| Italiano | 59,0 | 58,1 | 64,4 | 63,0 |
| Alemán | 55,6 | 57,3 | 61,4 | 61,8 |
| Neerlandés | 53,9 | 53,6 | 58,3 | 58,3 |
| Danés | 62,5 | 61,5 | 66,0 | 65,1 |
| Hindi | 28,0 | 39,6 | 39,8 | 49,3 |
| Bengalí | 31,0 | 31,6 | 44,2 | 0,0 |

En los idiomas europeos los dos quedan a menos de 2 puntos, salvo en español, donde
linguonnx lidera por 4. En hindi, argos-translate es claramente mejor, por 10 a 12
puntos. De bengalí a inglés, argos falla en todas las frases, porque su divisor de
frases falla con el bengalí.

argos-translate también es de 5 a 10 veces más rápido. linguonnx necesita unos 75 MB
de entorno de ejecución (onnxruntime) y nada de torch. argos-translate necesita
CTranslate2, stanza y torch, unos 1,3 GB.

## Qué puedes hacer con él

- **Traducir sin conexión.** Instala la biblioteca, elige un presupuesto de tamaño y
  traduce en un portátil o en un servidor sin acceso a la red. Los modelos se
  descargan una vez y después se ejecutan desde la caché local.
- **Averiguar primero el idioma.** Ejecuta `detect` antes de enviar un texto, una
  orden de voz o un documento a una herramienta específica de un idioma. Con GlotLID,
  la respuesta puede ser un dialecto: árabe najdí, no solo «árabe».
- **Mostrar al usuario cómo se obtuvo la respuesta.** `translate(..., return_route=True)`
  da cada salto, su modelo y su licencia. Un asistente puede decir que una respuesta
  de portugués a euskera pasó por el catalán.
- **Negarse en lugar de adivinar.** Cuando los únicos modelos para un par son de uso
  no comercial, el enrutador por defecto lanza `NoRouteError` y los nombra:

  ```python
  tx.route("en", "kab")
  # NoRouteError: ... excluded non-commercial model(s) cover this pair:
  #   nllb-600M, nllb-600M-int8; pass include_noncommercial
  ```

  El llamador decide, con la licencia delante.
- **Traducir un conjunto de datos.** Pasa un corpus por lotes a través del mismo
  enrutador y conserva la ruta de cada fila, para saber qué filas pasaron por un
  idioma pivote.

## Desde OpenVoiceOS

[`ovos-plugin-linguonnx`](https://github.com/OpenVoiceOS/ovos-plugin-linguonnx)
envuelve la biblioteca como dos plugins desde una sola instalación: un detector de
idioma (`opm.lang.detect`, id `ovos-lang-detect-plugin-linguonnx`) y un traductor
(`opm.lang.translate`, id `ovos-translate-plugin-linguonnx`). Ambos cargan los modelos
en el primer uso, y todos los argumentos de `load_detector` y `load_translator` son
accesibles desde `mycroft.conf`.

La biblioteca documenta el resto: [enrutamiento](https://github.com/TigreGotico/linguonnx/blob/dev/docs/routing.md)
para las políticas y el presupuesto de tamaño, [modelos](https://github.com/TigreGotico/linguonnx/blob/dev/docs/models.md)
para el registro y [licencias](https://github.com/TigreGotico/linguonnx/blob/dev/docs/licences.md)
para los niveles: existen modelos GPL-3.0 y CC-BY-NC-4.0 en el índice y hay que pedirlos
por su nombre.
