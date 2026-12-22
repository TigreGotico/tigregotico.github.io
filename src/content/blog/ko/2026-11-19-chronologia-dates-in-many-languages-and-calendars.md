---
title: "chronologia: “다음 주 금요일 3시”부터 6600만 년 전까지"
description: "음성 비서는 'daqui a duas semanas'나 'von Juni bis August' 같은 말을 달력 위의 기간으로 바꿔야 합니다. chronologia는 엔진 하나, 언어 데이터, 18가지 달력, 연도 제한 없는 날짜로 이를 처리합니다. 왜 만들었고, 어떻게 동작하며, 무엇을 만들 수 있는지 설명합니다."
date: 2026-11-19
lang: ko
updated: 2026-12-02
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "chronologia"
  - "NLP"
  - "dates"
  - "calendars"
  - "OVOS"
draft: false
---

음성 비서에게 다음 네 문장을 말해 봅시다.

- "The meeting is on the second of May." (회의는 5월 2일입니다.)
- "Daqui a duas semanas." (지금부터 2주 뒤.)
- "Tenho uma reunião às três e meia." (3시 30분에 회의가 있습니다.)
- "Von Juni bis August." (6월부터 8월까지.)

각 문장은 달력 위의 한 시점을 가리킵니다. 음성 비서는 알림을 설정하거나, "그날이 무슨 요일이야?"에 답하거나, 그날의 날씨를 읽기 전에 먼저 그 시점을 찾아야 합니다. 현재 시각이 2026년 11월 27일 10:00일 때 결과는 다음과 같습니다.

| 문장 | 의미 |
| :--- | :--- |
| the meeting is on the second of may | 2027년 5월 2일 |
| daqui a duas semanas | 2026년 12월 11일 10:00 |
| tenho uma reunião às três e meia | 오늘 15:30 |
| von Juni bis August | 2027년 6월 1일부터 9월 1일까지 |

이런 표현은 드문 것이 아닙니다. 모든 언어에서 사람들이 매일 쓰는 말입니다.

## 모든 언어를 위한 하나의 엔진

날짜를 읽는 일반적인 방법은 언어마다 손으로 쓴 규칙 묶음을 하나씩 두는 것입니다. 언어가 하나라면 잘 동작합니다. 하지만 언어가 많아지면 같은 규칙을 각 묶음에 다시 쓰게 되고, 사본마다 버그가 따로 생깁니다. 포르투갈어에서 고친 버그가 독일어에는 아무 도움이 되지 않습니다.

[**chronologia**](https://github.com/TigreGotico/chronologia)에는 언어별 데이터를 읽는 엔진이 하나 있습니다. 엔진에서 버그 하나를 고치면 모든 언어가 고쳐집니다. 날짜 안의 숫자, 예를 들어 "daqui a duas semanas"의 "duas"는 앞선 글에서 소개한 숫자 읽기 도구 [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text)가 처리합니다.

```bash
uv pip install --prerelease=allow chronologia
```

```python
import datetime as dt
from chronologia import extract_timespan

anchor = dt.datetime(2026, 11, 27, 10, 0)
r = extract_timespan("tenho uma reunião às três e meia", "pt-PT", anchor)
# start 2026-11-27 15:30, end 15:31, remainder 'tenho uma reunião'
```

이 글의 모든 출력은 위 기준 시각을 사용한 chronologia 0.48.2a2의 결과입니다.

## 표현은 시간의 한 구간을 가리킨다

단순한 읽기 도구는 한 시점만 돌려줍니다. 하지만 "6월"은 시점이 아니라 한 달입니다. "오후 3시"는 1분입니다. "1990년대"는 10년입니다. "6월"에 한 시점만 돌려주면, 호출하는 쪽은 6월의 첫 번째 초를 뜻하는지 6월 전체를 뜻하는지 알 수 없습니다.

chronologia는 **반개구간(half-open span)** `[start, end)`을 돌려줍니다. 구간의 너비가 곧 불확실성입니다. "Às três e meia"는 너비가 1분입니다. "Von Juni bis August"는 6월 1일에 시작해 9월 1일에 끝나므로 8월 전체를 포함합니다. 구간은 자신의 너비로 해상도를 알기 때문에, 값과 어긋날 수 있는 별도의 태그가 필요 없습니다.

날짜가 아닌 나머지 텍스트는 **remainder(나머지)**로 돌아옵니다. "The meeting is on the second of may"는 구간과 나머지 "the meeting is"를 줍니다. 스킬은 이 나머지를 알림의 제목으로 쓸 수 있습니다.

## 연도 제한 없는 날짜

Python의 `datetime`은 1년부터 9999년까지만 지원합니다. 달력 앱에는 충분하지만 "쥐라기"나 "6600만 년 전"에는 부족합니다. chronologia는 자체 날짜 타입 `AstroDate`를 가지고 있습니다. `datetime`처럼 동작하지만 연도 제한이 없습니다. 기원전 1년을 0년으로 보는 천문학적 연도 표기를 사용합니다.

```python
extract_timespan("66 million years ago", "en", anchor)
# start year -65998050, end year -64998050: a span one million years wide
```

이 구간의 너비는 100만 년입니다. 구간이 `timedelta`로 표현하기에는 너무 넓을 때(약 274만 년)는 chronologia가 대신 `WideDuration`을 돌려줍니다.

## 18가지 달력

chronologia의 모든 달력은 모든 달력이 공유하는 일수 계산 체계인 율리우스 일수(Julian Day Number)를 거쳐 변환됩니다. 달력은 18가지이며, 히브리력, 이슬람력(시민력과 움 알쿠라), 중국력, 콥트력, 에티오피아력, 바하이력, 프랑스 공화력, 마야 장주기력 등이 있습니다.

```python
from datetime import date
from chronologia import CALENDARS

CALENDARS["hebrew"].from_astro(date(2026, 11, 27))       # 5787-09-17
CALENDARS["umm_al_qura"].from_astro(date(2026, 11, 27))  # 1448-06-17

extract_timespan("the 15th of Ramadan 1446", "en", anchor)
# 2025-03-15
```

각 구간에는 **basis(근거)**도 붙습니다. exact(정확), tabulated(표 기반), reconstructed(재구성), predicted(예측) 중 하나입니다. 사람들이 초승달을 보면 시작되는 이슬람력의 달은 미래에 대해 정확한 날짜가 없습니다. chronologia는 이를 근거 `predicted`가 붙은 이틀짜리 구간으로 돌려줍니다. 기원전 44년 3월의 이데스(Ides)는 역산 율리우스력으로 표기한 날짜이며, 그레고리력으로는 3월 13일입니다.

## 단어만이 아니라 문법

힌디어에서 कल은 "어제"와 "내일"을 모두 뜻합니다. 단어 목록으로는 둘 중 어느 쪽인지 정할 수 없습니다. 동사가 결정합니다.

```python
extract_timespan("कल की दावत कैसी थी", "hi", anchor)       # 2026-11-26
extract_timespan("कल की दावत में आना ज़रूर", "hi", anchor)  # 2026-11-28
```

첫 번째 문장에서 동사 थी는 होना("이다, 있다")의 과거형이므로 कल은 어제입니다. 두 번째 문장에서 आना는 명령형이므로 कल은 내일입니다. 동사가 없거나 두 시제의 동사가 모두 있으면, chronologia는 추측하지 않고 날짜를 돌려주지 않습니다. 힌디어 원어민이 말하듯, 이 단어 하나만으로는 의미가 문맥에 달려 있기 때문입니다. 과거 동사와 미래 동사의 목록은 코드가 아니라 데이터 파일입니다.

## 언어는 데이터다

chronologia의 대부분의 언어는 JSON 파일 하나, 단어 목록, 그리고 정답 테스트 세트로 이루어집니다. 힌디어 같은 몇몇 언어는 데이터 형식으로 표현할 수 없는 규칙을 위해 엔진에 작은 Python 훅도 가지고 있습니다. 저장소에는 62개의 로케일 폴더가 있고, 그 안에는 Python 코드가 없습니다. 날짜 안의 숫자("duas semanas", "vinte e sete")는 여러 언어의 숫자를 읽는 [numtag](https://github.com/TigreGotico/numtag)가 처리합니다.

어려운 경우는 판정 규칙으로 문서화되어 있습니다. 예를 들어 13:04에 말한 "in two hours"는 15:04이며, 이를 15:00으로 반올림하는 것은 결함입니다. "Next(다음)"는 지금 이후에 처음 나오는 경우를 뜻하며 지금은 포함하지 않습니다. 일이 없는 달("in March")은 지금이 그 달 안이면 이번 달, 이미 끝났으면 내년, 그 외에는 올해를 뜻합니다.

## 날짜 말하기

읽기 도구 옆에는 쓰기 도구도 있습니다. 포르투갈어의 경우 `chronologia.spoken`이 날짜나 시각을 유럽식 또는 브라질식 규범에 따라 단어로 써 줍니다.

```python
from chronologia.spoken import spoken_date
spoken_date("pt-BR", day=27, month=11, year=2026, weekday=4)
# 'sexta-feira vinte e sete de novembro de dois mil e vinte e seis'
```

[text2spoken](https://github.com/TigreGotico/text2spoken)은 음성이 포르투갈어 날짜를 읽을 때 이 쓰기 도구를 사용합니다.

## 다른 날짜 라이브러리와 비교

chronologia 0.55.8a1을 날짜를 읽는 Python 패키지 세 가지와 비교했습니다. [dateparser](https://pypi.org/project/dateparser/) 1.5.1, [parsedatetime](https://pypi.org/project/parsedatetime/) 2.6, [dateutil](https://pypi.org/project/python-dateutil/) 4.0.0입니다. 테스트 세트는 12개 언어의 15,145개 문장으로 이루어져 있습니다. 요일, 하루의 시간대, 시각, 공휴일, 두 부분으로 된 날짜, 굴절형, 그리고 날짜처럼 보이기만 하는 흔한 단어를 다룹니다. 한 모델이 각 문장을 쓰고 두 번째 모델이 검증했습니다. 정답 날짜는 고정된 기준 시각에서 Python으로 계산했습니다. 언어 모델이 문장을 썼고 chronologia는 그 문장들로 조정되었으므로, 이것은 회귀 테스트 세트이지 따로 떼어 둔 데이터가 아닙니다. 이 세트는 chronologia에 유리합니다.

패키지들은 같은 일을 하지 않습니다.

| 패키지 | 입력 | 출력 | 위치 정보 |
| :--- | :--- | :--- | :--- |
| chronologia `extract_timespans` | 문장 | 모든 날짜, 구간으로 | 있음 |
| dateparser `search_dates` | 문장 | 모든 일치 항목, 시점으로 | 텍스트만 |
| parsedatetime `nlp` | 문장 | 모든 일치 항목, 시점으로 | 있음 |
| dateutil `parse(fuzzy=True)` | 문장 | 시점 하나 | 없음 |

dateutil은 영어 월 이름과 요일 이름만 읽기 때문에 테스트에서 실행하지 않았습니다. 테스트는 각 패키지에 문장 전체를 주고 첫 번째 날짜를 확인합니다.

<picture>
  <source srcset="/blog/chronologia/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-sentence-light.svg" alt="날짜를 올바르게 읽은 문장의 비율을 보여 주는 막대 그래프. chronologia: pt-PT 0.98, pt-BR 0.97, es-CO 0.88, fr 0.99, it 0.92, de 0.92, nl 0.97, da 0.86, hi 0.80, bn 0.80, kab 0.60, mwr 0.49. dateparser: 0.18에서 0.36, kab와 mwr 없음. parsedatetime: pt-PT, pt-BR, es-CO, fr, de, nl에서 0.11에서 0.45." width="900" loading="lazy">
</picture>

유럽 언어 8개에서 chronologia는 날짜의 86~99%를 읽었고, dateparser는 24~36%, parsedatetime은 11~45%를 읽었습니다. 힌디어와 벵골어에서 chronologia는 80%를 읽었고, dateparser는 25%와 18%를 읽었습니다. 카빌어와 마르와리어에서는 chronologia가 유일한 패키지입니다. 카빌어 문장의 60%, 마르와리어 문장의 49%를 읽습니다.

반대쪽도 중요합니다. 날짜 읽기 도구는 날짜가 없는 곳에서 날짜를 찾아서는 안 됩니다. "Verão"는 "여름"이지만 "eles verão o filme"에서는 동사로 "그들은 영화를 볼 것이다"라는 뜻입니다. 숫자 하나만 있는 경우는 대개 일(day)이 아닙니다.

<picture>
  <source srcset="/blog/chronologia/thirdparty-false-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-false-light.svg" alt="날짜가 없는 문장에서 패키지가 날짜를 내놓은 비율을 보여 주는 막대 그래프. 낮을수록 좋음. chronologia: pt-PT 0.05, pt-BR 0.03, es-CO 0.30, fr 0.28, it 0.03, de 0.02, nl 0.06, da 0.15, hi 0.05, bn 0.01, kab 0.03, mwr 0.02. dateparser: pt-PT 0.14, pt-BR 0.08, es-CO 0.56, fr 0.60, it 0.00, de 0.69, nl 0.16, da 0.47, hi 0.39, bn 0.24. parsedatetime: pt-PT 0.08, pt-BR 0.03, es-CO 0.26, fr 0.29, de 0.42, nl 0.28." width="900" loading="lazy">
</picture>

여기서 chronologia는 대부분의 언어에서 잘못된 날짜를 가장 적게 내지만, 모든 언어에서 그런 것은 아닙니다. 이탈리아어에서는 3%로, dateparser의 0%보다 높습니다. 스페인어에서는 30%로, parsedatetime의 26%보다 높습니다. 스페인어(30%)와 프랑스어(28%)는 chronologia의 가장 높은 비율이기도 합니다. 이 문장들 대부분은 우리가 일부러 만든 함정이지만, 각각은 실제 결함입니다.

chronologia는 가장 느리기도 합니다. 노트북 코어 하나에서 문장당 약 12ms이며, dateparser는 1.6ms, parsedatetime은 0.2ms입니다. chronologia는 문장 속 모든 날짜를 문법과 함께 구간으로 읽기 때문입니다. 음성 명령에는 12ms면 충분히 작습니다. 날짜 형식이 정해진 수백만 줄의 로그에는 더 단순한 파서가 빠릅니다.

### 표준 라이브러리와 비교

Python의 `datetime`은 1년부터 9999년까지만 지원합니다.

| 입력 | `datetime` | chronologia |
| :--- | :--- | :--- |
| the year 10000 | `date(10000, 1, 1)`: ValueError | +010000-01-01 |
| the year 0 | `date(0, 1, 1)`: ValueError | 0000-01-01 |
| "44 a.C." (기원전 44년) | 1년 이전은 없음 | -43년, 천문학적 연도 표기 |
| "27 de junho de 2017" | `strptime(..., "%d de %B de %Y")`: 기본 로케일에서 ValueError | 2017년 6월 27일 |
| "amanhã às cinco da tarde" | `fromisoformat`: ValueError | 2017-06-28 17:00 |

## 얼마나 확실한가?

모든 해석에는 `confidence`가 붙습니다. 음성 비서는 이 값으로 날짜대로 실행할지, 먼저 "내일 오후 3시가 맞습니까?"라고 물을지 결정합니다. 이 점수는 확률이 아니라 순위이며, chronologia는 두 개의 기준값 `medium`과 `high`를 내보냅니다.

```python
from datetime import datetime
from chronologia.extract import extract_candidates
from chronologia.extract.confidence import SETTINGS

print(SETTINGS)
# {'low': 0.0, 'medium': 0.4846, 'high': 0.7572}

now = datetime(2026, 12, 1, 10, 0)
for text, lang in [("le 14 juillet", "fr"), ("in two weeks", "en"), ("next summer", "en")]:
    best = extract_candidates(text, lang, now)[0]
    print(text, best.construction, round(best.confidence, 3))
# le 14 juillet holiday_ref 0.845
# in two weeks relative_offset 0.776
# next summer season_ref 0.048
```

간단한 정책은 이렇습니다. `high` 이상이면 실행하고, `medium`과 `high` 사이이면 확인하고, `medium` 미만이면 다시 묻습니다. 계절 해석은 벤치마크에서 한 번도 맞은 적이 없습니다. 계절이 언제 시작하는지는 관례에 따라 다르기 때문입니다. 그래서 "next summer"는 낮은 점수를 받습니다.

해석의 점수는 그 구성 유형, 즉 달력 날짜, 시각, 계절 등에 대한 사전 값에서 시작합니다. 이 사전 값은 벤치마크 행의 5분의 1에서 측정한 각 구성 유형의 정확도로 정합니다. 결과는 아무것도 맞춰 넣지 않은 나머지 5분의 4(16,198행)에서 측정했습니다. 이전에는 사전 값을 손으로 정했는데, 점수가 올바른 해석을 틀린 해석보다 높게 순위 매기는 능력이 우연보다 나을 것이 없었습니다. AUROC는 0.508이었습니다. 지금은 AUROC가 0.789입니다. 측정한 12개 언어 모두에서 올랐고, 그중 11개 언어에서 상승이 유의합니다. 벵골어에서는 점수가 이미 순위를 잘 매기고 있었고, 0.06의 상승은 유의하지 않습니다.

<picture>
  <source srcset="/blog/chronologia-confidence/risk-coverage-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia-confidence/risk-coverage-light.svg" alt="테스트 해석 11,312개 전체에 대한 커버리지 대비 위험도. 수정 전에는 위험도가 0.07과 0.24 사이에서 오르내리며 커버리지가 줄어도 내려가지 않는다. 수정 후에는 커버리지 20%에서 0.04, 50%에서 0.05, 80%에서 0.08이고, 두 곡선은 커버리지 100%에서 0.15로 만난다." width="900" loading="lazy">
</picture>

이 곡선은 해석을 신뢰도 순으로 정렬하고, 상위 일정 비율만 남긴 뒤, 그중 틀린 해석의 비율을 셉니다. 점수가 가장 높은 절반 중에서 틀린 해석은 5.2%이며, 이전에는 16.5%였습니다. `high`에서는 남은 해석의 96.2%가 맞고, `high`는 이전의 12개 중 1개 대신 5개 중 1개를 남깁니다. 힌디어(87.6%)와 카빌어(88.3%)는 `high`에서 아직 목표인 90%에 못 미칩니다. "until Christmas" 해석은 높은 점수에서도 여전히 틀립니다. 오류는 점수가 아니라 해석에 있습니다. 이 벤치마크는 대부분 모델이 쓴 문장으로 이루어진 회귀 세트이므로, 실제 텍스트에서는 다른 수치가 나올 수 있습니다.

## 무엇을 만들 수 있나

- **음성 비서 스킬.** OpenVoiceOS의 날짜·시간, 알림, 날씨 스킬은 chronologia를 사용해 요청 속의 날짜와 시각을 읽습니다.
- **달력 도구.** 날짜를 히브리력이나 이슬람력으로 변환하고, 축일의 그레고리력 날짜를 찾고, 한 날짜를 두 달력으로 나란히 보여 줍니다.
- **역사와 과학.** 텍스트에서 "쥐라기", "기원전 44년", "6600만 년 전"을 읽고, 현대 날짜와 정렬하고 비교할 수 있는 구간을 얻습니다.
- **음성 출력.** 포르투갈어 음성에 어떤 날짜든 올바른 문장으로 읽어 줍니다.

## 실패하는 경우

가장 큰 미해결 결함은 날짜가 없는 텍스트에서 잘못된 날짜를 찾는 것입니다. 흔한 단어가 시간 표현이기도 한 경우가 있습니다. "I had a bad fall"은 "fall"이 가을이기도 하기 때문에 9월부터 12월까지로 읽힙니다. "May I come in"은 5월로 읽힙니다.

## 직접 해 보기

[chronologia Space](https://huggingface.co/spaces/TigreGotico/chronologia)는 Pyodide를 이용해 브라우저에서 패키지를 실행합니다. 텍스트는 서버로 전송되지 않습니다.
