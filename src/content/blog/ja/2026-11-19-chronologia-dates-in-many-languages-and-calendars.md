---
title: "chronologia:「来週の金曜日の3時」から6600万年前まで"
description: "音声アシスタントは、「daqui a duas semanas」や「von Juni bis August」のような表現を、カレンダー上の期間に変換しなければなりません。chronologiaは、1つのエンジン、言語データ、18種類の暦、年の上限がない日付でこれを実現します。その理由、仕組み、そして作れるものを紹介します。"
date: 2026-11-19
lang: ja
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

音声アシスタントに次の4つを話しかけてみてください。

- "The meeting is on the second of May."(会議は5月2日です。)
- "Daqui a duas semanas."(2週間後。)
- "Tenho uma reunião às três e meia."(3時半に会議があります。)
- "Von Juni bis August."(6月から8月まで。)

どれもカレンダー上の時間を指しています。音声アシスタントは、リマインダーを設定したり、「それは何曜日?」に答えたり、その日の天気を読み上げたりする前に、まずその時間を見つけなければなりません。現在を2026年11月27日 10:00として、次のようになります。

| 文 | 意味 |
| :--- | :--- |
| the meeting is on the second of may | 2027年5月2日 |
| daqui a duas semanas | 2026年12月11日 10:00 |
| tenho uma reunião às três e meia | 今日の15:30 |
| von Juni bis August | 2027年6月1日から9月1日まで |

これらは珍しい表現ではありません。どの言語でも、人々が毎日使っている言い方です。

## すべての言語に1つのエンジン

日付を読み取る一般的な方法は、言語ごとに手書きのルールを並べたループを用意することです。1つの言語ならそれで済みます。しかし多くの言語になると、同じルールを各ループで何度も書くことになり、コピーごとに固有のバグが生まれます。ポルトガル語で直しても、ドイツ語には何の効果もありません。

[**chronologia**](https://github.com/TigreGotico/chronologia)には、各言語のデータを読み込む1つのエンジンがあります。エンジンを1か所直せば、すべての言語が直ります。日付の中の数、たとえば「daqui a duas semanas」の「duas」は、前回の記事で紹介した数の読み取りライブラリ[numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text)が担当します。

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

この記事の出力はすべて、このアンカーを使った chronologia 0.48.2a2 によるものです。

## 表現が指すのは時間の幅

単純な読み取り器は、1つの時点を返します。しかし「6月」は時点ではなく、1か月です。「午後3時」は1分、「1990年代」は10年です。「6月」に対して1つの時点を返すと、呼び出し側は、それが6月の最初の1秒なのか、月全体なのかを区別できません。

chronologiaは**半開区間**の期間 `[start, end)` を返します。期間の幅が不確かさを表します。「Às três e meia」は幅1分です。「Von Juni bis August」は6月1日に始まり9月1日に終わるので、8月全体を含みます。期間は幅から自分の解像度が分かるので、値と食い違う別のタグは必要ありません。

日付ではない部分のテキストは**remainder**(残り)として返ります。「the meeting is on the second of may」からは、期間と、残りの「the meeting is」が得られます。スキルはこの残りをリマインダーのタイトルに使えます。

## 年の上限がない日付

Pythonの`datetime`は、1年から9999年までしか扱えません。カレンダーアプリには十分ですが、「ジュラ紀」や「6600万年前」には足りません。chronologiaには独自の日付型`AstroDate`があります。`datetime`と同じように使えますが、年の上限がありません。紀元前1年を0年とする天文学的な年の数え方を使います。

```python
extract_timespan("66 million years ago", "en", anchor)
# start year -65998050, end year -64998050: a span one million years wide
```

この期間の幅は100万年です。期間が`timedelta`で扱うには広すぎる場合(約274万年)は、chronologiaは代わりに`WideDuration`を返します。

## 18種類の暦

chronologiaのすべての暦は、ユリウス通日(すべての暦が共有する日数の通し番号)を介して変換されます。暦は18種類あり、ヘブライ暦、イスラム暦(市民暦とウンム・アル=クラー暦)、中国暦、コプト暦、エチオピア暦、バハイ暦、フランス革命暦、マヤ長期暦などがあります。

```python
from datetime import date
from chronologia import CALENDARS

CALENDARS["hebrew"].from_astro(date(2026, 11, 27))       # 5787-09-17
CALENDARS["umm_al_qura"].from_astro(date(2026, 11, 27))  # 1448-06-17

extract_timespan("the 15th of Ramadan 1446", "en", anchor)
# 2025-03-15
```

各期間には**basis**(根拠)も付きます。exact(正確)、tabulated(表による)、reconstructed(復元)、predicted(予測)のいずれかです。人々が新月を観測した時点で始まるイスラム暦の月には、未来については正確な日付がありません。chronologiaはこれを、basisが`predicted`の2日間の期間として返します。紀元前44年3月のイドゥス(15日)は、先発ユリウス暦で、グレゴリオ暦の3月13日にあたります。

## 単語だけでなく文法も

ヒンディー語では、कल は「昨日」と「明日」の両方を意味します。単語リストでは、どちらかを決められません。決めるのは動詞です。

```python
extract_timespan("कल की दावत कैसी थी", "hi", anchor)       # 2026-11-26
extract_timespan("कल की दावत में आना ज़रूर", "hi", anchor)  # 2026-11-28
```

最初の文では、動詞 थी が होना(「である」)の過去形なので、कल は昨日です。2番目の文では、आना が命令形なので、कल は明日です。動詞がない場合や、両方の時制の動詞がある場合、chronologiaは推測せず、日付を返しません。ヒンディー語の母語話者が、この単独の語は文脈に依存すると述べたためです。過去と未来の動詞のリストは、コードではなくデータファイルです。

## 言語はデータ

chronologiaのほとんどの言語は、JSONファイル、単語リスト、正解テストセットでできています。ヒンディー語のように、データ形式では表せないルールのために、エンジンに小さなPythonフックを持つ言語も少数あります。リポジトリには62のロケールフォルダがあり、その中にPythonはありません。日付の中の数(「duas semanas」、「vinte e sete」)は、多くの言語の数を読み取る[numtag](https://github.com/TigreGotico/numtag)が担当します。

難しいケースは、裁定として書き留められています。たとえば、13:04に言う「in two hours」は15:04であり、15:00に丸めるのは欠陥です。「next」は、現在より厳密に後の最初の出現を意味します。日のない月(「in March」)は、現在がその月の中なら今月、その月が終わっていれば来年、それ以外は今年です。

## 日付を読み上げる

読み取り器には、書き出し側もあります。ポルトガル語向けには、`chronologia.spoken`が日付や時刻を、ヨーロッパ式またはブラジル式の表記で言葉として書き出します。

```python
from chronologia.spoken import spoken_date
spoken_date("pt-BR", day=27, month=11, year=2026, weekday=4)
# 'sexta-feira vinte e sete de novembro de dois mil e vinte e seis'
```

音声がポルトガル語の日付を読み上げるとき、[text2spoken](https://github.com/TigreGotico/text2spoken)はこの書き出し機能を使います。

## 他の日付ライブラリとの比較

chronologia 0.55.8a1 を、日付を読み取る3つのPythonパッケージと比較しました。[dateparser](https://pypi.org/project/dateparser/) 1.5.1、[parsedatetime](https://pypi.org/project/parsedatetime/) 2.6、[dateutil](https://pypi.org/project/python-dateutil/) 4.0.0 です。テストセットは12言語の15,145文で、曜日、1日の時間帯、時刻、祝日、2つの部分からなる日付、屈折形、日付に見えるだけの一般的な単語を含みます。各文はモデルが書き、別のモデルが確認しました。正しい日付は、固定したアンカーからPythonが計算しました。文は言語モデルが書き、chronologiaはそれらに合わせて調整されているため、これは保持データではなく回帰セットです。このセットはchronologiaに有利です。

各パッケージは同じ仕事をするわけではありません。

| パッケージ | 入力 | 出力 | 位置 |
| :--- | :--- | :--- | :--- |
| chronologia `extract_timespans` | 文 | すべての日付(期間として) | あり |
| dateparser `search_dates` | 文 | すべての一致(時点として) | テキストのみ |
| parsedatetime `nlp` | 文 | すべての一致(時点として) | あり |
| dateutil `parse(fuzzy=True)` | 文 | 1つの時点 | なし |

dateutilは英語の月名と曜日名しか読めないため、テストでは実行しませんでした。テストでは各パッケージに文全体を与え、最初の日付を確認します。

<picture>
  <source srcset="/blog/chronologia/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-sentence-light.svg" alt="日付を正しく読み取れた文の割合を示す棒グラフ。chronologia: pt-PT 0.98、pt-BR 0.97、es-CO 0.88、fr 0.99、it 0.92、de 0.92、nl 0.97、da 0.86、hi 0.80、bn 0.80、kab 0.60、mwr 0.49。dateparser: 0.18〜0.36、kabとmwrはなし。parsedatetime: pt-PT、pt-BR、es-CO、fr、de、nlで0.11〜0.45。" width="900" loading="lazy">
</picture>

8つのヨーロッパ言語では、chronologiaは日付の86〜99 %を読み取り、dateparserは24〜36 %、parsedatetimeは11〜45 %です。ヒンディー語とベンガル語では、chronologiaは80 %、dateparserは25 %と18 %です。カビル語とマールワーリー語では、chronologiaが唯一のパッケージです。カビル語の文の60 %、マールワーリー語の文の49 %を読み取ります。

逆の面も重要です。日付読み取り器は、日付がない場所に日付を見つけてはいけません。「Verão」は「夏」ですが、「eles verão o filme」では動詞で、「彼らは映画を見るだろう」という意味です。単独の数は、たいてい日ではありません。

<picture>
  <source srcset="/blog/chronologia/thirdparty-false-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-false-light.svg" alt="日付のない文のうち、パッケージが日付を返した文の割合を示す棒グラフ(低いほど良い)。chronologia: pt-PT 0.05、pt-BR 0.03、es-CO 0.30、fr 0.28、it 0.03、de 0.02、nl 0.06、da 0.15、hi 0.05、bn 0.01、kab 0.03、mwr 0.02。dateparser: pt-PT 0.14、pt-BR 0.08、es-CO 0.56、fr 0.60、it 0.00、de 0.69、nl 0.16、da 0.47、hi 0.39、bn 0.24。parsedatetime: pt-PT 0.08、pt-BR 0.03、es-CO 0.26、fr 0.29、de 0.42、nl 0.28。" width="900" loading="lazy">
</picture>

ここではchronologiaは、ほとんどの言語で誤検出が最も少ないものの、すべての言語ではありません。イタリア語ではdateparserの0 %に対して3 %です。スペイン語ではparsedatetimeの26 %に対して30 %です。スペイン語(30 %)とフランス語(28 %)は、chronologia自身の中でも最も高い率です。これらの文の大半は私たちがわざと書いた罠ですが、どれも実際の欠陥です。

chronologiaは最も遅くもあります。ノートPCの1コアで1文あたり約12 msで、dateparserは1.6 ms、parsedatetimeは0.2 msです。chronologiaは、文中のすべての日付を、文法を使って期間として読み取ります。音声コマンドなら12 msは小さな値です。日付形式が固定された数百万行のログなら、より単純なパーサーのほうが速くなります。

### 標準ライブラリとの比較

Pythonの`datetime`は、1年から9999年までしか扱えません。

| 入力 | `datetime` | chronologia |
| :--- | :--- | :--- |
| the year 10000 | `date(10000, 1, 1)`: ValueError | +010000-01-01 |
| the year 0 | `date(0, 1, 1)`: ValueError | 0000-01-01 |
| "44 a.C."(紀元前44年) | 1年より前は扱えない | -43年(天文学的な年の数え方) |
| "27 de junho de 2017" | `strptime(..., "%d de %B de %Y")`: デフォルトのロケールではValueError | 2017年6月27日 |
| "amanhã às cinco da tarde" | `fromisoformat`: ValueError | 2017-06-28 17:00 |

## どれくらい確かか

すべての読み取り結果には`confidence`(信頼度)が付きます。音声アシスタントはこれを使って、その日付に従って動くか、先に「明日の15:00、でよろしいですか?」と確認するかを決めます。スコアは確率ではなく順位で、chronologiaは`medium`と`high`の2つの閾値を公開しています。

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

単純な方針は次のとおりです。`high`以上なら実行し、`medium`と`high`の間なら確認し、`medium`未満なら聞き直します。季節の読み取りは、季節がいつ始まるかが慣習によって異なるため、ベンチマークで正しかったことがなく、「next summer」のスコアは低くなります。

読み取り結果のスコアは、その構文(暦の日付、時刻、季節など)の事前値から始まります。この事前値は、ベンチマークの行の5分の1で測定した、各構文の精度から得ています。結果は、何も調整していない残りの5分の4(16,198行)で測定しました。以前、手で設定した事前値では、スコアが正しい読み取りを誤った読み取りより上に並べる力は偶然と変わらず、AUROCは0.508でした。現在のAUROCは0.789です。測定した12言語すべてで上昇し、そのうち11言語で有意な上昇でした。ベンガル語ではスコアがもともとよく順位付けできており、0.06の上昇は有意ではありません。

<picture>
  <source srcset="/blog/chronologia-confidence/risk-coverage-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia-confidence/risk-coverage-light.svg" alt="テストの読み取り結果11,312件すべてについての、カバレッジとリスクの関係。修正前は、リスクが0.07から0.24の間で上下し、カバレッジを下げてもリスクは下がらない。修正後は、カバレッジ20%で0.04、50%で0.05、80%で0.08となり、カバレッジ100%では両方の曲線が0.15で一致する。" width="900" loading="lazy">
</picture>

この曲線は、読み取り結果を信頼度で並べ、上位の一定割合を残し、その中の誤りを数えたものです。スコアの高い上位半分では、誤りは5.2%で、以前の16.5%から下がりました。`high`では、残した読み取りの96.2%が正しく、`high`が残すのは、以前の12件に1件ではなく5件に1件です。ヒンディー語(87.6%)とカビル語(88.3%)は、`high`でまだ目標の90%に届いていません。「until Christmas」の読み取りは、高いスコアでもまだ誤っています。誤りはスコアではなく読み取りにあります。ベンチマークは主にモデルが書いた文による回帰セットなので、実際のテキストでは別の数値になるかもしれません。

## 何が作れるか

- **音声アシスタントのスキル。** OpenVoiceOSの日時、アラート、天気のスキルは、リクエストの日付と時刻の読み取りにchronologiaを使っています。
- **カレンダーツール。** 日付をヘブライ暦やイスラム暦に変換したり、祭りのグレゴリオ暦の日付を調べたり、日付を2つの暦で並べて表示したりできます。
- **歴史と科学。** テキストの「the Jurassic」、「44 BC」、「66 million years ago」を読み取り、現代の日付と並べ替えたり比較したりできる期間として得られます。
- **音声出力。** ポルトガル語の音声に、どの日付についても正しい文を渡せます。

## うまくいかないところ

最大の未解決の欠陥は、日付のないテキストに日付を返してしまうことです。一般的な単語が時間を表す語でもある場合があります。「I had a bad fall」は、「fall」が秋でもあるため、9月から12月を返します。「May I come in」は5月を返します。

## 試してみる

[chronologia Space](https://huggingface.co/spaces/TigreGotico/chronologia)は、Pyodideを使ってブラウザ上でパッケージを実行します。テキストがサーバーに送られることはありません。
