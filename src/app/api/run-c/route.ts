import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";

export const runtime = "edge";

const PISTON_ENDPOINT = "https://emkc.org/api/v2/piston/execute";

type RunRequest = {
  code: string;
  stdin?: string;
};

export async function POST(request: Request) {
  const rate = checkRateLimit(request, "api:run-c", { windowMs: 60_000, max: 40 });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "请求过于频繁，请稍后重试" },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  const body = (await request.json()) as RunRequest;
  const code = body.code?.trim();
  const stdin = String(body.stdin ?? "");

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
        language: "c",
        version: "10.2.0",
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
