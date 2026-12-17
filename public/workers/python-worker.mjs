// Dryrun Python worker: loads Pyodide (self-hosted) and traces user code.
// The code only ever lives in this worker's memory. Nothing is logged or sent.
import { loadPyodide } from "/vendor/pyodide/pyodide.mjs";

let pyodide = null;
let tracer = null;
let loading = null;

function status(message) {
  self.postMessage({ type: "status", message });
}

async function init() {
  status("Downloading Python…");
  pyodide = await loadPyodide({
    indexURL: "/vendor/pyodide/",
    stdout: () => {},
    stderr: () => {},
  });
  status("Starting tracer…");
  const res = await fetch("/vendor/dryrun_tracer.py");
  if (!res.ok) throw new Error("Could not load the tracer.");
  pyodide.FS.mkdirTree("/home/pyodide");
  pyodide.FS.writeFile("/home/pyodide/dryrun_tracer.py", await res.text());
  pyodide.runPython("import sys\nif '/home/pyodide' not in sys.path: sys.path.insert(0, '/home/pyodide')");
  tracer = pyodide.pyimport("dryrun_tracer");
}

self.onmessage = async (e) => {
  const msg = e.data;
  if (msg.type === "load") {
    try {
      loading = loading || init();
      await loading;
      self.postMessage({ type: "ready" });
    } catch (err) {
      loading = null;
      self.postMessage({ type: "load-error", message: String((err && err.message) || err) });
    }
    return;
  }
  if (msg.type === "run") {
    try {
      await (loading || (loading = init()));
      const json = tracer.run_json(msg.code, msg.maxSteps, msg.timeLimit);
      self.postMessage({ type: "result", id: msg.id, json });
    } catch (err) {
      self.postMessage({ type: "run-error", id: msg.id, message: String((err && err.message) || err) });
    }
  }
};
