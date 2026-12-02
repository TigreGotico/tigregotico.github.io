---
title: "Checking Every Quote in a Papers Library"
description: "Our language rules cite dictionaries, grammars and papers that we saved as files. A citation is only as good as the quote it carries. We searched every checked quote against its saved file: 164 of 164 check strings were present, and the audit also found where the library and its index were wrong."
date: 2026-12-02
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Linguistics"
  - "Citations"
  - "Datasets"
  - "Quality"
  - "FOSS"
draft: false
---

## Checking Every Quote in a Papers Library

A rule for a language says, for example, how a word is stressed or how a number is read aloud. We do not trust such a rule until it has a source. The source is a page from a dictionary, a grammar or a paper. We save that page as a file in a papers library and add one index line with the quote and its location.

The library is only useful if the quotes are true. A wrong quote sends a rule in the wrong direction, and nobody notices, because the citation looks complete. So we audited the library and the verdicts that we sent to the owners of the rules.

### How the check works

The check is a search, not a judgment. Each quote is searched in the saved file.

- **HTML pages.** We remove the script and style blocks, remove the tags, decode the entities and collapse the white space. Then we search. A second search ignores the space before punctuation and the type of apostrophe.
- **Dictionary pages with tabs.** One French dictionary site keeps all of its tabs as data in a script block. A search of the stripped text misses them, so we also search the raw file.
- **PDF files.** We extract the text one page at a time. This gives both the PDF page and the printed page number, and the two are often different.
- **Page images.** A person reads the saved picture.
- **The index.** We resolve each link in each folder note to a file.

### What the counts say

The table gives the state of the library on the day of the audit. Later repairs change the counts, so the lint gives other numbers today.

| Check | Items | Result |
| :--- | :--- | :--- |
| Check strings from verdict messages | 164 | 164 found in the saved file |
| Page numbers of PDF quotes in verdicts | 16 | 13 correct, 3 wrong |
| Quotes and pages in one source table | 15 | 15 quotes found; 2 rows give a PDF page as the printed page |
| Verdicts read on page images | 6 | 4 correct, 1 not supported, 1 not decided |
| Quotes in «» in index lines | 537 | 467 found; 31 more found when punctuation and markup are ignored; 39 not found by the script |
| Links in folder notes | 3305 | 8 with no file, 2 to a file in a different folder |
| Files with no index line | 124 | to repair |

The quotes themselves hold up well. All 164 check strings are in the saved files. Of the 39 index quotes that the script did not find, we read 15 by hand. One is a real misquote. The others are text from OCR, labels or negative statements. At the audit, the other 24 were not read.

The weak points are around the quotes. Three of 16 page numbers were wrong, because a PDF page is not the printed page. One of six verdicts that rested on a page image said more than the page shows. Among 2936 index lines, 523 hold only a link, with no citation, URL or claim.

The audit found four serious defects. One is a verdict that said a quote was not on a page, when the quote was there. It was in the raw tab data, which the stripped text hides. One is a quote in an index line that is not in its file. One is an error page ("403 - Forbidden") that was indexed as proof that a word has no entry. One is a conflict verdict that the saved page supports only in part.

### What this is for

The audit gives each defect a path, the string that was searched and the result, so an owner can repeat the search in a minute. Each finding became a task for the `citations` work. After each library change, we run the lint `papers_lint.py --quotes`. It prints the quotes that it cannot find.

The rule behind the audit is simple. A citation is a claim that a person can test. When the test fails, we fix the verdict, not the quote.
