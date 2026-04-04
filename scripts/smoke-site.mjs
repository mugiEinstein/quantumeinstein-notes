#!/usr/bin/env node

const rawUrl = process.argv.find((arg, idx) => idx > 1 && !arg.startsWith("--")) || process.env.SITE_URL;
const deepMode = process.argv.includes("--deep");

if (!rawUrl) {
  console.error("Usage: node scripts/smoke-site.mjs <site-url> [--deep]");
  console.error("Example: node scripts/smoke-site.mjs https://notes.quantumeinstein.org --deep");
  process.exit(1);
}

function normalizeUrl(value) {
  const trimmed = value.trim();
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return withProtocol.replace(/\/+$/, "");
}

const baseUrl = normalizeUrl(rawUrl);

async function request(path, init) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`${baseUrl}${path}`, { ...init, signal: controller.signal });
    const text = await response.text();
    return { response, text };
  } finally {
    clearTimeout(timeout);
  }
}

function pushResult(results, name, ok, detail) {
  results.push({ name, ok, detail });
}

function printResults(results) {
  const widthName = Math.max(...results.map((r) => r.name.length), 8);
  const widthStatus = 8;

  const line = `+-${"-".repeat(widthName)}-+-${"-".repeat(widthStatus)}-+-${"-".repeat(60)}-+`;
  console.log(line);
  console.log(`| ${"Check".padEnd(widthName)} | ${"Status".padEnd(widthStatus)} | ${"Detail".padEnd(60)} |`);
  console.log(line);

  for (const item of results) {
    const status = item.ok ? "PASS" : "FAIL";
    const detail = String(item.detail ?? "").slice(0, 60);
    console.log(`| ${item.name.padEnd(widthName)} | ${status.padEnd(widthStatus)} | ${detail.padEnd(60)} |`);
  }

  console.log(line);
}

async function run() {
  const results = [];

  const pageChecks = [
    { name: "Home", path: "/", expect: (body) => body.includes("QuantumEinstein") },
    { name: "Notes detail", path: "/notes/hello-quantumeinstein" },
    { name: "Blog detail", path: "/blog/welcome-2-0" },
    { name: "Research detail", path: "/research/welcome-lab" },
    { name: "robots", path: "/robots.txt", expect: (body) => body.includes("Sitemap") },
    { name: "sitemap", path: "/sitemap.xml", expect: (body) => body.includes("<urlset") },
  ];

  for (const check of pageChecks) {
    try {
      const { response, text } = await request(check.path);
      const bodyOk = check.expect ? check.expect(text) : true;
      const ok = response.status === 200 && bodyOk;
      pushResult(results, check.name, ok, `status=${response.status}`);
    } catch (error) {
      pushResult(results, check.name, false, error instanceof Error ? error.message : "request failed");
    }
  }

  try {
    const { response, text } = await request("/api/health");
    const json = JSON.parse(text);
    const ok = response.status === 200 && json?.ok === true;
    pushResult(results, "api/health", ok, `status=${response.status}, ok=${Boolean(json?.ok)}`);
  } catch (error) {
    pushResult(results, "api/health", false, error instanceof Error ? error.message : "invalid response");
  }

  if (deepMode) {
    try {
      const before = await request("/api/reactions?targetType=notes&targetSlug=hello-quantumeinstein");
      const beforeJson = JSON.parse(before.text);

      const post = await request("/api/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType: "notes", targetSlug: "hello-quantumeinstein" }),
      });
      const postJson = JSON.parse(post.text);

      const after = await request("/api/reactions?targetType=notes&targetSlug=hello-quantumeinstein");
      const afterJson = JSON.parse(after.text);

      const ok = post.response.status === 200 && postJson?.ok === true && Number(afterJson?.likes) >= Number(beforeJson?.likes);
      pushResult(results, "reactions rw", ok, `before=${beforeJson?.likes}, after=${afterJson?.likes}`);
    } catch (error) {
      pushResult(results, "reactions rw", false, error instanceof Error ? error.message : "request failed");
    }

    try {
      const cellId = `smoke-${Date.now()}`;
      const post = await request("/api/lab-runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cellId,
          language: "python",
          output: "smoke-test",
          stats: { exitCode: 0, runtimeSec: 0.01, memoryBytes: 1024, engine: "remote" },
        }),
      });

      const postJson = JSON.parse(post.text);
      const list = await request("/api/lab-runs?limit=50&language=python");
      const listJson = JSON.parse(list.text);
      const rows = Array.isArray(listJson?.rows) ? listJson.rows : [];
      const found = rows.some((row) => row?.cell_id === cellId);

      const ok = post.response.status === 200 && postJson?.ok === true && list.response.status === 200 && listJson?.ok === true && found;
      pushResult(results, "lab-runs rw", ok, `rows=${rows.length}, found=${found}`);
    } catch (error) {
      pushResult(results, "lab-runs rw", false, error instanceof Error ? error.message : "request failed");
    }
  }

  printResults(results);

  const failed = results.filter((r) => !r.ok).length;
  if (failed > 0) {
    console.error(`Smoke test failed: ${failed} check(s) failed.`);
    process.exit(1);
  }

  console.log("Smoke test passed.");
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
