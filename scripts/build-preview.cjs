const path = require("node:path");
const { build } = require("esbuild");
build({
  entryPoints: [path.resolve(__dirname, "../preview/entry.js")],
  bundle: true, format: "iife", target: "chrome120", charset: "utf8",
  outfile: path.resolve(__dirname, "../preview/dist/preview.js"),
  logLevel: "info",
}).catch(() => process.exit(1));
