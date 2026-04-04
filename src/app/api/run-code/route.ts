import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";

export const runtime = "edge";

const PISTON_ENDPOINT = "https://emkc.org/api/v2/piston/execute";

const languageVersionMap: Record<string, string> = {
  c: "10.2.0",
  cpp: "10.2.0",
  python: "3.10.0",
  javascript: "18.15.0",
  typescript: "5.0.3",
  java: "15.0.2",
  go: "1.16.2",
  rust: "1.68.2",
};

type RunRequest = {
  language: string;
  code: string;
  stdin?: string;
};

export async function POST(request: Request) {
  const rate = checkRateLimit(request, "api:run-code", { windowMs: 60_000, max: 40 });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "请求过于频繁，请稍后重试" },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  const body = (await request.json()) as RunRequest;
  const language = String(body.language ?? "").trim();
  const code = String(body.code ?? "").trim();
  const stdin = String(body.stdin ?? "");

  if (!languageVersionMap[language]) {
    return NextResponse.json({ error: "不支持的语言" }, { status: 400 });
  }

  if (!code) {
    return NextResponse.json({ error: "代码不能为空" }, { status: 400 });
  }

  if (code.length > 20000) {
    return NextResponse.json({ error: "代码长度超过限制（20000字符）" }, { status: 400 });
  }

  if (stdin.length > 10000) {
    return NextResponse.json({ error: "输入长度超过限制（10000字符）" }, { status: 400 });
  }

  try {
    const response = await fetch(PISTON_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        language,
        version: languageVersionMap[language],
        files: [{ content: code }],
        stdin,
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json({ error: "在线编译服务暂时不可用" }, { status: 502 });
    }

    const result = await response.json();
    const run = result.run ?? {};

    return NextResponse.json({
      stdout: String(run.stdout ?? ""),
      stderr: String(run.stderr ?? ""),
      output: String(run.output ?? ""),
      code: Number(run.code ?? 0),
      signal: run.signal ? String(run.signal) : "",
      runtime: typeof run.time === "number" ? run.time : null,
      memory: typeof run.memory === "number" ? run.memory : null,
    });
  } catch {
    return NextResponse.json({ error: "无法连接到在线编译服务" }, { status: 502 });
  }
}
