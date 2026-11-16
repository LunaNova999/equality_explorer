import { copyFile, mkdir } from 'node:fs/promises';
await mkdir('public/data', { recursive: true });
await copyFile('node_modules/world-atlas/countries-50m.json', 'public/data/countries-50m.json');

await copyFile('data/data.json', 'public/data/data.json');
