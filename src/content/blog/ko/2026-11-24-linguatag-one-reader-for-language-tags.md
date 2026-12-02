---
title: "linguatag: 사용자는 어떤 언어를 요청했을까?"
description: "pt_br, pt-BR, por-BR은 같은 언어입니다. iw는 히브리어입니다. 'pt'만 있는 태그는 한 나라를 뜻해야 합니다. 그리고 포르투의 목소리는 리스본의 목소리와 다릅니다. linguatag는 언어 태그를 읽고, 표준화하고, 매칭하며, 사설 용도(private-use) 서브태그로 도시 하나 단위까지 방언을 표현합니다."
date: 2026-11-24
lang: ko
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguatag"
  - "BCP 47"
  - "dialects"
  - "NLP"
draft: false
---

여러 언어로 사람들에게 서비스하는 프로그램은 어디서나 같은 질문을 마주합니다.
사용자가 언어 하나를 요청합니다. 여러분에게는 음성, 번역 모델, 단어 목록, 키보드 배열 같은
리소스 모음이 있습니다. 어느 것이 가장 잘 맞을까요? 아니면 맞는 것이 아예 없을까요?

질문은 단순해 보이고, 짧은 문자열 비교로 답이 나올 것 같습니다. 하지만 그렇지 않습니다.

## 잘못되기 쉬운 다섯 가지

**같은 태그에 철자가 여러 가지입니다.** `pt_br`, `PT-br`, `pt-BR`은 같은 태그입니다.
세 글자 코드를 쓴 `por-BR`도 마찬가지입니다.

**일부 코드는 바뀌었습니다.** `iw`는 히브리어의 옛 코드이고, `in`은 인도네시아어, `mo`는
몰도바어(곧 루마니아어)의 옛 코드입니다. 오래된 데이터에는 여전히 이 코드가 쓰입니다.

**'pt'처럼 단독 태그는 한 나라를 뜻해야 합니다.** `pt`를 요청한 사용자는 한 지역의
음성을 받게 됩니다. 어느 지역일까요?

**접두사는 어족이 아닙니다.** 아랍어를 확인하는 흔한 방법은 `tag.startswith("ar")`입니다.
이 방법은 레반트 아랍어(`apc`), 메소포타미아 아랍어(`acm`), 튀니지 아랍어(`aeb`)를 놓치고,
아랍어가 아닌 마푸둥군어(`arn`), 아라곤어(`arg`), 아라벨라어(`arl`)를 받아들입니다.

**나라는 방언이 아닙니다.** `pt-PT`는 리스본, 포르투, 아조레스, 마데이라를 모두 포함합니다.
이 지역들은 소리가 서로 다릅니다. 그러나 표준에는 도시를 가리키는 코드가 없습니다.

[**linguatag**](https://github.com/TigreGotico/linguatag)는 문자열 요령이 아니라
데이터로 이 문제들을 하나씩 해결합니다.

```bash
uv pip install --prerelease=allow linguatag
```

아래의 모든 출력은 linguatag 0.13.5a1 기준입니다.

## 모든 태그를 하나의 형태로

```python
from linguatag import standardize_lang

standardize_lang("pt_br")   # 'pt-BR'
standardize_lang("por-BR")  # 'pt-BR'
standardize_lang("iw")      # 'he'
standardize_lang("mo")      # 'ro'
standardize_lang("sh")      # 'sr-Latn'
```

규칙은 IANA Language Subtag Registry와 유니코드 로케일 데이터인 CLDR에서 가져옵니다.
linguatag는 둘 다 패키지에 포함하고 있어서 네트워크가 필요 없고 의존성도 없습니다.

## 단독 태그와 가장 가까운 매치

단독 태그에는 기본 지역과 가능성이 높은 문자 체계(script)가 붙습니다.

```python
from linguatag import with_default_region, likely_script

with_default_region("pt")  # 'pt-PT'
with_default_region("en")  # 'en-GB'
likely_script("zh-TW")     # 'Hant'
```

linguatag는 단독 태그에 그 언어가 처음 생겨났고 지금도 쓰이는 지역을 지정합니다.
`pt`는 포르투갈, `en`은 영국입니다. 이것은 표준이 아니라 선택입니다.
가장 잘 알려진 Python 태그 라이브러리인 [langcodes](https://pypi.org/project/langcodes/)는
반대로 선택합니다. `pt`는 브라질, `en`은 미국입니다. 둘 다 합리적입니다. 다만 프로그램은
자신이 어느 쪽을 받는지 알아야 합니다.

리소스를 고르려면 목록에서 가장 가까운 태그를 요청하면 됩니다.

```python
from linguatag import closest_lang

closest_lang("pt-AO", ["pt-BR", "pt-PT"])                # 'pt-PT'
closest_lang("zh-HK-HiuMaanNeural", ["zh-CN", "zh-HK"])  # 'zh-HK'
closest_lang("de", ["fr", "it"])                         # None
```

앙골라 포르투갈어는 유럽 표준을 따르므로 `pt-PT` 음성을 받습니다. 태그 뒤에 붙은 음성
이름은 무시됩니다. 충분히 가까운 것이 없으면 틀린 언어 대신 `None`을 돌려줍니다.

## 아랍어는 하나의 어족입니다

아랍어는 거시언어(macrolanguage)입니다. 모로코 아랍어부터 걸프 아랍어까지 약 30개 언어를
하나의 이름으로 부릅니다. ISO 639-3이 그 구성원을 나열하고, linguatag는 그 목록을 읽습니다.

```python
from linguatag import is_arabic_variety

[is_arabic_variety(t) for t in ["apc", "acm", "aeb", "arz"]]  # [True, True, True, True]
[is_arabic_variety(t) for t in ["arn", "arg", "arl"]]         # [False, False, False]
```

## 사설 용도 태그로 표현하는 방언

언어 태그 표준인 BCP 47은 나라 단위에서 멈춥니다. 그 아래에 대해서는 사설 용도
서브태그 `-x-`를 제공합니다. `x` 뒤에 오는 것은 무엇이든 여러분이 정의할 수 있습니다.
대부분의 라이브러리는 이를 무시합니다.

linguatag는 이 서브태그에 의미를 부여합니다. 우리 음소 변환기
[orthography2ipa](https://github.com/TigreGotico/orthography2ipa)의 언어 명세에서 가져온
방언(lect) 189개의 트리를 갖고 있습니다. 각 lect에는 부모가 있습니다.

```python
from linguatag import parent, ancestors, family

parent("pt-PT-x-porto")         # 'pt-PT-x-minho'
ancestors("pt-PT-x-porto")[:3]  # ['pt-PT-x-minho', 'pt-PT', 'pt-PT-x-medieval']
family("pt-PT-x-porto")         # 'Indo-European > Italic > Romance > Ibero-Romance'
ancestors("ars-SA-x-qassim")[:2]  # ['ars-SA', 'ar-x-peninsul']
```

포르투 말은 포르투갈 북부의 민호(Minho) 그룹에 속하며, 그 위에 유럽 포르투갈어가 있고,
이는 중세 포르투갈어에서 내려옵니다. 카심(Qassim) 말은 사우디아라비아의 나즈드
아랍어(`ars-SA`)에 속하고, 이는 반도 아랍어의 하나입니다.

이 트리 덕분에 방언 매칭이 가능해집니다. 포르투갈어 음성이 다섯 개 있다고 해 봅시다.

```python
voices = ["pt-PT", "pt-BR", "pt-PT-x-porto", "pt-PT-x-lisbon", "pt-PT-x-acores"]
```

브라가 출신 사용자가 자기 지역의 말을 요청합니다. 브라가 음성은 없습니다. 어느 음성이 가장
가까울까요? 이는 사용자가 무엇을 원하느냐에 달려 있으므로, linguatag가 직접 묻습니다.

```python
closest_lang("pt-PT-x-braga", voices)                     # 'pt-PT'
closest_lang("pt-PT-x-braga", voices, lects="dialect")    # 'pt-PT-x-porto'
closest_lang("pt-PT-x-braga", voices, lects="standard")   # 'pt-PT'
```

`lects="dialect"`에서는 가장 가까운 방언이 이깁니다. 브라가와 포르투는 둘 다 민호 그룹에
속하며 트리에서 두 단계 떨어져 있습니다. `lects="standard"`에서는 표준어가 이깁니다.
인자를 생략하면 표준이 정한 대로 사설 용도 부분은 가중치를 갖지 않습니다.

태그에는 트리가 모르는 부분, 예를 들어 화자 이름이 들어갈 수도 있습니다. 그러면
linguatag는 RFC 4647의 조회(lookup) 방식처럼 끝에서부터 서브태그를 하나씩 떼어 냅니다.

```python
from linguatag import lookup_tags

lookup_tags("pt-PT-x-porto-miro")
# ['pt-PT-x-porto-miro', 'pt-PT-x-porto', 'pt-PT', 'pt']
closest_lang("pt-PT-x-porto-miro", voices, lects="standard")  # 'pt-PT-x-porto'
```

그래서 리소스를 원하는 만큼 정밀하게, 즉 언어, 나라, 방언, 도시, 화자 단위로 지정할 수
있습니다. 요청은 여전히 존재하는 가장 가까운 리소스를 찾아냅니다.

같은 태그가 우리의 여러 라이브러리에서 함께 쓰입니다. orthography2ipa에는
`pt-PT-x-porto`의 발음 규칙이 있고, 이를 바탕으로 음성을 학습시킬 수 있습니다. 텍스트
도구는 리스본의 철자 관습을 요청할 수도 있습니다. 모두가 태그를 같은 방식으로 읽습니다.

## linguatag와 langcodes

langcodes는 훌륭하며, 흔한 경우에는 두 라이브러리의 결과가 일치합니다. 우리는 근거가 있는
사례(IANA 레지스트리, CLDR, ISO 639-3 거시언어 표)로 둘을 모두 시험했습니다.

| 작업 | linguatag 0.13.1a1 | langcodes 3.5.1 | `startswith("ar")` |
| :--- | ---: | ---: | ---: |
| `pt_br`, `iw`, `in`, `mo`, `sh` 표준화 | 5/5 | 5/5 | — |
| `zh-TW`가 `zh-Hant`와 매치 | 예 | 예 | — |
| 아랍어인가? 7개 사례 | 7/7 | 6/7 | 1/7 |

langcodes는 메소포타미아 아랍어(`acm`)를 아랍어로부터 거리 64에 둡니다. 이는 자체 매치
한도인 25를 넘으므로, 이라크 사용자를 아랍어 리소스에 매치하지 못합니다.

차이는 방언에 있습니다. langcodes는 표준처럼 `-x-` 서브태그에 의미를 주지 않습니다.
linguatag는 의미를 줍니다.

## 아직 하지 못하는 것

- **트리 대부분은 아직 얕습니다.** 많은 lect가 부모만 있고 더 세분된 그룹이 없습니다.
  예를 들어 아조레스 제도는 아직 하나의 Azores 노드 아래에 있지 않아서,
  `pt-PT-x-sao-miguel`이 `pt-PT-x-acores`와 먼저 매치되지 않습니다.
- **lect 이름은 우리가 정한 것입니다.** 사설 용도 서브태그는 레지스트리가 아닙니다. 다른
  프로그램이 `-x-porto`를 다른 뜻으로 쓸 수 있습니다.
- **기본 지역은 하나의 선택입니다.** 사용자가 `pt`를 브라질로 기대한다면 지역을 명시적으로
  지정하세요.

## 시작하기

- [GitHub의 linguatag](https://github.com/TigreGotico/linguatag) 및
  [문서](https://github.com/TigreGotico/linguatag/tree/dev/docs)
- [브라우저에서 사용해 보기](https://huggingface.co/spaces/TigreGotico/linguatag)
