import { NextResponse } from "next/server";
import { insertLabRun, listLabRuns } from "@/lib/supabase-server";
import { checkRateLimit } from "@/lib/rate-limit";

export const runtime = "edge";

type RequestPayload = {
  cellId?: string;
  language?: string;
  output?: string;
  stats?: {
    exitCode?: number | null;
    runtimeSec?: number | null;
    memoryBytes?: number | null;
    engine?: "session" | "remote";
  };
};

export async function POST(request: Request) {
  const rate = checkRateLimit(request, "api:lab-runs:post", { windowMs: 60_000, max: 80 });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "请求过于频繁，请稍后重试" },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  const body = (await request.json()) as RequestPayload;
  const cellId = String(body.cellId ?? "").trim();
  const language = String(body.language ?? "").trim();
  const output = String(body.output ?? "");

  if (!cellId || !language || cellId.length > 120 || language.length > 30) {
    return NextResponse.json({ error: "缺少必要字段" }, { status: 400 });
  }

  if (output.length > 20000) {
    return NextResponse.json({ error: "输出长度超过限制（20000字符）" }, { status: 400 });
  }

  const stats = body.stats ?? {};

  const result = await insertLabRun({
    cell_id: cellId,
    language,
    engine: stats.engine === "session" ? "session" : "remote",
    exit_code: typeof stats.exitCode === "number" ? stats.exitCode : null,
    runtime_sec: typeof stats.runtimeSec === "number" ? stats.runtimeSec : null,
    memory_bytes: typeof stats.memoryBytes === "number" ? stats.memoryBytes : null,
    output_preview: output.slice(0, 5000),
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false, reason: result.reason });
  }

  return NextResponse.json({ ok: true });
}

export async function GET(request: Request) {
  const rate = checkRateLimit(request, "api:lab-runs:get", { windowMs: 60_000, max: 100 });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "请求过于频繁，请稍后重试", ok: false, rows: [] },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const language = (searchParams.get("language") ?? "").trim();
  const from = (searchParams.get("from") ?? "").trim();
  const to = (searchParams.get("to") ?? "").trim();
  const limitRaw = Number(searchParams.get("limit") ?? "20");
  const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(100, Math.floor(limitRaw))) : 20;

  const result = await listLabRuns({
    language: language || undefined,
    from: from || undefined,
    to: to || undefined,
    limit,
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false, reason: result.reason, rows: [] });
  }

  return NextResponse.json({ ok: true, rows: result.rows });
}
