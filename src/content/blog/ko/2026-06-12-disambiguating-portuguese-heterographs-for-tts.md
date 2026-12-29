---
title: "바르게 말하기: TTS를 위한 포르투갈어 이음 동철어 구별"
description: "포르투갈과 브라질의 많은 포르투갈어 단어는 철자는 하나인데 발음이 두 가지이며, 의미가 모음을 정합니다. 모음이 틀리면 TTS 음성은 다른 단어를 말합니다. bifonia는 의미를 고르고, 어떤 모음을 읽을지 모든 음소 변환기에 알려 주는 악센트 부호를 씁니다. 이 부호를 쓰면 세 음소 변환기가 테스트 문장의 92~96%에서 강세 모음을 바르게 읽습니다."
date: 2026-06-12
lang: ko
updated: 2026-12-01
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Datasets"
  - "Portuguese"
  - "TTS"
  - "Grapheme-to-Phoneme"
  - "NLP"
  - "Accessibility"
  - "FOSS"
draft: false
---

## 바르게 말하기: TTS를 위한 포르투갈어 이음 동철어 구별

텍스트 음성 변환(TTS) 음성이 "Tenho sede"를 읽으면, 포르투갈어 청자는 *갈증*을 들을 것으로 기대합니다. 하지만 같은 철자 `sede`는 *본사*라는 뜻도 될 수 있고, 두 단어의 모음은 다릅니다. 모음이 틀리면 음성은 이상하게 들리기만 하는 것이 아닙니다. 다른 단어를 말합니다. 화면을 읽기 위해 TTS를 쓰는 사람에게 이것은 분명한 말과 혼란의 차이입니다.

이것은 프런트엔드 문제입니다. 신경망 보코더가 소리로 오디오를 만들기 전에, grapheme-to-phoneme 단계가 단어에 어떤 소리를 줄지 정합니다. 더 좋은 보코더로는 고칠 수 없습니다. 프런트엔드가 틀린 발음을 고르면, 음성은 틀린 단어를 또렷하게 말합니다.

### 이음 동철어: 철자 하나, 소리 둘, 의미 둘

포르투갈과 브라질의 포르투갈어에는 철자는 하나이고 발음이 두 가지인 단어가 많습니다. 차이는 *열린* 모음인가 *닫힌* 모음인가이며, 이를 정하는 것은 문법만이 아니라 **의미**입니다. 몇 가지 예:

| 단어 | 의미 | 표시된 형태 | 모음 |
| :--- | :--- | :--- | :--- |
| `sede` | *갈증* | **sêde** | 닫힌 e, `ˈsedɨ` |
| `sede` | *본사* | **séde** | 열린 e, `ˈsɛdɨ` |
| `forma` | *틀, 빵 굽는 틀* | **fôrma** | 닫힌 o, `ˈfoɾmɐ` |
| `forma` | *모양, 방법* | **fórma** | 열린 o, `ˈfɔɾmɐ` |
| `molho` | *소스* | **môlho** | 닫힌 o, `ˈmoʎu` |
| `molho` | *다발* | **mólho** | 열린 o, `ˈmɔʎu` |
| `colher` | *따다* (동사) | **colhêr** | 닫힌 e, `kuˈʎeɾ` |
| `colher` | *숟가락* (명사) | **colhér** | 열린 e, `kuˈʎɛɾ` |

곡절 부호(ê, ô)는 닫힌 모음을, 양음 부호(é, ó)는 열린 모음을 나타냅니다. `sede`, `forma`, `molho`의 두 의미는 모두 명사입니다.

단순한 TTS 프런트엔드는 각 철자에 발음 하나만 줍니다. *갈증*을 항상 *본사*의 모음으로 읽고, 청자는 틀린 단어를 듣습니다.

### 품사만으로는 부족한 이유

품사 태거는 명사 `colher`와 동사 `colher`를 구별합니다. 하지만 품사가 같은 두 의미는 구별하지 못합니다. *갈증*과 *본사*는 둘 다 명사이므로 태거는 둘에게 같은 레이블을 줍니다. `forma`와 `molho`에서도 같은 문제가 생깁니다. 발음은 의미를 따르므로, 프런트엔드는 의미를 골라야 합니다.

### bifonia가 하는 일

[bifonia](https://github.com/TigreGotico/bifonia)는 작은 Python 라이브러리입니다. 문장을 읽고, 규칙으로 각 동철어의 의미를 고르고, 그 의미에 필요한 악센트 부호를 씁니다:

```python
from bifonia import add_extra_diacritics

add_extra_diacritics("Depois da corrida tinha tanta sede.", "pt-PT")
# 'Depois da corrida tinha tanta sêde.'
add_extra_diacritics("A sede da empresa fica em Lisboa.", "pt-PT")
# 'A séde da empresa fica em Lisboa.'
add_extra_diacritics("O molho de tomate.", "pt-PT")
# 'O môlho de tomate.'
add_extra_diacritics("Dá-me uma colher.", "pt-PT")
# 'Dá-me uma colhér.'
```

부호가 곧 출력입니다. *sêde*와 *séde*는 각각 발음이 하나뿐이므로, 표준 포르투갈어 악센트를 읽는 음소 변환기는 이제 올바른 모음을 읽습니다. bifonia는 음소 변환기를 대체하지 않습니다. 어떤 음소 변환기 앞에도 놓입니다.

bifonia는 브라질 포르투갈어에서도 작동합니다. 162개 단어 대부분에서 브라질은 같은 모음에 같은 대립을 유지합니다. 브라질이 다른 경우에는 `lang="pt-BR"`이 브라질 부호를 적용합니다. 예를 들어 브라질 포르투갈어의 *soma*는 두 의미 모두 닫힌 모음입니다:

```python
add_extra_diacritics("Ele soma os números.", "pt-PT")
# 'Ele sóma os números.'
add_extra_diacritics("Ele soma os números.", "pt-BR")
# 'Ele sôma os números.'
```

### 데이터

Hugging Face의 두 데이터셋이 bifonia를 테스트합니다. 각 행은 단어, 그 의미, 그 의미의 발음을 레이블로 가집니다. 레이블은 언어 모델 에이전트가 썼으며, 사람이 직접 레이블을 달지 않았습니다:

- [`bifonia-pt-homographs-gold`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-gold): 40개 단어에 대한 2,233개 문장. 각 단어의 의미마다 문장 수가 비슷합니다.
- [`bifonia-pt-homographs-wild`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-wild): 135개 단어에 대한 7,628개 실제 문장. 아래 *부호가 바꾸는 것* 섹션의 점수는 이 세트의 이전 버전(6,640개 문장)에서 나옵니다.

세 번째 세트인 [`bifonia-pt-homographs`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs)에는 159개 단어에 대한 193,481개의 레이블 문장이 있으며, 자신의 모델을 학습하려는 사람을 위한 것입니다.

이것들은 **회귀 세트**입니다. bifonia는 규칙을 사용하며, 학습된 모델이 선택을 하지 않습니다. 하지만 우리는 세트를 만들면서 이 문장들로 규칙을 조정했습니다. 그래서 세트는 대체로 순환적입니다. 높은 점수는 규칙이 이 문장들에 맞는다는 것을 보여 줍니다. 세트는 규칙 변경이 결과에 어떤 영향을 주는지 보여 줍니다. bifonia가 다른 텍스트를 얼마나 잘 읽는지는 측정하지 않습니다.

### 부호가 바꾸는 것

벤치마크는 각 문장을 세 음소 변환기에 두 번 줍니다. 한 번은 쓰인 그대로, 한 번은 bifonia 부호를 붙여서입니다. 각 문장에서 동철어의 강세 모음을 레이블된 의미의 발음과 비교합니다. 벤치마크는 문장을 유럽 포르투갈어로 읽습니다. 버전은 bifonia 0.8.3a1, orthography2ipa 7.140.4a2, espeak-ng 1.52.0, epitran 1.35.3입니다.

<picture>
  <source srcset="/blog/bifonia/accuracy-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/bifonia/accuracy-light.svg" alt="막대 그래프: 음소 변환기가 동철어의 강세 모음을 바르게 읽은 문장의 비율, bifonia 부호 없이와 있을 때. Gold 세트: orthography2ipa 0.50에서 0.96, espeak-ng 0.77에서 0.96, epitran 0.62에서 0.94. Wild 세트: orthography2ipa 0.38에서 0.95, espeak-ng 0.64에서 0.94, epitran 0.61에서 0.92." width="900" loading="lazy">
</picture>

| 세트 | 음소 변환기 | bifonia 없이 | bifonia 사용 |
| :--- | :--- | ---: | ---: |
| gold | orthography2ipa | 49.7% | **96.4%** |
| gold | espeak-ng | 77.1% | **96.4%** |
| gold | epitran | 61.8% | **93.6%** |
| wild | orthography2ipa | 38.3% | **95.4%** |
| wild | espeak-ng | 64.5% | **93.6%** |
| wild | epitran | 60.5% | **92.3%** |

부호가 없으면 각 음소 변환기는 철자마다 모음 하나만 읽으므로, 두 의미 중 하나에서는 틀립니다. 부호가 있으면 orthography2ipa와 espeak-ng는 악센트가 있는 모음을 바르게 읽습니다. epitran은 ó와 ô는 바르게 읽지만 é를 닫힌 모음으로 읽으므로, `sede`와 `colher`에서 나는 일부 오류는 부호가 아니라 epitran 때문입니다. 나머지 오류는 틀린 부호와, 부호가 있어도 음소 변환기가 틀리게 읽는 단어에서 나옵니다.

이것은 표본 내 수치입니다. 규칙은 같은 문장으로 조정되었습니다. "없이"에서 "사용"으로의 향상은 부호가 각 음소 변환기에 도움이 된다는 것을 보여 줍니다. bifonia가 조정에 쓰이지 않은 텍스트를 얼마나 잘 읽는지는 측정하지 않습니다.

wild 세트에서 bifonia가 고른 의미는 91.9%의 문장에서 맞습니다. 각 단어에서 항상 가장 흔한 의미를 고르면 52.7%가 나옵니다. 두 수치 모두 bifonia 저장소의 `scripts/benchmark_ood.py` 스크립트에서 나옵니다.

### 왜 중요한가

올바른 발음은 기본 요건입니다. 시각 장애 사용자와 음성만 쓰는 사용자는 화면 낭독기와 음성 비서로 텍스트를 읽습니다. 흔한 단어를 틀리게 말하는 프런트엔드는 모든 문장을 덜 분명하게 만듭니다. 프런트엔드가 올바른 의미를 고르면, 음성은 텍스트가 뜻하는 바를 말합니다.

bifonia는 작고, 빠르고, 개방형입니다. GPU도, 모델 다운로드도, 네트워크 호출도 필요 없으며, 어떤 포르투갈어 음소 변환기 앞에서도 작동합니다.

### 사용해 보기

`pip install --pre bifonia`로 라이브러리를 설치하거나, 브라우저에서 [bifonia 데모](https://huggingface.co/spaces/TigreGotico/bifonia)를 사용하세요. 소스는 [GitHub](https://github.com/TigreGotico/bifonia)에 있습니다. bifonia는 **[Classical NLP for Portuguese](/blog/2026-02-28-classical-nlp-for-portuguese-syllables-and-phonemes)**와 **[grapheme-to-IPA stack for 350+ languages](/blog/2026-01-15-grapheme-to-ipa-for-350-languages)**의 포르투갈어 음성학 작업의 한 부분입니다.
