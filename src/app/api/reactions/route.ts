import { NextResponse } from "next/server";
import { getReaction, incrementReaction } from "@/lib/supabase-server";
import { checkRateLimit } from "@/lib/rate-limit";

export const runtime = "edge";

type TargetType = "notes" | "blog" | "research";

type RequestPayload = {
  targetType?: TargetType;
  targetSlug?: string;
};

function isTargetType(value: string): value is TargetType {
  return value === "notes" || value === "blog" || value === "research";
}

export async function GET(request: Request) {
  const rate = checkRateLimit(request, "api:reactions:get", { windowMs: 60_000, max: 120 });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "请求过于频繁，请稍后重试" },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const targetType = String(searchParams.get("targetType") ?? "").trim();
  const targetSlug = String(searchParams.get("targetSlug") ?? "").trim();

  if (!isTargetType(targetType) || !targetSlug || targetSlug.length > 200) {
    return NextResponse.json({ error: "参数不合法" }, { status: 400 });
  }

  const result = await getReaction(targetType, targetSlug);
  if (!result.ok) {
    return NextResponse.json({ ok: false, reason: result.reason, likes: 0 });
  }

  return NextResponse.json({ ok: true, likes: result.row.likes ?? 0 });
}

export async function POST(request: Request) {
  const rate = checkRateLimit(request, "api:reactions:post", { windowMs: 60_000, max: 60 });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "请求过于频繁，请稍后重试" },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  const body = (await request.json()) as RequestPayload;
  const targetType = String(body.targetType ?? "").trim();
  const targetSlug = String(body.targetSlug ?? "").trim();

  if (!isTargetType(targetType) || !targetSlug || targetSlug.length > 200) {
    return NextResponse.json({ error: "参数不合法" }, { status: 400 });
  }

  const result = await incrementReaction(targetType, targetSlug);
  if (!result.ok) {
    return NextResponse.json({ ok: false, reason: result.reason, likes: 0 });
  }

  return NextResponse.json({ ok: true, likes: result.row.likes ?? 0 });
}
