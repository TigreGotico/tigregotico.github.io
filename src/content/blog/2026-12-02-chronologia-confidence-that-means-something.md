---
title: "Confidence That Means Something"
description: "chronologia gives every date it reads a confidence score. The score did not separate right readings from wrong ones. We set each reading type's score from its measured accuracy, and on held-out sentences in 12 languages the score now ranks right readings above wrong ones: AUROC 0.508 before, 0.789 after."
date: 2026-12-02
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "chronologia"
  - "dates"
  - "NLP"
  - "evaluation"
draft: false
---

A voice assistant hears "marca para amanhã às três" and must decide what to do. It can create the event, or it can ask first: "Tomorrow at 15:00, is that right?". Asking every time is slow. Never asking is wrong too often. The assistant needs a number that tells it when to ask.

[chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) reads dates and times in 65 languages, and every reading it returns has a `confidence`. This post is about making that number useful.

## The problem: a score that did not rank

A confidence score is useful when the readings with high scores are right more often than the readings with low scores. The standard measure of this is the AUROC: the chance that a random right reading scores higher than a random wrong one. 1.0 is a perfect ranking, and 0.5 is a coin toss.

We measured chronologia 0.55.6a1 on the date sentences of the [chronologia-benchmark](https://huggingface.co/datasets/TigreGotico/chronologia-benchmark) in 12 languages. The AUROC was **0.508**. The score did no better than chance. In Colombian Spanish it was 0.330, so there a high score was a sign of a wrong reading.

The cause was in how the score is built. Each reading comes from one construction: a calendar date, a clock time, a weekday, a relative offset such as "in two weeks", a season, and so on. Each construction started from a fixed prior, and the priors were set by hand. Some of them were far from the truth:

| Construction | Readings | Right | Mean confidence |
| :--- | ---: | ---: | ---: |
| `open_range` ("until Christmas") | 32 | 0% | 0.914 |
| `season_ref` ("in summer") | 81 | 0% | 0.849 |
| `clock_time` ("at 3") | 1,906 | 62% | 0.891 |
| `business_days` ("in three working days") | 294 | 97% | 0.709 |

So the score mostly said which construction read the text, and the prior of that construction was often wrong.

## The fix: measure, then set

The fix replaces the hand-set priors with measured ones. We split the benchmark rows in two by a hash of their id:

- On one fifth of the rows, the **fit split**, we measured the accuracy of each construction and used it as its prior. On the same split we chose the two cut-offs that chronologia exports: `medium` is the lowest score at which the kept readings reach 80% precision, and `high` is the lowest at which they reach 90%.
- On the other four fifths, the **test split** of 16,198 rows, we measured the result. No value was fitted on these rows.

The parse itself did not change: each build gives the same reading on all 16,198 test rows. Only the confidence changed.

## The result

On the test split, the AUROC goes from **0.508 to 0.789**. It goes up in all 12 languages. The rise is significant in 11 of them (Holm-corrected p ≤ 0.0012). In Bengali the score already ranked well before the fix, and the rise of 0.06 is not significant (p = 0.055):

<picture>
  <source srcset="/blog/chronologia-confidence/auroc-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia-confidence/auroc-light.svg" alt="AUROC of the confidence per language, before and after the fix. Before, most languages are near or under 0.5. After: mwr 0.91, nl 0.91, fr 0.89, it 0.88, de 0.85, bn 0.81, hi 0.79, pt-BR 0.75, da 0.73, pt-PT 0.72, kab 0.65, es-CO 0.65." width="900" loading="lazy">
</picture>

A risk–coverage curve shows what this means in use. Sort the readings by confidence, keep the top share (the coverage), and count how many of the kept readings are wrong (the risk). With a useful score, the risk is low when you keep only the top readings, and it rises as you keep more:

<picture>
  <source srcset="/blog/chronologia-confidence/risk-coverage-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia-confidence/risk-coverage-light.svg" alt="Risk against coverage for all 11,312 test readings. Before the fix the risk goes up and down between 0.07 and 0.24 and does not fall when coverage falls. After the fix it is 0.04 at 20% coverage, 0.05 at 50% and 0.08 at 80%, and both curves meet at 0.15 at full coverage." width="900" loading="lazy">
</picture>

Before the fix, keeping fewer readings did not make them more reliable: at 20% coverage the risk was 19.5%, higher than at full coverage. After the fix, the top half of the readings has 5.2% errors instead of 16.5%. Both curves end at the same point, 15.2%, because at full coverage you keep every reading, and the readings did not change.

The two cut-offs show the trade-off directly:

| Setting | Precision before | Kept before | Precision after | Kept after |
| :--- | ---: | ---: | ---: | ---: |
| `medium` | 85.7% | 68.6% | **91.1%** | 57.8% |
| `high` | 93.0% | 8.1% | **96.2%** | 20.4% |

At `high`, the assistant can now act without a question on one reading in five, and 96 of each 100 of those readings are right. Before, `high` kept only one reading in twelve.

## Use it

Install chronologia with `pip install chronologia`. The cut-offs are in `SETTINGS`, and each reading carries its `confidence`:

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

A simple policy: act on a reading at or above `high`, confirm a reading between `medium` and `high`, and ask again below `medium`. "next summer" scores 0.048 because season readings were never right on the benchmark: where a season starts depends on the convention, and the assistant should ask.

## What is not done

- **The benchmark is a regression set.** A language model wrote most of its sentences, and chronologia was developed against it. The test split keeps the fitted values honest, but it is not real user text. These numbers say that the confidence now ranks readings of these sentences. Real text can differ.
- **Some languages miss the targets.** On the test split, `high` gives 87.6% precision in Hindi and 88.3% in Kabyle, under the 90% target. In Kabyle, `medium` gives 71.2%, under the 80% target.
- **One construction is still wrong with high confidence.** `open_range` readings ("until Christmas") were right on 0 of 26 test rows, at a mean confidence of 0.840. The fix keeps its prior at 1.0, because the error is in the reading and not in the score. The failing cases are recorded as expected failures in the test suite. "until christmas" still scores 0.866.
- **The confidence is not a probability.** It ranks readings. 0.78 does not mean "78% likely right".

The measurements use chronologia 0.55.6a1 for "before" and the fix branch for "after". The fix is in chronologia 0.55.7a1, which gives the outputs shown above.

Try it in your browser: [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia).
