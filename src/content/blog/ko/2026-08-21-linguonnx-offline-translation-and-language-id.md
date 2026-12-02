---
title: "linguonnx: ONNX 기반 오프라인 번역과 언어 식별"
description: "linguonnx는 torch나 클라우드 없이 CPU에서 텍스트를 번역하고 언어를 식별합니다. int8 번역 모델 225개와 언어 식별 모델 6개, 라우팅 가능한 언어 592개를 지원하며, 단일 모델이 언어쌍을 다루지 못할 때는 라우터가 작은 모델을 연결합니다."
date: 2026-08-21
lang: ko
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

빌바오의 음성 비서가 포르투갈어로 질문을 받았는데, 답은 바스크어로 해야 합니다. 한 연구자는 GPU 없는 노트북에서 카빌어 텍스트 코퍼스를 번역해야 합니다. 한 병원은 환자 기록을 클라우드 번역 서비스로 보낼 수 없습니다. 어느 경우든 가장 먼저 같은 세 가지 질문이 나옵니다. 이 텍스트는 어떤 언어인가, 어떤 모델이 번역하는가, 그리고 그 모델을 여기서 오프라인으로 CPU에서 돌릴 수 있는가.

대부분의 언어쌍에는 전용 모델이 없습니다. 영어-포르투갈어, 영어-바스크어 모델은 좋은 것이 있지만, 포르투갈어-바스크어 모델은 드뭅니다. NLLB-200, MADLAD-400 같은 대형 다국어 모델은 수백 개 언어를 다루지만 크기가 수 기가바이트에 이르고, 일부는 상업적 사용을 금지하는 라이선스를 가집니다. 작은 호스트에는 선택 기준이 필요합니다. 일을 해낼 수 있는 가장 작은 모델, 직접 모델이 없을 때 이어 붙일 작은 모델들의 사슬, 그리고 충분히 좋은 것이 없을 때의 명확한 거부입니다.

[**linguonnx**](https://github.com/TigreGotico/linguonnx)가 이 선택을 해 줍니다. `onnxruntime` 위에서 CPU로 오프라인 기계 번역과 언어 식별을 수행하는 Python 라이브러리입니다. torch는 어디에서도 쓰지 않습니다. 인코더-디코더 생성 루프, 빔 서치, KV 캐시를 모두 원시 ONNX 그래프에 맞춰 직접 작성했습니다.

```bash
uv pip install --prerelease=allow linguonnx
```

모든 수치와 출력은 linguonnx 0.26.5a2 기준입니다.

```python
from linguonnx import load_translator, load_detector

tx = load_translator()
print(tx.translate("bom dia, como estás?", src="pt", tgt="en"))
# 'Good morning, how are you?'   via opus-mt-pt-en-int8, 172 MB

det = load_detector()
print(det.detect("Egun on, zer moduz?"))    # 'eu'
```

라이선스는 Apache-2.0이며, 요청하지 않은 모델은 내려받지 않습니다.

## 제공하는 것

레지스트리에는 번역 항목 453개(대부분의 모델에 대한 fp32와 int8)와 언어 식별 항목 12개가 있습니다. `load_translator()`의 기본값은 int8이므로, 기본 설치에서 라우팅 대상이 되는 것은 양자화된 번역 모델 225개와 양자화된 분류기 6개입니다. 모두 HuggingFace의 [`TigreGotico/`](https://huggingface.co/TigreGotico) 아래에 공개된 ONNX 변환본입니다.

기본 그래프에서 라우팅 가능한 언어는 592개입니다.

분류기 6개는 fastText 모델 다섯 개(GlotLID, fastText의 `lid.176`, OpenLID, OpenLID-v2, NLLB의 `lid218e`)와 XLM-R 트랜스포머인 AfroLID를 ONNX로 내보낸 것입니다. GlotLID는 2102개의 *변종*에 레이블을 붙이므로, 구어체 아랍어는 나즈드어(`ars`)로, 중국어는 광둥어로 나올 수 있습니다. 방언 식별을 원할 때는 그대로 쓰면 되고, 원하지 않을 때는 `collapse_varieties=True`를 쓰면 됩니다.

## 모델이 없는 언어쌍은 모델의 사슬이 된다

대부분의 언어쌍에는 이중 언어 모델이 없습니다. 라우터는 모델을 고정된 간선이 아니라 역량의 집합으로 보고, 필요하면 여러 홉을 이어 붙입니다.

```python
tx = load_translator(prefer="dedicated", max_model_mb=500, oversize_fallback=True)

route = tx.route("pt", "eu")
print(route.model_ids)   # ('opus-mt-pt-en-int8', 'mt-hitz-en-eu-int8')
print(route.pivots)      # ('en',) — it went through English
```

이 정책에서 포르투갈어에서 바스크어로의 번역은 영어를 거치며, 두 개의 작은 모델(OPUS-MT 모델과 HiTZ 모델)을 사용합니다. 피벗은 절대 조용히 일어나지 않습니다. `Route`가 번역 결과와 함께 돌아오고, 어떤 모델을 썼는지, 어떤 언어를 거쳤는지 알려 줍니다.

경로는 언어쌍에 대해 고정된 사실이 아닙니다. 호출자의 제약이 레지스트리에 가한 결과일 뿐입니다. 크기 예산이나 홉 선호를 바꾸면 같은 언어쌍이 다른 언어를 피벗으로 쓸 수도 있고, 큰 다국어 모델 하나를 통한 단일 홉으로 줄어들 수도 있습니다. 어느 쪽을 받았는지는 `Route`가 알려 줍니다.

순위는 그 언어를 소유한 기관을 우선합니다. 바스크어는 HiTZ, 갈리시아어는 Proxecto Nós, 카탈루냐어는 Projecte AINA, 인도 계열 언어쌍은 AI4Bharat, 서아프리카 언어쌍은 Masakhane, 핀우그리아어는 TartuNLP가 학습합니다. 전문 기관의 모델은 일반 다국어 모델과 동점일 때 이깁니다.

## 정책은 인덱싱 시점이 아니라 런타임에

이것이 레지스트리의 설계 원칙입니다. 레지스트리는 크기, 라이선스, 점수와 상관없이 공개된 모든 모델을 나열합니다. 필터링과 순위 매기기는 런타임에, 호출자의 프로세스 안에서, 호출자의 규칙에 따라 이루어집니다. 인덱스가 빼 버린 모델은 선택할 방법이 아예 없으므로, 인덱스는 아무것도 빼지 않습니다.

호출자는 `load_translator`로 정책을 정합니다. `max_model_mb`, `oversize_fallback`, `count_cached_as_free`, `prefer`, `max_hops`, `precision`, `model_cache_size`, `exclude_flagged`, `min_chrf`가 있고, 모두 호출마다 덮어쓸 수도 있습니다.

## 크기 상한은 작은 모델을 선호할 뿐, 언어를 지우지 않는다

작은 호스트에는 크기 예산이 가장 먼저 떠오르는 조절 수단이지만, 가장 먼저 떠오르는 구현은 틀립니다. 필터로 쓰면 `max_model_mb=500`은 새로 설치한 환경에서 라우팅 가능한 언어를 592개에서 235개로 깎습니다. 롱테일 언어는 큰 다국어 모델 안에 있고, 작은 모델의 어떤 사슬도 그것을 대체하지 못하기 때문입니다.

이미 로컬 캐시에 있는 모델은 예산에서 0 MB로 계산됩니다(`count_cached_as_free=True`, 기본값). 그래서 캐시된 모델이 있는 호스트는 같은 예산으로 더 많은 언어를 라우팅합니다.

`oversize_fallback=True`는 예산을 필터가 아니라 선호로 바꿉니다.

```python
tx = load_translator(max_model_mb=500, oversize_fallback=True)

print(tx.route("en", "ca").model_ids)        # ('opus-mt-en-ca-int8',)    157 MB
print(tx.route("en", "tt").model_ids)        # ('madlad400-3b-mt-int8',) 4945 MB
print(tx.route("en", "tt").waived_size_cap)  # 500
print(len(tx.available_languages))           # 592, not 235
```

영어에서 카탈루냐어로는 작은 모델이 있으므로 작은 모델을 그대로 씁니다. 영어에서 타타르어로는 MADLAD로 올라갑니다. 타타르어에 닿는 작은 모델도, 작은 모델의 사슬도 없어서, 대안이 더 싼 경로가 아니라 경로 없음이기 때문입니다. `waived_size_cap`은 경로가 어떤 상한을 넘어서도록 허용되었는지 알려 주므로, 500 MB를 예산으로 잡은 호스트는 4945 MB를 내려받았다는 사실을 알 수 있습니다.

네 가지 규칙이 이것을 정직하게 유지합니다. 더 넓은 탐색은 빈 결과가 나온 언어쌍에만 실행됩니다. 상한은 모델 크기 한 단계씩만 올라가므로, NLLB-200과 MADLAD가 모두 지원하는 언어쌍은 NLLB-200을 받습니다. 상한은 경로가 아니라 모델 하나에 적용되므로, 237 MB 모델 두 개로 된 2홉 사슬은 상한이 있는 일반 탐색에서 찾습니다. 그리고 상승은 다운로드 예산을 절대 넘지 않습니다.

## 라우팅 가능하다고 쓸 만한 것은 아니다

`madlad400-3b-mt`는 추바시어를 지원합니다. 그런데 `en -> cv`를 요청하면 러시아어로 답합니다. `"Good day, my friend."`가 `"Добрый день, мой друг."`로 돌아옵니다. 라우팅은 올바릅니다. 추바시어 태그는 별개의 SentencePiece 토큰입니다. 그런데도 모델은 엉뚱한 언어로 씁니다.

그래서 레지스트리 항목에는 `language_flags`가 있어, 언어 하나하나에 대해 그 근거가 되는 관찰을 함께 적습니다. 입력, 출력, 탐지기의 판정(`glotlid=ru`), 날짜, 방법입니다. 추바시어는 라우팅 가능하지만 쓸 만하지 않으며, 레지스트리는 둘 다 기록합니다. 라우터는 이 플래그에 따라 동작합니다. `route("en", "cv")`는 `NoRouteError`를 일으키고, 메시지에 플래그가 명시됩니다. `madlad400-3b-mt-int8 covers cv but is flagged: answers in ru`.

모델 전체의 품질도 같은 방식으로 기록합니다. `quality` 필드는 **사람이 만든** FLORES-200 devtest 참조 번역에 대한 chrF 점수를 담고, 코퍼스, 디코딩 모드, 표본 크기를 함께 적습니다. 표본 크기가 없는 점수는 의미가 없기 때문입니다. 필드가 없으면 측정되지 않았다는 뜻이고, 이는 나쁘다는 뜻과 다르며, 측정되지 않은 모델에는 어떤 숫자도 지어내지 않습니다. 플래그는 두 가지 검사에서 붙습니다. 어느 정밀도에서든 chrF가 40 미만인 경우, 그리고 int8이 fp32보다 chrF 2점 넘게 뒤지는 경우입니다.

플래그는 레지스트리에서 아무것도 제거하지 않습니다. `exclude_flagged=True`와 `min_chrf=`가 동작할 근거를 주고, 사람에게는 읽을 이유를 줍니다.

```python
for reason in tx.quality_flag_reasons("opus-mt-az-en"):
    print(reason)
# chrF-vs-reference 25.9 is below the 40 floor (flores200-devtest, n=20)
```

레지스트리 전체 점검은 등록된 모든 모델에 실제 문장 하나를 넣어 보고, 출력이 비었거나, 공백뿐이거나, 입력과 같으면 실패 처리합니다. 샘플 문장은 원본 언어별로 손수 검수한 것이며, 샘플이 없는 언어는 다른 언어의 텍스트로 시험하지 않고 건너뜁니다.

## 다른 패키지와의 비교

linguonnx 0.26.5a2를 흔히 쓰이는 Python 패키지들과 NTREX-128로 비교했습니다. 뉴스 문장 1,997개를 사람이 128개 언어로 번역한 데이터입니다.

**언어 식별.** 39개 언어 각각 300문장:

| 패키지 | 39개 언어 | 모든 패키지가 지원하는 30개 언어 | 모델 크기 |
| :--- | ---: | ---: | ---: |
| linguonnx, GlotLID (기본값) | 0.958 | 0.994 | 405 MB |
| linguonnx, OpenLID-v2 | 0.951 | 0.987 | 292 MB |
| linguonnx, lid.176 | 0.906 | 0.979 | 32 MB |
| [lingua-py](https://pypi.org/project/lingua-language-detector/) 2.2.0 | 0.862 | 0.974 | 292 MB |
| [langdetect](https://pypi.org/project/langdetect/) 1.0.9 | 0.784 | 0.986 | 2.5 MB |

흔한 언어에서는 모든 패키지가 훌륭합니다. 차이는 롱테일에서 납니다. langdetect는 바스크어, 갈리시아어, 아이슬란드어, 페로어, 말레이어에서 한 번도 정답을 내지 못하고, lingua-py는 페로어, 갈리시아어, 네팔어, 세르비아어에서 한 번도 맞히지 못합니다. GlotLID는 갈리시아어, 페로어, 아이슬란드어, 바스크어를 0.98에서 1.00으로 읽어 냅니다. 모든 패키지가 라틴 문자로 쓴 보스니아어, 크로아티아어, 세르비아어와, 인도네시아어와 구별해야 하는 말레이어에서 약합니다.

**번역.** 영어와 9개 언어 사이의 양방향 각 100문장을 사람의 번역에 대한 chrF로 채점하고, [argos-translate](https://pypi.org/project/argostranslate/) 1.11.0과 비교했습니다.

| 언어 | linguonnx en→x | argos en→x | linguonnx x→en | argos x→en |
| :--- | ---: | ---: | ---: | ---: |
| 포르투갈어 | 58.6 | 57.7 | 63.6 | 63.6 |
| 스페인어 | 62.5 | 58.5 | 64.5 | 60.9 |
| 프랑스어 | 49.8 | 49.9 | 52.2 | 51.7 |
| 이탈리아어 | 59.0 | 58.1 | 64.4 | 63.0 |
| 독일어 | 55.6 | 57.3 | 61.4 | 61.8 |
| 네덜란드어 | 53.9 | 53.6 | 58.3 | 58.3 |
| 덴마크어 | 62.5 | 61.5 | 66.0 | 65.1 |
| 힌디어 | 28.0 | 39.6 | 39.8 | 49.3 |
| 벵골어 | 31.0 | 31.6 | 44.2 | 0.0 |

유럽 언어에서는 두 시스템의 차이가 2점 이내이며, linguonnx가 4점 앞서는 스페인어만 예외입니다. 힌디어에서는 argos-translate가 10~12점 차로 분명히 낫습니다. argos의 벵골어→영어는 문장 분리기가 벵골어에서 실패하기 때문에 모든 문장에서 실패합니다.

argos-translate는 속도도 5~10배 빠릅니다. linguonnx는 런타임(onnxruntime)이 약 75 MB이고 torch가 필요 없습니다. argos-translate는 CTranslate2, stanza, torch가 필요해서 약 1.3 GB입니다.

## 활용 방법

- **오프라인 번역.** 라이브러리를 설치하고 크기 예산을 정한 뒤, 네트워크가 없는 노트북이나 서버에서 번역합니다. 모델은 한 번 내려받으면 이후 로컬 캐시에서 실행됩니다.
- **먼저 언어를 찾기.** 텍스트, 음성 명령, 문서를 언어별 도구로 보내기 전에 `detect`를 실행합니다. GlotLID를 쓰면 답이 단순한 "아랍어"가 아니라 나즈드 아랍어 같은 방언일 수 있습니다.
- **답이 어떻게 만들어졌는지 사용자에게 보여주기.** `translate(..., return_route=True)`는 각 홉과 그 모델, 라이선스를 알려 줍니다. 비서는 포르투갈어에서 바스크어로의 답이 카탈루냐어를 거쳤다고 말해 줄 수 있습니다.
- **추측하지 않고 거부하기.** 어떤 언어쌍에 쓸 수 있는 모델이 비상업용뿐이면 기본 라우터는 `NoRouteError`를 일으키고 해당 모델을 알려 줍니다.

  ```python
  tx.route("en", "kab")
  # NoRouteError: ... excluded non-commercial model(s) cover this pair:
  #   nllb-600M, nllb-600M-int8; pass include_noncommercial
  ```

  결정은 라이선스를 눈앞에 둔 호출자가 합니다.
- **데이터셋 번역.** 코퍼스를 같은 라우터에 일괄로 넣고 행마다 경로를 보관하면, 어떤 행이 피벗 언어를 거쳤는지 알 수 있습니다.

## OpenVoiceOS에서

[`ovos-plugin-linguonnx`](https://github.com/OpenVoiceOS/ovos-plugin-linguonnx)는 이 라이브러리를 한 번의 설치로 두 개의 플러그인으로 감쌉니다. 언어 탐지기(`opm.lang.detect`, id `ovos-lang-detect-plugin-linguonnx`)와 번역기(`opm.lang.translate`, id `ovos-translate-plugin-linguonnx`)입니다. 둘 다 처음 사용할 때 모델을 불러오며, `load_detector`와 `load_translator`의 모든 인자를 `mycroft.conf`에서 지정할 수 있습니다.

나머지는 라이브러리 문서에 있습니다. 정책과 크기 예산은 [라우팅](https://github.com/TigreGotico/linguonnx/blob/dev/docs/routing.md), 레지스트리는 [모델](https://github.com/TigreGotico/linguonnx/blob/dev/docs/models.md), 등급은 [라이선스](https://github.com/TigreGotico/linguonnx/blob/dev/docs/licences.md)를 보세요. GPL-3.0과 CC-BY-NC-4.0 모델도 인덱스에 있으며, 이름을 지정해서 요청해야 합니다.
