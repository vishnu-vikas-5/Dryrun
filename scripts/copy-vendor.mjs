// Copies browser runtimes we self-host (Pyodide, Monaco) from node_modules into
// public/vendor so the app never depends on a third-party CDN at runtime.
import { cpSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public", "vendor");

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// Pyodide core (no extra packages are needed: the tracer only uses the stdlib).
const pyodideSrc = join(root, "node_modules", "pyodide");
const pyodideOut = join(out, "pyodide");
mkdirSync(pyodideOut, { recursive: true });
for (const f of [
  "pyodide.mjs",
  "pyodide.asm.mjs",
  "pyodide.asm.wasm",
  "python_stdlib.zip",
  "pyodide-lock.json",
]) {
  cpSync(join(pyodideSrc, f), join(pyodideOut, f));
}

// Monaco editor (AMD build used by @monaco-editor/react's loader).
cpSync(join(root, "node_modules", "monaco-editor", "min", "vs"), join(out, "monaco", "vs"), {
  recursive: true,
});

// The Python tracer source, loaded by the Pyodide worker.
const tracer = join(root, "src", "lib", "tracer", "python", "dryrun_tracer.py");
if (existsSync(tracer)) cpSync(tracer, join(out, "dryrun_tracer.py"));

console.log("vendor assets copied to public/vendor");
