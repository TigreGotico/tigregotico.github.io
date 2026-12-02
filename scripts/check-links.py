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
SKIP_HOSTS = {"localhost", "127.0.0.1", "example.com", "www.example.com"}
# Hosts that block scripted clients: 403 and 429 are warnings there.
BOT_HOSTS = ("linkedin.com", "twitter.com", "x.com", "facebook.com",
             "instagram.com", "medium.com", "reddit.com", "huggingface.co",
             "openai.com", "crunchbase.com", "t.me", "discord.com")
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
        text = json.dumps(visible(json.loads(text)))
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
        return err.code, str(err.reason)
    except Exception as err:  # DNS, TLS, timeout, reset
        return None, f"{type(err).__name__}: {err}"


def probe(url):
    status, note = None, ""
    for attempt in range(RETRIES + 1):
        status, note = request(url, "HEAD")
        if status is None or status >= 400:
            status, note = request(url, "GET")
        if status is not None and status < 400:
            return status, note
        if status in (403, 404, 410):
            return status, note
        time.sleep(2 * (attempt + 1))
    return status, note


def classify(url, status):
    if status is not None and status < 400:
        return "ok"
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
    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(probe, urls))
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
