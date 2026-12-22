---
title: "OpenVoiceOS and Home Assistant: A Voice Automation Dream Team"
description: "Home Assistant handles automation. OVOS handles voice. Three integration layers make the combination work: Wyoming bridges for HA's voice pipeline, ovos-persona-server as a conversational agent, and HiveMind for surfacing OVOS devices as native HA entities."
date: 2025-09-17
updated: 2026-12-22
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "OVOS"
  - "Home Assistant"
  - "Smart Home"
  - "Voice Automation"
draft: false
---

> This blog was originally posted in the [OpenVoiceOS blog](https://blog.openvoiceos.org/posts/2025-09-17-ovos_ha_dream_team)

Home Assistant handles automation. OVOS handles voice. Neither tries to be the other. That division of responsibility is why the combination works: HA’s device integrations and automation engine paired with OVOS’s flexible voice stack, which can run fully locally.

This post covers the three integration layers: Wyoming bridges for HA’s voice pipeline, ovos-persona-server as a conversational agent, and HiveMind for surfacing OVOS devices as native HA entities.

-----

## Wyoming Bridges: OVOS Voice Plugins in Home Assistant

The Wyoming protocol is HA's standard interface for external ASR, TTS, and wakeword services. We built Wyoming bridges that expose any OVOS plugin over that protocol, so HA gains access to every plugin in the OVOS ecosystem instead of a curated shortlist.


* [Wyoming OVOS ASR](https://github.com/OpenVoiceOS/wyoming-ovos-stt): Convert spoken commands into text for Home Assistant to understand.
* [Wyoming OVOS TTS](https://github.com/OpenVoiceOS/wyoming-ovos-tts): Enable Home Assistant to speak responses using OVOS's diverse voice options.
* [Wyoming OVOS Wakeword](https://github.com/OpenVoiceOS/wyoming-ovos-wakeword): Integrate custom wakewords, allowing your Home Assistant setup to respond only when it hears your chosen trigger phrase.

The [OVOS Wyoming Docker](https://github.com/OpenVoiceOS/ovos-wyoming-docker) project has the Dockerfiles and a compose file for these services: build the images with `./build.sh`, keep the services you need in `docker-compose.yml`, then run `docker compose up`.

### Multi-language TTS from publicly funded language projects

Accessibility includes language accessibility. This integration brings high-quality, publicly funded voices from projects like **[ILENIA](https://proyectoilenia.es/demostradores-2025/prototipo-ovos/)** to a wider audience. Home Assistant users get natural-sounding voices for languages like Catalan and Galician, straight from the projects that built them.

* **Matxa TTS for Catalan:** multi-speaker Catalan voices that run through the [phoonnx](https://github.com/TigreGotico/phoonnx) plugin, which replaces the archived [`ovos-tts-plugin-matxa-multispeaker-cat`](https://github.com/OpenVoiceOS/ovos-tts-plugin-matxa-multispeaker-cat).
* **NosTTS for Galician:** Galician voices that also run through phoonnx, which replaces the archived [`ovos-tts-plugin-nos`](https://github.com/OpenVoiceOS/ovos-tts-plugin-nos).

![ILENIA logo](/blog/ovos-ha-dream-team/ilenia.png)

-----

## Using OVOS as a Conversational Agent for Home Assistant

Want to take it a step further? You can set up OVOS as a full-fledged conversational agent for Home Assistant using the **Ollama integration**.

![ollama setup in Home Assistant](/blog/ovos-ha-dream-team/ollama_setup.png)


In this setup, Home Assistant passes the user's text to the [ovos-persona-server](https://openvoiceos.github.io/ovos-technical-manual/150-personas/). OVOS works out the intent and returns the answer for Home Assistant to speak. And because [ovos-persona-server](https://github.com/OpenVoiceOS/ovos-persona-server) exposes Ollama-compatible endpoints, the same server plugs into any app that speaks the Ollama or OpenAI APIs, and not only Home Assistant.

![chat with OVOS in Home Assistant](/blog/ovos-ha-dream-team/agent_chat.png)

-----


## OVOS with the Voice PE

The [Home Assistant Voice Preview Edition](https://www.home-assistant.io/voice-pe) is a dedicated hardware satellite for HA's voice pipeline. It works with the speech-to-text and text-to-speech services described above: point it at any running wyoming-ovos-stt or wyoming-ovos-tts instance. Its stock firmware detects the wake word on the device, so it does not use wyoming-ovos-wakeword.

![Configuring Home Assistant Voice Preview Edition](/blog/ovos-ha-dream-team/voice_pe_config.png)

-----

## Surfacing OVOS Devices as Home Assistant Entities with HiveMind

If you have dedicated OVOS devices, the [HiveMind HomeAssistant](https://github.com/JarbasHiveMind/hivemind-homeassistant) integration makes them show up as native entities in Home Assistant: one unified control panel for the whole fleet.


### **Setting up HiveMind Integration:**

To integrate your OVOS devices via HiveMind, you'll typically add the HiveMind integration in Home Assistant. This involves providing connection details such as a `name` for the integration, an `access_key`, `password`, `site_id`, `host` (IP address or hostname of your HiveMind server), and the `port` (defaulting to 5678). You also choose a `device_type` (`agent`, `media_player` or `voice_assistant`), and you can enable `allow_self_signed` to accept self-signed certificates.

![HiveMind setup in Home Assistant](/blog/ovos-ha-dream-team/hivemind_setup.png)

### **Exposed Controls for OVOS Devices:**

Once integrated, HiveMind exposes a comprehensive set of controls for your OVOS devices directly within Home Assistant. This allows you to manage various aspects of your OVOS device from the Home Assistant UI, including:

  * Changing the `Listening Mode` (e.g., wakeword, always listening)
  * `Microphone Mute` toggle
  * `OCP Player` status and controls
  * Actions like `Reboot Device`, `Restart OVOS`, and `Shutdown Device`
  * Toggling `Sleep Mode` and `SSH Service`
  * Manually `Start Listening` or `Stop` listening
  * Controlling volume level

![HiveMind entities in Home Assistant](/blog/ovos-ha-dream-team/hivemind_entities.png)

### **Notifications Integration:**

HiveMind also enables your OVOS devices to function as notification targets within Home Assistant. This means you can configure Home Assistant automations to send spoken notifications directly to your OVOS devices, allowing them to "speak" alerts, reminders, or any other information you configure. This is exposed as a "Speak" notifier entity in Home Assistant.

![HiveMind notify service in Home Assistant](/blog/ovos-ha-dream-team/hivemind_notify.png)

### **Media Player and Music Assistant Integration:**

OVOS devices also show up as standard media players in Home Assistant, so you can control playback from the normal media-player interface. The same integration extends to Music Assistant: stream music through your OVOS devices and they become part of your whole-home audio system.


![HiveMind player in Home Assistant](/blog/ovos-ha-dream-team/ha_player.png)

![HiveMind player in Music Assistant](/blog/ovos-ha-dream-team/ma_player.png)

-----

## Controlling Home Assistant Entities from OVOS

The community-maintained [skill-homeassistant](https://github.com/OscillateLabsLLC/skill-homeassistant) gives OVOS direct control over Home Assistant entities via the HA REST API. Install it on your OVOS device and you can say "turn on the living room lights" or "tell Home Assistant to set the thermostat to 21 degrees". This is fully local when OVOS uses local speech plugins.

-----

## What's Rough

The Wyoming bridges and HiveMind integration are the most mature pieces here. The persona-server-as-conversational-agent path is newer; try it first if you want to see the ceiling of what OVOS + HA can do together. Bug reports and PRs are welcome across the repos linked above.

---

OpenVoiceOS is a community project. If you believe voice assistants should be open, inclusive, and user-controlled, [support the project](https://www.openvoiceos.org/contribution) with funding, open data, or translations.
