import { loadRules, loadNeural } from './runtimes.js';

const EXAMPLES = {
  mwl: ['Alguém aqui sabe mirandês?', 'O homem subiu as escadas.', 'Isto está escrito em mirandês.', 'Olho por olho, dente por dente.'],
  pt: ['Alguien eiqui sabe mirandés?', 'L’home chubiu las scaleiras.', 'Esto stá screbido an mirandés.', 'Uolho por uolho, diente por diente.'],
};
const $ = (id) => document.getElementById(id);
const target = () => document.querySelector('input[name="target"]:checked').value;
const neural = {};
let rules;

const engines = {
  async rules(to) {
    rules ??= await loadRules();
    $('rules-version').textContent = `pt2mirandese ${rules.version}`;
    return to === 'mwl' ? rules.toMirandese : rules.toPortuguese;
  },
  async neural(to) {
    const files = {};
    neural[to] ??= await loadNeural(to, (file, loaded, total) => {
      files[file] = [loaded, total];
      const sum = (k) => Object.values(files).reduce((s, f) => s + f[k], 0) / 1e6;
      $('neural-out').textContent = `Downloading: ${sum(0).toFixed(0)} of ${sum(1).toFixed(0)} MB`;
    });
    return neural[to];
  },
};

async function translate(name) {
  const to = target();
  const lines = $('source').value.split('\n');
  if (!lines.some((l) => l.trim())) return;
  const button = $(`${name}-go`);
  const out = $(`${name}-out`);
  button.disabled = true;
  out.textContent = 'Working…';
  try {
    const engine = await engines[name](to);
    const done = [];
    for (const line of lines) done.push(line.trim() ? await engine(line) : '');
    out.textContent = to === target() ? done.join('\n') : '';
    out.lang = to;
  } catch (error) {
    out.textContent = `This did not work: ${error.message}`;
  } finally {
    button.disabled = false;
  }
}

function setDirection() {
  const to = target();
  $('source-label').textContent = to === 'mwl' ? 'Portuguese text' : 'Mirandese text';
  $('source').lang = to === 'mwl' ? 'pt' : 'mwl';
  $('source').value = EXAMPLES[to][0];
  for (const id of ['rules-out', 'neural-out']) $(id).textContent = '';
  $('examples').replaceChildren(...EXAMPLES[to].map((text) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn-ghost text-sm';
    b.textContent = text;
    b.onclick = () => { $('source').value = text; for (const id of ['rules-out', 'neural-out']) $(id).textContent = ''; };
    return b;
  }));
}

for (const r of document.querySelectorAll('input[name="target"]')) r.onchange = setDirection;
for (const name of ['rules', 'neural']) $(`${name}-go`).onclick = () => translate(name);
setDirection();
