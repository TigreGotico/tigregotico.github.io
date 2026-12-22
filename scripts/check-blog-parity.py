#!/usr/bin/env python3
"""Fail when a blog translation differs structurally from its English post.

Compared per post: heading count, fenced code block count, image count and
the set of external http(s) link targets. Known mismatches are listed in
scripts/blog-parity-allowlist.txt, one `lang/slug: reason` per line.
"""
import re
import sys
from pathlib import Path

BLOG = Path("src/content/blog")
ALLOWLIST = Path("scripts/blog-parity-allowlist.txt")
FENCE = re.compile(r"^\s*(```|~~~)")
HEADING = re.compile(r"^#{1,6}(\s|$)")
IMAGE = re.compile(r"!\[[^\]]*\]\([^)]*\)|<img\b", re.I)
URL = re.compile(r"https?://[^\s)\]>\"'`]+")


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
