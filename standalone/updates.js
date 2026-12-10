// User-initiated Prism releases updater. Added 2026-12-10, GPL-3.0-only.
import path from 'node:path';
import { mkdir, open, readFile, writeFile, copyFile, lstat, rename } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';

export const UPDATE_REPOSITORY = 'dandelion-fen/prism-for-codex';
export const RELEASES_API = 'https://api.github.com/repos/' + UPDATE_REPOSITORY + '/releases?per_page=100';
const MAX_ARCHIVE = 160 * 1024 * 1024;
const powershell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const VERSION = /^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})(?:-([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*))?$/;
export function parseVersion(value) {
  if (typeof value !== 'string' || value.length > 80) return null;
  const match = VERSION.exec(value);
  if (!match || match[4]?.split('.').some(part => /^\d+$/.test(part) && part.length > 1 && part[0] === '0')) return null;
  return { numbers: match.slice(1, 4).map(Number), pre: match[4]?.split('.') || [] };
}
export function compareVersions(a, b) {
  const left = parseVersion(a), right = parseVersion(b);
  if (!left || !right) throw new Error('Invalid update version.');
  for (let i = 0; i < 3; i++) if (left.numbers[i] !== right.numbers[i]) return Math.sign(left.numbers[i] - right.numbers[i]);
  if (!left.pre.length || !right.pre.length) return left.pre.length === right.pre.length ? 0 : left.pre.length ? -1 : 1;
  for (let i = 0; i < Math.max(left.pre.length, right.pre.length); i++) {
    const x = left.pre[i], y = right.pre[i];
    if (x === y) continue;
    if (x === undefined || y === undefined) return x === undefined ? -1 : 1;
    const nx = /^\d+$/.test(x), ny = /^\d+$/.test(y);
    if (nx && ny) return x.length === y.length ? (x < y ? -1 : 1) : Math.sign(x.length - y.length);
    if (nx !== ny) return nx ? -1 : 1;
    return x < y ? -1 : 1;
  }
  return 0;
}
function releaseAsset(asset, version, name) {
  if (!asset || asset.name !== name || asset.state !== 'uploaded' ||
      !Number.isSafeInteger(asset.size) || asset.size <= 0 || asset.size > MAX_ARCHIVE) return null;
  const expected = 'https://github.com/' + UPDATE_REPOSITORY + '/releases/download/v' + version + '/' + name;
  if (asset.browser_download_url !== expected) return null;
  if (!/^sha256:[a-f0-9]{64}$/.test(asset.digest || '')) return null;
  return Object.freeze({ name, size: asset.size, url: expected, sha256: asset.digest.slice(7) });
}
export function selectRelease(releases, currentVersion) {
  if (!Array.isArray(releases) || releases.length > 100 || !parseVersion(currentVersion)) throw new Error('Invalid releases response.');
  const candidates = [];
  for (const item of releases) {
    if (!item || item.draft || !item.published_at || typeof item.tag_name !== 'string' || !item.tag_name.startsWith('v')) continue;
    const version = item.tag_name.slice(1);
    if (!parseVersion(version) || compareVersions(version, currentVersion) <= 0 ||
        !Array.isArray(item.assets) || item.assets.length > 40) continue;
    const name = 'Prism-Standalone-' + version + '-win-x64.zip';
    const zips = item.assets.filter(asset => asset?.name === name), sums = item.assets.filter(asset => asset?.name === name + '.sha256');
    if (zips.length !== 1 || sums.length !== 1) continue;
    const archive = releaseAsset(zips[0], version, name), checksum = releaseAsset(sums[0], version, name + '.sha256');
    if (!archive || !checksum || checksum.size > 4096) continue;
    if (item.html_url !== 'https://github.com/' + UPDATE_REPOSITORY + '/releases/tag/v' + version) continue;
    candidates.push(Object.freeze({ version, archive, checksum, url: item.html_url }));
  }
  return candidates.sort((a, b) => compareVersions(b.version, a.version))[0] || null;
}

export function allowedDownloadURL(value, initial = false) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash) return false;
    if (url.hostname === 'github.com') return url.pathname.startsWith('/' + UPDATE_REPOSITORY + '/releases/download/') && !url.search;
    return !initial && ['release-assets.githubusercontent.com', 'objects.githubusercontent.com'].includes(url.hostname);
  } catch { return false; }
}
async function limitedBody(response, maximum, onChunk) {
  if (Number(response.headers.get('content-length') || 0) > maximum) throw new Error('Update response too large.');
  let bytes = 0;
  for await (const chunk of response.body || []) {
    bytes += chunk.length;
    if (bytes > maximum) throw new Error('Update response too large.');
    await onChunk(chunk, bytes);
  }
  return bytes;
}
export async function fetchReleaseList({ fetchImpl = fetch, signal } = {}) {
  const response = await fetchImpl(RELEASES_API, {
    headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'Prism-for-Codex-updater' },
    redirect: 'error', credentials: 'omit', signal: AbortSignal.any([signal || new AbortController().signal, AbortSignal.timeout(15000)]),
  });
  if (!response.ok) throw new Error(response.status === 403 || response.status === 429 ? 'GitHub 请求频率受限，请稍后再检查。' : 'GitHub 更新服务暂时不可用。');
  const chunks = [];
  await limitedBody(response, 4 * 1024 * 1024, chunk => chunks.push(Buffer.from(chunk)));
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export async function downloadAsset(asset, filename, { fetchImpl = fetch, signal, progress = () => {} } = {}) {
  if (!allowedDownloadURL(asset.url, true)) throw new Error('Invalid update asset origin.');
  let url = asset.url, response;
  const downloadSignal = AbortSignal.any([signal || new AbortController().signal, AbortSignal.timeout(180000)]);
  for (let redirects = 0; redirects <= 4; redirects++) {
    response = await fetchImpl(url, { redirect: 'manual', credentials: 'omit', signal: downloadSignal,
      headers: { 'User-Agent': 'Prism-for-Codex-updater' } });
    if (![301, 302, 303, 307, 308].includes(response.status)) break;
    await response.body?.cancel();
    const target = new URL(response.headers.get('location') || '', url).href;
    if (!allowedDownloadURL(target) || redirects === 4) throw new Error('Invalid update redirect.');
    url = target;
  }
  if (!response.ok) throw new Error('更新包下载失败，请检查网络后重试。');
  const file = await open(filename, 'wx'), hash = createHash('sha256');
  try {
    const bytes = await limitedBody(response, Math.min(MAX_ARCHIVE, asset.size), async (chunk, count) => {
      hash.update(chunk); await file.writeFile(chunk); progress(Math.floor(count / asset.size * 100));
    });
    await file.sync();
    if (bytes !== asset.size || hash.digest('hex') !== asset.sha256) throw new Error('更新包 SHA256 校验失败，未修改当前程序。');
  } finally { await file.close(); }
}
export function verifyChecksum(text, asset) {
  const line = String(text).trim();
  const match = /^([a-fA-F0-9]{64})[ \t]+\*?([^\r\n]+)$/.exec(line);
  if (!match || match[1].toLowerCase() !== asset.sha256 || match[2] !== asset.name) throw new Error('更新包与发布校验文件不一致。');
}
export async function acknowledgeUpdate(filename, root) {
  if (!filename) return;
  const expectedUpdates = path.join(process.env.LOCALAPPDATA || '', 'Prism for Codex', 'Standalone', 'updates');
  const directory = path.dirname(path.resolve(filename)), transaction = path.basename(directory);
  if (!/^[a-f0-9-]{36}$/.test(transaction) || path.dirname(directory).toLowerCase() !== expectedUpdates.toLowerCase() ||
      path.basename(filename) !== 'ready.json') return;
  try {
    const plan = JSON.parse(await readFile(path.join(directory, 'plan.json'), 'utf8'));
    const build = JSON.parse(await readFile(path.join(root, 'BUILD-INFO.json'), 'utf8'));
    if (plan.transaction !== transaction || plan.version !== build.version || path.resolve(plan.currentRoot).toLowerCase() !== path.resolve(root).toLowerCase()) return;
    await writeFile(filename + '.tmp', JSON.stringify({ version: build.version, state: 'connected' }), { flag: 'wx' });
    await rename(filename + '.tmp', filename);
  } catch { /* Repeated page attachment must not break connection. */ }
}

function runWorker(script, mode, plan, signal) {
  return new Promise((resolve, reject) => {
    const child = spawn(powershell, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
      '-File', script, '-Mode', mode, '-PlanPath', plan], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], signal });
    let output = '';
    child.stdout.on('data', chunk => { if (output.length < 32768) output += chunk.toString('utf8'); });
    child.stderr.on('data', () => {});
    child.on('error', reject);
    child.on('exit', code => {
      try {
        const result = JSON.parse(output.trim().replace(/^\uFEFF/, ''));
        if (code !== 0 || !result.ok) throw new Error(result.message || '更新准备失败，当前版本已保留。');
        resolve(result);
      } catch (error) { reject(error.message.startsWith('更新') ? error : new Error('更新准备失败，当前版本已保留。')); }
    });
  });
}
export function createUpdater({ root, dataDir, version, uiPid, status, fetchImpl = fetch, worker = runWorker, signal } = {}) {
  let candidate = null, checking = false, installing = false, prepared = null;
  return {
    async check() {
      if (checking || installing) return;
      checking = true; status('update-checking', '正在检查 Prism 新版本…');
      try {
        const next = selectRelease(await fetchReleaseList({ fetchImpl, signal }), version);
        if (candidate?.version !== next?.version || candidate?.archive.sha256 !== next?.archive.sha256) prepared = null;
        candidate = next;
        status(candidate ? 'update-available' : 'update-current',
          candidate ? '发现 Prism ' + candidate.version + '，点击“更新并重启”安装。' : 'Prism 已是最新可用版本（' + version + '）。',
          { updateVersion: candidate?.version || '' });
      } catch (error) { status('update-error', error.message?.startsWith('GitHub ') ? error.message : '检查更新失败，请检查网络后重试。'); }
      finally { checking = false; }
    },
    async prepare() {
      if (installing) return null;
      if (prepared) return prepared;
      if (!candidate) return null;
      installing = true;
      try {
        const build = JSON.parse(await readFile(path.join(root, 'BUILD-INFO.json'), 'utf8'));
        if (build.version !== version || !Number.isSafeInteger(uiPid) || uiPid <= 0) throw new Error('更新启动状态无效，请重新打开 Prism。');
        const transaction = randomUUID(), directory = path.join(dataDir, 'updates', transaction);
        await mkdir(directory, { recursive: true });
        if ((await lstat(directory)).isSymbolicLink()) throw new Error('更新目录不支持链接。');
        const helper = path.join(directory, 'update-windows.ps1');
        await copyFile(path.join(root, 'app', 'update-windows.ps1'), helper);
        const checksumFile = path.join(directory, candidate.checksum.name), archive = path.join(directory, candidate.archive.name);
        status('update-downloading', '正在下载并校验 Prism ' + candidate.version + '…', { updateVersion: candidate.version });
        await downloadAsset(candidate.checksum, checksumFile, { fetchImpl, signal });
        verifyChecksum(await readFile(checksumFile, 'utf8'), candidate.archive);
        let previous = -1;
        await downloadAsset(candidate.archive, archive, { fetchImpl, signal, progress(percent) {
          const bucket = Math.floor(percent / 10);
          if (bucket === previous) return; previous = bucket;
          status('update-downloading', '正在下载 Prism ' + candidate.version + ' · ' + percent + '%', { updateVersion: candidate.version });
        } });
        const plan = {
          schema: 1, transaction, currentRoot: path.resolve(root), currentVersion: version, version: candidate.version,
          uiPid, backendPid: process.pid, archive, archiveSha256: candidate.archive.sha256,
          stage: path.join(path.dirname(path.resolve(root)), '.prism-stage-' + transaction),
          backup: path.join(path.dirname(path.resolve(root)), '.prism-backup-' + transaction),
          ack: path.join(directory, 'ready.json'), journal: path.join(directory, 'result.json'),
          restartCodex: true,
        };
        const planPath = path.join(directory, 'plan.json');
        await writeFile(planPath, JSON.stringify(plan, null, 2), { flag: 'wx' });
        await worker(helper, 'Prepare', planPath, AbortSignal.any([signal || new AbortController().signal, AbortSignal.timeout(120000)]));
        prepared = { helper, planPath, ...plan };
        return prepared;
      } catch (error) {
        status('update-error', /^(更新|检查|GitHub)/.test(error.message || '') ? error.message : '更新下载或校验未完成，当前版本已保留。');
        return null;
      } finally { installing = false; }
    },
    async launch(plan) {
      const result = await worker(plan.helper, 'Preflight', plan.planPath, signal);
      if (!result.ok) throw new Error('更新重启预检失败。');
      await new Promise((resolve, reject) => {
        const child = spawn(powershell, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
          '-File', plan.helper, '-Mode', 'Apply', '-PlanPath', plan.planPath],
        { cwd: path.dirname(plan.planPath), windowsHide: true, detached: true, stdio: 'ignore' });
        child.once('error', reject); child.once('spawn', () => { child.unref(); resolve(); });
      });
    },
  };
}
