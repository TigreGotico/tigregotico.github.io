---
title: "Jevásio y Jevhakim: hazle una pregunta a un modelo pequeño y obtén una probabilidad"
description: "La mayoría de las preguntas que plantea un asistente de voz o un servicio de atención al cliente son de opción múltiple. Jevásio (portugués europeo) y Jevhakim (árabe) las responden en una sola pasada, con una probabilidad calibrada por opción y sin texto que analizar. Por qué los entrenamos, cómo y para qué sirven."
date: 2026-10-26
lang: es
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Jevásio"
  - "Jevhakim"
  - "NLP"
  - "Portuguese"
  - "Arabic"
draft: false
---

Un cliente escribe a una tienda de Lisboa:

> Fui cobrado duas vezes pela encomenda 1182. Podem devolver uma das cobranças?

("Me cobraron dos veces el pedido 1182. ¿Pueden devolverme uno de los cobros?")

Antes de que una persona lea este mensaje, un software toma algunas decisiones pequeñas sobre él.
¿Qué equipo lo recibe: facturación, envíos o devoluciones? ¿Necesita respuesta hoy? ¿Está
enfadado el cliente? Un asistente de voz toma el mismo tipo de decisión muchas veces al
día. El usuario dice "acorda-me às sete" ("despiértame a las siete"). ¿Cuál de las cincuenta
intenciones instaladas es esa: una alarma, un temporizador o un recordatorio?

Ninguna de estas preguntas es abierta. Cada una tiene un conjunto fijo de respuestas. Es
un test de opción múltiple, pero la herramienta habitual para resolverlo es un modelo de chat que escribe texto.

## El problema de preguntarle a un modelo de chat

Si le das el mensaje de la tienda a un LLM de chat con la instrucción "Responde billing, shipping o
returns", te devuelve algo de texto. Lo habitual es que el texto sea "billing". A veces es
"Billing.", o "Esto parece un problema de facturación", o un párrafo educado. Entonces
tienes que escribir un analizador que encuentre la respuesta en el texto. Además quieres saber
cuán seguro está el modelo, para que una persona pueda revisar los casos dudosos. Un modelo de chat no
te lo dice. Un número de confianza que el modelo escribe en su texto no es una
medición.

También pagas por las palabras generadas. Cada token de la respuesta es una pasada más
por el modelo, y en un dispositivo pequeño sin GPU ese coste es alto.

## Modelos de decisión

[Kev](https://github.com/jaredpalmer/kev), de Jared Palmer, adopta otro
enfoque. Un modelo Kev lee un **estado** (un texto o un objeto JSON) y un conjunto de
**preguntas tipadas** sobre él:

- `choice`: elegir una entre varias opciones;
- `score`: un nivel ordenado, por ejemplo cuán urgente es;
- `noul`: sí o no.

Para cada pregunta, el modelo devuelve una probabilidad por cada opción. No genera
texto. Una pequeña cabeza de punteros puntúa cada opción frente a la pregunta en **una
sola pasada** del modelo. Las probabilidades están calibradas: cuando el modelo dice
0,9, acierta aproximadamente nueve de cada diez veces.

Kev-0.8B funciona bien en inglés. En portugués y en árabe no. Con las intenciones de un
asistente de voz en portugués, elige la intención correcta en el 51 % de las peticiones.
En las peticiones en árabe del conjunto de datos MASSIVE, elige la intención correcta en el
43,5 %. Necesitábamos la misma herramienta en los dos idiomas con los que más trabajamos, así que entrenamos
dos modelos: **Jevásio** para el portugués europeo y **Jevhakim** para el árabe.

## Cómo los entrenamos

Los dos modelos parten de la misma base, `Qwen/Qwen3.5-0.8B-Base`. La base
permanece congelada. Un adaptador LoRA (11,3 millones de parámetros entrenables para Jevásio) y
la cabeza de punteros de Kev aprenden la tarea. Entrenar un adaptador pequeño sobre un modelo congelado
tiene una ventaja: el entrenamiento del modelo de 0.8B lleva horas en una sola GPU de consumo, no
días en un clúster.

El trabajo de verdad estuvo en los datos. Un modelo de decisión aprende de preguntas con respuestas
conocidas, y nadie publica un conjunto de datos de preguntas tipadas en portugués europeo.
Pero hay muchos conjuntos de datos etiquetados que podemos convertir en preguntas:

- Un conjunto de datos de intenciones se convierte en una pregunta `choice`: "¿Cuál de estas peticiones
  hace el usuario?", con una opción por intención.
- Un conjunto de datos de sentimiento se convierte en una pregunta `score`.
- Un archivo de noticias con secciones se convierte en "¿De qué sección es este artículo?"
- El registro de un parlamento se convierte en "¿Cómo votó este partido?"
- Un conjunto de datos de variedades del portugués se convierte en "¿Este texto es de Portugal o de Brasil?"

Jevásio-0.8B-V2 lee 267.950 peticiones en portugués elaboradas de esta manera, más 12.576
registros en inglés. Los registros en inglés evitan que el modelo olvide lo que Kev
ya sabía. 63 de las fuentes traen sus propias etiquetas. Un modelo maestro,
AMALIA-9B, etiquetó el resto.

Para Jevhakim fijamos una regla más estricta: **ningún modelo escribe una etiqueta**. Las 442.627
peticiones de entrenamiento proceden de 58 fuentes públicas en árabe con etiquetas escritas por personas
o definidas por el diseño de la fuente. Las fuentes abarcan el árabe estándar moderno y los
dialectos: identificación de dialectos, sarcasmo, lenguaje ofensivo y discurso de odio, verificación
de hechos, propaganda, sentimiento, implicación textual, pares de traducción y enrutamiento de intenciones.

Algunas fuentes comparten filas. Varios conjuntos de datos de Twitter en árabe contienen los mismos tuits
con etiquetas distintas. Si un tuit está en los datos de entrenamiento de una fuente y en
los datos reservados de otra, la puntuación de la prueba es falsa. La construcción del conjunto encontró 9.800
filas de ese tipo y las eliminó de la partición de entrenamiento.

## ¿Funciona?

En un conjunto de prueba reservado en portugués de 37.972 peticiones, Jevásio-0.8B-V2 acierta
el 77,5 % de las preguntas. La primera versión acertaba el 66,0 %. El
error de calibración (ECE) es 0,016, lo que significa que sus probabilidades son honestas.

Para Jevhakim, el conjunto de prueba en árabe tiene 141.217 preguntas. Incluye 22 fuentes que
el modelo nunca vio en el entrenamiento.

| | Kev-0.8B | Jevhakim-0.8B |
| :--- | ---: | ---: |
| Exactitud | 0,503 | 0,661 |
| Proporción de preguntas respondidas con confianza ≥ 0,9 | 0,050 | 0,366 |
| Exactitud en esas preguntas | 0,926 | 0,940 |

Las dos últimas filas son las importantes para el uso real. Jevhakim está seguro (0,9 o
más) en una de cada tres preguntas, y cuando está seguro acierta el 94 % de las
veces. Kev está seguro en una de cada veinte. Así puedes dejar pasar directamente las respuestas seguras
y enviar solo el resto a una persona.

<picture>
  <source srcset="/blog/jevasio/jevhakim-per-source-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/jevasio/jevhakim-per-source-light.svg" alt="Gráfico de puntos de la exactitud por fuente de prueba en árabe para Kev-0.8B y Jevhakim-0.8B. Jevhakim obtiene más en todas las fuentes de entrenamiento, por ejemplo arafacts de 0,097 a 0,763, y algo menos en belebele_ar y arabic_mmlu, que no vio en el entrenamiento." width="800" loading="lazy">
</picture>

Algunas tareas cambiaron mucho. Algunas fuentes comprueban si una afirmación en árabe es verdadera:
Kev obtuvo 0,097 en arafacts y Jevhakim obtiene 0,763. La detección de prompts peligrosos
(guardrail) pasó de 0,392 a 0,894. Los pares de traducción en árabe egipcio
pasaron de 0,614 a 0,980. En dos fuentes que nunca vio en el entrenamiento, belebele_ar y
arabic_mmlu (comprensión lectora y preguntas de examen), Jevhakim queda ligeramente por debajo de
Kev.

## Qué puedes hacer con ellos

### Clasificar una bandeja de soporte

Aquí está el mensaje de la tienda, con dos preguntas. El código usa el cliente de Kev y un
servidor local de Kev que ejecuta Jevásio:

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

Escribe las claves en inglés y los valores en portugués, como en los datos de entrenamiento.
La [ficha del modelo](https://huggingface.co/TigreGotico/jevasio-0.8b-v2) explica cómo
iniciar el servidor.

### Moderar y verificar texto en árabe

Las fuentes de entrenamiento de Jevhakim incluyen lenguaje ofensivo, ciberacoso, discurso
de odio, propaganda y afirmaciones que merecen verificación, tanto en árabe estándar como en los dialectos. Un solo modelo
responde a todas estas preguntas. No tienes que entrenar y desplegar un clasificador por
tarea. El conjunto de entrenamiento es público como
[jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions),
así que puedes ver exactamente qué tareas conoce.

## Pruébalos

Cada modelo tiene un Space de demostración:
[Jevásio](https://huggingface.co/spaces/Jarbas/jevasio) y
[Jevhakim](https://huggingface.co/spaces/Jarbas/jevhakim). Enviamos peticiones reales
con cuatro opciones (weather, timer, music, alarm):

| Petición | Respuesta | Probabilidad |
| :--- | :--- | ---: |
| Vai chover amanhã em Lisboa? | weather | 0,983 |
| Põe um temporizador de dez minutos | timer | 0,989 |
| Acorda-me às sete da manhã | alarm | 0,994 |
| كيف الطقس في الرياض اليوم؟ | weather | 1,000 |
| شغل لي أغنية لفيروز | music | 1,000 |
| صحيني الساعة سبعة الصبح | alarm | 0,982 |

Una petición con el modelo ya cargado tarda entre 243 y 323 ms en la GPU del Space. Un arranque en frío tarda unos segundos.

## Dónde fallan

Las preguntas de sí o no son el punto débil. Con "quero trocar" ("quiero cambiarlo"), Jevásio da 0,514 a "¿El cliente pide un reembolso?". Eso es
echar una moneda al aire, no una respuesta. Jevhakim da 0,318 a "¿Está enfadado el cliente?" para
un texto que claramente está enfadado.

Jevásio casi no mejora en tipos de tarea con los que no se entrenó (de 0,477 a 0,479). Jevhakim tiene exceso de confianza en tipos de tarea nuevos (ECE de 0,09 a 0,21), así que comprueba
sus probabilidades antes de fiarte de ellas en una tarea nueva. No tenemos una cifra de exactitud
para cada dialecto árabe.

La licencia también es un límite. Los datos de entrenamiento son de compartir igual y no comerciales,
así que ambos modelos son CC BY-NC-SA 4.0. Para uso comercial, Kev-0.8B (Apache-2.0) es
el camino.

## Consíguelos

- Modelos: [jevasio-0.8b-v2](https://huggingface.co/TigreGotico/jevasio-0.8b-v2),
  [jevasio-4b-v2](https://huggingface.co/TigreGotico/jevasio-4b-v2),
  [jevhakim-0.8b](https://huggingface.co/TigreGotico/jevhakim-0.8b) y
  [jevhakim-4b](https://huggingface.co/TigreGotico/jevhakim-4b).
- Conjuntos de datos: [jevasio-decisions-v2](https://huggingface.co/datasets/TigreGotico/jevasio-decisions-v2)
  y [jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions).
- Todas las cifras anteriores corresponden a los modelos de 0.8B.
