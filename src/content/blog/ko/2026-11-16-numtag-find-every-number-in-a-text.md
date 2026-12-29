---
title: "numtag: \"Duas Dúzias\"가 2가 아니라 24인 이유"
description: "숫자는 텍스트 속에 숫자 표기, 단어, 서수, 분수, 그리고 '2 milhões e meio' 같은 혼합 형태로 숨어 있습니다. numtag는 이 모든 숫자를 찾아 정확한 값을 문자열로, 종류와 위치와 함께 돌려주고, 값을 다시 단어로 풀어 씁니다. 만든 이유, 동작 방식, 활용 방법을 소개합니다."
date: 2026-11-16
lang: ko
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "numtag"
  - "NLP"
  - "numbers"
  - "OVOS"
  - "TTS"
draft: false
---

텍스트 속 숫자는 대개 숫자 표기만으로 되어 있지 않습니다.

| 텍스트 | 값 |
| :--- | :--- |
| o vigésimo terceiro lugar (「23등」) | 23번째 |
| tenho duas dúzias de ovos (「달걀 두 다스가 있다」) | 24 |
| dreihundertzweiundvierzig Bücher | 342 |
| un milione e duecentomila | 1,200,000 |
| 2 milhões e meio | 2,500,000 |

음성 비서는 명령어에서 이런 숫자를 읽어야 합니다. 음성 합성기는 이를 다시 말로 해야 합니다. 데이터를 추출하는 스크립트는 문서에서 이를 찾아야 합니다. 어느 작업이든 정확한 값이 필요하고, 대부분은 숫자가 텍스트의 어디에 있는지도 알아야 합니다.

## 빌리언이 항상 빌리언은 아니다

리스본의 뉴스는 "um bilião de euros"라고 쓰고, 상파울루의 뉴스는 "um bilhão de reais"라고 씁니다. 두 단어는 같은 단어처럼 보이고, 영어의 "billion"과도 같아 보입니다. 하지만 같은 수가 아닙니다.

| 텍스트 | 언어 | 값 |
| :--- | :--- | ---: |
| one billion dollars | en | 1,000,000,000 |
| um bilhão de reais | pt-BR | 1,000,000,000 |
| um bilião de euros | pt-PT | 1,000,000,000,000 |
| un milliard d'euros | fr-FR | 1,000,000,000 |
| un billion | fr-FR | 1,000,000,000,000 |
| eine Billion | de-DE | 1,000,000,000,000 |

영어와 브라질 포르투갈어는 <strong>단기 척도(short scale)</strong>를 씁니다. 새 단어(billion, trillion)마다 앞 단어의 1,000배입니다. 유럽 포르투갈어, 프랑스어, 독일어는 <strong>장기 척도(long scale)</strong>를 씁니다. 새 단어마다 앞 단어의 *100만* 배이고, 그 사이 단계에는 고유한 이름(milliard, Milliarde)이나 구("mil milhões")가 있습니다. "bilião"를 "billion"으로 옮기는 번역가는 1,000배의 오류를 냅니다.

numtag는 사용자가 지정한 언어 태그의 척도에 따라 단어를 읽고, 값도 같은 방식으로 씁니다.

```python
from numtag import spell

for lang in ["en", "pt-BR", "pt-PT", "fr-FR", "de-DE", "es-ES", "it-IT"]:
    print(lang, spell("1" + "0" * 9, lang)[0].text, "|", spell("1" + "0" * 12, lang)[0].text)
```

```text
en one billion | one trillion
pt-BR um bilhão | um trilhão
pt-PT mil milhões | um bilião
fr-FR un milliard | un billion
de-DE eine Milliarde | eine Billion
es-ES mil millones | un billón
it-IT un miliardo | un bilione
```

포르투갈과 브라질은 한 언어 안에서도 이 문제가 나타남을 보여 줍니다. 큰 수를 세는 방식만 다른 것이 아니라, 작은 수의 철자도 다릅니다.

| 값 | pt-PT | pt-BR |
| ---: | :--- | :--- |
| 14 | catorze | quatorze |
| 16 | dezasseis | dezesseis |
| 19 | dezanove | dezenove |
| 10^9 | mil milhões | um bilhão |
| 10^12 | um bilião | um trilhão |
| 10^30 | um quintilião | um nonilhão |

읽기 쪽은 두 변종의 모든 철자를 받아들입니다. 유럽 포르투갈어 텍스트에 나온 "dezesseis"도 여전히 16입니다. 쓰기 쪽은 요청한 변종의 형태를 냅니다. 브라질 음성은 "dezesseis"라고 말하고, 유럽 음성은 "dezasseis"라고 말합니다.

수가 커질수록 차이도 커집니다. 10^30은 영어로 "one nonillion"이고 유럽 포르투갈어로는 "um quintilião"입니다. numtag는 값을 숫자 문자열로 보관하므로 상한이 없습니다. 러시아어로 10^39는 "дуодециллион"입니다.

## 직접 만든 이유

일반적인 설계는 언어마다 모듈을 하나씩 두고, 각각 자체 리더와 라이터를 갖추며, `int`나 `float`를 반환합니다. 이 설계에는 세 가지 한계가 있습니다.

- **언어마다 버그가 따로 있었습니다.** 같은 아이디어를 언어마다 다시 작성했기 때문에, 포르투갈어에서 고친 내용이 이탈리아어에는 아무 도움이 되지 않았습니다.
- **텍스트당 값이 하나뿐입니다.** 텍스트 전체에 대해 숫자 하나를 반환했고 위치 정보가 없었습니다. "Set a timer for 5 minutes and call mum at 6"에는 숫자가 두 개 들어 있습니다.
- **이진 부동소수점.** float는 0.1을 정확히 표현할 수 없어서 0.1 + 0.2가 0.30000000000000004가 되고, 라이터는 그 오차를 소리 내어 읽습니다. 또 float는 유효 숫자를 약 16자리까지만 유지합니다.

[**numtag**](https://github.com/TigreGotico/numtag)는 다른 설계에서 출발합니다.

```bash
uv pip install --prerelease=allow numtag
```

## 모든 숫자를 텍스트 내 위치와 함께

```python
from numtag import tag_numbers

text = "Chegou em vigésimo terceiro lugar, com 2 milhões e meio de votos e um quarto dos lugares."
for m in tag_numbers(text, "pt-PT"):
    print(m.text, m.char_span, m.value, m.kind)
```

```text
vigésimo terceiro  (10, 27)  '23'       ORDINAL
2 milhões e meio   (39, 55)  '2500000'  CARDINAL
um quarto          (67, 76)  '0.25'     FRACTION
```

각 언급(mention)에는 텍스트, 문자 범위, 값, 종류(기수, 서수, 분수), 형태(숫자 표기 또는 단어), 신뢰도가 들어 있습니다. "2 milhões e meio"는 숫자와 단어가 섞여 있지만 여전히 하나의 숫자입니다. 모든 출력은 numtag 0.50.0a1 기준입니다.

범위 정보는 중요합니다. 날짜 리더인 [chronologia](https://github.com/TigreGotico/chronologia)는 이를 이용해 "daqui a duas semanas"나 "vinte e sete de novembro" 안의 숫자를 찾습니다. [text2spoken](https://github.com/TigreGotico/text2spoken)은 `spell`을 호출해 각 숫자를 단어로 말합니다.

## 값은 문자열이다

numtag는 각 값을 `"1200000"`, `"0.25"`, `"3/4"` 같은 숫자 문자열로 돌려줍니다. float로 변환하지 않으므로 이진 반올림이 끼어들지 않습니다. 문자열에는 상한도 없습니다.

```python
from numtag import spell

spell("0.3", "en")[0].text            # 'zero point three'
spell("1" + "0" * 30, "pt-PT")[0].text  # 'um quintilião'
spell("1" + "0" * 39, "ru")[0].text     # 'дуодециллион'
```

호출자가 수치형이 필요하면 `int(m.value)`나 `Decimal(m.value)`처럼 직접 문자열을 변환하면 됩니다. 그 선택은 파서가 아니라 호출자의 몫입니다.

## 모호성은 실재한다

숫자는 평범한 단어 속에도 숨어 있습니다. 포르투갈어에서 "segundo"는 "두 번째"이지만 "~에 따르면"이기도 합니다.

```python
tag_numbers("segundo o jornal choveu", "pt-PT")
# []    "신문에 따르면 비가 내렸다"
```

numtag는 여기서 아무것도 반환하지 않으며, 그것이 올바른 답입니다. "segundo"마다 숫자를 찾아내는 숫자 리더는 출처를 인용하는 모든 문장을 망가뜨립니다.

옳아 보였지만 병합 전에 폐기된 규칙도 있었습니다. 한 규칙은 "só um"(「딱 하나」)을 확실한 수 1로 취급했습니다. 그러자 "É só um exemplo"(「그냥 예시일 뿐이다」)가 확실한 1이 되어 버려서 그 규칙은 제거했습니다. 카빌어의 분수 규칙("N seg M")도 "셋 중 하나"를 분수로 읽었기 때문에 제거했습니다. 두 경우 모두 이제 계속 음성(negative)이어야 하는 테스트가 있습니다.

## 언어는 데이터다

numtag에서 각 언어는 하나의 JSON 렉시콘입니다. 숫자 단어, 척도 단어, 서수, 분수가 들어 있습니다. 하나의 엔진이 모든 렉시콘을 읽고, 하나의 라이터가 이를 말로 풀어 씁니다. 어떤 언어도 자기만의 Python 코드를 갖지 않습니다.

렉시콘의 각 형태는 문법서, 사전, 원어민 등 출처를 인용합니다. 패턴만 따를 뿐 이를 보여 주는 출처가 없는 형태는 SILVER로 표시합니다. 리더는 사람들이 쓰는 모든 철자를 받아들입니다. 라이터는 표준 철자를 먼저, 변형을 그 뒤에 냅니다. 카빌어가 두 가지가 모두 중요한 이유를 보여 줍니다. 원어민은 100을 "mya"라고 씁니다. Dallet의 1982년 사전은 "meyya"라고 씁니다. numtag는 둘 다 읽고, "mya"를 쓰며, "meyya"는 변형으로 나열합니다.

### 하지 않은 것

- **num2words나 babel과 대조한 테스트.** 다른 라이브러리도 같은 방식으로 틀릴 수 있습니다. 테스트는 다른 코드가 아니라 출처가 명시된 행과 비교합니다.

## 다른 숫자 라이브러리와의 비교

numtag는 사람들이 이미 쓰는 숫자 패키지와 어떻게 비교될까요? 12개 언어, 언어당 약 300개씩 총 3,510개 문장으로 [text2num](https://pypi.org/project/text2num/) 3.1.0, [number-parser](https://pypi.org/project/number-parser/) 0.3.2와 비교했습니다. 한 모델이 숫자 하나(기수, 서수, 소수, 분수)를 중심으로 각 문장을 작성했고, 두 번째 모델이 이를 검사했습니다. 이것은 회귀 테스트 세트이며 따로 떼어 둔(held-out) 데이터가 아닙니다.

패키지마다 하는 일이 달라서 같은 조건끼리 비교했습니다.

| 패키지 | 입력 | 출력 | 위치 |
| :--- | :--- | :--- | :--- |
| numtag `tag_numbers` | 문장 | 종류가 붙은 모든 숫자 | 있음 |
| text2num `text2num` | 숫자 단어만 | 값 하나 | 없음 |
| text2num `alpha2digit` | 문장 | 숫자로 바뀐 문장 | 없음 |
| number-parser `parse` | 문장 | 숫자로 바뀐 문장 | 없음 |

테스트는 각 패키지에 문장 전체를 주고 찾아낸 값을 확인합니다.

<picture>
  <source srcset="/blog/numtag/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/numtag/thirdparty-sentence-light.svg" alt="언어별로 올바르게 읽은 문장의 비율을 나타낸 막대 차트. numtag: pt-PT 0.97, pt-BR 0.98, es-CO 0.95, fr 0.94, it 0.93, de 0.98, nl 0.89, da 1.00, hi 0.86, kab 0.60, bn 0.47, mwr 0.73. text2num: 유럽 8개 언어에서 0.76~0.85, hi, kab, bn, mwr는 지원하지 않음. number-parser: es-CO 0.34, hi 0.37." width="900" loading="lazy">
</picture>

numtag는 유럽 7개 언어에서 문장의 93~100 %를, 네덜란드어에서는 89 %를 읽습니다. text2num은 같은 언어에서 76~85 %를 읽습니다. number-parser는 12개 언어 중 2개를 지원하며 약 3분의 1을 읽습니다. 카빌어, 벵골어, 마르와리어는 numtag가 읽을 수 있는 유일한 패키지입니다. 가장 약한 언어는 벵골어(0.47)와 카빌어(0.60)입니다.

각 숫자의 위치를 알려 주는 것은 numtag뿐입니다. 다른 패키지는 문장을 숫자로 바꿔 다시 쓰기 때문에, 호출자가 숫자를 다시 찾아야 합니다.

척도 테스트에서 차이가 가장 분명하게 드러납니다.

| 텍스트 | 올바른 값 | numtag | text2num |
| :--- | ---: | :--- | :--- |
| um bilião (pt-PT) | 10^12 | 10^12 | 10^9, 오답 |
| um bilhão (pt-BR) | 10^9 | 10^9 | 10^9 |
| un billion (fr) | 10^12 | 10^12 | 오류 |
| eine Milliarde (de) | 10^9 | 10^9 | 오류 |
| eine Billion (de) | 10^12 | 10^12 | 오류 |

numtag는 척도 및 철자 사례 27개를 모두 올바르게 읽고 올바르게 씁니다. 쓰기에서는 [num2words](https://pypi.org/project/num2words/)도 지원하는 모든 사례에서 정확합니다.

비용도 있습니다. numtag는 노트북 코어 하나에서 문장당 약 2.1 ms가 걸리고, text2num은 약 0.02 ms가 걸립니다. numtag는 위치와 종류를 갖춘 모든 종류의 숫자를 찾고, 다른 패키지가 지원하지 않는 언어도 읽습니다. 음성 명령이나 문서에서는 2 ms가 작은 값입니다. 영어나 프랑스어만 다루는 수백만 문장 규모의 배치라면 text2num이 더 빠릅니다.

### 표준 라이브러리와의 비교

Python은 `float`와 `Decimal`로 숫자 문자열을 읽습니다. float는 이진 방식이어서 대부분의 십진 값을 정확히 표현하지 못합니다.

| 입력 | float | numtag 값 |
| :--- | :--- | :--- |
| "zero vírgula um"에 0.2를 더함 | `0.1 + 0.2` = 0.30000000000000004 | "0.1", 정확함 |
| 2.675를 소수 둘째 자리로 반올림 | `round(2.675, 2)` = 2.67 | "2.675", 정확함 |
| 유효 숫자 17자리 수 | 17번째 자리가 사라짐 | 17자리 모두 유지 |
| one nonillion (10^30) | `int(float(10**30))` = 1000000000000000019884624838656 | "1" 뒤에 0이 30개 |
| 10^309 | `float("1e309")` = inf | 숫자 문자열, 상한 없음 |

`Decimal`도 정확하지만 숫자 표기만 읽습니다. "dois milhões e meio"는 읽지 못합니다.

## 활용 방법

- **명령어 읽기.** 음성 비서는 `tag_numbers`로 "set a timer for twenty minutes"를 읽어 값과 명령 내 위치를 얻습니다.
- **숫자 말하기.** 알림, 카운팅, 진단 스킬은 `spell`을 직접 호출합니다. text2spoken은 `spell`로 숫자를 말합니다.
- **날짜 읽기.** chronologia는 `tag_numbers`로 날짜 속 숫자를 찾습니다.
- **데이터 추출.** 문서에서 모든 수량을 위치와 정확한 값과 함께 뽑아냅니다. 가격, 개수, 백분율이 모든 자릿수를 그대로 유지합니다.
- **전사문 정리.** 두 전사문을 비교하기 전에 "twenty-one"과 "21"을 같은 값으로 바꿉니다.

## 실패하는 부분

리더는 라이터보다 더 많은 언어를 다룹니다. `spell`이 쓰는 렉시콘은 29개(24개 언어)입니다. 힌디어의 이름 있는 분수는 아직 읽지 못합니다. ढाई सौ(「250」, 문자 그대로는 「2.5 곱하기 100」)는 아무것도 반환하지 않습니다.

## 직접 써 보기

[numtag Space](https://huggingface.co/spaces/TigreGotico/numtag)는 브라우저에서 실행됩니다. PyPI의 최신 알파 버전을 설치하고, 약 50개 언어의 예시 문장을 제공합니다.
