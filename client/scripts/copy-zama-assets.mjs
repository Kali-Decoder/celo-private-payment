/**
 * Copy Zama FHE WASM / UMD assets into Next.js `public/` so the browser
 * loader can fetch `/tfhe_bg.wasm`, `/kms_lib_bg.wasm`, `/workerHelpers.js`.
 */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "node_modules/@zama-fhe/relayer-sdk/bundle");
const publicDir = path.join(root, "public");
const zamaDir = path.join(publicDir, "zama");

const files = [
  "tfhe_bg.wasm",
  "kms_lib_bg.wasm",
  "workerHelpers.js",
  // UMD sets globalThis.relayerSDK — ESM build does not.
  "relayer-sdk-js.umd.cjs",
];

if (!fs.existsSync(srcDir)) {
  console.warn("[copy-zama-assets] @zama-fhe/relayer-sdk/bundle missing — skip");
  process.exit(0);
}

fs.mkdirSync(publicDir, {recursive: true});
fs.mkdirSync(zamaDir, {recursive: true});

for (const file of files) {
  const from = path.join(srcDir, file);
  if (!fs.existsSync(from)) {
    console.warn(`[copy-zama-assets] missing ${file}`);
    continue;
  }
  // UMD defaults to site-root absolute paths for wasm/worker.
  if (file.endsWith(".wasm") || file === "workerHelpers.js") {
    fs.copyFileSync(from, path.join(publicDir, file));
  }
  const destName =
    file === "relayer-sdk-js.umd.cjs" ? "relayer-sdk-js.js" : file;
  fs.copyFileSync(from, path.join(zamaDir, destName));
  console.log(`[copy-zama-assets] ${file} → ${destName}`);
}
