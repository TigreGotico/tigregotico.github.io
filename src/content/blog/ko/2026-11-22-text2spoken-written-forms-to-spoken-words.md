---
title: "text2spoken: 음성이 “파운드 삼 점 오 영”이라고 읽는 이유"
description: "텍스트 음성 변환(TTS) 음성은 문자를 그대로 읽기 때문에 '£3.50'이나 '12/03/2024' 같은 표현이 엉뚱하게 들립니다. text2spoken은 숫자, 날짜, 금액, 단위, 약어를 찾아 사람이 말하는 방식대로, 올바른 성(性)과 격(格)에 맞춰 풀어 씁니다. 만든 이유와 동작 방식, 사용할 수 있는 곳을 소개합니다."
date: 2026-11-22
lang: ko
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "text2spoken"
  - "TTS"
  - "text normalisation"
  - "phoonnx"
  - "OVOS"
draft: false
---

텍스트 음성 변환 음성에 다음 문장을 입력해 봅시다.

> Dr Smith paid £3.50 on 21 May.

사람이라면 "Doctor Smith paid three pounds and fifty pence on the twenty-first of
May"라고 읽습니다. 하지만 음성은 다르게 읽습니다. 신경망 음성이 소리를 내기 전에
<strong>음소 변환기(phonemizer)</strong>가 텍스트를 음소로 바꿉니다. espeak-ng 같은 음소 변환기는
입력된 문자를 들어온 순서대로 읽습니다. espeak-ng가 원문을 어떻게 읽는지 영어로
옮겨 보면 다음과 같습니다.

> doctor Smith paid **pound three point five zero** on **twenty one** May

통화 기호는 페이지에서 가장 앞에 있으므로 가장 먼저 읽힙니다. "3.50"은 소수가 됩니다.
"21 May"는 서수가 사라집니다. 날짜는 더 심합니다.

| 표기 | 도움 없이 음성이 읽는 소리 |
| :--- | :--- |
| `12/03/2024` | "twelve slash zero three slash two thousand and twenty four" |
| `1/2 kg` | "one slash two K G" |
| `3,50 € 12/03/2024` (포르투갈어) | "três vírgula cinquenta euro doze zero três dois mil e vinte e quatro" |

음성 모델이 완벽해도 엉뚱한 단어를 말할 수 있습니다. 결함은 음성이 시작되기 전,
텍스트에 있습니다. 해법은 <strong>텍스트 정규화(text normalisation)</strong>입니다. 적힌 형태를
화자가 실제로 말하는 단어로 다시 쓰는 것입니다. 이 일을 하는 것이
[**text2spoken**](https://github.com/TigreGotico/text2spoken)입니다. 앞선 두 글을
바탕으로 만들었습니다. [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text)는 숫자를 단어로 풀어 쓰고,
[chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars)는 점점 늘어나는 여러 언어로 날짜를 씁니다.

```bash
uv pip install --prerelease=allow "text2spoken[pt]"
```

`pt` extra는 포르투갈어 어휘 사전인 [tugalex](https://github.com/TigreGotico/tugalex)를
설치합니다. 이 사전은 각 명사의 성을 알려 줍니다. 이것이 없으면 포르투갈어 숫자가
명사와 일치하지 않습니다. "Comprei 2 maçãs"가 "Comprei dois maçãs"가 됩니다.

## text2spoken을 거친 같은 문장들

```text
en-GB  Dr Smith paid £3.50 for 2 tickets on 21 May.
       Doctor Smith paid three pounds and fifty pence for two tickets on the twenty-first of May.

pt-PT  A reunião é a 12/03/2024 às 14h30 e custa 3,50 €.
       A reunião é a doze de março de dois mil e vinte e quatro às catorze horas
       e trinta minutos e custa três euros e cinquenta cêntimos.

de-DE  Am 3. Mai kostet es 25 €.
       Am dritten Mai kostet es fünfundzwanzig Euro.

en-GB  St. Patrick's Day, 3rd floor, 5km
       St. Patrick's Day, third floor, five kilometres
```

마지막 줄에서 "5km"는 띄어쓰기가 없지만 여전히 five kilometres이고, "3rd"는 "third"입니다.
모든 출력은 text2spoken 0.0.2a172의 결과입니다.

## 어려운 부분: 숫자는 단어 하나가 아니다

영어에서 "2"는 어떤 명사 앞에서든 "two"입니다. 다른 대부분의 언어에서는 그렇지 않습니다.

```text
pt-PT  Comprei 2 maçãs e 1 laranja.
       Comprei duas maçãs e uma laranja.

fr-FR  Il a 21 pages et 1 minute de retard.
       Il a vingt et une pages et une minute de retard.

ru-RU  о 3 квинтиллионах книг
       о трёх квинтиллионах книг
```

"Maçã"(사과)는 여성 명사라서 2는 *dois*가 아니라 *duas*입니다. 프랑스어에서 "page"는
여성 명사라서 21은 *vingt et une*입니다. 러시아어에서는 전치사 *о*("~에 대해")가
명사를 전치격으로 만들고, 숫자도 이를 따라야 합니다. *три*가 아니라 *трёх*입니다.
원시 숫자를 그대로 읽는 음소 변환기는 이 모든 경우에서 틀립니다.

그래서 text2spoken은 숫자만 따로 변환하지 않습니다. 숫자 뒤에 오는 단어를 읽고,
언어 파일에서 그 단어의 성과 격을 찾아, 거기에 맞는 형태를 숫자 변환기에 요청합니다.

## 동작 방식

text2spoken은 **찾기**와 **말하기**의 두 단계로 동작합니다.

1. **찾기.** 인식기가 텍스트에서 단어가 아닌 구간, 즉 숫자, 날짜, 시각, 금액, 단위,
   약어, 이모지를 표시합니다.
2. **말하기.** 스펠러가 각 구간을 단어로 풀어 씁니다. 이때 옆에 있는 명사의 성과 격을
   반영합니다.

text2spoken에는 자체 숫자 변환기나 날짜 변환기가 없습니다. 숫자는
[numtag](https://github.com/TigreGotico/numtag)에서, 포르투갈어 날짜와 시각은
[chronologia](https://github.com/TigreGotico/chronologia)에서 가져옵니다.
같은 라이브러리가 음성 명령 속의 숫자와 날짜를 *읽는* 데도 쓰입니다. 따라서 읽는 쪽에서
"doze de março"를 고치면 음성도 함께 고쳐집니다. 각 엔진은 사람들이 쓰는 모든 형태를
읽고, 표준 형태로 말합니다.

각 언어는 데이터 파일 하나입니다. 이 파일에는 약어, 단위, 명사의 성과 격, 그리고 그 언어를
쓰는 데 필요한 라이브러리가 들어 있습니다. 테스트 스위트에는 4,400개가 넘는 행이 있습니다.
각 행은 문법서, 사전, 스타일 가이드 중 하나를 근거로 밝히거나, 규칙을 명시한 출처가
없으면 *silver*로 표시해서 확인된 사실로 오해하지 않게 했습니다.

text2spoken이 읽을 수 없는 형태는 적힌 그대로 둡니다. 추측하지 않습니다. 예를 들어
영국 영어의 `1/2`와 벵골어의 수량 표기 `3টি`는 그대로 남습니다. 틀린 단어는 원시 문자보다
나쁩니다. 청자는 그것이 틀렸다는 것을 알 수 없기 때문입니다.

### 만들지 않은 것

음성용 대형 정규화기는 FST 문법 방식입니다.
[NeMo](https://github.com/NVIDIA/NeMo-text-processing)는 Pynini로 문법을 만들고,
이 문법은 Sparrowhawk를 통해 C++로 실행됩니다. 빌드가 무겁습니다. 일반 Python 데이터로
된 언어 파일은 확장하기 쉽고, 라이브러리는 `uv pip`만으로 설치됩니다.

## NeMo 테스트 케이스로 비교하기

text2spoken은 다른 쪽의 테스트에서는 어떤 성적을 낼까요? NVIDIA의
[NeMo text processing](https://github.com/NVIDIA/NeMo-text-processing)에는 정규화기용
테스트 케이스가 들어 있습니다. 적힌 형태와 NeMo가 기대하는 말하기 형태의 쌍입니다.
우리는 7개 언어, 8개 분류(기수, 서수, 소수, 분수, 날짜, 시각, 금액, 단위)에서
1,483개를 가져왔습니다. 포르투갈어 케이스는 브라질 포르투갈어입니다.

일반적인 작은 도구는 [num2words](https://pypi.org/project/num2words/)에 숫자를 찾는
정규식을 더한 것입니다. 이 방식은 숫자만 단어로 풀고 다른 일은 하지 않습니다.
각 테스트 입력을 양쪽에 넣고 출력을 NeMo의 기대 텍스트와 비교했습니다.

<picture>
  <source srcset="/blog/text2spoken/nemo-cases-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/text2spoken/nemo-cases-light.svg" alt="출력이 NeMo의 기대 텍스트와 같은 NeMo 테스트 케이스 비율을 나타낸 막대 차트. text2spoken 0.0.2a187: pt-BR 0.77, fr 0.77, es 0.57, ru 0.48, de 0.43, it 0.34, en 0.33. 숫자 정규식을 쓴 num2words: pt-BR 0.38, fr 0.30, es 0.14, ru 0.17, de 0.14, it 0.23, en 0.09." width="850" loading="lazy">
</picture>

text2spoken은 모든 언어에서 num2words보다 많은 케이스를 맞힙니다. 여섯 개 언어에서는
2~4배, 이탈리아어에서는 1.5배입니다. 대신 시간이 더 걸립니다. 케이스당 약 1.2ms로,
num2words의 0.1ms보다 느립니다.

점수가 낮아 보이니 틀린 사례를 살펴보겠습니다. 상당수는 두 형태가 모두 맞는, 표기
관습의 차이입니다.

| 입력 | NeMo의 기대값 | text2spoken의 출력 |
| :--- | :--- | :--- |
| `14h30` | catorze horas e trinta | quatorze horas e trinta minutos |
| `0,15` | zero vírgula um cinco | zero vírgula quinze |
| `$1,50` | un dólar cincuenta centavos | un dólar con cincuenta centavos |

영어에서는 하이픈, 쉼표, "and"가 차이의 대부분을 만듭니다. 테스트가 이것들을 무시하면
영어 점수는 0.33에서 0.60으로 올라갑니다.

다른 오답은 text2spoken의 규칙에서 나옵니다. 문맥상 읽는 법이 분명할 때만 읽는다는
규칙입니다. 문장 끝의 독일어 `2.`는 "zweiter"가 아니라 숫자와 마침표입니다. 독일어
`100.`은 *zum* 같은 단어 뒤에서만 서수입니다. 목록 번호와 클럽 이름 "1. FC Köln"이
똑같이 생겼기 때문입니다. 단독으로 쓰인 `14:30`은 점수일 수도 시각일 수도 있으므로
그대로 둡니다. `Às 14:30`은 "Às quatorze e trinta"로 읽습니다.

NeMo 정규화기 자체는 차트에 없습니다. 우리 테스트 환경에서 설치가 끝나지 않았습니다.

## 캐시를 정직하게 유지하기

음성 시스템은 오디오를 캐시합니다. "3,50 €"라는 문장을 어제 합성했다면 캐시는 오늘도
같은 오디오를 재생합니다. 그런데 numtag의 새 버전이 "3,50 €"를 말하는 방식을 바꿨다면
오래된 오디오는 틀린 것입니다.

text2spoken은 각 언어에 <strong>리비전(revision)</strong>을 부여합니다. 그 언어를 뒷받침하는
라이브러리들의 정확한 버전입니다. phoonnx와 scriptconv는 이 리비전을 캐시 키에 넣습니다.
변환기가 바뀌면 키가 바뀌고, 오래된 오디오는 사용되지 않습니다.

## 활용 방법

### 음성에 올바른 입력 주기

[phoonnx](https://github.com/TigreGotico/phoonnx)는 모든 입력을 음소 변환기 앞에서
text2spoken에 통과시킵니다. 전환할 때 8,336개의 테스트 입력이 기존 phoonnx 정규화기와
같은 출력을 냈습니다. 그 뒤 기존 정규화기는 폐기되었습니다. phoonnx 음성을 학습하거나
실행한다면 text2spoken은 이미 그 앞에 들어 있습니다.

### 어시스턴트가 답변을 올바르게 말하게 하기

OpenVoiceOS에서 스킬은 "O alarme toca às 7h30" 같은 답변을 씁니다.
`ovos-dialog-normalizer-plugin`(0.1.0a1부터)은 TTS 전에 각 답변을 text2spoken에
통과시키므로, 어시스턴트는 "às sete horas e trinta minutos"라고 말합니다.

### TTS와 ASR용 데이터 정리

음성을 학습하려면 전사문에 화자가 실제로 말한 단어가 들어 있어야 합니다. 음성 인식기를
평가하려면 "21"과 "twenty-one"이 같은 단어로 계산되어야 합니다. 양쪽을 모두
text2spoken에 통과시키고 단어끼리 비교하면 됩니다.

### 음소 변환기 앞에 두기

[scriptconv](https://github.com/TigreGotico/scriptconv)의 `normalize` extra는 각 음소
변환기 앞에서 text2spoken을 실행하고, 캐시 키에 리비전을 포함합니다.

## 사용하기

```python
from text2spoken import normalize

normalize("Comprei 2 maçãs e 1 laranja.", "pt-PT")
# 'Comprei duas maçãs e uma laranja.'
```

text2spoken에는 19개의 언어 파일이 있습니다. 언어별 규칙, 출처, 알려진 공백은
[문서](https://github.com/TigreGotico/text2spoken/tree/dev/docs)에 있습니다.

브라우저에서 직접 사용해 보세요: [text2spoken](https://huggingface.co/spaces/TigreGotico/text2spoken), [numtag](https://huggingface.co/spaces/TigreGotico/numtag), [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia).
