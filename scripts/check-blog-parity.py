#!/usr/bin/env python3
"""Fail when a blog translation differs structurally from its English post.

Compared per post: heading count, fenced code block count, image count and
the set of external http(s) link targets. Known mismatches are listed in
scripts/blog-parity-allowlist.txt, one `lang/slug: reason` per line.

The check also rejects an exact `</content>` or `</invoke>` line in a post.
It rejects a `**` run that no partner pairs with inside its paragraph.
CommonMark leaves those marks literal in the built page.
"""
import re
import sys
import unicodedata
from pathlib import Path

BLOG = Path("src/content/blog")
ALLOWLIST = Path("scripts/blog-parity-allowlist.txt")
FENCE = re.compile(r"^\s*(```|~~~)")
HEADING = re.compile(r"^#{1,6}(\s|$)")
IMAGE = re.compile(r"!\[[^\]]*\]\([^)]*\)|<img\b", re.I)
URL = re.compile(r"https?://[^\s)\]>\"'`]+")
TOOL_CALL_TAGS = {"</content>", "</invoke>"}
STAR_RUN = re.compile(r"\*{2,}")
CODE_SPAN = re.compile(r"``[^`]*``|`[^`]*`")


def measure(path):
    headings = fences = 0
    prose = []
    in_fence = False
    for line in path.read_text(encoding="utf-8").splitlines():
        if FENCE.match(line):
            if not in_fence:
                fences += 1
            in_fence = not in_fence
        elif not in_fence:
            if HEADING.match(line):
                headings += 1
            prose.append(line)
    text = "\n".join(prose)
    links = {u.rstrip(".,;:!?") for u in URL.findall(text)}
    return {
        "headings": headings,
        "code blocks": fences,
        "images": len(IMAGE.findall(text)),
        "links": links,
    }


def load_allowlist():
    entries = {}
    if ALLOWLIST.exists():
        for line in ALLOWLIST.read_text(encoding="utf-8").splitlines():
            if line.strip() and not line.startswith("#"):
                key, _, reason = line.partition(":")
                entries[key.strip()] = reason.strip()
    return entries


def check_tool_call_tags():
    failures = []
    for path in sorted(BLOG.rglob("*.md")):
        lines = set(path.read_text(encoding="utf-8").splitlines())
        found = TOOL_CALL_TAGS & lines
        if found:
            failures.append(f"{path}: stray tool-call lines {sorted(found)}")
    return failures


def run_flanking(text, start, end):
    """Flanking flags of a * delimiter run at text[start:end]; asterisk runs
    pair exactly when the flags say they can, unlike underscore runs."""
    before = text[start - 1] if start else None
    after = text[end] if end < len(text) else None

    def blank(ch):
        return ch is None or ch.isspace()

    def punct(ch):
        return ch is not None and unicodedata.category(ch)[:1] in ("P", "S")

    left = not blank(after) and (not punct(after) or blank(before) or punct(before))
    right = not blank(before) and (not punct(before) or blank(after) or punct(after))
    return left, right


def check_literal_bold_marks():
    """List posts whose ** runs pair with nothing, so the page shows them literally."""
    failures = []
    for path in sorted(BLOG.rglob("*.md")):
        lines = path.read_text(encoding="utf-8").splitlines()
        if lines and lines[0] == "---":
            try:
                lines = lines[lines[1:].index("---") + 2:]
            except ValueError:
                pass
        literal = 0
        para = []
        paragraphs = []
        in_fence = False
        for line in lines:
            if FENCE.match(line):
                in_fence = not in_fence
                paragraphs.append(para)
                para = []
            elif in_fence:
                continue
            elif line.strip():
                para.append(line)
            else:
                paragraphs.append(para)
                para = []
        paragraphs.append(para)
        for chunk in paragraphs:
            if not chunk:
                continue
            # a code span replaces with a placeholder so that it keeps ** runs
            # apart instead of merging them
            text = CODE_SPAN.sub("\x00", "\n".join(chunk))
            openers = []
            for m in STAR_RUN.finditer(text):
                can_open, can_close = run_flanking(text, m.start(), m.end())
                if can_close and openers:
                    openers.pop()
                elif can_open:
                    openers.append(m)
                else:
                    literal += 1
            literal += len(openers)
        if literal:
            failures.append(f"{path}: {literal} unpaired ** mark(s)")
    return failures


def main():
    allowed = load_allowlist()
    english = {p.name: measure(p) for p in sorted(BLOG.glob("*.md"))}
    checked = 0
    failures = []
    mismatched = {}
    for path in sorted(BLOG.glob("*/*.md")):
        lang, slug = path.parent.name, path.stem
        if path.name not in english:
            failures.append(f"{lang}/{slug}: no English source {BLOG / path.name}")
            continue
        checked += 1
        en, tr = english[path.name], measure(path)
        diffs = []
        for field in ("headings", "code blocks", "images"):
            if en[field] != tr[field]:
                diffs.append(f"{field} en={en[field]} {lang}={tr[field]}")
        if en["links"] != tr["links"]:
            missing = sorted(en["links"] - tr["links"])
            extra = sorted(tr["links"] - en["links"])
            diffs.append(f"links missing={missing} extra={extra}")
        if diffs:
            key = f"{lang}/{slug}"
            mismatched[key] = "; ".join(diffs)
            if key not in allowed:
                failures.append(f"{key}: {mismatched[key]}")
    for key in sorted(set(allowed) - set(mismatched)):
        failures.append(f"{key}: allowlisted but no mismatch; remove it from {ALLOWLIST}")
    failures.extend(check_tool_call_tags())
    failures.extend(check_literal_bold_marks())
    for f in failures:
        print("MISMATCH", f)
    print(f"checked {checked} translations, {len(mismatched)} mismatched, "
          f"{len(failures)} failures")
    if "--list" in sys.argv:
        for key, d in sorted(mismatched.items()):
            print(f"{key}: {d}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
