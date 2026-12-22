---
title: "바란케뇨어와 미란다어로 번역하기"
description: "포르투갈의 두 소수 언어는 번역 모델을 학습시킬 텍스트가 거의 없습니다. pt2barranquenho와 pt2mirandese는 출처를 밝히는 규칙으로 포르투갈어를 번역하며, 서버 없이 브라우저에서 실행됩니다."
date: 2026-11-06
updated: 2026-12-21
lang: ko
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Barranquenho"
  - "Mirandese"
  - "machine translation"
  - "low-resource languages"
draft: false
---

포르투갈에는 포르투갈어 외에 두 가지 언어가 더 있으며, 둘 다 규모가 작습니다.

**바란케뇨어**(Barranquenho)는 스페인과의 국경에 있는 인구 약 1,500명의 도시 바랑쿠스(Barrancos)의 언어입니다. 포르투갈어를 바탕으로 하면서 안달루시아와 에스트레마두라 지방 스페인어의 특징을 지니고 있습니다. 포르투갈은 2021년에 이 언어를 문화유산으로 인정했고, 첫 정서법 규약과 문법서, 사전은 2025년에야 나왔습니다.

**미란다어**(Mirandese, *lhéngua mirandesa*)는 북동부 테라 데 미란다(Terra de Miranda) 지역의 아스투리아스-레온 계열 언어입니다. 화자는 4,000명이 안 되며, 해당 지역에서 포르투갈어와 함께 공용어로 인정받고 있습니다.

번역 모델은 병렬 텍스트, 즉 수많은 문장과 그 번역문을 보고 학습합니다. 바란케뇨어에는 병렬 코퍼스가 없습니다. 미란다어에는 위키백과 텍스트 일부와 신경망 시스템(위키미디어 번역 서비스가 사용하는 Google의 30억 파라미터 모델 MADLAD-400 3B), 그리고 JavaScript로 만든 오래된 규칙 기반 도구가 있습니다. 소수 언어용 규칙 기반 플랫폼으로 흔히 쓰이는 Apertium에는 두 언어 모두 번역쌍이 없습니다. GitHub, Hugging Face, 웹을 검색했지만 바란케뇨어로 번역하는 다른 번역기는 찾지 못했으므로, 우리가 아는 한 `pt2barranquenho`가 최초입니다.

앞서 이 언어의 발음 모델인 [g2p_barranquenho](https://github.com/TigreGotico/g2p_barranquenho)를 만들었습니다. 이번 두 번역기는 그다음 단계로, 텍스트를 써 줍니다.

## 할 수 있는 일

```bash
uv pip install --prerelease=allow pt2barranquenho pt2mirandese
```

```python
from pt2barranquenho import translate as to_barranquenho
from pt2mirandese import translate as to_mirandese

to_barranquenho("Ontem fomos à feira e comprámos três quilos de feijão.")
# 'Onten fomu à fêra i compramu trêh quilu de fejãu.'

to_mirandese("Ela foi com o irmão para a escola e começou a escrever um poema.")
# 'Eilha fui cul armano pa la scola i ampeçou a screbir un poema.'
```

같은 포르투갈어 문장을 두 언어로 옮긴 결과입니다(pt2barranquenho 1.0.4a1, pt2mirandese 0.5.2a1).

| 포르투갈어 | 바란케뇨어 | 미란다어 |
| :--- | :--- | :--- |
| A minha mãe disse-me que o leite estava frio. | A minha mãi me dissi que a lêti ehtaba friu. | La mie mai dixo-me que l lheite staba friu. |
| O livro do meu pai está na mesa. | U libru du mê pai ehtá na mesa. | L lhibro de l miu pai stá na mesa. |
| As meninas brincavam. | Ah menina brincabon. | Las ninas gaiában. |
| Ele disse que não. | Eli dissi que nãu. | El dixo que nó. |
| Lisboa é a capital de Portugal. | Lihboa é a capitá de Portugá. | Lisboua ye la capital de Pertual. |

두 언어는 서로 다른 방향으로 변합니다. 바란케뇨어는 자음 앞의 *s*를 *h*로 바꾸고(*Lihboa*), 강세 모음 뒤의 어말 *-l*이나 *-r*을 떨어뜨리며(*capitá*), 대명사를 동사 앞으로 옮깁니다(*me dissi*). *leite*는 스페인어 *la leche*를 따라 성이 여성이 되어 *a lêti*가 됩니다. 미란다어는 전통 어휘에서 *lh-*를 쓰고(*lhibro*, *lheite*), 고유한 관사(*l*, *la*)를 쓰며, "놀다"를 뜻하는 *gaiar*처럼 자기만의 단어도 가지고 있습니다.

두 번역기는 `{name}` 같은 템플릿 슬롯을 그대로 유지하므로 애플리케이션의 메시지 파일을 변환할 수 있습니다.

```python
to_mirandese("Olá {name}, o alarme está ligado.")
# 'Oulá {name}, l'alarme stá ligado.'
```

## 바란케뇨어: 두 권의 책에서 가져온 규칙

코퍼스가 없으므로 근거 자료는 2025년에 에보라 대학교(University of Évora)에서 나온 두 권의 참고서뿐입니다. M. F. Gonçalves, M. V. Navas, V. M. D. Correia가 쓴 *Convenção Ortográfica do Barranquenho*와 *Gramática Básica de Barranquenho*입니다.

`pt2barranquenho`의 각 규칙에는 근거가 된 책의 절 번호가 붙어 있습니다. 표에는 해당 절의 인용문이 쪽수와 함께 실려 있고, 규칙과 인용문이 일치하지 않으면 테스트가 실패합니다. 두 책의 내용이 다를 때는 Convenção를 따르며, 저장소에 해당 사례가 모두 나열되어 있습니다.

규칙은 철자(*viva* → *biba*), 어말 모음(*tempo* → *tempu*), 치찰음, 동사 어미(*-ava* → *-aba*), 대명사의 위치, 완곡 표현, 소유사, 닫힌 어휘 부류를 다룹니다. 일부 규칙은 철자가 아니라 문법에 관한 것입니다. 바란케뇨어는 포르투갈어라면 대명사를 쓰지 않을 일부 동사에 대명사를 씁니다.

```python
to_barranquenho("O meu avô já morreu.")
# 'U mê abô já se morreu.'
```

스페인어처럼 성이 바뀌는 명사도 있습니다. *as laranjeiras* → *uh laranjêru*가 그 예입니다. 또 13개 명사는 아예 다른 단어가 됩니다. *cócegas* → *cohquilha*, *javali* → *jabardu* 같은 경우입니다.

## 미란다어: 규칙, 단어 목록, 그리고 원어민

미란다어는 텍스트가 더 많아서 번역기가 세 개의 층으로 이루어져 있습니다. 단어는 그 단어를 가진 첫 번째 층에서 처리됩니다.

1. **원어민의 교정**이 무엇보다 우선합니다. 그중에는 거짓 친구(false friend)도 있습니다. 포르투갈어 *brincar*("놀다")는 미란다어로 *gaiar*인데, 미란다어 *brincar*는 "뛰어오르다"를 뜻하기 때문입니다. 포르투갈어 *bolo*("케이크")는 *bolho*인데, 미란다어 *bolo*는 "비행"을 뜻하기 때문입니다.
2. **단어 목록.** 1999년 정서법 규약에 실린 1,699개 단어와, 주로 위키백과에서 나온 113,593개 병렬 행에서 학습한 10,106개 단어입니다. 필자마다 표기가 다를 때(*lhéngua*와 *léngua*)는 가장 빈도가 높은 형태가 채택되지만, 코퍼스보다 규약의 형태가 우선합니다.
3. **철자 규칙**은 나머지 단어에 적용됩니다. *v* → *b*, *-ção* → *-çon*, *es-* → *s-*, 그리고 규약의 동사 어미가 여기에 해당합니다.

일부 규칙은 단어 주변의 단어를 살펴봅니다. *Não*는 동사 앞에서는 *nun*, 휴지 앞에서는 *nó*가 됩니다. *el dixo que nó*가 그 예입니다.

## 성능은 어느 정도인가

chrF2는 번역문이 참조 번역과 공유하는 문자 시퀀스의 양을 0에서 100까지의 값으로 나타냅니다. 포르투갈어를 그대로 복사한 결과를 기준선으로 삼았습니다.

바란케뇨어 결과입니다.

| 테스트 세트 | 행 수 | 포르투갈어 복사 | pt2barranquenho |
| :--- | ---: | ---: | ---: |
| Convenção의 샘플 텍스트 | 8 | 59,1 | 94,8 |
| 두 책의 예문(규칙의 출처) | 321 | 40,3 | 85,2 |
| 다른 출처의 문장을 2025년 표기법으로 고쳐 쓴 것 | 34 | 34,2 | 61,7 |

첫 번째 세트는 이어지는 글에 대한 최선의 테스트입니다. 규칙이 이 텍스트를 보고 작성된 것이 아니기 때문입니다. 세 번째는 오래된 출처에서 가져온, 처음 보는 구어입니다. 이 화자들의 어휘와 문법이 책의 내용과 다르기 때문에 어렵습니다.

미란다어는 MADLAD-400과 비교했습니다.

| 테스트 세트 | 행 수 | 포르투갈어 복사 | MADLAD-400 3B | 규칙만 사용 | pt2mirandese |
| :--- | ---: | ---: | ---: | ---: | ---: |
| 위키미디어 번역(테스트 분할) | 1.489 | 62,4 | 89,0 | 87,2 | 94,7 |
| Tatoeba, 일상 문장 | 35 | 35,1 | 48,0 | 50,1 | 64,3 |

"규칙만 사용"은 단어 목록을 끈 것입니다. 단어 목록은 테스트 세트를 포함한 모든 병렬 텍스트에서 학습하므로, 처음 보는 텍스트에 대한 정직한 점수는 이쪽입니다. 백과사전식 텍스트에서는 규칙만으로도 30억 파라미터 모델에 근접합니다. 일상 문장에서는 규칙이 더 낫습니다. 단어 목록을 함께 쓰면 pt2mirandese는 어떤 CPU에서도 실행되는 408 KB 크기의 Python wheel이지만, MADLAD는 약 5 GB가 필요합니다.

## 활용 방법

- **브라우저에서 사용해 보기.** 둘 다 Hugging Face에 데모가 있습니다. [pt2barranquenho](https://huggingface.co/spaces/TigreGotico/pt2barranquenho)와 [pt2mirandese](https://huggingface.co/spaces/TigreGotico/pt2mirandese)입니다. 페이지가 Pyodide로 패키지를 불러오므로 규칙이 브라우저 안에서 실행되고, 어떤 서버도 입력한 텍스트를 보지 못합니다.
- **애플리케이션 번역하기.** 포르투갈어 메시지 파일을 입력하세요. 슬롯은 그대로 유지되며, 화자가 초안을 교정하면 처음부터 번역하는 것보다 빠릅니다.
- **학습 데이터 만들기.** 미란다어 번역기는 이후 신경망 모델에 쓸 합성 병렬 텍스트를 만들기 위한 목적도 있습니다.
- **다른 언어에서 번역하기.** [linguonnx](https://github.com/TigreGotico/linguonnx)는 포르투갈어에서 미란다어로 가는 경로를 pt2mirandese로 연결하므로, 영어에서 포르투갈어를 거쳐 미란다어에 도달할 수 있습니다.

## 할 수 없는 일

- **바란케뇨어 출력은 화자의 검토를 받지 않았습니다.** 규칙은 책에서만 가져왔습니다.
- **처음 보는 일상 텍스트는 여전히 어렵습니다.** 외부 문장에 대한 바란케뇨어 점수는 61,7이고, 미란다어는 *pele*("피부")에 해당하는 *teç* 같은 일상 어휘와 관용구를 놓칩니다.
- **미란다어의 성 변화는 완전하지 않습니다.** 단어 목록이 명사의 성을 바꿔도 관사가 항상 따라 바뀌지는 않습니다.
- **한 방향만 지원합니다.** 둘 다 유럽 포르투갈어에서 번역하며, 반대 방향은 지원하지 않습니다.

## 받기

- [GitHub의 pt2barranquenho](https://github.com/TigreGotico/pt2barranquenho)와 [PyPI](https://pypi.org/project/pt2barranquenho/)
- [GitHub의 pt2mirandese](https://github.com/TigreGotico/pt2mirandese)와 [PyPI](https://pypi.org/project/pt2mirandese/)
