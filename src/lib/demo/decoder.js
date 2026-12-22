// TDT decoding: greedy, and beam search with a token 4-gram. The beam search follows NeMo's malsd_batch (late pruning, weighted blank).
const MAX_SYMBOLS = 10, DURATIONS = 5, LN10 = Math.LN10;

export class NGram {
  constructor(buffer) {
    const n = new Uint32Array(buffer, 0, 4); let p = 16;
    const take = (T, k) => { const a = new T(buffer, p, k); p += 2 * k; return a; };
    this.L = [...n].map((k, i) => {
      const o = { tok: take(Uint16Array, k), prob: take(Int16Array, k) };
      if (i < 3) {
        o.back = take(Int16Array, k);
        const c = take(Uint16Array, k); o.start = new Uint32Array(k + 1);
        for (let j = 0; j < k; j++) o.start[j + 1] = o.start[j] + c[j];
      }
      return o;
    });
    this.V = n[0] - 1; this.start = [this.V]; this.cache = new Map();
  }
  // A state holds the trie node of each known context: index 0 is the last token, index 1 the last two, index 2 the last three.
  scores(state) {  // natural log of p(token | state) for every token
    const key = state.join(); let out = this.cache.get(key);
    if (out) return out;
    out = new Float32Array(this.V); let back = 0;
    const b = state.map((node, i) => (node < 0 ? 0 : this.L[i].back[node])); const total = b.reduce((x, y) => x + y, 0);
    for (let t = 0; t < this.V; t++) out[t] = this.L[0].prob[t] + total;
    state.forEach((node, i) => {
      back += b[i];
      if (node < 0) return;
      const { start } = this.L[i], { tok, prob } = this.L[i + 1];
      for (let j = start[node]; j < start[node + 1]; j++) out[tok[j]] = prob[j] + total - back;
    });
    for (let t = 0; t < this.V; t++) out[t] *= LN10 / 2048;
    if (this.cache.size > 400) this.cache.clear();
    this.cache.set(key, out); return out;
  }
  next(state, token) {
    const out = [token];
    for (let i = 0; i < state.length && i < 2; i++) {
      let node = -1;
      if (state[i] >= 0) {
        const { start } = this.L[i], { tok } = this.L[i + 1]; let lo = start[state[i]], hi = start[state[i] + 1];
        while (lo < hi) { const m = (lo + hi) >> 1; if (tok[m] < token) lo = m + 1; else hi = m; }
        if (lo < start[state[i] + 1] && tok[lo] === token) node = lo;
      }
      out.push(node);
    }
    return out;
  }
}

function logSoftmax(a) {
  let max = -Infinity, sum = 0; for (const v of a) if (v > max) max = v;
  for (const v of a) sum += Math.exp(v - max);
  const z = max + Math.log(sum); return Float32Array.from(a, (v) => v - z);
}

// One call of the decoder and joint network: frame, last token and state -> scores and the state after that token.
async function joint(ort, session, frame, token, state) {
  const r = await session.run({
    encoder_outputs: new ort.Tensor("float32", frame, [1, frame.length, 1]), targets: new ort.Tensor("int32", Int32Array.from([token]), [1, 1]),
    target_length: new ort.Tensor("int32", Int32Array.from([1]), [1]), input_states_1: state[0], input_states_2: state[1],
  });
  return { out: r.outputs.data, state: [r.output_states_1, r.output_states_2] };
}
const zeros = (ort) => [0, 1].map(() => new ort.Tensor("float32", new Float32Array(2 * 640), [2, 1, 640]));

function argmax(a, from, to) { let best = from; for (let i = from + 1; i < to; i++) if (a[i] > a[best]) best = i; return best; }

export async function greedy(ort, session, frames, D, T, blank) {
  let state = zeros(ort), last = blank, t = 0, n = 0; const tokens = [];
  while (t < T) {
    const r = await joint(ort, session, frames.subarray(t * D, (t + 1) * D), last, state);
    const token = argmax(r.out, 0, blank + 1), step = argmax(r.out, blank + 1, r.out.length) - blank - 1;
    if (token !== blank) { state = r.state; last = token; tokens.push(token); n++; }
    if (step > 0) { t += step; n = 0; } else if (token === blank || n === MAX_SYMBOLS) { t++; n = 0; }
  }
  return tokens;
}

export async function beam(ort, session, frames, D, T, blank, lm, alpha = 0.2, size = 4) {
  // state and last: input of the next joint call. n: tokens at the same time step.
  let hyps = [{ score: 0, tokens: [], t: 0, n: 0, last: blank, state: zeros(ort), lm: lm.start }];
  const order = (a, b) => b.score - a.score;
  while (hyps.some((h) => h.t < T)) {
    const cand = [];
    for (const h of hyps) {
      if (h.t >= T) { cand.push({ h, score: h.score, token: -1, d: 0 }); continue; }
      h.r ??= await joint(ort, session, frames.subarray(h.t * D, (h.t + 1) * D), h.last, h.state);
      const lp = logSoftmax(h.r.out.subarray(0, blank + 1)), dp = logSoftmax(h.r.out.subarray(blank + 1));
      const speech = Math.log1p(-Math.min(Math.exp(lp[blank]), 0.99)) * alpha, g = lm.scores(h.lm);
      for (let k = 0; k < blank; k++) lp[k] += speech + alpha * g[k];
      lp[blank] *= 1 + alpha;
      const bestD = argmax(dp, 0, DURATIONS);
      if (h.n >= MAX_SYMBOLS) { cand.push({ h, score: h.score + lp[blank] + dp[bestD], token: blank, d: 1 }); continue; }
      const top = [];  // best tokens; with the best durations they hold the best pairs
      for (let k = 0; k <= blank; k++) {
        if (top.length === size && lp[k] <= lp[top[size - 1]]) continue;
        let i = top.length; while (i > 0 && lp[top[i - 1]] < lp[k]) i--;
        top.splice(i, 0, k); if (top.length > size) top.pop();
      }
      const pairs = top.flatMap((k) => Array.from(dp, (p, d) => ({ h, score: h.score + lp[k] + p, token: k, d: k === blank && d === 0 ? 1 : d })));
      cand.push(...pairs.sort(order).slice(0, size));
    }
    const next = new Map();
    for (const { h, score, token, d } of cand.sort(order).slice(0, size)) {
      const said = token >= 0 && token !== blank, tokens = said ? [...h.tokens, token] : h.tokens, t = h.t + d, key = `${t}:${tokens.join()}`;
      const same = next.get(key);
      if (same) { same.score += Math.log1p(Math.exp(score - same.score)); continue; }
      next.set(key, { score, tokens, t, n: token < 0 ? h.n : d > 0 ? 0 : h.n + said, last: said ? token : h.last, state: said ? h.r.state : h.state, lm: said ? lm.next(h.lm, token) : h.lm });
    }
    hyps = [...next.values()];
  }
  return hyps.reduce((a, b) => (b.score / (b.tokens.length + 1) > a.score / (a.tokens.length + 1) ? b : a)).tokens;
}
