import { synthesize, encodeWav } from 'phoonnx';
import { loadVoiceFromUrls } from 'phoonnx/pyodide';
import examples from '../../content/iberianvits-examples.json';
import { MODEL_URL, PINS } from './iberianvits';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const lang = $<HTMLSelectElement>('lang');
const text = $<HTMLTextAreaElement>('text');
const speak = $<HTMLButtonElement>('speak');
const player = $<HTMLAudioElement>('player');
const setStatus = (s: string) => { $('status').textContent = s; };

type Voice = Awaited<ReturnType<typeof loadVoiceFromUrls>>;
let voice: Voice | undefined;
let symbols: Record<number, string> = {};
let next = 0;

function showExample() {
  const list = examples[lang.value as keyof typeof examples];
  text.value = list[next++ % list.length];
}

async function loadVoice(): Promise<Voice> {
  setStatus('Downloading the voice. This takes about 20 seconds.');
  const v = await loadVoiceFromUrls(`${MODEL_URL}model.onnx`, `${MODEL_URL}config.json`, { pins: PINS });
  symbols = Object.fromEntries(Object.entries(v.idMap).map(([s, id]) => [Number(id), s]));
  return v;
}

async function run() {
  voice ??= await loadVoice();
  setStatus('Speaking…');
  const options = { language: lang.value, lengthScale: Number($<HTMLSelectElement>('speed').value) };
  const tokens = await voice.tokenize!(text.value, voice.idMap, { language: lang.value });
  const sentences = (Array.isArray(tokens) ? tokens : tokens.ids) as number[][];
  $('ipa').textContent = sentences.map((ids) => ids.filter((i) => i > 2).map((i) => symbols[i]).join('')).join(' ');
  const { samples, sampleRate } = await synthesize(voice, text.value, options);
  URL.revokeObjectURL(player.src);
  player.src = URL.createObjectURL(encodeWav(samples, sampleRate));
  $('result').hidden = false;
  setStatus('');
  player.play().catch(() => {}); // the browser can refuse autoplay after a long download
}

$('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!text.value.trim()) return;
  speak.disabled = true;
  try {
    await run();
  } catch (error) {
    setStatus(`This did not work: ${(error as Error).message}`);
  } finally {
    speak.disabled = false;
  }
});
lang.addEventListener('change', () => { next = 0; showExample(); });
$('example').addEventListener('click', showExample);
showExample();
