"use client";

import { useState } from "react";

type SupportedLanguage = "c" | "cpp" | "python" | "javascript" | "typescript" | "java" | "go" | "rust";

const supportedSet = new Set<SupportedLanguage>([
  "c",
  "cpp",
  "python",
  "javascript",
  "typescript",
  "java",
  "go",
  "rust",
]);

type Props = {
  language: string;
  code: string;
};

export default function RunnableCodeBlock({ language, code }: Props) {
  const normalized = (language || "").toLowerCase() as SupportedLanguage;
  const isRunnable = supportedSet.has(normalized);

  const [stdin, setStdin] = useState("");
  const [output, setOutput] = useState("");
  const [running, setRunning] = useState(false);

  async function run() {
    if (!isRunnable) return;

    setRunning(true);
    setOutput("运行中...");

    try {
      const response = await fetch("/api/run-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: normalized,
          code,
          stdin,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setOutput(`错误: ${data.error ?? "未知错误"}`);
        return;
      }

      const merged = [data.stdout, data.stderr, data.output].filter(Boolean).join("\n");
      setOutput(merged || "程序已运行，但无输出。");
    } catch {
      setOutput("网络错误：无法连接到运行服务。");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="my-5 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
      <div className="px-3 py-2 text-xs bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 flex items-center justify-between">
        <span>{language || "text"}</span>
        {isRunnable ? (
          <button
            onClick={run}
            disabled={running}
            className="rounded-md border border-zinc-300 dark:border-zinc-700 px-2 py-1 hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-60"
          >
            {running ? "运行中..." : "运行代码"}
          </button>
        ) : (
          <span>仅展示</span>
        )}
      </div>

      <pre className="m-0 p-4 overflow-x-auto bg-zinc-950 text-zinc-100 text-sm leading-6">
        <code>{code}</code>
      </pre>

      {isRunnable ? (
        <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-2">
          <label className="block text-xs text-zinc-500">标准输入 (stdin)</label>
          <textarea
            value={stdin}
            onChange={(e) => setStdin(e.target.value)}
            className="w-full h-20 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-2 font-mono text-xs"
            spellCheck={false}
          />
          <pre className="min-h-[72px] whitespace-pre-wrap break-all rounded-md bg-zinc-50 dark:bg-zinc-900 p-3 text-xs leading-5 text-zinc-800 dark:text-zinc-200">
            {output || "点击运行后显示输出"}
          </pre>
        </div>
      ) : null}
    </div>
  );
}
