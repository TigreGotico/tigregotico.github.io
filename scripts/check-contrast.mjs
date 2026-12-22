#!/usr/bin/env node
// Fails (exit 1) if --color-primary-fg-rgb has less than 4.5:1 contrast against
// any of --grad-from/--grad-via/--grad-to in a src/styles/global.css block.

import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');

const MIN_RATIO = 4.5;
const FG = '--color-primary-fg-rgb';
const STOPS = ['--grad-from', '--grad-via', '--grad-to'];

function channelToLinear(c) {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(rgb) {
  const [r, g, b] = rgb.map(channelToLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(rgbA, rgbB) {
  const [lA, lB] = [relativeLuminance(rgbA), relativeLuminance(rgbB)];
  return (Math.max(lA, lB) + 0.05) / (Math.min(lA, lB) + 0.05);
}

function parseRgbTriplet(str) {
  const parts = str.trim().split(/\s+/).map(Number);
  return parts.length === 3 && !parts.some(Number.isNaN) ? parts : null;
}

// Each `<selector> { ...body... }` block that defines the fg and a gradient stop.
const palettes = [];
for (const [, rawSelector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const found = {};
  for (const token of [FG, ...STOPS]) {
    const m = body.match(new RegExp(`${token}\\s*:\\s*([^;]+);`));
    const rgb = m && parseRgbTriplet(m[1]);
    if (rgb) found[token] = rgb;
  }
  if (found[FG] && STOPS.some((stop) => found[stop])) {
    const selector = rawSelector.replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' ');
    palettes.push({ selector, ...found });
  }
}

if (palettes.length === 0) {
  console.error('No palette blocks with --color-primary-fg + gradient stops found.');
  process.exit(1);
}

let worst = Infinity;
let anyFail = false;
const rows = [];
for (const palette of palettes) {
  for (const stop of STOPS) {
    if (!palette[stop]) continue;
    const ratio = contrastRatio(palette[FG], palette[stop]);
    const pass = ratio >= MIN_RATIO;
    if (!pass) anyFail = true;
    worst = Math.min(worst, ratio);
    rows.push([palette.selector, stop, palette[FG].join(' '), palette[stop].join(' '), ratio.toFixed(2), pass ? 'PASS' : 'FAIL']);
  }
}

const headings = ['selector', 'stop', 'fg', 'bg', 'ratio', 'pass'];
const widths = headings.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
widths[5] = 4;
const line = (cells) => cells.map((c, i) => c.padEnd(widths[i])).join(' | ');

const header = line(headings);
console.log(header);
console.log('-'.repeat(header.length));
for (const r of rows) console.log(line(r));
console.log('-'.repeat(header.length));
console.log(`Worst-case ratio: ${worst.toFixed(2)} (minimum required: ${MIN_RATIO})`);

if (anyFail) {
  console.error('\nContrast check FAILED: one or more pairs are below 4.5:1.');
  process.exit(1);
}

console.log('\nContrast check passed: all pairs meet or exceed 4.5:1.');
