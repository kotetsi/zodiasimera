// Εικονίδια της εφαρμογής από το σήμα του site (favicon.svg). Θέλει rsvg-convert.
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const svg = (k) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#241763"/><g transform="translate(32 32) scale(${k})"><circle r="19" fill="none" stroke="#ffb703" stroke-width="5"/><circle r="6" fill="#ffb703"/></g></svg>`;
mkdirSync('static/app', { recursive: true });
for (const [name, size, k] of [['icon-192', 192, 1], ['icon-512', 512, 1], ['maskable-512', 512, .82], ['apple-180', 180, .95]]) {
  writeFileSync('/tmp/zs-icon.svg', svg(k));
  execFileSync('rsvg-convert', ['-w', size, '-h', size, '/tmp/zs-icon.svg', '-o', `static/app/${name}.png`]);
}
