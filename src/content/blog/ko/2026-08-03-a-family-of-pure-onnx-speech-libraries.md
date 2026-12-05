---
title: "순수 ONNX 음성 라이브러리 패밀리"
description: "TigreGótico는 대역폭 확장, 음성 복제, 화자 임베딩, VAD, 단어 강세, 음소화, TTS, 그리고 이들을 모두 평가하는 지표 라이브러리까지 음성 라이브러리 모음을 관리합니다. 이 라이브러리들은 하나의 런타임 규칙을 공유합니다. onnxruntime과 numpy만 사용하며, PyTorch도 GPU도 필요하지 않습니다."
date: 2026-08-03
lang: ko
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "ONNX"
  - "TTS"
  - "voice cloning"
  - "VAD"
  - "self-hosted"
  - "phoonnx"
draft: false
---

ONNX는 학습된 신경망을 저장하는 파일 형식입니다. 가중치와 연산 그래프가 고정된 상태로 들어 있으며, 모델을 학습시킨 프레임워크에 대한 의존성이 없습니다. ONNX로 내보낸 모델은 **ONNX Runtime**으로 실행할 수 있습니다. ONNX Runtime은 그래프를 실행하는 일만 하는 작은 추론 엔진입니다.

ONNX Runtime은 모델이 어떻게 학습되었는지 알지 못하고, 학습도 지원하지 않으며, PyTorch나 TensorFlow가 설치되어 있을 필요도 없습니다.

우리의 여러 라이브러리는 한 가지 규칙을 지킵니다. 런타임 의존성은 `onnxruntime`과 `numpy`뿐이라는 것입니다. "대체로"가 아닙니다. 패키지 자체를 import해도 학습 프레임워크가 딸려 들어오지 않습니다.

`audiosronnx`(대역폭 확장 및 잡음 제거), `voiceclonnx`(음성 복제), `speakeronnx`(화자 임베딩), `speechonnxmetrics`(평가), `stressonnx`(단어 강세), `vadonnx`(음성 활동 감지), `phoonnx`(음소화 및 음성 합성)가 모두 이 규칙을 따르며, 각각 별도의 PyPI 패키지로 배포됩니다. `phoonnx.js`와 `precise-onnx-js` 두 개는 같은 아이디어를 브라우저에서 `onnxruntime-web`으로 적용합니다.

## 왜 굳이 이렇게 하는가

음성 모델을 배포하는 가장 흔한 방법은 추론에도 학습 프레임워크를 그대로 두는 것입니다. 개발 중에는 편리하지만, 운영 환경에서는 부담이 됩니다.

- **설치 크기.** PyTorch + CUDA 설치는 모델을 하나도 로드하기 전에 이미 수 기가바이트에 달합니다. `onnxruntime`과 `numpy`를 합쳐도 수십 메가바이트입니다.
- **CUDA 관리 불필요.** GPU 드라이버, CUDA 툴킷 버전, 프레임워크 빌드를 서로 맞추는 일은 반복적으로 문제를 일으킵니다. CPU 전용 ONNX Runtime은 이를 완전히 피하면서도, GPU가 있으면 같은 그래프를 GPU에서 실행할 수 있습니다.
- **낮은 사양의 하드웨어에서 동작.** Raspberry Pi나 10년 된 노트북에서도 `onnxruntime`은 무리 없이 돌아갑니다. 하지만 전체 PyTorch 스택은 쓸 만한 속도로 실행하기 어렵고, 32비트나 메모리가 제한된 보드에는 설치조차 되지 않는 경우가 많습니다.
- **하나의 산출물, 모든 플랫폼.** 같은 `.onnx` 파일이 Linux, macOS, Windows에서 수정 없이 실행되며, `onnxruntime-web`을 통해 브라우저 탭 안에서도 실행됩니다. 대상마다 별도의 내보내기 단계를 거칠 필요가 없습니다.
- **학습/서빙 버전 충돌 없음.** 학습 스택은 특정 프레임워크와 CUDA 버전에 고정됩니다. 서빙 스택은 가능한 한 작고 안정적인 의존성 집합을 원합니다. 둘을 분리하면 한쪽을 업그레이드해도 다른 쪽이 깨지지 않습니다.

## 치러야 하는 비용

이 제약은 실제로 존재하며, 공짜가 아닙니다.

### 프로세스 내에서 파인튜닝할 수 없다

ONNX 그래프에는 옵티마이저도 역전파 과정도 없습니다. 이 라이브러리들은 모두 모델을 고정된 산출물로 취급합니다. 로드해서 실행할 뿐입니다. 학습이나 파인튜닝은 원래 프레임워크로 따로 수행하고, 그 결과를 나중에 ONNX로 내보냅니다. `stressonnx`와 `speechonnxmetrics`는 선택적인 `export` extra를 두어 `torch`를 설치할 수 있게 하지만, 이는 오프라인 변환 단계 전용이며 추론에는 쓰이지 않습니다.

### 모든 아키텍처가 깔끔하게 내보내지는 것은 아니다

동적 제어 흐름, 사용자 정의 CUDA 커널, ONNX에 대응하는 연산이 없는 op 등은 단순한 내보내기를 막을 수 있습니다. `audiosronnx`의 README는 이 점을 직접 문서화하고 있습니다. 모든 연구용 모델이 이식되는 것처럼 꾸미지 않고, 평가한 뒤 제외한 모델과 그 이유를 적은 [미배포 목록](https://github.com/TigreGotico/audiosronnx)을 유지합니다.

### 전처리는 직접 다시 구현해야 한다

PyTorch나 Kaldi 같은 프레임워크는 STFT(파형을 스펙트로그램으로 바꾸는 변환), 멜 필터뱅크 특징, 리샘플링에 대해 빠르고 검증된 구현을 제공합니다. 모델 자체가 그 프레임워크에 의존하지 않게 되면, 전처리도 의존할 수 없습니다.

`speakeronnx`는 바로 이 때문에 80밴드 로그 멜 필터뱅크를 순수 NumPy로 다시 구현했고, `audiosronnx`도 STFT와 리샘플링을 같은 방식으로 구현했습니다. 올바르게 만들려면 코드가 더 필요하고, 원본과의 일치를 확인하는 별도의 패리티 테스트도 필요합니다.

## 하나의 작업, 여러 엔진, 하나의 API

학습된 음성 모델은 언어, 녹음 조건, 대상 도메인에 따라 성능 차이가 매우 큽니다. 깨끗한 낭독 음성으로 학습한 화자 검증 모델은 전화 음성에서 실패할 수 있습니다. 영어 음색 전이에 맞춰 조정한 음성 복제 모델은 성조 언어에서 명료도를 잃을 수 있습니다.

모든 경우에 이기는 단일 모델은 없으므로, 처음부터 하나를 정해 두는 것은 추측일 뿐입니다.

이 패밀리의 각 라이브러리는 하나의 작업을 선택하고, 공개된 여러 독립 모델을 하나의 인터페이스 뒤에 감쌉니다. 따라서 엔진을 바꾸는 일은 코드를 다시 쓰는 것이 아니라 한 줄만 고치면 됩니다.

`audiosronnx`는 두 가지 작업, 즉 잡음 제거와 대역폭 확장(8 kHz 전화 음성 같은 협대역 녹음을 더 풍부하게 들리는 높은 샘플링 레이트의 신호로 바꾸는 것)을 두 개의 로더로 분리하며, 각 로더는 여러 엔진을 지원합니다.

```python
from audiosronnx import load_denoise, load_sr

clean, rate = load_denoise("dpdfnet").denoise("noisy_call.wav")   # remove noise
wide, _ = load_sr("lavasr").upscale(clean, rate)                  # extend to 48 kHz
```

`load_denoise`는 현재 10개의 잡음 제거 모델(`dpdfnet`, `mossformer2`, `frcrn`, `mpsenet`, `gtcrn`, `cmgan`, `metadenoiser`, `mossformergan`, `voicefixer`, `deepfilternet`)을 등록하고 있으며, 크기는 0,54 MB부터 415 MB까지, 라이선스도 다양합니다. `load_sr`은 7개의 대역폭 확장 모델(`lavasr`, `novasr`, `flowhigh`, `hifiganbwe`, `apbwe`, `sidon`, `callenhancer`)을 등록합니다.

측정한 모든 항목에서 다른 엔진에 뒤지는 모델도 레지스트리에 그대로 남겨 두므로, 공개된 벤치마크 결과를 언제든 재현할 수 있습니다.

`voiceclonnx`는 음성 복제에도 같은 접근을 취합니다. 텍스트를 거치지 않고, 기존 녹음의 목소리를 다른 참조 화자처럼 들리도록 변환하는 작업입니다.

```python
from voiceclonnx import VoiceCloner

cloner = VoiceCloner(engine="facodec")
out = cloner.clone_voice("source.wav", "reference.wav", "out.wav")
```

10개의 엔진(`facodec`, `openvoice`, `chatterbox`, `triaan`, `cosyvoice`, `bicodec`, `knnvc`, `focalcodec`, `lscodec`, `rvc`)이 등록되어 있으며, kNN 특징 교체, 분해형 코덱, 플로 매칭, 음색 전이, AR 코덱-LM, 화자 분리 코덱의 여섯 가지 서로 다른 모델 계열에 걸쳐 있습니다.

각 엔진은 공개된 명료도 및 화자 유사도 수치와 함께 제공되므로, 엔진 선택은 동전 던지기가 아니라 비교입니다.

`vadonnx`는 같은 패턴을 음성 활동 감지, 즉 오디오 스트림의 어느 부분에 음성이 들어 있는지 판별하는 작업에 적용합니다.

```python
from vadonnx import load_vad

vad = load_vad("silero")
segments = vad.get_speech_segments(audio, sample_rate=16000)
# -> [SpeechSegment(start=0.32, end=2.27), SpeechSegment(start=3.27, end=4.45), ...]
```

6개의 모델 계열(`silero`, `marblenet`, `pyannote`, `fsmn`, `speechbrain`, `ten`)이 등록되어 있으며, 선언적인 `IOSignature` 덕분에 하나의 범용 엔진으로 대부분을 구동하거나 임의의 사용자 정의 `.onnx` VAD 파일을 지정할 수 있습니다.

`speakeronnx`는 **화자 임베딩**, 즉 무엇을 말했는지와 무관하게 누가 말하는지를 요약하는 고정 길이 벡터를 추출하고, 두 임베딩을 코사인 유사도로 비교해 두 클립이 같은 화자인지 확인합니다.

```python
from speakeronnx import SpeakerEmbedder, cosine

embedder = SpeakerEmbedder(model="wespeaker-resnet34")
alice1 = embedder.embed("alice_clip1.wav")
alice2 = embedder.embed("alice_clip2.wav")
print(cosine(alice1, alice2))   # e.g. 0.82 - same speaker
```

네 가지 아키텍처 계열(WeSpeaker, CAM++, ERes2Net, ReDimNet)에 걸쳐 9개의 모델을 등록하고 있으며, 임베딩 차원과 라이선스가 함께 공개되어 있습니다.

`stressonnx`는 TTS 프런트엔드를 위해 단어 강세를 결정합니다. 단어의 어느 음절에 강세가 오는지는 많은 언어에서 철자로 드러나지 않는 정보입니다(러시아어 *за́мок*(성)과 *замо́к*(자물쇠)는 모든 글자가 같습니다). 러시아어용 신경망 파이프라인, 우크라이나어와 벨라루스어용 두 번째 파이프라인, 그리고 신경망 추론 없이 26개 언어를 지원하는 규칙·어휘 기반 백엔드가 등록되어 있습니다.

```python
from stressonnx import stress

stress("старинный замок стоит на горе", "ru")
# 'стари́нный за́мок сто́ит на горе́'
```

`phoonnx`는 텍스트를 음소화(철자로 쓰인 단어를 TTS 모델이 입력으로 받는 소리 단위로 변환)하고, 17개의 등록된 합성 엔진과 여러 생태계(네이티브 phoonnx, Piper, Mimic3, Coqui, MMS, Transformers)에서 내보낸 음성으로 음성 합성을 수행합니다.

```python
import wave
from phoonnx.voice import TTSVoice

voice = TTSVoice.load("model.onnx", "model.json")
with wave.open("hello.wav", "wb") as wav_file:
    voice.synthesize_wav("Hello world!", wav_file)
```

`phoonnx.js`는 같은 토크나이저 경로를 `onnxruntime-web`을 통해 브라우저로 가져오며, `precise-onnx-js`는 웨이크 워드 감지(MFCC 특징 추출과 ONNX 분류기로 구성되며 Mycroft Precise 모델과 호환)를 JavaScript로 이식합니다. 둘 다 서버가 필요 없습니다.

```ts
import { loadVoice, synthesizeWav } from "phoonnx";
import { getVoice } from "phoonnx/voices";

const voice = await loadVoice(getVoice("phoonnx_eu-ES_dii_unicode")!);
const blob = await synthesizeWav(voice, "Kaixo mundua!");
```

`audiosronnx`(공개 모델 18개)와 `voiceclonnx`(공개 모델 10개)의 가중치는 [TigreGótico Hugging Face 조직](https://huggingface.co/TigreGotico)에서 별도로 내려받을 수 있으며, 처음 사용할 때 받아 로컬에 캐시합니다. 따라서 다른 엔진을 고르는 일은 재배포가 아니라 설정 변경입니다.

## 실제로 어떤 엔진이 더 나은지 측정하기

여러 엔진을 하나의 API 뒤에 등록하는 것은, 주어진 입력에 어느 엔진이 실제로 더 나은지 알 수 있을 때만 의미가 있습니다. 이를 위한 것이 `speechonnxmetrics`입니다. 같은 `numpy` + `onnxruntime` 제약 위에 만든 지표 라이브러리이므로, 모델을 평가하는 데 추가로 설치할 것이 없습니다.

지표는 세 종류로 나뉩니다. **무참조 MOS** 추정기(UTMOS, DNSMOS, NISQA, SIGMOS)는 비교할 깨끗한 참조 없이도 **Mean Opinion Score**, 즉 청취자 패널이 클립에 매길 1~5점의 자연스러움 점수를 예측합니다.

**참조 기반 지표**(STOI, 단시간 객관적 명료도, SI-SDR, 스케일 불변 신호 대 왜곡비, MCD, 멜 켑스트럼 왜곡)는 대응하는 깨끗한 참조가 필요하며, 출력이 그 참조에 얼마나 가까운지를 측정합니다. **ASR 기반 텍스트 지표**인 WER(단어 오류율)과 CER(문자 오류율)은 출력에 음성 인식기를 돌려 전사 결과를 기대 텍스트와 비교하므로, 소리는 멀쩡한데 엉뚱한 말을 하는 경우를 잡아냅니다.

```python
import speechonnxmetrics as s

print(s.score("degraded.wav", ["utmos"]))
# -> {'utmos': 4.41...}

print(s.score("clone_output.wav", ["stoi", "mcd", "si_sdr"], ref="source.wav"))
# -> {'stoi': 0.662..., 'mcd': 10.459..., 'si_sdr': -26.937...}
```

이렇게 하면 엔진 선택이 청취 테스트에서 표로 바뀝니다. `voiceclonnx`는 10개의 복제 엔진에 대해 바로 그런 비교를 공개합니다. 각 엔진의 원본 전사 대비 WER과 별도의 화자 유사도 점수를 제공하므로, "facodec은 WER 0%를 보인다"거나 "lscodec은 WER을 희생하는 대신 더 강한 음색 전이를 얻는다"는 말은 인상이 아니라 측정된 주장입니다.

여기에 언어와 녹음 조건까지 곱해지면 수동 비교는 더 이상 현실적이지 않습니다. 객관적인 지표가 있어야 10개 엔진 레지스트리를 관리할 수 있습니다.

## 어디에 유용한가

GPU를 볼 일이 없는 하드웨어에서 오프라인 음성 처리(녹음 정리, 음성 복제, 화자 감지, 음성 합성)가 필요하다면, 찾아야 할 모습은 이렇습니다. 런타임 의존성이 작고, 고정된 기본값 하나 대신 공개된 여러 모델 중에서 고를 수 있으며, 어느 것이 내 경우에 실제로 맞는지 측정할 방법이 있는 구성입니다.

위의 모든 라이브러리는 `pip install` 한 번이면 설치되며, 코드 수준에서는 MIT 또는 Apache 라이선스입니다(개별 모델 가중치는 각자의 업스트림 라이선스를 따르며, 엔진별로 문서화되어 있습니다). 노트북, 서버, Raspberry Pi 어디서든 똑같이 동작합니다.

[/contact](/contact)를 통해 문의하시거나, [/services](/services)에서 우리가 만드는 다른 것들을 확인해 보세요.
