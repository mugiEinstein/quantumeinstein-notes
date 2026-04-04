# Deployment Checklist (Production)

## A. Preflight

- [ ] `npm ci`
- [ ] `npm run check`
- [ ] Verify `.env.local` values are valid (do not commit secrets)
- [ ] Verify Supabase tables exist: `lab_runs`, `content_reactions`

## B. Required Environment Variables

Set these on your deployment platform:

- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_GISCUS_REPO`
- `NEXT_PUBLIC_GISCUS_REPO_ID`
- `NEXT_PUBLIC_GISCUS_CATEGORY`
- `NEXT_PUBLIC_GISCUS_CATEGORY_ID`
- `NEXT_PUBLIC_GISCUS_LANG`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

## C. Deploy (Cloudflare Pages or Vercel)

1. Connect repository and set build command: `npm run build`
2. Set output according to Next.js platform defaults
3. Add all environment variables above
4. Trigger deployment

## D. Post-Deploy Smoke Test

Run from local terminal:

```bash
node scripts/smoke-site.mjs https://your-domain.com
```

Deep mode (includes API write/read checks):

```bash
node scripts/smoke-site.mjs https://your-domain.com --deep
```

## E. Manual Acceptance

- [ ] `/api/health` returns `ok: true`
- [ ] `/robots.txt` and `/sitemap.xml` return 200
- [ ] Notes/Blog/Research detail pages load successfully
- [ ] Giscus comment area is rendered
- [ ] Like button increments and persists
- [ ] Lab run can be created and appears in run history list

## F. Security Follow-up

- [ ] Rotate `SUPABASE_SERVICE_ROLE_KEY` after first production publish if exposed during setup
- [ ] Ensure `.env.local` is ignored by git
- [ ] Restrict who can view deployment secrets
