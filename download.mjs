import fs from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const animals = JSON.parse(await fs.readFile('animals.json', 'utf8'));
const only = new Set((process.argv.find(x => x.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean));
await fs.mkdir('sources', { recursive: true });
for (const animal of animals) {
  if (only.size && !only.has(animal.id)) continue;
  const file = `sources/${animal.id}.png`;
  try {
    if (!only.size && (await fs.stat(file).catch(() => null))?.size > 1000) continue;
    await run('curl', ['-L', '--silent', '--show-error', '--fail', '--max-time', '35', '-A', 'Mozilla/5.0', '-o', file, animal.url]);
    const stat = await fs.stat(file);
    console.log(`${animal.id}: ${stat.size} bytes`);
  } catch (error) {
    console.error(`${animal.id}: ${error.message}`);
  }
}
