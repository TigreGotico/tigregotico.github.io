"""Draw the four third-party comparison charts of the chronologia post from the benchmark TSV.

usage: python scripts/thirdparty_charts.py thirdparty-chronologia.tsv 0.55.8a1
Writes public/blog/chronologia/thirdparty-{sentence,false}-{light,dark}.svg
"""
import csv
import sys

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle

matplotlib.rcParams["svg.fonttype"] = "none"
matplotlib.rcParams["font.family"] = "DejaVu Sans"

LANGS = ["pt-PT", "pt-BR", "es-CO", "fr", "it", "de", "nl", "da", "hi", "bn", "kab", "mwr"]
W, H = 648, 302.4  # px at 72 dpi
AX = (47.874297, 251.102211, 636.12, 37.180859)  # left, bottom, right, top in px from the top-left
THEMES = {
    "light": dict(bg="#ffffff", grid="#e5e5e5", fg="#191919", muted="#666666",
                  cols=["#257de0", "#f47230", "#00b894"]),
    "dark": dict(bg="#191919", grid="#333333", fg="#efefef", muted="#9c9c9c",
                 cols=["#338ced", "#e76624", "#00a888"]),
}
CHARTS = {
    "sentence": ("b_date_in_sentence", "Dates read correctly (share)"),
    "false": ("false_date_on_no_date_text", "False dates on no-date text (share)"),
}
NOTE = "No bar: the package does not support the language. A thin line: 0."


def load(path):
    data = {}
    for r in csv.DictReader(open(path), delimiter="\t"):
        if r["rows"] != "0":
            data[(r["package"], r["task"], r["lang"])] = float(r["share"])
    return data


def draw(data, kind, theme, names):
    task, ylabel = CHARTS[kind]
    t = THEMES[theme]
    pkgs = ["chronologia", "dateparser", "parsedatetime"]
    vals = {p: [data.get((p, task, l)) for l in LANGS] for p in pkgs}
    top = max(v for p in pkgs for v in vals[p] if v is not None) + 0.06
    fig = plt.figure(figsize=(W / 72, H / 72), dpi=72, facecolor=t["bg"])
    ax = fig.add_axes([AX[0] / W, 1 - AX[1] / H, (AX[2] - AX[0]) / W, (AX[1] - AX[3]) / H],
                      facecolor=t["bg"])
    n = len(LANGS)
    ax.set_xlim(-0.886, n - 1 + 0.375)
    ax.set_ylim(0, top)
    ax.set_axisbelow(True)
    ax.yaxis.grid(True, color=t["grid"], linewidth=0.8)
    for s in ax.spines.values():
        s.set_visible(False)
    ax.tick_params(length=0)
    ax.tick_params(axis="x", colors=t["fg"], labelsize=11)
    ax.tick_params(axis="y", colors=t["muted"], labelsize=11)
    ax.set_xticks(range(n), LANGS)
    for i, p in enumerate(pkgs):
        for j, v in enumerate(vals[p]):
            if v is None:
                continue
            ax.bar(j + (i - 1) * 0.26, max(v, 0.008), 0.23, color=t["cols"][i])
    fig.text(20.238 / W, 1 - 144.14 / H, ylabel, rotation=90, ha="center", va="center",
             fontsize=11, color=t["muted"])
    fig.text(633.18 / W, 1 - 285.33 / H, NOTE, ha="right", va="baseline", fontsize=9,
             color=t["muted"])
    x = 57.774
    renderer = fig.canvas.get_renderer()
    for i, name in enumerate(names):
        fig.patches.append(Rectangle((x / W, 1 - 24.638 / H), 22 / W, 7.7 / H,
                                     transform=fig.transFigure, color=t["cols"][i]))
        txt = fig.text((x + 30.8) / W, 1 - 24.638 / H, name, ha="left", va="baseline",
                       fontsize=11, color=t["fg"])
        x += 30.8 + txt.get_window_extent(renderer).width + 19.4
    fig.savefig(f"public/blog/chronologia/thirdparty-{kind}-{theme}.svg", format="svg",
                facecolor=t["bg"])
    plt.close(fig)


if __name__ == "__main__":
    tsv, version = sys.argv[1:3]
    data = load(tsv)
    names = [f"chronologia {version}", "dateparser 1.5.1", "parsedatetime 2.6"]
    for kind in CHARTS:
        for theme in THEMES:
            draw(data, kind, theme, names)
