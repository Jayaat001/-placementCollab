// Runs student JavaScript in a dedicated, throw-away Web Worker.
// - The worker has no DOM; network/storage APIs are neutralised before the code is evaluated.
// - console.* output, uncaught errors (with line numbers) and the return value are sent back.
// - A hard timeout terminates the worker ("Time limit exceeded").
//
// `formatValue` and `workerMain` are stringified into the worker source, so they must stay
// self-contained (no imports, no references to module scope).

/** Safe, readable stringification for console output (handles cycles, depth, big collections). */
export function formatValue(value, nested) {
  const seen = new WeakSet();
  const MAX_ITEMS = 50;
  const MAX_DEPTH = 4;
  const fmt = (v, depth, inner) => {
    const t = typeof v;
    if (v === null) return "null";
    if (t === "undefined") return "undefined";
    if (t === "string") return inner ? JSON.stringify(v) : v;
    if (t === "number" || t === "boolean") return String(v);
    if (t === "bigint") return `${String(v)}n`;
    if (t === "symbol") return v.toString();
    if (t === "function") return `[Function${v.name ? `: ${v.name}` : " (anonymous)"}]`;
    if (v instanceof Error) return `${v.name || "Error"}: ${v.message}`;
    if (v instanceof Date) return Number.isNaN(v.getTime()) ? "Invalid Date" : v.toISOString();
    if (v instanceof RegExp) return String(v);
    if (seen.has(v)) return "[Circular]";
    if (depth >= MAX_DEPTH) return Array.isArray(v) ? "[Array]" : "[Object]";
    seen.add(v);
    try {
      if (Array.isArray(v)) {
        const items = v.slice(0, MAX_ITEMS).map((x) => fmt(x, depth + 1, true));
        if (v.length > MAX_ITEMS) items.push(`… ${v.length - MAX_ITEMS} more`);
        return `[${items.join(", ")}]`;
      }
      if (v instanceof Map) {
        const items = Array.from(v.entries())
          .slice(0, MAX_ITEMS)
          .map(([k, x]) => `${fmt(k, depth + 1, true)} => ${fmt(x, depth + 1, true)}`);
        return `Map(${v.size}) {${items.length ? ` ${items.join(", ")} ` : ""}}`;
      }
      if (v instanceof Set) {
        const items = Array.from(v.values())
          .slice(0, MAX_ITEMS)
          .map((x) => fmt(x, depth + 1, true));
        return `Set(${v.size}) {${items.length ? ` ${items.join(", ")} ` : ""}}`;
      }
      if (ArrayBuffer.isView(v)) return `${v.constructor.name}(${v.length}) [${Array.from(v).slice(0, MAX_ITEMS).join(", ")}]`;
      const keys = Object.keys(v);
      const items = keys.slice(0, MAX_ITEMS).map((k) => {
        const key = /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k);
        let val;
        try {
          val = fmt(v[k], depth + 1, true);
        } catch {
          val = "[Unreadable]";
        }
        return `${key}: ${val}`;
      });
      if (keys.length > MAX_ITEMS) items.push(`… ${keys.length - MAX_ITEMS} more`);
      const name = v.constructor && v.constructor !== Object && v.constructor.name ? `${v.constructor.name} ` : "";
      return items.length ? `${name}{ ${items.join(", ")} }` : `${name}{}`;
    } finally {
      seen.delete(v);
    }
  };
  try {
    return fmt(value, 0, !!nested);
  } catch {
    return "[Unprintable value]";
  }
}

/** Worker entry point. `scope` is the worker global (`self`); `format` is formatValue. */
export function workerMain(scope, format) {
  const post = scope.postMessage.bind(scope);
  const BLOCKED = [
    "fetch",
    "XMLHttpRequest",
    "WebSocket",
    "EventSource",
    "importScripts",
    "indexedDB",
    "caches",
    "BroadcastChannel",
    "Worker",
    "SharedWorker",
    "WebTransport",
    "RTCPeerConnection",
    "postMessage",
  ];
  const blocker = (name) =>
    function blocked() {
      throw new Error(`${name} is disabled in the code runner`);
    };
  BLOCKED.forEach((name) => {
    const replacement = name === "indexedDB" || name === "caches" ? undefined : blocker(name);
    // Shadow the global and overwrite it anywhere on the prototype chain
    for (let o = scope; o; o = Object.getPrototypeOf(o)) {
      if (Object.prototype.hasOwnProperty.call(o, name)) {
        try {
          Object.defineProperty(o, name, { value: replacement, writable: false, configurable: false });
        } catch {
          try {
            o[name] = replacement;
          } catch {
            /* ignore */
          }
        }
      }
    }
    try {
      Object.defineProperty(scope, name, { value: replacement, writable: false, configurable: false });
    } catch {
      /* ignore */
    }
  });

  const MAX_LINES = 500;
  let lines = 0;
  const send = (level, args) => {
    lines += 1;
    if (lines > MAX_LINES) {
      if (lines === MAX_LINES + 1) post({ type: "log", level: "warn", text: `Output truncated after ${MAX_LINES} lines` });
      return;
    }
    const text = Array.from(args)
      .map((a) => format(a, false))
      .join(" ");
    post({ type: "log", level, text: text.length > 10000 ? `${text.slice(0, 10000)}… (truncated)` : text });
  };
  const consoleProxy = {
    log: (...a) => send("log", a),
    info: (...a) => send("info", a),
    debug: (...a) => send("log", a),
    warn: (...a) => send("warn", a),
    error: (...a) => send("error", a),
    table: (...a) => send("log", a),
    dir: (...a) => send("log", a),
    trace: (...a) => send("log", a),
    assert: (cond, ...a) => {
      if (!cond) send("error", ["Assertion failed:", ...a]);
    },
    clear: () => {},
    time: () => {},
    timeEnd: () => {},
    group: (...a) => a.length && send("log", a),
    groupEnd: () => {},
  };
  try {
    scope.console = consoleProxy;
  } catch {
    /* ignore */
  }

  const LINE_RE = /(?:<anonymous>|> Function|> eval|Function):(\d+):(\d+)/;
  let offset = 2;
  try {
    const probe = new Function("console", "return new Error().stack")(consoleProxy);
    const m = String(probe || "").match(LINE_RE);
    if (m) offset = Number(m[1]) - 1;
  } catch {
    /* keep default */
  }
  const describe = (err) => {
    const e = err && typeof err === "object" ? err : { name: "Error", message: String(err) };
    const out = { name: e.name || "Error", message: e.message != null ? String(e.message) : String(err) };
    const m = String(e.stack || "").match(LINE_RE);
    if (m) {
      const line = Number(m[1]) - offset;
      if (line > 0) {
        out.line = line;
        out.column = Number(m[2]);
      }
    } else if (typeof e.lineNumber === "number") {
      out.line = e.lineNumber - offset;
    }
    return out;
  };

  scope.onmessage = async (event) => {
    const code = event && event.data && typeof event.data.code === "string" ? event.data.code : "";
    const started = Date.now();
    let fn;
    try {
      fn = new Function("console", code);
    } catch (err) {
      post({ type: "done", ok: false, error: describe(err), durationMs: Date.now() - started });
      return;
    }
    try {
      let result = fn.call(undefined, consoleProxy);
      if (result && typeof result.then === "function") result = await result;
      post({
        type: "done",
        ok: true,
        hasResult: result !== undefined,
        result: result === undefined ? undefined : format(result, true),
        durationMs: Date.now() - started,
      });
    } catch (err) {
      post({ type: "done", ok: false, error: describe(err), durationMs: Date.now() - started });
    }
  };
}

export const WORKER_SOURCE = `"use strict";\nconst formatValue = ${formatValue.toString()};\n(${workerMain.toString()})(self, formatValue);\n`;

let workerUrl = null;
/** Default factory: a classic worker from a Blob URL (no extra file to deploy). */
export const createCodeWorker = () => {
  if (typeof Worker === "undefined" || typeof Blob === "undefined" || typeof URL === "undefined" || !URL.createObjectURL) {
    throw new Error("Web Workers aren't available in this browser");
  }
  if (!workerUrl) workerUrl = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
  return new Worker(workerUrl, { name: "careerpath-code-runner" });
};

export const DEFAULT_TIMEOUT_MS = 3000;

/**
 * Run JavaScript in a fresh worker.
 * → Promise<{ logs: [{ level, text }], hasResult, result?, error?: { name, message, line?, column? }, timedOut, durationMs }>
 */
export function runJavaScript(code, { timeoutMs = DEFAULT_TIMEOUT_MS, createWorker = createCodeWorker } = {}) {
  return new Promise((resolve) => {
    const logs = [];
    const started = Date.now();
    let worker;
    let finished = false;
    let timer = null;
    const finish = (payload) => {
      if (finished) return;
      finished = true;
      if (timer) clearTimeout(timer);
      try {
        worker?.terminate();
      } catch {
        /* ignore */
      }
      resolve({ logs, hasResult: false, timedOut: false, durationMs: Date.now() - started, ...payload });
    };
    try {
      worker = createWorker();
    } catch (err) {
      finish({ error: { name: "Error", message: err?.message || "Couldn't start the code runner" } });
      return;
    }
    worker.onmessage = (event) => {
      const msg = event?.data || {};
      if (msg.type === "log") logs.push({ level: msg.level || "log", text: String(msg.text ?? "") });
      else if (msg.type === "done") {
        finish({
          hasResult: !!msg.hasResult,
          result: msg.result,
          error: msg.ok ? undefined : msg.error || { name: "Error", message: "Unknown error" },
          durationMs: typeof msg.durationMs === "number" ? msg.durationMs : Date.now() - started,
        });
      }
    };
    worker.onerror = (event) => {
      if (event && typeof event.preventDefault === "function") event.preventDefault();
      finish({ error: { name: "Error", message: event?.message || "The code runner crashed", line: event?.lineno || undefined } });
    };
    timer = setTimeout(() => finish({ timedOut: true, error: { name: "TimeoutError", message: `Time limit exceeded (${timeoutMs / 1000}s)` } }), timeoutMs);
    worker.postMessage({ code: String(code ?? "") });
  });
}
