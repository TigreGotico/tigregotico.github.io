// Word errors of a text against its reference. Capitals and punctuation do not count, as in the benchmark.
const WORD = /[^\p{P}\p{S}\p{Z}\p{C}]+/gu;

// Number of letter edits between two words, from 0 (same) to 1 (nothing in common).
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next.push(Math.min(row[j - 1] + (a[i - 1] !== b[j - 1]), row[j] + 1, next[j - 1] + 1)); row = next; }
  return row[b.length] / Math.max(a.length, b.length);
}

export function wordErrors(reference, text) {
  text = text.normalize("NFC");
  const gold = [...reference.normalize("NFC").matchAll(WORD)].map((m) => m[0]), found = [...text.matchAll(WORD)];
  const g = gold.map((w) => w.toLowerCase()), h = found.map((m) => m[0].toLowerCase());
  const swap = g.map((x) => h.map((y) => (x === y ? 0 : 1 + distance(x, y) / 1000)));  // the small part only decides between alignments with the same number of errors
  const cost = Array.from({ length: g.length + 1 }, (_, i) => Array.from({ length: h.length + 1 }, (_, j) => i || j ? i + j : 0));
  for (let i = 1; i <= g.length; i++) for (let j = 1; j <= h.length; j++) cost[i][j] = Math.min(cost[i - 1][j - 1] + swap[i - 1][j - 1], cost[i - 1][j] + 1, cost[i][j - 1] + 1);
  const parts = []; let i = g.length, j = h.length, end = text.length;
  const word = (kind, want) => { const m = found[--j]; parts.push(["same", text.slice(m.index + m[0].length, end)], [kind, m[0], want]); end = m.index; };
  while (i || j) {
    if (i && j && cost[i][j] === cost[i - 1][j - 1] + swap[i - 1][j - 1]) { i--; word(g[i] === h[j - 1] ? "same" : "wrong", gold[i]); }
    else if (j && cost[i][j] === cost[i][j - 1] + 1) word("extra");
    else parts.push(["missing", gold[--i]]);
  }
  parts.push(["same", text.slice(0, end)]);
  return { parts: parts.reverse(), errors: Math.floor(cost[g.length][h.length] + 1e-6), words: g.length };
}
