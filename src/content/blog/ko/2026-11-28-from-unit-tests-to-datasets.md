---
title: "단위 테스트에서 데이터셋으로"
description: "우리 언어 라이브러리의 테스트 파일에는 수천 개의 예문이 쌓였습니다. 우리는 그 행들을 공개 Hugging Face 데이터셋으로 옮겼고, 테스트는 고정된 리비전의 데이터셋을 읽습니다. 옮긴 이유, 테스트가 데이터셋을 사용하는 방식, 네 가지 데이터셋의 내용, 그리고 이 데이터셋이 무엇이 아닌지를 설명합니다."
date: 2026-11-28
lang: ko
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "datasets"
  - "testing"
  - "numtag"
  - "chronologia"
  - "orthography2ipa"
draft: false
---

언어 라이브러리의 테스트는 문장 하나와 라이브러리가 내놓아야 하는 답으로 이루어집니다. [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text)는 "duas dúzias"를 24로 읽어야 합니다. [chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars)는 "next Tuesday"를 정확한 하나의 날짜로 읽어야 합니다. orthography2ipa는 "O peixe está fresco"를 `u ˈpɐjʃɨ ʃˈta ˈfɾɛʃku`로 바꿔야 합니다.

문장마다 테스트 하나를 두는 방식은 문장이 수십 개일 때는 잘 작동합니다. 그러나 우리 라이브러리에는 여러 언어에 걸쳐 수만 개의 문장이 있습니다. 이 규모에서는 테스트 파일이 문제를 일으킵니다.

- 행이 코드 저장소 안에 있어서 프로젝트 밖에서는 아무도 찾거나 사용하지 못합니다.
- 저장소마다 공유되는 행의 사본을 따로 가지고 있어서 사본들이 서로 어긋납니다.
- 문장별 통과/실패 결과만으로는 변경의 전체적인 효과를 알 수 없습니다. 규칙 하나를 고치면 40개 문장이 고쳐지고 3개가 깨질 수 있는데, 43개의 테스트 결과 목록으로는 이 균형이 보이지 않습니다.

그래서 우리는 행을 테스트 파일에서 꺼내 공개 데이터셋으로 옮겼습니다.

## 테스트가 데이터셋을 읽는 방식

각 데이터셋은 Hugging Face에 있으며 언어마다 파일이 하나씩 있습니다. 테스트는 데이터셋의 최신 버전을 읽지 않고, 전체 해시로 지정한 정확히 하나의 커밋을 읽습니다. numtag 테스트 스위트는 이 해시를 작은 JSON 파일에 보관합니다.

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

테스트는 해당 리비전을 한 번 내려받아 캐시에 저장합니다. 그런 다음 행의 그룹마다 라이브러리의 점수를 계산합니다. 읽기의 경우 한 그룹은 하나의 언어, 하나의 숫자 종류, 하나의 출처 등급입니다. 숫자를 다시 단어로 쓰는 경우 한 그룹은 하나의 언어, 하나의 숫자 종류, 그리고 표준형 또는 변이형입니다. 각 그룹에는 하한선이 있고, 점수가 하한선보다 낮으면 테스트가 실패합니다.

해시를 고정하면 테스트를 반복해서 같은 결과로 실행할 수 있습니다. 저장소에서 아무것도 바꾸지 않았는데 데이터셋의 변경 때문에 테스트가 실패하는 일은 없습니다. 새 버전의 데이터셋을 쓰려면 개발자가 해시를 바꾸고, 하한선을 다시 측정하고, 그 차이를 읽습니다. 이 차이가 이 방법의 핵심입니다. 새 행이 라이브러리에 대해 무엇을 알려 주는지를 그룹별로 보여 주기 때문입니다.

## 네 가지 데이터셋의 내용

| 데이터셋 | 행 수 | 언어 태그 수 | 한 행의 내용 |
| :--- | ---: | ---: | :--- |
| [numtag-benchmark](https://huggingface.co/datasets/TigreGotico/numtag-benchmark) | 리비전 `b8295e5` 기준 3.510 | 12 | 단어로 쓴 숫자 하나가 들어 있는 문장, 그 값, 종류, 위치 |
| [chronologia-benchmark](https://huggingface.co/datasets/TigreGotico/chronologia-benchmark) | 약 96.000 | 55 | 문장, 기준 시각, 그 문장이 가리키는 날짜 또는 날짜 없음 |
| [o2i-words-benchmark](https://huggingface.co/datasets/TigreGotico/o2i-words-benchmark) | 10.134.169 | 380 | 단어와 IPA 발음 |
| [o2i-sentences-benchmark](https://huggingface.co/datasets/TigreGotico/o2i-sentences-benchmark) | 5.060 | 176 | 문장과 그 발음, 단어 경계를 넘나드는 규칙 포함 |

행은 서로 다른 곳에서 옵니다.

- **numtag와 chronologia.** 문장은 언어 모델이 썼습니다. 다만 chronologia의 1.049개 행은 자체 코퍼스 테스트에서 가져온 것입니다. 답은 모델이나 파서에서 나오지 않습니다. 날짜의 경우 답은 고정된 기준 시각에서 계산한 달력 산술입니다. numtag의 경우 모델이 두 번째 단계에서 각 문장을 검증했습니다. 일부 행은 CLDR 숫자 규칙 같은 인용된 출처의 단어와도 일치하며, 그런 행에는 `gold` 표시가 붙습니다.
- **orthography2ipa.** 각 행은 이름이 밝혀진 하나의 출처에서 오며, `tier` 열이 그 출처의 등급을 나타냅니다. 등급은 음운론자와 방언학자가 발표한 발음에서 시작해 사전과 Wiktionary를 거쳐, 모델이 교정한 행과 기계 출력까지 이어집니다. 문장 데이터셋에는 전문가가 만든 행 874개와 모델이 교정한 행 4.186개가 있습니다.

## 이 데이터셋이 아닌 것

이 네 가지 데이터셋은 **회귀 테스트용 데이터셋**입니다. 정확도 벤치마크가 아닙니다.

우리 라이브러리는 이 행들에 맞춰 조정되어 있습니다. 행 하나가 실패해서 규칙을 작성하고, 그러면 그 행은 통과합니다. 라이브러리를 만든 데이터셋에서 얻은 점수는 라이브러리가 그 데이터셋에 얼마나 잘 맞는지를 말해 줄 뿐, 본 적 없는 텍스트를 얼마나 잘 읽는지는 말해 주지 않습니다. 또한 모델이 쓴 문장은 실제 텍스트보다 깔끔하고 규칙적입니다.

그래서 각 데이터셋 카드는 이 경고로 시작하며, 우리는 이 데이터셋을 한 가지 용도로만 씁니다. 두 버전 사이에서 변경이 어떤 효과를 내는지 확인하는 것입니다. 정확도를 주장할 때는 NeMo 텍스트 정규화 테스트 케이스나 NTREX 번역 데이터셋처럼 라이브러리가 본 적 없는 데이터를 사용합니다.

orthography2ipa 데이터셋에는 정직한 사용을 위한 도구가 하나 더 있습니다. `tuned_on` 열은 규칙을 조정하는 데 사용된 행을 표시하고, `split` 열은 그 행들을 `dev`에 넣습니다. 임계값은 `dev`에서 보정하고, `test`에서 측정하며, 등급마다 따로 점수를 내십시오.

## 활용 방법

`datasets` 라이브러리로 언어 하나를 불러옵니다.

```python
from datasets import load_dataset

rows = load_dataset("TigreGotico/o2i-sentences-benchmark", "pt-PT-x-porto", split="test")
print(rows[1]["text"], rows[1]["ipa"])
```

```
Viva a vida vivida ˈbibɐ ɐ ˈbidɐ biˈbidɐ
```

포르투 행은 포르투갈 북부에서 /v/와 /b/가 합쳐지는 현상을 보여 줍니다. 이는 문장 데이터셋에 있는 38개 포르투갈어 변종 중 하나입니다.

활용 예는 다음과 같습니다.

- **자신의 라이브러리 테스트.** 리비전을 고정하고, 파서나 음소 변환기의 점수를 그룹별로 계산해 변경마다 어떤 효과가 있는지 확인합니다.
- **방언 비교.** o2i 데이터셋에는 아메리카와 스페인의 스페인어 변종 55개처럼 지역 변종별 설정이 따로 있습니다.
- **우리의 오류 찾기.** 라이브러리가 실패하는 행은 라이브러리의 결함을 보여 줍니다. 행 자체가 틀렸다면 데이터의 결함을 보여 줍니다. 둘 다 유용한 제보입니다.

numtag-benchmark와 chronologia-benchmark는 Apache-2.0 라이선스입니다. o2i 데이터셋은 `licence` 열에 행마다 라이선스를 표시합니다. 단어 데이터셋의 일부 행은 비상업 라이선스이므로, 상업적 이용 권한이 필요하면 이 열로 필터링하십시오.

브라우저에서 직접 사용해 볼 수 있습니다. [numtag](https://huggingface.co/spaces/TigreGotico/numtag), [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia), [orthography2ipa](https://huggingface.co/spaces/TigreGotico/orthography2ipa).
