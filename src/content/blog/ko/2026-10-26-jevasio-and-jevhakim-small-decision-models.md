---
title: "Jevásio와 Jevhakim: 작은 모델에 질문하면 확률이 돌아옵니다"
description: "음성 비서나 고객 지원 창구가 던지는 질문 대부분은 객관식입니다. Jevásio(유럽 포르투갈어)와 Jevhakim(아랍어)은 한 번의 forward pass로 답하며, 선택지마다 보정된 확률을 돌려주므로 파싱할 텍스트가 없습니다. 이 모델을 왜, 어떻게 학습했는지, 어디에 쓸 수 있는지 설명합니다."
date: 2026-10-26
lang: ko
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Jevásio"
  - "Jevhakim"
  - "NLP"
  - "Portuguese"
  - "Arabic"
draft: false
---

리스본의 한 상점에 고객이 메시지를 보냅니다.

> Fui cobrado duas vezes pela encomenda 1182. Podem devolver uma das cobranças?

("주문 1182번에 대해 두 번 청구되었습니다. 청구 중 하나를 환불해 주실 수 있나요?")

사람이 이 메시지를 읽기 전에, 소프트웨어가 먼저 몇 가지 작은 결정을 내립니다.
어느 팀이 처리할 것인가: 청구, 배송, 반품 중 어디인가? 오늘 안에 답해야 하는가?
고객이 화가 났는가? 음성 비서도 하루에 수없이 같은 종류의 결정을 합니다. 사용자가
"acorda-me às sete"("일곱 시에 깨워 줘")라고 말합니다. 설치된 50개의 인텐트 중
무엇일까요? 알람, 타이머, 알림 중 어느 것일까요?

이 질문들 가운데 열린 질문은 없습니다. 각각 정해진 답의 집합이 있습니다. 객관식
시험인 셈인데, 보통 이 일에는 텍스트를 쓰는 채팅 모델을 사용합니다.

## 채팅 모델에 묻을 때의 문제

상점 메시지를 채팅 LLM에 "billing, shipping, returns 중 하나로 답하라"는 프롬프트와
함께 주면 텍스트가 돌아옵니다. 대개는 "billing"입니다. 하지만 때로는 "Billing."일
수도, "This looks like a billing issue"일 수도, 정중한 문단일 수도 있습니다. 그러면
텍스트에서 답을 찾아내는 파서를 따로 만들어야 합니다. 또 사람이 애매한 경우를
검토할 수 있도록 모델이 얼마나 확신하는지도 알고 싶습니다. 채팅 모델은 이를 알려
주지 않습니다. 모델이 텍스트로 적어 주는 확신도 수치는 측정값이 아닙니다.

생성된 단어에 대한 비용도 냅니다. 답의 토큰 하나하나가 모델을 한 번 더 통과하는
것이며, GPU가 없는 작은 기기에서는 이 비용이 큽니다.

## 결정 모델

Jared Palmer의 [Kev](https://github.com/jaredpalmer/kev)는 다른 접근 방식을 취합니다.
Kev 모델은 **상태**(텍스트 또는 JSON 객체)와 그에 대한 **타입이 지정된 질문**의
집합을 읽습니다.

- `choice`: 여러 선택지 중 하나를 고릅니다.
- `score`: 순서가 있는 단계입니다. 예를 들어 긴급도입니다.
- `noul`: 예 또는 아니오입니다.

모델은 각 질문에 대해 선택지마다 확률 하나씩을 돌려줍니다. 텍스트는 생성하지
않습니다. 작은 포인터 헤드가 모델의 **한 번의 forward pass**로 각 선택지를 질문과
대조해 점수를 매깁니다. 확률은 보정되어 있습니다. 모델이 0.9라고 말하면 약 열 번
중 아홉 번 맞습니다.

Kev-0.8B는 영어에서 훌륭하지만 포르투갈어와 아랍어에서는 그렇지 못합니다.
포르투갈어 음성 비서의 인텐트에서는 요청의 51 %에서만 올바른 인텐트를 고릅니다.
MASSIVE 데이터셋의 아랍어 요청에서는 43,5 %에서만 올바른 인텐트를 고릅니다. 우리가
가장 많이 다루는 두 언어에서 같은 도구가 필요했기 때문에 두 모델을 학습했습니다.
유럽 포르투갈어용 **Jevásio**와 아랍어용 **Jevhakim**입니다.

## 학습 방법

두 모델은 같은 백본 `Qwen/Qwen3.5-0.8B-Base`에서 시작합니다. 백본은 고정해 두고,
LoRA 어댑터(Jevásio의 경우 학습 가능한 파라미터 1130만 개)와 Kev의 포인터 헤드가
과제를 학습합니다. 고정된 모델 위에 작은 어댑터를 학습하면 장점이 있습니다. 0.8B
모델의 학습이 클러스터에서 며칠이 아니라 소비자용 GPU 한 장에서 몇 시간이면
끝납니다.

진짜 작업은 데이터였습니다. 결정 모델은 정답이 알려진 질문으로 학습하는데, 유럽
포르투갈어로 된 타입 지정 질문 데이터셋을 공개한 곳은 없습니다. 하지만 질문으로
바꿀 수 있는 레이블 데이터셋은 많습니다.

- 인텐트 데이터셋은 `choice` 질문이 됩니다. "사용자는 이 요청 중 무엇을 하고
  있는가?"라는 질문에 인텐트마다 선택지가 하나씩 붙습니다.
- 감성 데이터셋은 `score` 질문이 됩니다.
- 섹션이 있는 뉴스 아카이브는 "이 기사는 어느 섹션의 기사인가?"가 됩니다.
- 의회 기록은 "이 정당은 어떻게 투표했는가?"가 됩니다.
- 포르투갈어 변종 데이터셋은 "이 텍스트는 포르투갈의 것인가, 브라질의 것인가?"가
  됩니다.

Jevásio-0.8B-V2는 이런 방식으로 만든 포르투갈어 요청 267,950개와 영어 레코드
12,576개를 읽습니다. 영어 레코드는 모델이 Kev가 이미 알고 있던 내용을 잊지 않게
해 줍니다. 소스 63개는 자체 레이블을 갖고 있고, 나머지는 교사 모델 AMALIA-9B가
레이블을 달았습니다.

Jevhakim에는 더 엄격한 규칙을 적용했습니다. **어떤 모델도 레이블을 쓰지 않습니다.**
학습 요청 442,627개는 사람이 레이블을 달았거나 소스 설계상 레이블이 정해진 공개
아랍어 소스 58곳에서 가져왔습니다. 이 소스들은 현대 표준 아랍어와 방언을
아우르며, 방언 식별, 풍자, 모욕적 표현과 혐오 발언, 팩트체크, 선전, 감성, 함의,
번역 쌍, 인텐트 라우팅을 다룹니다.

일부 소스는 행을 공유합니다. 여러 아랍어 트위터 데이터셋에는 같은 트윗이 서로 다른
레이블로 들어 있습니다. 어떤 트윗이 한 소스의 학습 데이터에 있고 다른 소스의 보류
데이터에도 있으면 테스트 점수가 왜곡됩니다. 빌드 과정에서 이런 행 9,800개를 찾아
학습 분할에서 제거했습니다.

## 효과가 있을까요?

37,972개 요청으로 이루어진 포르투갈어 보류 테스트 세트에서 Jevásio-0.8B-V2는
질문의 77,5 %에 올바르게 답합니다. 첫 번째 버전은 66,0 %였습니다. 보정 오차(ECE)는
0,016으로, 이 모델의 확률이 정직하다는 뜻입니다.

Jevhakim의 아랍어 테스트 세트에는 질문이 141,217개 있습니다. 여기에는 모델이
학습 중에 한 번도 보지 못한 소스 22개가 포함되어 있습니다.

| | Kev-0.8B | Jevhakim-0.8B |
| :--- | ---: | ---: |
| 정확도 | 0,503 | 0,661 |
| 확신도 ≥ 0,9로 답한 질문의 비율 | 0,050 | 0,366 |
| 해당 질문에서의 정확도 | 0,926 | 0,940 |

마지막 두 행이 실제 사용에서 중요합니다. Jevhakim은 세 질문 중 하나에서 확신(0,9
이상)하며, 확신할 때는 94 %가 맞습니다. Kev는 스무 질문 중 하나에서만 확신합니다.
따라서 확신하는 답은 그대로 통과시키고 나머지만 사람에게 보내면 됩니다.

<picture>
  <source srcset="/blog/jevasio/jevhakim-per-source-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/jevasio/jevhakim-per-source-light.svg" alt="Kev-0.8B와 Jevhakim-0.8B의 아랍어 테스트 소스별 정확도를 나타낸 점 그래프. Jevhakim은 학습한 모든 소스에서 더 높으며(예: arafacts는 0,097에서 0,763), 보지 못한 belebele_ar와 arabic_mmlu에서는 약간 낮습니다." width="800" loading="lazy">
</picture>

일부 과제는 크게 달라졌습니다. 일부 소스는 아랍어 주장이 사실인지 확인하는
과제입니다. arafacts에서 Kev는 0,097을 기록했고 Jevhakim은 0,763을 기록합니다.
안전하지 않은 프롬프트 탐지(guardrail)는 0,392에서 0,894로 올랐습니다. 이집트
아랍어 번역 쌍은 0,614에서 0,980으로 올랐습니다. 학습 중에 보지 못한 두 소스,
belebele_ar와 arabic_mmlu(독해와 시험 문제)에서는 Jevhakim이 Kev보다 약간 낮습니다.

## 어디에 쓸 수 있을까요?

### 지원 수신함 분류

다음은 두 가지 질문을 붙인 상점 메시지입니다. 이 코드는 Kev 클라이언트와 Jevásio를
실행하는 로컬 Kev 서버를 사용합니다.

```python
from typesafe_sdk import Choice, Noul, TypeSafeClient

client = TypeSafeClient(api_key="local", base_url="http://127.0.0.1:8008", model="kev-latest")
response = client.system_one(
    state={"request": "Fui cobrado duas vezes pela encomenda 1182. Podem devolver uma das cobranças?"},
    questions={
        "team": Choice(instructions="Que equipa deve tratar deste pedido?",
                       criteria={"billing": "Cobranças e reembolsos",
                                 "shipping": "Entregas",
                                 "returns": "Trocas"}),
        "urgent": Noul(instructions="Este pedido precisa de resposta hoje?"),
    },
)
print(response.choices["team"].choice, response.nouls["urgent"].noul)
```

학습 데이터와 마찬가지로 키는 영어로, 값은 포르투갈어로 작성하세요.
[모델 카드](https://huggingface.co/TigreGotico/jevasio-0.8b-v2)에 서버를 시작하는
방법이 나와 있습니다.

### 아랍어 텍스트 검수와 확인

Jevhakim의 학습 소스에는 모욕적 표현, 사이버 괴롭힘, 혐오 발언, 선전, 확인이 필요한
주장이 현대 표준 아랍어와 방언으로 들어 있습니다. 모델 하나가 이 모든 질문에
답합니다. 과제마다 분류기를 따로 학습하고 배포할 필요가 없습니다. 학습 세트는
[jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions)로
공개되어 있으므로 모델이 어떤 과제를 아는지 정확히 확인할 수 있습니다.

## 직접 써 보기

각 모델에는 데모 Space가 있습니다.
[Jevásio](https://huggingface.co/spaces/Jarbas/jevasio)와
[Jevhakim](https://huggingface.co/spaces/Jarbas/jevhakim)입니다. 선택지 네 개(weather,
timer, music, alarm)를 붙여 실제 요청을 보내 보았습니다.

| 요청 | 답 | 확률 |
| :--- | :--- | ---: |
| Vai chover amanhã em Lisboa? | weather | 0,983 |
| Põe um temporizador de dez minutos | timer | 0,989 |
| Acorda-me às sete da manhã | alarm | 0,994 |
| كيف الطقس في الرياض اليوم؟ | weather | 1,000 |
| شغل لي أغنية لفيروز | music | 1,000 |
| صحيني الساعة سبعة الصبح | alarm | 0,982 |

워밍업된 요청은 Space의 GPU에서 243~323 ms가 걸립니다. 콜드 스타트는 몇 초가
걸립니다.

## 한계

약점은 예/아니오 질문입니다. "quero trocar"("교환하고 싶어요")라는 문장에서
Jevásio는 "고객이 환불을 요청하는가?"에 0,514를 줍니다. 이는 답이 아니라 동전
던지기입니다. Jevhakim은 누가 봐도 화가 난 텍스트에 대해 "고객이 화가 났는가?"에
0,318을 줍니다.

Jevásio는 학습하지 않은 종류의 과제에서는 거의 향상이 없습니다(0,477에서 0,479).
Jevhakim은 새로운 종류의 과제에서 과신하므로(ECE 0,09~0,21) 새 과제에서는 확률을
믿기 전에 먼저 점검하세요. 아랍어 방언별 정확도 수치는 없습니다.

라이선스도 제약입니다. 학습 데이터는 동일 조건 변경 허락에 비영리 조건이 붙어
있어서 두 모델 모두 CC BY-NC-SA 4.0입니다. 상업적 용도로는 Kev-0.8B(Apache-2.0)를
사용하는 것이 방법입니다.

## 받기

- 모델: [jevasio-0.8b-v2](https://huggingface.co/TigreGotico/jevasio-0.8b-v2),
  [jevasio-4b-v2](https://huggingface.co/TigreGotico/jevasio-4b-v2),
  [jevhakim-0.8b](https://huggingface.co/TigreGotico/jevhakim-0.8b),
  [jevhakim-4b](https://huggingface.co/TigreGotico/jevhakim-4b)
- 데이터셋: [jevasio-decisions-v2](https://huggingface.co/datasets/TigreGotico/jevasio-decisions-v2),
  [jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions)
- 위의 모든 수치는 0.8B 모델 기준입니다.
