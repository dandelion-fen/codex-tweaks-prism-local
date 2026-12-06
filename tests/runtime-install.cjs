// Exercise Tweaks' build/install/start sequence without its private trust records.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {createRequire} = require('node:module');
const root = path.resolve(__dirname, '..');

async function command(args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, {cwd, env:process.env, windowsHide:true, stdio:['ignore','pipe','pipe']});
    let output='';
    child.stdout.on('data',chunk=>output+=chunk);child.stderr.on('data',chunk=>output+=chunk);
    child.on('error',reject);child.on('exit',code=>code===0?resolve(output):reject(new Error(`Installation/build failed (${code}): ${output}`)));
  });
}
async function main() {
  assert(process.env.npm_execpath, 'Run with npm run test:runtime-install');
  const fixture = await fs.mkdtemp(path.join(os.tmpdir(),'prism-runtime-install-'));
  try {
    for(const file of ['package.json','package-lock.json','.npmrc']) await fs.copyFile(path.join(root,file),path.join(fixture,file));
    await fs.cp(path.join(root,'src'),path.join(fixture,'src'),{recursive:true});
    const npm=process.env.npm_execpath,npx=path.join(path.dirname(npm),'npx-cli.js');
    const pkg=JSON.parse(await fs.readFile(path.join(fixture,'package.json'),'utf8'));
    const modules=path.join(fixture,'node_modules');
    await command([npm,'ci','--ignore-scripts','--no-audit','--no-fund'],fixture);
    assert(await fs.stat(path.join(modules,'lucide')).then(()=>true));
    for(const name of ['playwright','playwright-core','esbuild']) {
      assert.equal(await fs.stat(path.join(modules,name)).then(()=>true,()=>false),false,`${name} must stay out of the runtime install`);
    }
    const out=path.join(fixture,'compiled');await fs.mkdir(out);
    await command([npx,'--yes',`esbuild@${pkg.devDependencies.esbuild}`,'src/index.js','--bundle','--platform=browser','--format=cjs',
      '--target=chrome120','--log-level=warning',`--outfile=${path.join(out,'renderer.js')}`],fixture);
    await command([npx,'--yes',`esbuild@${pkg.devDependencies.esbuild}`,'src/node.js','--bundle','--platform=node','--format=cjs',
      '--target=node20','--packages=external','--log-level=warning',`--outfile=${path.join(out,'node.cjs')}`],fixture);
    // Match the separate post-authorization install which originally failed on Playwright.
    await command([npm,'ci','--no-audit','--no-fund'],fixture);
    for(const name of ['playwright','playwright-core','esbuild']) {
      assert.equal(await fs.stat(path.join(modules,name)).then(()=>true,()=>false),false);
    }
    const controller=new AbortController(),handlers=new Map();
    const requireBundle=createRequire(path.join(out,'node.cjs'));
    const {activate}=requireBundle(path.join(out,'node.cjs'));
    const cleanup=activate({rpc:{handle:(name,handler)=>handlers.set(name,handler)},signal:controller.signal});
    assert.deepEqual([...handlers.keys()],['usage.snapshot','wallpaper.random','wallpaper.cancel']);
    cleanup();controller.abort();
    console.log('PASS runtime-only clean install, pinned external compiler, second npm ci and Node RPC startup');
  } finally {
    const resolved=path.resolve(fixture);
    assert.equal(path.dirname(resolved),path.resolve(os.tmpdir()));
    assert(path.basename(resolved).startsWith('prism-runtime-install-'));
    await fs.rm(resolved,{recursive:true,force:true});
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
