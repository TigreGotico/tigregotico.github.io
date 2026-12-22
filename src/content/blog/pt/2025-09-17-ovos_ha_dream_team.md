---
title: "OpenVoiceOS e Home Assistant: A Equipa de Sonho da Automação por Voz"
description: "O Home Assistant trata da automação. O OVOS trata da voz. Três camadas de integração fazem a combinação funcionar: pontes Wyoming para a pipeline de voz do HA, o ovos-persona-server como agente conversacional e o HiveMind para expor dispositivos OVOS como entidades nativas do HA."
date: 2025-09-17
updated: 2026-12-22
lang: pt
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "OVOS"
  - "Home Assistant"
  - "Smart Home"
  - "Voice Automation"
draft: false
---

> Este artigo foi originalmente publicado no [blog do OpenVoiceOS](https://blog.openvoiceos.org/posts/2025-09-17-ovos_ha_dream_team)

O Home Assistant trata da automação. O OVOS trata da voz. Nenhum tenta ser o outro. É essa divisão de responsabilidades que faz a combinação funcionar: as integrações de dispositivos e o motor de automação do HA em conjunto com a stack de voz flexível do OVOS, que pode correr de forma totalmente local.

Este artigo cobre as três camadas de integração: pontes Wyoming para a pipeline de voz do HA, o ovos-persona-server como agente conversacional e o HiveMind para expor dispositivos OVOS como entidades nativas do HA.

-----

## Pontes Wyoming: Plugins de Voz OVOS no Home Assistant

O protocolo Wyoming é a interface padrão do HA para serviços externos de ASR, TTS e palavra de ativação. Construímos pontes Wyoming que expõem qualquer plugin OVOS através desse protocolo, pelo que o HA passa a ter acesso a todos os plugins do ecossistema OVOS, em vez de apenas a uma lista restrita e selecionada.


* [Wyoming OVOS ASR](https://github.com/OpenVoiceOS/wyoming-ovos-stt): Converte comandos falados em texto para o Home Assistant compreender.
* [Wyoming OVOS TTS](https://github.com/OpenVoiceOS/wyoming-ovos-tts): Permite ao Home Assistant falar as respostas usando as diversas opções de voz do OVOS.
* [Wyoming OVOS Wakeword](https://github.com/OpenVoiceOS/wyoming-ovos-wakeword): Integra palavras de ativação personalizadas, permitindo que o seu Home Assistant responda apenas quando ouve a frase de ativação que escolheu.

O projeto [OVOS Wyoming Docker](https://github.com/OpenVoiceOS/ovos-wyoming-docker) tem os Dockerfiles e um ficheiro compose para estes serviços: construa as imagens com `./build.sh`, mantenha em `docker-compose.yml` os serviços de que precisa e depois execute `docker compose up`.

### TTS multilingue de projetos linguísticos financiados publicamente

A acessibilidade inclui a acessibilidade linguística. Esta integração leva vozes de alta qualidade e financiadas publicamente, de projetos como o **[ILENIA](https://proyectoilenia.es/demostradores-2025/prototipo-ovos/)**, a um público mais alargado. Os utilizadores do Home Assistant obtêm vozes com som natural para línguas como o catalão e o galego, diretamente dos projetos que as construíram.

* **Matxa TTS para catalão:** vozes catalãs multi-locutor que correm através do plugin [phoonnx](https://github.com/TigreGotico/phoonnx), que substitui o [`ovos-tts-plugin-matxa-multispeaker-cat`](https://github.com/OpenVoiceOS/ovos-tts-plugin-matxa-multispeaker-cat), arquivado.
* **NosTTS para galego:** vozes galegas que também correm através do phoonnx, que substitui o [`ovos-tts-plugin-nos`](https://github.com/OpenVoiceOS/ovos-tts-plugin-nos), arquivado.

![logótipo ILENIA](/blog/ovos-ha-dream-team/ilenia.png)

-----

## Usar o OVOS como Agente Conversacional para o Home Assistant

Quer ir um passo mais além? Pode configurar o OVOS como um agente conversacional completo para o Home Assistant usando a **integração Ollama**.

![configuração do ollama no Home Assistant](/blog/ovos-ha-dream-team/ollama_setup.png)


Nesta configuração, o Home Assistant passa o texto do utilizador para o [ovos-persona-server](https://openvoiceos.github.io/ovos-technical-manual/150-personas/). O OVOS determina a intenção e devolve a resposta para o Home Assistant falar. E como o [ovos-persona-server](https://github.com/OpenVoiceOS/ovos-persona-server) expõe endpoints compatíveis com o Ollama, o mesmo servidor liga-se a qualquer aplicação que fale as APIs do Ollama ou da OpenAI, e não só ao Home Assistant.

![conversar com o OVOS no Home Assistant](/blog/ovos-ha-dream-team/agent_chat.png)

-----


## OVOS com o Voice PE

A [Home Assistant Voice Preview Edition](https://www.home-assistant.io/voice-pe) é um satélite de hardware dedicado à pipeline de voz do HA. Funciona com os serviços de fala-para-texto e texto-para-fala descritos acima: basta apontá-la para qualquer instância em execução de wyoming-ovos-stt ou wyoming-ovos-tts. O firmware de origem deteta a palavra de ativação no próprio dispositivo, pelo que não usa o wyoming-ovos-wakeword.

![Configurar a Home Assistant Voice Preview Edition](/blog/ovos-ha-dream-team/voice_pe_config.png)

-----

## Expor Dispositivos OVOS como Entidades do Home Assistant com o HiveMind

Se tiver dispositivos OVOS dedicados, a integração [HiveMind HomeAssistant](https://github.com/JarbasHiveMind/hivemind-homeassistant) faz com que apareçam como entidades nativas no Home Assistant: um painel de controlo unificado para todo o conjunto de dispositivos.


### **Configurar a Integração HiveMind:**

Para integrar os seus dispositivos OVOS através do HiveMind, irá normalmente adicionar a integração HiveMind no Home Assistant. Isto implica fornecer detalhes de ligação como um `name` para a integração, uma `access_key`, `password`, `site_id`, `host` (endereço IP ou nome de anfitrião do seu servidor HiveMind) e a `port` (por predefinição, 5678). Escolhe também um `device_type` (`agent`, `media_player` ou `voice_assistant`) e pode ativar `allow_self_signed` para aceitar certificados autoassinados.

![configuração do HiveMind no Home Assistant](/blog/ovos-ha-dream-team/hivemind_setup.png)

### **Controlos Expostos para Dispositivos OVOS:**

Uma vez integrado, o HiveMind expõe um conjunto abrangente de controlos para os seus dispositivos OVOS diretamente dentro do Home Assistant. Isto permite-lhe gerir vários aspetos do seu dispositivo OVOS a partir da interface do Home Assistant, incluindo:

  * Alterar o `Listening Mode` (por exemplo, palavra de ativação, escuta permanente)
  * Alternar o `Microphone Mute`
  * Estado e controlos do `OCP Player`
  * Ações como `Reboot Device`, `Restart OVOS` e `Shutdown Device`
  * Alternar o `Sleep Mode` e o `SSH Service`
  * Iniciar manualmente a escuta (`Start Listening`) ou pará-la (`Stop`)
  * Controlar o nível de volume

![entidades HiveMind no Home Assistant](/blog/ovos-ha-dream-team/hivemind_entities.png)

### **Integração de Notificações:**

O HiveMind também permite que os seus dispositivos OVOS funcionem como destinatários de notificações dentro do Home Assistant. Isto significa que pode configurar automações do Home Assistant para enviar notificações faladas diretamente para os seus dispositivos OVOS, permitindo que "falem" alertas, lembretes ou qualquer outra informação que configure. Isto é exposto como uma entidade de notificação "Speak" no Home Assistant.

![serviço de notificações HiveMind no Home Assistant](/blog/ovos-ha-dream-team/hivemind_notify.png)

### **Integração com Media Player e Music Assistant:**

Os dispositivos OVOS aparecem também como leitores de multimédia normais no Home Assistant, pelo que pode controlar a reprodução a partir da interface habitual de leitor de multimédia. A mesma integração estende-se ao Music Assistant: transmita música através dos seus dispositivos OVOS e estes passam a fazer parte do seu sistema de áudio para toda a casa.


![leitor HiveMind no Home Assistant](/blog/ovos-ha-dream-team/ha_player.png)

![leitor HiveMind no Music Assistant](/blog/ovos-ha-dream-team/ma_player.png)

-----

## Controlar Entidades do Home Assistant a partir do OVOS

A skill [skill-homeassistant](https://github.com/OscillateLabsLLC/skill-homeassistant), mantida pela comunidade, dá ao OVOS controlo direto sobre as entidades do Home Assistant através da API REST do HA. Instale-a no seu dispositivo OVOS e poderá dizer "acende as luzes da sala" ou "diz ao Home Assistant para colocar o termóstato a 21 graus". É totalmente local quando o OVOS usa plugins de fala locais.

-----

## O Que Ainda Está Pouco Polido

As pontes Wyoming e a integração HiveMind são as peças mais maduras aqui. O percurso do persona-server como agente conversacional é mais recente; vale a pena experimentá-lo primeiro se quiser ver o teto do que o OVOS e o HA conseguem fazer juntos. Relatórios de bugs e PRs são bem-vindos em todos os repositórios ligados acima.

---

O OpenVoiceOS é um projeto comunitário. Se acredita que os assistentes de voz devem ser abertos, inclusivos e controlados pelo utilizador, [apoie o projeto](https://www.openvoiceos.org/contribution) com financiamento, dados abertos ou traduções.
