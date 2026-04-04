"use client";

import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import LabRunsInsights from "@/components/LabRunsInsights";

type PyodideLike = {
  globals: {
    set: (name: string, value: unknown) => void;
    get: (name: string) => unknown;
  };
  runPython: (code: string) => unknown;
  runPythonAsync: (code: string) => Promise<unknown>;
};

type PyProxyLike = {
  destroy?: () => void;
};

declare global {
  interface Window {
    loadPyodide?: (options: { indexURL: string }) => Promise<PyodideLike>;
  }
}

type SupportedLanguage =
  | "c"
  | "cpp"
  | "python"
  | "javascript"
  | "typescript"
  | "java"
  | "go"
  | "rust";

type NotebookCell = {
  id: string;
  language: SupportedLanguage;
  code: string;
  stdin: string;
  output: string;
  running: boolean;
  stats: {
    durationMs: number | null;
    exitCode: number | null;
    signal: string;
    runtimeSec: number | null;
    memoryBytes: number | null;
    engine: "session" | "remote";
  };
  runHistory: RunRecord[];
};

type RunRecord = {
  id: string;
  createdAt: string;
  output: string;
  stats: NotebookCell["stats"];
};

type NotebookJsonCell = {
  cell_type: "code";
  metadata: {
    id: string;
    language: SupportedLanguage;
    stdin?: string;
  };
  source: string[];
};

type NotebookJson = {
  cells: NotebookJsonCell[];
};

type NotebookTemplate = {
  id: string;
  title: string;
  description: string;
  language: SupportedLanguage;
  code: string;
  stdin: string;
};

const STORAGE_KEY = "quantumeinstein-lab-notebook-v1";
const PYODIDE_SCRIPT_ID = "pyodide-script";
const PYODIDE_CDN = "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/pyodide.js";

type PythonExecutionMode = "remote" | "session";

type ExecutionResult = {
  output: string;
  stats: NotebookCell["stats"];
};

const templates: Record<SupportedLanguage, string> = {
  c: `#include <stdio.h>\n\nint main() {\n  int n;\n  scanf("%d", &n);\n  printf("sum = %d\\n", n * (n + 1) / 2);\n  return 0;\n}`,
  cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  int n;\n  cin >> n;\n  cout << n * (n + 1) / 2 << "\\n";\n}`,
  python: `n = int(input())\nprint(n * (n + 1) // 2)`,
  javascript: `const fs = require("fs");\nconst n = Number(fs.readFileSync(0, "utf8").trim());\nconsole.log((n * (n + 1)) / 2);`,
  typescript: `import * as fs from "fs";\nconst n = Number(fs.readFileSync(0, "utf8").trim());\nconsole.log((n * (n + 1)) / 2);`,
  java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    int n = sc.nextInt();\n    System.out.println(n * (n + 1) / 2);\n  }\n}`,
  go: `package main\n\nimport "fmt"\n\nfunc main() {\n  var n int\n  fmt.Scan(&n)\n  fmt.Println(n * (n + 1) / 2)\n}`,
  rust: `use std::io::{self, Read};\n\nfn main() {\n  let mut s = String::new();\n  io::stdin().read_to_string(&mut s).unwrap();\n  let n: i64 = s.trim().parse().unwrap();\n  println!("{}", n * (n + 1) / 2);\n}`,
};

const templateLibrary: NotebookTemplate[] = [
  {
    id: "ds-stack",
    title: "DS: 括号匹配",
    description: "用栈检查括号序列是否合法",
    language: "python",
    code: `s = input().strip()\nstack = []\npairs = {')': '(', ']': '[', '}': '{'}\nfor ch in s:\n    if ch in '([{':\n        stack.append(ch)\n    elif ch in pairs:\n        if not stack or stack[-1] != pairs[ch]:\n            print('NO')\n            break\n        stack.pop()\nelse:\n    print('YES' if not stack else 'NO')`,
    stdin: "([{}])",
  },
  {
    id: "ds-bfs",
    title: "DS: 图 BFS 最短路",
    description: "无权图从 1 到 n 的层次最短步数",
    language: "cpp",
    code: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  int n, m;\n  cin >> n >> m;\n  vector<vector<int>> g(n + 1);\n  for (int i = 0; i < m; i++) {\n    int u, v;\n    cin >> u >> v;\n    g[u].push_back(v);\n    g[v].push_back(u);\n  }\n  vector<int> dist(n + 1, -1);\n  queue<int> q;\n  dist[1] = 0;\n  q.push(1);\n  while (!q.empty()) {\n    int u = q.front(); q.pop();\n    for (int v : g[u]) {\n      if (dist[v] == -1) {\n        dist[v] = dist[u] + 1;\n        q.push(v);\n      }\n    }\n  }\n  cout << dist[n] << "\\n";\n}`,
    stdin: "5 4\n1 2\n2 3\n3 4\n4 5",
  },
  {
    id: "co-bit",
    title: "CO: 补码位运算",
    description: "观察按位与、或、异或和移位结果",
    language: "c",
    code: `#include <stdio.h>\n\nint main() {\n  int a, b;\n  scanf("%d %d", &a, &b);\n  printf("a&b=%d\\n", a & b);\n  printf("a|b=%d\\n", a | b);\n  printf("a^b=%d\\n", a ^ b);\n  printf("a<<1=%d\\n", a << 1);\n  printf("a>>1=%d\\n", a >> 1);\n  return 0;\n}`,
    stdin: "13 6",
  },
];

function encodeNotebookPayload(notebook: NotebookJson): string {
  const json = JSON.stringify(notebook);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary);
}

function decodeNotebookPayload(payload: string): NotebookJson | null {
  try {
    const binary = atob(payload);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as NotebookJson;
  } catch {
    return null;
  }
}

function createCell(language: SupportedLanguage): NotebookCell {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    language,
    code: templates[language],
    stdin: "10",
    output: "",
    running: false,
    stats: {
      durationMs: null,
      exitCode: null,
      signal: "",
      runtimeSec: null,
      memoryBytes: null,
      engine: "remote",
    },
    runHistory: [],
  };
}

function createCellFromPartial(partial: {
  id?: string;
  language?: SupportedLanguage;
  code?: string;
  stdin?: string;
  output?: string;
  stats?: NotebookCell["stats"];
  runHistory?: RunRecord[];
}): NotebookCell {
  const language = partial.language && templates[partial.language] ? partial.language : "python";

  return {
    id: partial.id ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    language,
    code: partial.code ?? templates[language],
    stdin: partial.stdin ?? "",
    output: partial.output ?? "",
    running: false,
    stats: partial.stats ?? {
      durationMs: null,
      exitCode: null,
      signal: "",
      runtimeSec: null,
      memoryBytes: null,
      engine: "remote",
    },
    runHistory: Array.isArray(partial.runHistory)
      ? partial.runHistory
          .filter((item) => item && typeof item.output === "string")
          .map((item) => ({
            id: typeof item.id === "string" ? item.id : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
            createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString(),
            output: item.output,
            stats: item.stats ?? {
              durationMs: null,
              exitCode: null,
              signal: "",
              runtimeSec: null,
              memoryBytes: null,
              engine: "remote",
            },
          }))
          .slice(0, 10)
      : [],
  };
}

function isSupportedLanguage(value: string): value is SupportedLanguage {
  return Object.prototype.hasOwnProperty.call(templates, value);
}

function formatBytes(bytes: number | null) {
  if (bytes === null) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function LabPage() {
  const [cells, setCells] = useState<NotebookCell[]>([createCell("c")]);
  const [runningAll, setRunningAll] = useState(false);
  const [pythonExecutionMode, setPythonExecutionMode] = useState<PythonExecutionMode>("session");
  const [kernelLoading, setKernelLoading] = useState(false);
  const [kernelReady, setKernelReady] = useState(false);
  const [kernelError, setKernelError] = useState("");
  const [shareStatus, setShareStatus] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pyodideRef = useRef<PyodideLike | null>(null);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const notebookParam = params.get("nb");
      if (notebookParam) {
        const decoded = decodeNotebookPayload(notebookParam);
        if (decoded?.cells?.length) {
          const restoredFromUrl = decoded.cells.map((item) =>
            createCellFromPartial({
              id: item.metadata?.id,
              language: item.metadata?.language,
              code: Array.isArray(item.source) ? item.source.join("\n") : "",
              stdin: item.metadata?.stdin ?? "",
              stats: {
                durationMs: null,
                exitCode: null,
                signal: "",
                runtimeSec: null,
                memoryBytes: null,
                engine: "remote",
              },
            })
          );

          if (restoredFromUrl.length > 0) {
            setCells(restoredFromUrl);
            return;
          }
        }
      }

      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;

      const parsed = JSON.parse(raw) as { cells?: Array<Partial<NotebookCell>> };
      if (!parsed.cells || !Array.isArray(parsed.cells) || parsed.cells.length === 0) {
        return;
      }

      const restored = parsed.cells.map((item) =>
        createCellFromPartial({
          id: item.id,
          language: item.language,
          code: item.code,
          stdin: item.stdin,
          output: item.output,
          stats: item.stats,
          runHistory: Array.isArray((item as { runHistory?: RunRecord[] }).runHistory)
            ? (item as { runHistory?: RunRecord[] }).runHistory
            : [],
        })
      );

      setCells(restored);
    } catch {
      // Ignore corrupted local cache.
    }
  }, []);

  useEffect(() => {
    const payload = {
      cells: cells.map((cell) => ({
        id: cell.id,
        language: cell.language,
        code: cell.code,
        stdin: cell.stdin,
        output: cell.output,
        stats: cell.stats,
        runHistory: cell.runHistory,
      })),
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [cells]);

  const anyRunning = useMemo(() => runningAll || cells.some((cell) => cell.running), [cells, runningAll]);

  function updateCell(id: string, patch: Partial<NotebookCell>) {
    setCells((prev) => prev.map((cell) => (cell.id === id ? { ...cell, ...patch } : cell)));
  }

  function addCell() {
    setCells((prev) => [...prev, createCell("python")]);
  }

  function removeCell(id: string) {
    setCells((prev) => (prev.length === 1 ? prev : prev.filter((cell) => cell.id !== id)));
  }

  function duplicateCell(id: string) {
    setCells((prev) => {
      const index = prev.findIndex((cell) => cell.id === id);
      if (index === -1) return prev;

      const source = prev[index];
      const copied = createCellFromPartial({
        language: source.language,
        code: source.code,
        stdin: source.stdin,
        output: source.output,
      });

      const clone = [...prev];
      clone.splice(index + 1, 0, copied);
      return clone;
    });
  }

  function moveCell(id: string, direction: "up" | "down") {
    setCells((prev) => {
      const index = prev.findIndex((cell) => cell.id === id);
      if (index === -1) return prev;

      const target = direction === "up" ? index - 1 : index + 1;
      if (target < 0 || target >= prev.length) return prev;

      const clone = [...prev];
      const [item] = clone.splice(index, 1);
      clone.splice(target, 0, item);
      return clone;
    });
  }

  function clearOutputs() {
    setCells((prev) => prev.map((cell) => ({ ...cell, output: "", running: false, runHistory: [] })));
  }

  async function persistRunResult(params: {
    cellId: string;
    language: SupportedLanguage;
    output: string;
    stats: NotebookCell["stats"];
  }) {
    try {
      await fetch("/api/lab-runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
    } catch {
      // Ignore telemetry errors in client UX.
    }
  }

  function commitRunResult(id: string, language: SupportedLanguage, output: string, stats: NotebookCell["stats"]) {
    const record: RunRecord = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      createdAt: new Date().toISOString(),
      output,
      stats,
    };

    setCells((prev) =>
      prev.map((cell) => {
        if (cell.id !== id) return cell;

        const history = [record, ...cell.runHistory].slice(0, 10);
        return {
          ...cell,
          running: false,
          output,
          stats,
          runHistory: history,
        };
      })
    );

    void persistRunResult({ cellId: id, language, output, stats });
  }

  function createNotebookJson(): NotebookJson {
    return {
      cells: cells.map((cell) => ({
        cell_type: "code",
        metadata: {
          id: cell.id,
          language: cell.language,
          stdin: cell.stdin,
        },
        source: cell.code.split("\n"),
      })),
    };
  }

  function insertTemplate(template: NotebookTemplate) {
    setCells((prev) => [
      ...prev,
      createCellFromPartial({
        language: template.language,
        code: template.code,
        stdin: template.stdin,
      }),
    ]);
  }

  async function executeCell(cell: Pick<NotebookCell, "language" | "code" | "stdin">): Promise<ExecutionResult> {
    if (cell.language === "python" && pythonExecutionMode === "session") {
      try {
        const start = performance.now();
        const pyodide = await ensurePyodideReady();

        pyodide.globals.set("__user_code", cell.code);
        pyodide.globals.set("__stdin_data", cell.stdin ?? "");

        await pyodide.runPythonAsync(`
import io
import traceback
from contextlib import redirect_stdout, redirect_stderr

__input_lines = __stdin_data.splitlines()

def input(prompt=""):
    if prompt:
        print(prompt, end="")
    if __input_lines:
        return __input_lines.pop(0)
    raise EOFError("No more stdin data")

_stdout = io.StringIO()
_stderr = io.StringIO()

try:
    with redirect_stdout(_stdout), redirect_stderr(_stderr):
        exec(compile(__user_code, "<notebook-cell>", "exec"), globals(), globals())
except Exception:
    _stderr.write(traceback.format_exc())

__result_stdout = _stdout.getvalue()
__result_stderr = _stderr.getvalue()
        `);

        const stdoutProxy = pyodide.globals.get("__result_stdout") as PyProxyLike | string | null;
        const stderrProxy = pyodide.globals.get("__result_stderr") as PyProxyLike | string | null;
        const stdout = String(stdoutProxy ?? "");
        const stderr = String(stderrProxy ?? "");

        if (typeof stdoutProxy === "object" && stdoutProxy?.destroy) stdoutProxy.destroy();
        if (typeof stderrProxy === "object" && stderrProxy?.destroy) stderrProxy.destroy();

        pyodide.runPython(`
for _name in ["__user_code", "__stdin_data", "__input_lines", "__result_stdout", "__result_stderr", "_stdout", "_stderr"]:
    globals().pop(_name, None)
        `);

        const durationMs = Math.round((performance.now() - start) * 1000) / 1000;
        const hasError = Boolean(stderr.trim());

        return {
          output: [stdout, stderr].filter(Boolean).join("\n") || "程序已运行，但无输出。",
          stats: {
            durationMs,
            exitCode: hasError ? 1 : 0,
            signal: "",
            runtimeSec: durationMs / 1000,
            memoryBytes: null,
            engine: "session",
          },
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : "Python 会话内核运行失败";
        return {
          output: `错误: ${message}`,
          stats: {
            durationMs: null,
            exitCode: 1,
            signal: "",
            runtimeSec: null,
            memoryBytes: null,
            engine: "session",
          },
        };
      }
    }

    const response = await fetch("/api/run-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        language: cell.language,
        code: cell.code,
        stdin: cell.stdin,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        output: `错误: ${data.error ?? "未知错误"}`,
        stats: {
          durationMs: null,
          exitCode: 1,
          signal: "",
          runtimeSec: null,
          memoryBytes: null,
          engine: "remote",
        },
      };
    }

    return {
      output: [data.stdout, data.stderr, data.output].filter(Boolean).join("\n") || "程序已运行，但无输出。",
      stats: {
        durationMs: typeof data.runtime === "number" ? Math.round(data.runtime * 1000 * 1000) / 1000 : null,
        exitCode: typeof data.code === "number" ? data.code : null,
        signal: typeof data.signal === "string" ? data.signal : "",
        runtimeSec: typeof data.runtime === "number" ? data.runtime : null,
        memoryBytes: typeof data.memory === "number" ? data.memory : null,
        engine: "remote",
      },
    };
  }

  async function ensurePyodideReady() {
    if (pyodideRef.current) {
      setKernelReady(true);
      return pyodideRef.current;
    }

    setKernelLoading(true);
    setKernelError("");

    try {
      if (typeof window === "undefined") {
        throw new Error("浏览器环境不可用");
      }

      let script = document.getElementById(PYODIDE_SCRIPT_ID) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = PYODIDE_SCRIPT_ID;
        script.src = PYODIDE_CDN;
        script.async = true;
        document.body.appendChild(script);
      }

      if (!window.loadPyodide) {
        await new Promise<void>((resolve, reject) => {
          script!.addEventListener("load", () => resolve(), { once: true });
          script!.addEventListener("error", () => reject(new Error("无法加载 Pyodide 脚本")), { once: true });
        });
      }

      if (!window.loadPyodide) {
        throw new Error("Pyodide 加载入口不存在");
      }

      const pyodide = await window.loadPyodide({
        indexURL: "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/",
      });

      pyodideRef.current = pyodide;
      setKernelReady(true);
      return pyodide;
    } catch (error) {
      const message = error instanceof Error ? error.message : "初始化 Python 会话内核失败";
      setKernelError(message);
      throw error;
    } finally {
      setKernelLoading(false);
    }
  }

  function resetPythonKernel() {
    pyodideRef.current = null;
    setKernelReady(false);
    setKernelError("");
  }

  async function runCell(id: string) {
    const cell = cells.find((item) => item.id === id);
    if (!cell) return;

    updateCell(id, { running: true, output: "运行中..." });

    try {
      const result = await executeCell(cell);
      commitRunResult(id, cell.language, result.output, result.stats);
    } catch {
      commitRunResult(id, cell.language, "网络错误：无法连接到运行服务。", {
        durationMs: null,
        exitCode: 1,
        signal: "",
        runtimeSec: null,
        memoryBytes: null,
        engine: cell.language === "python" && pythonExecutionMode === "session" ? "session" : "remote",
      });
    }
  }

  async function runAllCells() {
    setRunningAll(true);

    try {
      for (const current of cells) {
        updateCell(current.id, { running: true, output: "运行中..." });

        try {
          const result = await executeCell(current);
          commitRunResult(current.id, current.language, result.output, result.stats);
        } catch {
          commitRunResult(current.id, current.language, "网络错误：无法连接到运行服务。", {
            durationMs: null,
            exitCode: 1,
            signal: "",
            runtimeSec: null,
            memoryBytes: null,
            engine: current.language === "python" && pythonExecutionMode === "session" ? "session" : "remote",
          });
        }
      }
    } finally {
      setRunningAll(false);
    }
  }

  function exportNotebook() {
    const notebook = createNotebookJson();

    const blob = new Blob([JSON.stringify(notebook, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "lab-notebook.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importNotebookFromFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const text = await file.text();

    try {
      const parsed = JSON.parse(text) as { cells?: Array<Partial<NotebookJsonCell>> };
      if (!parsed.cells || !Array.isArray(parsed.cells) || parsed.cells.length === 0) {
        alert("Notebook 文件不合法：缺少 cells 数组。");
        return;
      }

      const importedCells: NotebookCell[] = parsed.cells
        .filter((item) => item.cell_type === "code")
        .map((item) => {
          const languageRaw = item.metadata?.language;
          const language =
            typeof languageRaw === "string" && isSupportedLanguage(languageRaw) ? languageRaw : "python";

          const source = Array.isArray(item.source) ? item.source.join("\n") : "";
          return createCellFromPartial({
            id: item.metadata?.id,
            language,
            code: source || templates[language],
            stdin: typeof item.metadata?.stdin === "string" ? item.metadata.stdin : "",
            output: "",
          });
        });

      if (importedCells.length === 0) {
        alert("Notebook 文件中没有可导入的 code 单元。");
        return;
      }

      setCells(importedCells);
    } catch {
      alert("无法解析 Notebook JSON 文件。");
    } finally {
      event.target.value = "";
    }
  }

  async function copyShareLink() {
    const notebook = createNotebookJson();
    const payload = encodeNotebookPayload(notebook);
    const shareUrl = `${window.location.origin}/lab?nb=${encodeURIComponent(payload)}`;

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareStatus("分享链接已复制");
    } catch {
      setShareStatus("复制失败，请手动复制地址栏链接");
    }

    setTimeout(() => setShareStatus(""), 3000);
  }

  return (
    <section className="mt-10 space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Notebook Lab（多语言）</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          类 Jupyter 的在线编程实验区。每个单元可独立选择语言、输入数据并运行，适合验证算法与实验结论。
        </p>
        <p className="mt-2 text-xs text-zinc-500">
          Python 在 Session Kernel 模式下可跨 Cell 共享状态；其他语言默认远程无状态执行。
        </p>
      </header>

      <LabRunsInsights title="Lab 运行记录查询" />

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
        <p className="text-sm font-medium">模板库（408 / 科研常用）</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {templateLibrary.map((tpl) => (
            <button
              key={tpl.id}
              onClick={() => insertTemplate(tpl)}
              className="text-left rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 hover:bg-zinc-50 dark:hover:bg-zinc-900"
            >
              <p className="text-sm font-medium">{tpl.title}</p>
              <p className="text-xs text-zinc-500 mt-1">{tpl.description}</p>
              <p className="text-xs text-zinc-500 mt-2">语言：{tpl.language}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
        <p className="text-sm font-medium">Python 执行模式</p>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={pythonExecutionMode}
            onChange={(e) => setPythonExecutionMode(e.target.value as PythonExecutionMode)}
            className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1 text-sm"
          >
            <option value="session">Session Kernel（类 Jupyter，共享变量）</option>
            <option value="remote">Remote Runtime（无状态）</option>
          </select>

          <button
            onClick={ensurePyodideReady}
            disabled={kernelLoading || pythonExecutionMode !== "session"}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-60"
          >
            {kernelLoading ? "内核加载中..." : "初始化内核"}
          </button>

          <button
            onClick={resetPythonKernel}
            disabled={pythonExecutionMode !== "session"}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-60"
          >
            重置内核
          </button>

          <span className="text-xs text-zinc-500">
            状态：
            {pythonExecutionMode === "remote"
              ? "远程无状态"
              : kernelLoading
                ? "初始化中"
                : kernelReady
                  ? "已就绪"
                  : "未初始化"}
          </span>
        </div>
        {kernelError ? <p className="text-xs text-red-600">{kernelError}</p> : null}
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-500">单元数量：{cells.length}</p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={addCell}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            + 新增单元
          </button>
          <button
            onClick={runAllCells}
            disabled={anyRunning}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-60"
          >
            运行全部
          </button>
          <button
            onClick={clearOutputs}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            清空输出
          </button>
          <button
            onClick={exportNotebook}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            导出 JSON
          </button>
          <button
            onClick={copyShareLink}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            复制分享链接
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            导入 JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={importNotebookFromFile}
            className="hidden"
          />
        </div>
      </div>

      {shareStatus ? <p className="text-xs text-emerald-600">{shareStatus}</p> : null}

      <div className="space-y-6">
        {cells.map((cell, index) => (
          <article key={cell.id} className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-sm text-zinc-500">Cell {index + 1}</span>
                <select
                  value={cell.language}
                  onChange={(e) => {
                    const language = e.target.value as SupportedLanguage;
                    updateCell(cell.id, {
                      language,
                      code: templates[language],
                    });
                  }}
                  className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1 text-sm"
                >
                  {Object.keys(templates).map((language) => (
                    <option key={language} value={language}>
                      {language}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => removeCell(cell.id)}
                className="text-xs text-zinc-500 hover:text-red-600"
              >
                删除单元
              </button>
              <button
                onClick={() => duplicateCell(cell.id)}
                className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                复制单元
              </button>
              <button
                onClick={() => moveCell(cell.id, "up")}
                className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                上移
              </button>
              <button
                onClick={() => moveCell(cell.id, "down")}
                className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                下移
              </button>
            </div>

            <textarea
              value={cell.code}
              onChange={(e) => updateCell(cell.id, { code: e.target.value })}
              className="h-64 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-sm leading-6"
              spellCheck={false}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-zinc-600 dark:text-zinc-400 mb-2">标准输入 (stdin)</label>
                <textarea
                  value={cell.stdin}
                  onChange={(e) => updateCell(cell.id, { stdin: e.target.value })}
                  className="h-24 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-3 font-mono text-sm"
                  spellCheck={false}
                />
              </div>

              <div>
                <button
                  onClick={() => runCell(cell.id)}
                  disabled={cell.running}
                  className="rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 px-4 py-2 text-sm font-medium disabled:opacity-60"
                >
                  {cell.running ? "运行中..." : `运行 ${cell.language}`}
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 p-4">
              <p className="text-sm font-medium mb-2">运行结果</p>
              <pre className="min-h-[120px] whitespace-pre-wrap break-all font-mono text-sm leading-6 text-zinc-800 dark:text-zinc-200">
                {cell.output || "运行后显示输出"}
              </pre>
              <div className="mt-3 grid grid-cols-2 md:grid-cols-5 gap-2 text-[11px] text-zinc-500">
                <span>engine: {cell.stats.engine}</span>
                <span>exit: {cell.stats.exitCode ?? "-"}</span>
                <span>signal: {cell.stats.signal || "-"}</span>
                <span>time: {cell.stats.runtimeSec !== null ? `${cell.stats.runtimeSec.toFixed(4)} s` : "-"}</span>
                <span>memory: {formatBytes(cell.stats.memoryBytes)}</span>
              </div>

              {cell.runHistory.length >= 2 ? (
                <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-zinc-500 mb-1">最近一次 ({formatTimestamp(cell.runHistory[0].createdAt)})</p>
                    <pre className="h-28 overflow-auto rounded-md bg-white dark:bg-zinc-950 p-2 text-xs whitespace-pre-wrap break-all">{cell.runHistory[0].output}</pre>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500 mb-1">上一次 ({formatTimestamp(cell.runHistory[1].createdAt)})</p>
                    <pre className="h-28 overflow-auto rounded-md bg-white dark:bg-zinc-950 p-2 text-xs whitespace-pre-wrap break-all">{cell.runHistory[1].output}</pre>
                  </div>
                </div>
              ) : null}

              {cell.runHistory.length > 0 ? (
                <div className="mt-4 space-y-2">
                  <p className="text-xs text-zinc-500">运行历史（最近 {Math.min(cell.runHistory.length, 10)} 次）</p>
                  <div className="space-y-2">
                    {cell.runHistory.slice(0, 5).map((record) => (
                      <div key={record.id} className="rounded-md border border-zinc-200 dark:border-zinc-800 p-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-zinc-500">
                          <span>{formatTimestamp(record.createdAt)}</span>
                          <span>
                            exit {record.stats.exitCode ?? "-"} · {record.stats.runtimeSec !== null ? `${record.stats.runtimeSec.toFixed(4)} s` : "-"}
                          </span>
                        </div>
                        <pre className="mt-2 max-h-24 overflow-auto whitespace-pre-wrap break-all">{record.output}</pre>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
