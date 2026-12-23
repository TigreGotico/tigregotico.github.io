---
title: "처음부터 합성 음성 만들기"
description: "음성 합성 시스템을 위한 음성을 만들려면 보통 실제 사람이 몇 시간 동안 오디오를 녹음해야 합니다. 이는 비용이 많이 들고 시간이 오래 걸리며, 많은 언어나 억양에서는 음성 자체가 아예 존재하지 않습니다"
date: 2025-06-26
updated: 2026-12-22
lang: ko
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "TTS"
  - "Synthetic Data"
  - "Voice Cloning"
  - "OVOS"
draft: false
---

> 이 글은 원래 [OpenVoiceOS 블로그](https://blog.openvoiceos.org/posts/2025-06-26-making-synthetic-voices-from-scratch)에 게시되었습니다

유럽 포르투갈어를 위한 좋은 오프라인 TTS 음성은 존재하지 않았습니다. 스튜디오 녹음은 비용이 많이 들고 몇 달이 걸리며, 세계 대부분의 언어에서는 그런 녹음이 애초에 이루어진 적이 없습니다. 그래서 저희는 네 개를 처음부터 만들었습니다 — 녹음 부스도, 성우도, 클라우드도 없이.

### 3단계 파이프라인

**1. 합성 음성 쌍 생성.** 저희는 기존 TTS 음성을 도너(donor)로 사용하며 — 이해 가능한 오디오를 생성할 수 있는 어떤 소스든 — 대규모 텍스트 코퍼스에 대해 실행하여 천 개가 넘는 오디오/텍스트 쌍을 생성합니다. 도너 음성은 고품질일 필요가 없습니다. 학습할 만큼 일관성이 있기만 하면 됩니다.

**2. 음성 변환 적용.** 음성 변환 단계는 도너의 음색을 새로운 정체성 — 다른 성별, 나이, 또는 특성 — 으로 변형합니다. 결과 오디오는 도너가 아니라 대상 음성처럼 들립니다. 여기서 새로운 개성이 탄생합니다.

**3. 컴팩트한 VITS 모델 학습.** VITS는 신경망 음성 합성 아키텍처입니다. 변환된 오디오는 작은 VITS 모델의 학습 세트가 됩니다. 이 네 음성은 Piper로 학습했으며, 지금은 [phoonnx_train](https://github.com/TigreGotico/phoonnx)을 사용합니다. 완성된 모델은 ONNX(학습된 모델을 실행하기 위한 이식 가능한 형식)로 내보내지며 완전히 오프라인으로 실행됩니다 — 필요하다면 Raspberry Pi에서도.

### 윤리적 가드레일

도너가 실제 사람의 음성인 경우, 먼저 명시적인 허가를 받습니다. 허가가 불가능한 경우에는 퍼블릭 도메인 녹음을 사용하거나 누구의 정체성도 복사하지 않는 완전히 독창적인 음성을 생성합니다. 음성 변환 단계에는 유용한 개인정보 보호 속성도 있습니다: 출력물은 도너와 음향적으로 충분히 구별되어 사칭 위험이 무시할 만한 수준입니다.

### 유럽 포르투갈어에 적용

유럽 포르투갈어에는 고품질 오픈 오프라인 음성이 없었습니다. 저희는 정확히 이 파이프라인으로 네 개의 음성을 만들었으며, 여기에는 OVOS 오프라인 설정이 `pt-PT`에 권장하는 Miro와 Dii 정체성이 포함됩니다. 이들은 보통 수준의 하드웨어에서 무리 없이 실행되고 인터넷 연결이 필요 없습니다. 음성과 학습 데이터는 비상업적 사용을 위해 [공개](https://huggingface.co/OpenVoiceOS)되어 있습니다. Miro와 Dii는 CC BY-NC-ND 4.0, [나머지 두 음성](https://huggingface.co/TigreGotico)은 CC BY-NC 4.0입니다.

모든 모델과 데이터셋은 [huggingface.co/OpenVoiceOS](https://huggingface.co/OpenVoiceOS)와 [huggingface.co/TigreGotico](https://huggingface.co/TigreGotico)에 있습니다.
