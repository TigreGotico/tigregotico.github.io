// The revision and the phonemizer versions belong together: these versions labelled the training data.
export const MODEL_URL =
  'https://huggingface.co/TigreGotico/IberianVITS_dii_o2i/resolve/98bbadce63963d7ae61686024eba6d94a279d911/';
export const PINS = {
  orthography2ipa: '9.1.15a2',
  'o2i-lexicons': '0.10.2a1',
  tugaphone: '4.1.7a6',
  scriptconv: '0.0.4a224',
  bifonia: '1.3.0a1',
  aportuguesador: '0.4.0a1',
  text2spoken: '0.0.2a313',
  tugalex: '3.10.2a3',
  'desacordo-ortografico': '1.0.0a1',
};
export const languages = [
  { code: 'mwl', name: 'Mirandese' },
  { code: 'pt-PT', name: 'Portuguese, Portugal' },
  { code: 'pt-BR', name: 'Portuguese, Brazil' },
  { code: 'gl', name: 'Galician' },
  { code: 'ast', name: 'Asturian' },
  { code: 'an', name: 'Aragonese' },
  { code: 'es-ES', name: 'Spanish, Spain' },
  { code: 'es-CO', name: 'Spanish, Colombia' },
  { code: 'ca', name: 'Catalan, Central' },
  { code: 'ca-x-valencia', name: 'Catalan, Valencian' },
  { code: 'ca-x-balear', name: 'Catalan, Balearic' },
  { code: 'ca-x-occident', name: 'Catalan, North-Western' },
  { code: 'eu', name: 'Basque' },
] as const;
