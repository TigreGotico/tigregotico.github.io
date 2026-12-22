---
title: "Datos de Entrenamiento de TTS Miro & Dii: 40 Datasets Públicos en 19 Locales"
description: "Hemos publicado 40 datasets de entrenamiento sintéticos para las voces Miro y Dii en portugués, neerlandés, alemán, francés, italiano, japonés, español y más. Cada idioma, excepto el hindi, obtiene dos identidades de voz consistentes, construidas mediante clonación de voz."
date: 2025-06-23
updated: 2026-12-22
lang: es
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "TTS"
  - "Voice"
  - "Datasets"
  - "Miro & Dii"
  - "Multilingual"
draft: false
---

## Qué estamos lanzando

Estamos publicando 40 datasets de entrenamiento sintéticos para Miro y Dii, las identidades de voz que desarrollamos en colaboración con OpenVoiceOS. La colección abarca portugués europeo, portugués de Brasil, neerlandés, alemán, francés, italiano, japonés, español, rumano, polaco, sueco, hindi, danés, farsi, inglés, euskera y más. Cada dataset sigue una convención de nombres consistente: `tts-train-synthetic-miro_pt-PT`, `tts-train-synthetic-dii_pt-BR`, `tts-train-synthetic-miro_nl-NL`, y así sucesivamente para cada par de idiomas.

El audio de cada dataset es totalmente sintético: texto emparejado con voz sintetizada, dispuesto en el formato LJSpeech habitual para datos de entrenamiento de TTS, sin sesiones de estudio. Cada uno se publica bajo CC BY-NC-ND 4.0: puedes usarlo y compartirlo con fines no comerciales y con atribución. El uso comercial, y los datasets o voces derivados, necesitan una licencia aparte de nuestra parte. Los datasets contienen texto plano. La fonemización ocurre en tiempo de entrenamiento, con eSpeak para la mayoría de las voces y con nuestra propia [investigación de G2P para 900 idiomas](/es/blog/2026-01-15-grapheme-to-ipa-for-350-languages) para algunas más recientes.

## Cómo la identidad de la voz se mantiene consistente entre idiomas

No entrenamos un único modelo multilingüe con la esperanza de que el acento se resuelva solo. Casi todos los modelos son monolingües, entrenados para sonar como un hablante nativo de su idioma. La identidad compartida entre modelos proviene de la clonación de voz: cada modelo Miro y cada modelo Dii se clona a partir de la misma voz de origen antes de ser adaptado a un nuevo idioma. El timbre y el carácter de la voz se transfieren. El acento no, deliberadamente.

El resultado práctico es que un hablante de portugués, un hablante de neerlandés y un hablante de euskera suenan de forma inequívoca a la misma persona, cada uno hablando de forma nativa.

## Por qué publicar los datos de entrenamiento

Un checkpoint sin sus datos de entrenamiento es una caja negra. Publicar los datos permite a cualquiera ver exactamente de qué aprendió el modelo. Los términos de los datasets no permiten datasets ni voces derivados, así que necesitas nuestro permiso para ampliar los datos, hacer un ajuste fino para un dialecto o construir un nuevo locutor encima.

Esto importa sobre todo para los idiomas de pocos recursos de esta lista. Cuando los datos de entrenamiento son públicos, la comunidad que habla un idioma puede examinar con qué se construyó su voz.

## Dónde encontrarlo todo

Los 40 datasets y la mayoría de los modelos de Miro y Dii están en [OpenVoiceOS en HuggingFace](https://huggingface.co/OpenVoiceOS). Unos pocos modelos están en [TigreGotico](https://huggingface.co/TigreGotico). El japonés, el rumano, el polaco, el farsi y el hindi tienen dataset, pero ninguna voz Miro o Dii publicada. Algunas voces posteriores, como las de gallego, catalán y frisón, se entrenaron con otros datasets de voz convertida.

Para el framework de inferencia y entrenamiento que consume estos datasets, consulta [phoonnx](https://github.com/TigreGotico/phoonnx).
