import { lstat, readFile, mkdir, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export async function importExistingPrices({ localAppData = process.env.LOCALAPPDATA, dataDir, onlyIfEmpty = false } = {}) {
  if (!localAppData || !path.isAbsolute(localAppData) || !dataDir || !path.isAbsolute(dataDir)) return false;
  const destination = path.join(dataDir, 'pricing.json');
  try {
    const current = JSON.parse(await readFile(destination, 'utf8'));
    if (onlyIfEmpty && current.version === 1 && current.models && Object.keys(current.models).length) return false;
  } catch {}
  let source = localAppData;
  for (const part of ['CodexBar','model-pricing','models-dev-v1.json']) {
    source = path.join(source, part);
    if ((await lstat(source)).isSymbolicLink()) return false;
  }
  const stat = await lstat(source);
  if (!stat.isFile() || stat.size > 8 * 1024 * 1024) return false;
  const document = JSON.parse((await readFile(source, 'utf8')).replace(/^\uFEFF/, ''));
  if (document.version !== 1) return false;
  const models = {};
  for (const [model, entry] of Object.entries(document.catalog?.providers?.openai?.models || {})) {
    if (!/^[A-Za-z0-9][A-Za-z0-9._:/+@-]{0,119}$/.test(model)) continue;
    const cost = entry?.cost;
    if (!cost || ![cost.input,cost.output,cost.cache_read].every(rate => typeof rate === 'number' && Number.isFinite(rate) && rate >= 0)) continue;
    models[model] = { input:cost.input, output:cost.output, cache_read:cost.cache_read };
  }
  if (!Object.keys(models).length) return false;
  await mkdir(dataDir, { recursive:true });
  if ((await lstat(dataDir)).isSymbolicLink()) return false;
  const temporary = path.join(dataDir, 'prices-' + randomUUID() + '.tmp');
  await writeFile(temporary, JSON.stringify({ version:1, models, basis:'Imported local reference catalog, not provider billing' }, null, 2), { flag:'wx', mode:0o600 });
  await rename(temporary,destination);
  return true;
}
