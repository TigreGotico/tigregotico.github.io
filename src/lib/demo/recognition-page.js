// Speech recognition in the browser: two Parakeet TDT models, two Portuguese-to-Mirandese translators and a Mirandese language model.
import { NGram, greedy, beam } from './decoder.js';
import { wordErrors } from './word-errors.js';
import { loadOrt, loadRules, loadNeural } from './runtimes.js';
import EXAMPLES from '../../content/speech-recognition-examples.json';

const HF = 'https://huggingface.co/';
const SHARED = `${HF}spaces/TigreGotico/parakeet-mwl-demo/resolve/main/`; // mel front end, language model, example clips
const MODEL_DIR = {
  mwl: `${HF}TigreGotico/parakeet-tdt-0.6b-mwl-synthetic/resolve/main/`,
  pt: `${HF}OpenVoiceOS/yuriyvnv-parakeet-tdt-0.6b-pt-onnx/resolve/main/`,
};
const ROWS = [["pt", "pt"], ["rules", "pt"], ["neural", "pt"], ["mwl", "mwl"]]; // [row of the table, speech model]
const SOURCES = { terreiro: "Terreiro de la Lhéngua, stories", mdmv: "MdMv, read speech", rtp: "RTP Ensina, lessons", bersos: "Bersos Mirandeses, poetry" };
const FIRST = "examples/rtp_1.wav";  // the example whose error rates are closest to the averages of its test set
const SAMPLE_RATE = 16000, BLANK = 8192;

const $ = (id) => document.getElementById(id);
const setStatus = (t) => { $("status").textContent = t; };

let ort;

async function fetchBytes(url, label, onProgress) {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`${url}: HTTP ${resp.status}`);
  const total = Number(resp.headers.get("Content-Length")) || 0;
  if (!total) { const b = new Uint8Array(await resp.arrayBuffer()); onProgress(label, b.length, b.length); return b; }
  const out = new Uint8Array(total);
  const reader = resp.body.getReader();
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    out.set(value, got); got += value.length;
    onProgress(label, got, total);
  }
  return out;
}

const progress = {};
function onProgress(label, got, total) {
  progress[label] = [got, total];
  let g = 0, t = 0;
  for (const [a, b] of Object.values(progress)) { g += a; t += b; }
  $("bar").max = t; $("bar").value = g;
  setStatus(`Downloading ${label}: ${(got / 1e6).toFixed(0)} of ${(total / 1e6).toFixed(0)} MB (all files ${(g / 1e6).toFixed(0)} of ${(t / 1e6).toFixed(0)} MB)`);
}

const create = (bytes) => ort.InferenceSession.create(bytes, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
const models = {};  // pt, mwl: { vocab, encoder, joint }
let mel, lm, rules, neuralPipe;

async function loadShared() {
  if (mel) return;
  ort = await loadOrt();
  mel = await create(await fetchBytes(`${SHARED}models/nemo128.onnx`, "the mel front end", onProgress));
  lm = new NGram((await fetchBytes(`${SHARED}models/mwl-4gram.bin`, "the language model", onProgress)).buffer);
}

async function loadSpeech(kind) {
  await loadShared();
  const dir = MODEL_DIR[kind], vocab = {};
  for (const line of (await (await fetch(dir + "vocab.txt")).text()).split("\n")) {
    if (!line) continue;
    const i = line.lastIndexOf(" ");
    vocab[Number(line.slice(i + 1))] = line.slice(0, i).replaceAll("▁", " ");
  }
  const joint = await create(await fetchBytes(dir + "decoder_joint-model.int8.onnx", "the decoder", onProgress));
  let bytes = await fetchBytes(dir + "encoder-model.int8.onnx", "the encoder", onProgress);
  setStatus("Starting the model...");
  models[kind] = { vocab, joint, encoder: await create(bytes) }; bytes = null;
}

async function loadTranslators() {
  setStatus("Downloading the translators...");
  rules = (await loadRules()).toMirandese;
  neuralPipe = await loadNeural("mwl", (file, loaded, total) => onProgress(`the translator, ${file}`, loaded, total));
}

async function decodeAudio(arrayBuffer) {
  const ctx = new OfflineAudioContext(1, 1, SAMPLE_RATE);  // decodeAudioData resamples to the context rate
  const buf = await ctx.decodeAudioData(arrayBuffer);
  const out = new Float32Array(buf.length);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const ch = buf.getChannelData(c);
    for (let i = 0; i < out.length; i++) out[i] += ch[i] / buf.numberOfChannels;
  }
  return out;
}

const isWord = (c) => /[\p{L}\p{N}_]/u.test(c);
// Same result as onnx-asr's DECODE_SPACE_PATTERN, with Unicode-aware word characters.
function detokenize(ids, vocab) {
  const s = ids.map((i) => vocab[i]).join("");
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (!/\s/.test(c)) { out += c; continue; }
    if (i > 0 && i + 1 < s.length && isWord(s[i + 1])) out += " ";
  }
  return out;
}

// Token 0 stands for each character that the vocabulary does not have. Between letters it is an apostrophe. Elsewhere it is a quote, a bracket or a dash.
const tidy = (t) => t.replace(/(?<!\p{L})’|’(?!\p{L})/gu, " ").replace(/\s+([,.;:?!])/g, "$1").replace(/\s+/g, " ").trim();

async function transcribe(wave) {
  const out = {}, T = { audio_s: +(wave.length / SAMPLE_RATE).toFixed(2) };
  let t = performance.now();
  const lap = (k) => { const n = performance.now(); T[k] = Math.round(n - t); t = n; };
  const pre = await mel.run({
    waveforms: new ort.Tensor("float32", wave, [1, wave.length]),
    waveforms_lens: new ort.Tensor("int64", BigInt64Array.from([BigInt(wave.length)]), [1]),
  });
  for (const [kind, m] of Object.entries(models)) {
    t = performance.now();
    const enc = await m.encoder.run({ audio_signal: pre.features, length: pre.features_lens });
    const [, D, N] = enc.outputs.dims, len = Number(enc.encoded_lengths.data[0]), e = enc.outputs.data, frames = new Float32Array(N * D);
    for (let d = 0; d < D; d++) for (let n = 0; n < N; n++) frames[n * D + d] = e[d * N + n];
    lap(`${kind}_encoder`);
    const text = (tokens) => { const s = detokenize(tokens, m.vocab); return kind === "mwl" ? tidy(s) : s; };
    const pair = [text(await greedy(ort, m.joint, frames, D, len, BLANK))]; lap(`${kind}_greedy`);
    pair.push(text(await beam(ort, m.joint, frames, D, len, BLANK, lm))); lap(`${kind}_beam`);
    out[kind] = pair;
    if (kind !== "pt") continue;
    out.rules = pair.map((s) => rules(s)); lap("rules");
    out.neural = [];
    for (const s of pair) out.neural.push(await neuralPipe(s));
    lap("neural");
  }
  return { ...out, timing: T };
}

function fill(cell, text, reference) {
  cell.textContent = reference ? "" : text;
  if (!reference) return;
  const { parts, errors, words } = wordErrors(reference, text);
  for (const [kind, part, want] of parts) {
    if (kind === "same") { cell.append(part); continue; }
    const el = document.createElement(kind === "missing" ? "del" : "mark");
    el.textContent = part; el.className = kind; el.title = { wrong: `The reference has "${want}"`, extra: "This word is not in the reference", missing: "This word is missing" }[kind];
    if (kind === "missing") cell.append(" ", el, " "); else cell.append(el);
  }
  const score = document.createElement("span"); score.className = "score"; score.textContent = `${errors} of ${words} wrong (${Math.round((100 * errors) / words)} %)`; cell.append(" ", score);
}

let reference = "", example = null;
function setReference(text) {
  reference = text; $("gold").textContent = text || "Your clip has no reference text, so the page cannot mark the errors."; $("gold").classList.toggle("empty", !text); $("legend").hidden = !text; $("timing").textContent = "";
}
function clearRows() {
  for (const [row, kind] of ROWS) for (const c of [0, 1]) { const cell = $(`${row}${c}`); cell.textContent = ""; if (!models[kind]) { const e = document.createElement("span"); e.className = "empty"; e.textContent = "Not loaded"; cell.append(e); } }
}

function show(r) {
  for (const [row] of ROWS) if (r[row]) for (const c of [0, 1]) fill($(`${row}${c}`), r[row][c], reference);
  if (!r.timing) return;
  const t = r.timing, s = (ms) => (ms / 1000).toFixed(1);
  const part = (k, name) => (t[`${k}_encoder`] === undefined ? "" : ` ${name}: encoder ${s(t[`${k}_encoder`])} s, text without the language model ${s(t[`${k}_greedy`])} s, with it ${s(t[`${k}_beam`])} s.`);
  $("timing").textContent = `Audio ${t.audio_s} s.${part("pt", "Portuguese model")}${part("mwl", "Mirandese model")}` + (t.neural === undefined ? "" : ` Translation: rules ${s(t.rules)} s, neural ${s(t.neural)} s.`);
}

async function runBuffer(arrayBuffer) {
  setStatus("Transcribing...");
  try { const r = await transcribe(await decodeAudio(arrayBuffer)); show(r); setStatus("Ready."); return r; } catch (err) { setStatus("Failed: " + err.message); throw err; }
}

function choose(i) {  // shows an example with its saved output
  example = i; $("ex").value = i; setReference(EXAMPLES[i].text); play(SHARED + EXAMPLES[i].file); show(EXAMPLES[i].output); $("again").disabled = !Object.keys(models).length;
}
async function runExample(i) {
  choose(i);
  await runBuffer(await (await fetch(SHARED + EXAMPLES[i].file)).arrayBuffer());
}

function buildExamples() {
  const groups = {};
  EXAMPLES.forEach(({ source: src, text: gold }, i) => {
    if (!groups[src]) { groups[src] = document.createElement("optgroup"); groups[src].label = SOURCES[src]; $("ex").append(groups[src]); }
    groups[src].append(new Option(gold, i));
  });
  $("ex").onchange = () => choose(Number($("ex").value)); $("again").onclick = () => runExample(example);
  choose(EXAMPLES.findIndex((e) => e.file === FIRST));
}

function tab(name) {
  for (const k of ["ex", "own"]) { $(`tab-${k}`).setAttribute("aria-selected", k === name); $(`pane-${k}`).hidden = k !== name; }
  if (name === "ex") choose(Number($("ex").value)); else { example = null; $("again").disabled = true; play(""); setReference(""); $("gold").textContent = ""; clearRows(); }
}
for (const k of ["ex", "own"]) $(`tab-${k}`).onclick = () => tab(k);

function play(url) {
  if ($("player").src.startsWith("blob:")) URL.revokeObjectURL($("player").src);
  $("player").hidden = !url; if (url) $("player").src = url;
}
async function runBlob(blob) { example = null; setReference(""); clearRows(); play(URL.createObjectURL(blob)); await runBuffer(await blob.arrayBuffer()); }

const MAX_RECORD_S = 30;
async function record() {
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false } }); } catch (err) {
    setStatus(err.name === "NotAllowedError" ? "The browser blocked the microphone. Allow it for this page, then try again." : `No microphone: ${err.message}`); return;
  }
  const rec = new MediaRecorder(stream), chunks = [], ctx = new AudioContext(), meter = ctx.createAnalyser(), samples = new Float32Array(meter.fftSize), t0 = performance.now();
  ctx.createMediaStreamSource(stream).connect(meter);
  rec.ondataavailable = (e) => chunks.push(e.data);
  const tick = setInterval(() => {
    meter.getFloatTimeDomainData(samples); const s = (performance.now() - t0) / 1000;
    $("level").value = Math.min(1, 2.5 * Math.sqrt(samples.reduce((a, x) => a + x * x, 0) / samples.length));
    $("clock").textContent = `${s.toFixed(0)} of ${MAX_RECORD_S} s`;
    if (s >= MAX_RECORD_S && rec.state === "recording") rec.stop();
  }, 100);
  rec.onstop = async () => {
    clearInterval(tick); stream.getTracks().forEach((track) => track.stop()); ctx.close();
    $("rec").textContent = "Record"; $("rec").classList.remove("on"); $("meter").hidden = true; $("rec").onclick = record;
    await runBlob(new Blob(chunks, { type: rec.mimeType }));
  };
  rec.start(); setStatus("Recording. Speak Mirandese."); $("rec").textContent = "Stop and transcribe"; $("rec").classList.add("on"); $("meter").hidden = false; $("rec").onclick = () => rec.stop();
}

function wireInput() {
  $("rec").onclick = record;
  $("file").onchange = (ev) => { if (ev.target.files[0]) runBlob(ev.target.files[0]); };
}

buildExamples();
wireInput();
const load = async (kind) => {
  const buttons = ["pt", "mwl"].map((k) => $(`load-${k}`)); buttons.forEach((b) => { b.disabled = true; });
  const t0 = performance.now();
  $("bar").classList.add("on");
  try {
    if (kind === "pt" && !rules) await loadTranslators();
    await loadSpeech(kind);
    for (const k of ["rec", "file"]) $(k).disabled = false;
    $("again").disabled = example === null; $("own-note").hidden = true; if (example === null && !reference && $("player").hidden) clearRows();
    setStatus(`Ready. Load time ${((performance.now() - t0) / 1000).toFixed(1)} s.`);
  } catch (err) { setStatus("Failed: " + err.message); throw err; } finally { $("bar").classList.remove("on"); for (const k of ["pt", "mwl"]) $(`load-${k}`).disabled = k in models; }
};
for (const k of ["pt", "mwl"]) $(`load-${k}`).onclick = () => load(k);
