---
title: "Comprobar cada cita de una biblioteca de artículos"
description: "Nuestras reglas lingüísticas citan diccionarios, gramáticas y artículos que guardamos como archivos. Una cita vale lo que valga el texto que contiene. Buscamos cada cita comprobada en su archivo guardado: 164 de 164 cadenas de comprobación estaban presentes, y la auditoría también halló errores en la biblioteca y en su índice."
date: 2026-12-02
lang: es
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Linguistics"
  - "Citations"
  - "Datasets"
  - "Quality"
  - "FOSS"
draft: false
---

## Comprobar cada cita de una biblioteca de artículos

Una regla de un idioma dice, por ejemplo, cómo se acentúa una palabra o cómo se lee en voz alta un número. No nos fiamos de una regla hasta que tiene una fuente. La fuente es una página de un diccionario, de una gramática o de un artículo. Guardamos esa página como un archivo en una biblioteca de artículos y añadimos una línea de índice con la cita y su ubicación.

La biblioteca solo es útil si las citas son verdaderas. Una cita errónea lleva una regla en la dirección equivocada y nadie lo nota, porque la referencia parece completa. Por eso auditamos la biblioteca y los veredictos que enviamos a los responsables de las reglas.

### Cómo funciona la comprobación

La comprobación es una búsqueda, no un juicio. Cada cita se busca en el archivo guardado.

- **Páginas HTML.** Eliminamos los bloques de script y de estilo, quitamos las etiquetas, decodificamos las entidades y reducimos los espacios en blanco. Después buscamos. Una segunda búsqueda ignora el espacio antes de los signos de puntuación y el tipo de apóstrofo.
- **Páginas de diccionario con pestañas.** Un sitio de diccionario francés guarda todas sus pestañas como datos dentro de un bloque de script. Una búsqueda en el texto limpiado no las encuentra, así que también buscamos en el archivo sin procesar.
- **Archivos PDF.** Extraemos el texto página por página. Así obtenemos tanto la página del PDF como el número de página impreso, y los dos suelen ser distintos.
- **Imágenes de páginas.** Una persona lee la imagen guardada.
- **El índice.** Resolvemos cada enlace de cada nota de carpeta hasta llegar a un archivo.

### Qué dicen los números

La tabla muestra el estado de la biblioteca el día de la auditoría. Las reparaciones posteriores cambian los números, de modo que hoy el lint da otras cifras.

| Comprobación | Elementos | Resultado |
| :--- | :--- | :--- |
| Cadenas de comprobación de los mensajes de veredicto | 164 | 164 encontradas en el archivo guardado |
| Números de página de citas de PDF en veredictos | 16 | 13 correctos, 3 erróneos |
| Citas y páginas en una tabla de fuente | 15 | 15 citas encontradas; 2 filas dan una página del PDF como página impresa |
| Veredictos leídos en imágenes de páginas | 6 | 4 correctos, 1 no respaldado, 1 sin decidir |
| Citas entre «» en líneas de índice | 537 | 467 encontradas; 31 más al ignorar puntuación y marcado; 39 no encontradas por el script |
| Enlaces en notas de carpeta | 3305 | 8 sin archivo, 2 hacia un archivo de otra carpeta |
| Archivos sin línea de índice | 124 | por reparar |

Las citas en sí resisten bien. Las 164 cadenas de comprobación están en los archivos guardados. De las 39 citas del índice que el script no encontró, leímos 15 a mano. Una es una cita realmente errónea. Las demás son texto de OCR, etiquetas o afirmaciones negativas. En la auditoría, las otras 24 no se leyeron.

Los puntos débiles están alrededor de las citas. Tres de 16 números de página eran erróneos, porque una página del PDF no es la página impresa. Uno de los seis veredictos basados en una imagen de página decía más de lo que muestra la página. Entre 2936 líneas de índice, 523 contienen solo un enlace, sin referencia, URL ni afirmación.

La auditoría halló cuatro defectos graves. Uno es un veredicto que decía que una cita no estaba en una página, cuando sí estaba. Estaba en los datos sin procesar de las pestañas, que el texto limpiado oculta. Otro es una cita de una línea de índice que no está en su archivo. Otro es una página de error («403 - Forbidden») que se indexó como prueba de que una palabra no tiene entrada. Y otro es un veredicto de conflicto que la página guardada respalda solo en parte.

### Para qué sirve

La auditoría da a cada defecto una ruta, la cadena que se buscó y el resultado, de modo que un responsable puede repetir la búsqueda en un minuto. Cada hallazgo se convirtió en una tarea del trabajo de `citations`. Después de cada cambio en la biblioteca, ejecutamos el lint `papers_lint.py --quotes`. Este imprime las citas que no encuentra.

La regla que hay detrás de la auditoría es sencilla. Una referencia es una afirmación que una persona puede comprobar. Cuando la comprobación falla, corregimos el veredicto, no la cita.
