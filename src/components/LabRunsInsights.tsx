"use client";

import { useEffect, useMemo, useState } from "react";

type RunRow = {
  id: number;
  created_at: string;
  cell_id: string;
  language: string;
  engine: "session" | "remote";
  exit_code: number | null;
  runtime_sec: number | null;
  memory_bytes: number | null;
  output_preview: string;
};

type Props = {
  compact?: boolean;
  title?: string;
  defaultLanguage?: string;
};

function formatTime(input: string) {
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return input;
  return date.toLocaleString();
}

export default function LabRunsInsights({ compact = false, title, defaultLanguage = "" }: Props) {
  const [rows, setRows] = useState<RunRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [language, setLanguage] = useState(defaultLanguage);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [limit, setLimit] = useState(compact ? 5 : 20);

  const query = useMemo(() => {
    const params = new URLSearchParams();
    params.set("limit", String(limit));
    if (language.trim()) params.set("language", language.trim());
    if (from.trim()) params.set("from", `${from.trim()}T00:00:00.000Z`);
    if (to.trim()) params.set("to", `${to.trim()}T23:59:59.999Z`);
    return params.toString();
  }, [from, language, limit, to]);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`/api/lab-runs?${query}`);
        const data = await response.json();

        if (!active) return;

        if (response.ok && data.ok) {
          setRows(Array.isArray(data.rows) ? data.rows : []);
          return;
        }

        setRows([]);
        setError(data.reason === "not_configured" ? "未配置 Supabase，当前无法读取云端运行记录。" : "读取运行记录失败。");
      } catch {
        if (!active) return;
        setRows([]);
        setError("网络异常，无法读取运行记录。");
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [query]);

  return (
    <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-medium">{title ?? (compact ? "最近运行记录" : "运行记录洞察")}</h3>
        <a href="/lab" className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
          打开 Lab
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
        <input
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          placeholder="语言过滤，如 python"
          className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1 text-xs"
        />
        {!compact ? (
          <>
            <input
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              type="date"
              className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1 text-xs"
            />
            <input
              value={to}
              onChange={(e) => setTo(e.target.value)}
              type="date"
              className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1 text-xs"
            />
          </>
        ) : null}
        <input
          value={String(limit)}
          onChange={(e) => {
            const value = Number(e.target.value);
            if (!Number.isFinite(value)) return;
            setLimit(Math.max(1, Math.min(100, Math.floor(value))));
          }}
          type="number"
          min={1}
          max={100}
          className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1 text-xs"
        />
      </div>

      {loading ? <p className="text-xs text-zinc-500">加载中...</p> : null}
      {error ? <p className="text-xs text-amber-600">{error}</p> : null}

      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row.id} className="rounded-md border border-zinc-200 dark:border-zinc-800 p-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
              <span>{formatTime(row.created_at)}</span>
              <span>
                {row.language} · {row.engine} · exit {row.exit_code ?? "-"} · {row.runtime_sec !== null ? `${row.runtime_sec.toFixed(4)} s` : "-"}
              </span>
            </div>
            <pre className="mt-2 max-h-24 overflow-auto whitespace-pre-wrap break-all text-xs">{row.output_preview || "(无输出)"}</pre>
          </div>
        ))}
      </div>

      {!loading && rows.length === 0 && !error ? <p className="text-xs text-zinc-500">暂无可展示运行记录。</p> : null}
    </section>
  );
}
