#!/usr/bin/env python3
"""Check external links in the English content.

Usage: check-links.py [FILE ...]
Without arguments, checks every English content file. With arguments, checks
only those of them that are English content files. Exit code 1 on failures;
warnings (bot-blocking hosts) do not fail.
"""
import glob
import json
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

PATTERNS = ["src/content/blog/*.md", "src/content/pages/*.md", "src/content/*.json"]
UA = ("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")
TIMEOUT = 20
RETRIES = 2
RATE_RETRIES = 5
RATE_WAIT_DEFAULT = 10
RATE_WAIT_MAX = 60
HF_WORKERS = 2
OTHER_WORKERS = 4
SKIP_HOSTS = {"localhost", "127.0.0.1", "example.com", "www.example.com"}
# Hosts that block scripted clients: 403 and 429 are warnings there.
BOT_HOSTS = ("linkedin.com", "twitter.com", "x.com", "facebook.com",
             "instagram.com", "medium.com", "reddit.com", "huggingface.co",
             "openai.com", "crunchbase.com", "t.me", "discord.com")
# Exact URLs that fail for known, accepted reasons: they warn, not fail.
WARN_URLS = {
    # 400 to scripted clients; draft #191 replaces this link with the arXiv paper.
    "https://ai.meta.com/research/no-language-left-behind/",
    # 403; the bot-walls post cites this URL on purpose as a bot wall.
    "https://www.progarchives.com/artist.asp?id=1",
}
URL_RE = re.compile(r"https?://[^\s<>\"'`\\)\]]+")
TRAIL = ".,;:!?*_}"


def english_files():
    files = []
    for pattern in PATTERNS:
        files += glob.glob(pattern)
    return sorted(files)


def visible(node):
    """Drop JSON objects marked hidden: the site does not show them."""
    if isinstance(node, list):
        return [visible(n) for n in node if not (isinstance(n, dict) and n.get("hidden"))]
    if isinstance(node, dict):
        return {k: visible(v) for k, v in node.items()}
    return node


def extract(path):
    text = open(path, encoding="utf-8").read()
    if path.endswith(".json"):
        text = json.dumps(visible(json.loads(text)), ensure_ascii=False)
    urls = []
    for match in URL_RE.findall(text):
        url = match.rstrip(TRAIL)
        urls.append(url)
    return urls


def host_of(url):
    return url.split("/")[2].split("@")[-1].split(":")[0].lower()


def is_bot_host(host):
    return any(host == h or host.endswith("." + h) for h in BOT_HOSTS)


def request(url, method):
    req = urllib.request.Request(url, method=method, headers={
        "User-Agent": UA, "Accept": "*/*", "Accept-Language": "en"})
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
            return resp.status, ""
    except urllib.error.HTTPError as err:
        if err.code == 429:
            return 429, err.headers.get("Retry-After", "")
        return err.code, str(err.reason)
    except Exception as err:  # DNS, TLS, timeout, reset
        return None, f"{type(err).__name__}: {err}"


def rate_wait(retry_after):
    wait = int(retry_after) if retry_after.isdigit() else RATE_WAIT_DEFAULT
    return min(wait, RATE_WAIT_MAX)


def probe(url):
    status, note = None, ""
    attempt = rate_hits = 0
    while attempt <= RETRIES:
        status, note = request(url, "HEAD")
        if status is None or status >= 400:
            status, note = request(url, "GET")
        if status == 429:
            if rate_hits == RATE_RETRIES:
                return status, "Too Many Requests"
            rate_hits += 1
            time.sleep(rate_wait(note))
            continue
        attempt += 1
        if status is not None and status < 400:
            return status, note
        if status in (403, 404, 410):
            return status, note
        time.sleep(2 * attempt)
    return status, note


def classify(url, status):
    if status is not None and status < 400:
        return "ok"
    if status is not None and url in WARN_URLS:
        return "warn"
    if status in (403, 429) and is_bot_host(host_of(url)):
        return "warn"
    return "fail"


def main():
    selected = english_files()
    if len(sys.argv) > 1:
        selected = [f for f in selected if f in set(sys.argv[1:])]
    sources = {}
    for path in selected:
        for url in extract(path):
            host = host_of(url)
            # a host without a dot is a placeholder in example code
            if host not in SKIP_HOSTS and "." in host:
                sources.setdefault(url, []).append(path)
    urls = sorted(sources)
    hf_urls = [u for u in urls if host_of(u).endswith("huggingface.co")]
    other_urls = [u for u in urls if u not in set(hf_urls)]
    with ThreadPoolExecutor(HF_WORKERS) as hf_pool, \
            ThreadPoolExecutor(OTHER_WORKERS) as other_pool:
        hf_run = hf_pool.map(probe, hf_urls)
        other_run = other_pool.map(probe, other_urls)
        found = dict(zip(hf_urls, hf_run))
        found.update(zip(other_urls, other_run))
    results = [found[u] for u in urls]
    failed = warned = 0
    for url, (status, note) in zip(urls, results):
        kind = classify(url, status)
        if kind == "ok":
            continue
        failed += kind == "fail"
        warned += kind == "warn"
        label = "WARN" if kind == "warn" else "FAIL"
        where = ", ".join(sorted(set(sources[url])))
        print(f"{label} {status or 'ERR'} {url} ({note}) in {where}")
    print(f"files: {len(selected)} checked: {len(urls)} "
          f"failed: {failed} warned: {warned}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
