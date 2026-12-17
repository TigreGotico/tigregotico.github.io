// Runtimes that are too large for the site bundle. They load from a CDN when a visitor starts a demo.
const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';
const TRANSFORMERS = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
const ONNXRUNTIME = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.wasm.min.mjs';

export async function loadOrt() {
  const ort = await import(/* @vite-ignore */ ONNXRUNTIME);
  ort.env.wasm.numThreads = 1; // more threads need cross-origin isolation, which GitHub Pages cannot set
  return ort;
}

// The rule-based translator: { version, toMirandese, toPortuguese }
export async function loadRules() {
  const { loadPyodide } = await import(/* @vite-ignore */ `${PYODIDE}pyodide.mjs`);
  const py = await loadPyodide({ indexURL: PYODIDE });
  await py.loadPackage('micropip');
  await py.pyimport('micropip').install.callKwargs('pt2mirandese>=0.5.2a1', { pre: true });
  return {
    version: py.runPython("from importlib.metadata import version; version('pt2mirandese')"),
    toMirandese: py.pyimport('pt2mirandese').translate,
    toPortuguese: py.pyimport('pt2mirandese.reverse').to_portuguese,
  };
}

const NEURAL = {
  mwl: { repo: 'TigreGotico/opus-mt-pt-mwl', prefix: '>>mwl<< ' },
  pt: { repo: 'TigreGotico/opus-mt-mwl-pt', prefix: '>>por<< ' },
};

// The neural translator into `target`, as a function of one line. onProgress(file, loaded, total) counts bytes.
export async function loadNeural(target, onProgress) {
  const { repo, prefix } = NEURAL[target];
  const { pipeline } = await import(/* @vite-ignore */ TRANSFORMERS);
  const pipe = await pipeline('translation', repo, {
    dtype: 'q8',
    progress_callback: (p) => { if (p.status === 'progress') onProgress(p.file, p.loaded, p.total); },
  });
  return async (line) => (line.trim() ? (await pipe(prefix + line, { num_beams: 5, max_new_tokens: 256 }))[0].translation_text : '');
}
