import { NextResponse } from "next/server";

export const runtime = "edge";

export async function GET() {
  const hasSupabase = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

  return NextResponse.json({
    ok: true,
    service: "quantumeinstein-v2",
    time: new Date().toISOString(),
    checks: {
      supabaseConfigured: hasSupabase,
    },
  });
}
