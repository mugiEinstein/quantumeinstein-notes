type LabRunInsert = {
  cell_id: string;
  language: string;
  engine: "session" | "remote";
  exit_code: number | null;
  runtime_sec: number | null;
  memory_bytes: number | null;
  output_preview: string;
};

export type LabRunRow = {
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

type ListLabRunsOptions = {
  language?: string;
  limit?: number;
  from?: string;
  to?: string;
};

type ReactionTargetType = "notes" | "blog" | "research";

type ReactionRow = {
  target_type: ReactionTargetType;
  target_slug: string;
  likes: number;
};

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return null;
  }

  return {
    url: url.replace(/\/+$/, ""),
    serviceKey,
  };
}

async function requestSupabase(path: string, init?: RequestInit) {
  const config = getSupabaseConfig();
  if (!config) {
    return { ok: false as const, reason: "not_configured" as const };
  }

  const response = await fetch(`${config.url}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      apikey: config.serviceKey,
      Authorization: `Bearer ${config.serviceKey}`,
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  if (!response.ok) {
    return { ok: false as const, reason: "request_failed" as const };
  }

  return { ok: true as const, response };
}

export async function insertLabRun(record: LabRunInsert) {
  const result = await requestSupabase("/rest/v1/lab_runs", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(record),
  });

  return result.ok ? { ok: true as const } : result;
}

export async function listLabRuns(options: ListLabRunsOptions) {
  const params = new URLSearchParams({
    select: "id,created_at,cell_id,language,engine,exit_code,runtime_sec,memory_bytes,output_preview",
    order: "created_at.desc",
    limit: String(Math.min(Math.max(options.limit ?? 20, 1), 100)),
  });

  if (options.language) {
    params.set("language", `eq.${options.language}`);
  }

  if (options.from) {
    params.set("created_at", `gte.${options.from}`);
  }

  if (options.to) {
    params.set("created_at", `lte.${options.to}`);
  }

  const result = await requestSupabase(`/rest/v1/lab_runs?${params.toString()}`, {
    method: "GET",
  });

  if (!result.ok) {
    return result;
  }

  const rows = (await result.response.json()) as LabRunRow[];
  return { ok: true as const, rows };
}

export async function getReaction(targetType: ReactionTargetType, targetSlug: string) {
  const params = new URLSearchParams({
    select: "target_type,target_slug,likes",
    target_type: `eq.${targetType}`,
    target_slug: `eq.${targetSlug}`,
    limit: "1",
  });

  const result = await requestSupabase(`/rest/v1/content_reactions?${params.toString()}`, {
    method: "GET",
  });

  if (!result.ok) {
    return result;
  }

  const rows = (await result.response.json()) as ReactionRow[];
  return {
    ok: true as const,
    row: rows[0] ?? { target_type: targetType, target_slug: targetSlug, likes: 0 },
  };
}

export async function incrementReaction(targetType: ReactionTargetType, targetSlug: string) {
  const current = await getReaction(targetType, targetSlug);
  if (!current.ok) {
    return current;
  }

  const nextLikes = (current.row.likes ?? 0) + 1;

  const params = new URLSearchParams({
    target_type: `eq.${targetType}`,
    target_slug: `eq.${targetSlug}`,
  });

  const update = await requestSupabase(`/rest/v1/content_reactions?${params.toString()}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      likes: nextLikes,
      updated_at: new Date().toISOString(),
    }),
  });

  if (update.ok) {
    const rows = (await update.response.json()) as ReactionRow[];
    if (rows.length > 0) {
      return { ok: true as const, row: rows[0] };
    }
  }

  const insert = await requestSupabase("/rest/v1/content_reactions", {
    method: "POST",
    headers: { Prefer: "return=representation,resolution=merge-duplicates" },
    body: JSON.stringify({
      target_type: targetType,
      target_slug: targetSlug,
      likes: nextLikes,
    }),
  });

  if (!insert.ok) {
    return insert;
  }

  const rows = (await insert.response.json()) as ReactionRow[];
  return {
    ok: true as const,
    row: rows[0] ?? { target_type: targetType, target_slug: targetSlug, likes: nextLikes },
  };
}
