const assert = require("node:assert/strict");
const path = require("node:path");
const http = require("node:http");
const { spawn } = require("node:child_process");

async function main() {
  const root = path.resolve(__dirname, "..");
  const server = spawn(process.execPath, [path.join(root, "scripts/preview-server.cjs")], {
    cwd: root, env: {...process.env, PORT: "0"}, stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
  });
  const stopped = new Promise(resolve => server.once("close", resolve));
  const slow = [];
  let startupTimer;
  try {
    const origin = await new Promise((resolve, reject) => {
      let output = "";
      startupTimer = setTimeout(() => reject(new Error("Preview did not start")), 10000);
      server.on("error", reject);
      server.once("exit", code => reject(new Error(`Preview exited (${code}): ${output}`)));
      server.stdout.on("data", data => {
        output += data;
        const match = output.match(/http:\/\/127\.0\.0\.1:\d+/);
        if (match) resolve(match[0]);
      });
      server.stderr.on("data", data => { output += data; });
    });
    clearTimeout(startupTimer);
    const url = `${origin}/api/wallpaper`;
    const options = {method: "POST", headers: {Origin: origin, "Content-Type": "application/json"}};
    const invalid = () => fetch(url, {...options, body: JSON.stringify({category: "unknown"})});
    assert.equal((await fetch(url)).status, 405);
    assert.equal((await fetch(url, {...options, headers: {"Content-Type": "application/json"}, body: "{}"})).status, 403);
    assert.equal((await fetch(url, {...options, headers: {...options.headers, Origin: "https://example.org"}, body: "{}"})).status, 403);
    assert.equal((await fetch(`${url}?category=pc`, {...options, body: "{}"})).status, 403);
    assert.equal((await fetch(url, {...options, headers: {...options.headers, "Content-Type": "text/plain"}, body: "{}"})).status, 403);
    for (const body of ["{", "null", "[]", '{"category":"unknown"}', '{"category":"https://example.org"}']) {
      const result = await fetch(url, {...options, body});
      assert.equal(result.status, 400);
      assert.equal(result.headers.get("cache-control"), "no-store");
    }
    assert.equal((await fetch(url, {...options, body: " ".repeat(1025)})).status, 413);
    console.log("PASS wallpaper API method/origin/content type/body/category bounds without external requests");

    for (let index = 0; index < 2; index++) {
      const request = http.request(url, {...options, headers: {...options.headers, "Content-Length": "100"}});
      const closed = new Promise(resolve => {
        request.on("error", () => {});
        request.on("close", resolve);
        request.on("response", response => response.resume());
      });
      request.write("{");
      slow.push({request, closed});
    }
    let occupied = false;
    for (let attempt = 0; attempt < 10; attempt++) {
      if ((await invalid()).status === 429) { occupied = true; break; }
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    assert(occupied, "two incomplete bodies should occupy the bounded slots");
    let timeout;
    try {
      await Promise.race([
        Promise.all(slow.map(item => item.closed)),
        new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error("incomplete bodies outlived the 30s timeout")), 34000); }),
      ]);
    } finally { clearTimeout(timeout); }
    assert.equal((await invalid()).status, 400, "slots must be released after body timeout");
    console.log("PASS incomplete body timeout closes connections and releases both download slots");
  } finally {
    clearTimeout(startupTimer);
    slow.forEach(item => item.request.destroy());
    server.kill();
    await stopped;
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
