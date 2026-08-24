# HackRadar — Production Deployment Checklist

Zero to live. Every step, in order. Check each box before moving to the next.

---

## Phase 1: Infrastructure Setup

### 1.1 Supabase (PostgreSQL)

- [ ] Create a Supabase project at [supabase.com](https://supabase.com)
      - Region: **Mumbai (ap-south-1)** — latency matters for Indian users
      - Plan: Free works for launch; upgrade to Pro (₹1,500/mo) when you hit 500MB DB or 2GB bandwidth

- [ ] Grab connection strings from **Project Settings → Database**:
      ```
      DATABASE_URL  = postgres://postgres.[ref]:[password]@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?pgbouncer=true
      DIRECT_URL    = postgres://postgres.[ref]:[password]@aws-0-ap-south-1.pooler.supabase.com:5432/postgres
      ```

- [ ] Enable Row-Level Security on all tables (run in Supabase SQL editor after migrations):
      ```sql
      ALTER TABLE "Hackathon"    ENABLE ROW LEVEL SECURITY;
      ALTER TABLE "Round"        ENABLE ROW LEVEL SECURITY;
      ALTER TABLE "College"      ENABLE ROW LEVEL SECURITY;
      ALTER TABLE "Notification" ENABLE ROW LEVEL SECURITY;
      ALTER TABLE "ScraperRun"   ENABLE ROW LEVEL SECURITY;

      CREATE POLICY "public_read_hackathons" ON "Hackathon" FOR SELECT USING (true);
      CREATE POLICY "public_read_rounds"     ON "Round"     FOR SELECT USING (true);
      CREATE POLICY "public_read_colleges"   ON "College"   FOR SELECT USING (true);
      CREATE POLICY "service_write_all"      ON "Hackathon"
        FOR ALL USING (auth.role() = 'service_role');
      ```

- [ ] Run initial migration:
      ```bash
      DATABASE_URL="..." DIRECT_URL="..." npx prisma migrate deploy
      ```

- [ ] Seed database with 20 hackathons + 12 colleges:
      ```bash
      DATABASE_URL="..." npx ts-node --compiler-options '{"module":"CommonJS"}' prisma/seed.ts
      ```

- [ ] Verify seed: Supabase Table Editor → Hackathon table should have 20 rows


### 1.2 Upstash Redis

- [ ] Create a Redis database at [console.upstash.com](https://console.upstash.com)
      - Region: **ap-south-1 (Mumbai)**
      - Plan: Free tier (10,000 req/day) is enough for launch

- [ ] Copy REST URL + token to env vars:
      ```
      UPSTASH_REDIS_REST_URL   = https://[name]-[region].upstash.io
      UPSTASH_REDIS_REST_TOKEN = AXXXxxxxxxxx...
      ```

- [ ] Test connection:
      ```bash
      curl https://[url]/ping -H "Authorization: Bearer [token]"
      # Should return: +PONG
      ```


### 1.3 Meilisearch

**Option A — Meilisearch Cloud (recommended for launch)**

- [ ] Create an index at [cloud.meilisearch.com](https://cloud.meilisearch.com)
      - Plan: Build ($35/month) for production; free trial available

- [ ] Copy host + API key:
      ```
      MEILISEARCH_HOST    = https://[project-id].meilisearch.io
      MEILISEARCH_API_KEY = [Admin API key]
      ```

- [ ] Configure index:
      ```bash
      MEILISEARCH_HOST="..." MEILISEARCH_API_KEY="..." \
      npx ts-node scripts/setup-meilisearch.ts
      ```

- [ ] Populate index from DB:
      ```bash
      npx ts-node scripts/reindex-meilisearch.ts
      # Verify: scripts output should show "Documents indexed: 20"
      ```

**Option B — Self-hosted on Railway**

- [ ] Add Meilisearch service in Railway dashboard:
      - Docker image: `getmeili/meilisearch:v1.8`
      - Environment: `MEILI_MASTER_KEY=your-secret`, `MEILI_ENV=production`
      - Persistent volume mounted at `/meili_data`

- [ ] Copy Railway public URL + master key to env vars


### 1.4 Clerk (Auth)

- [ ] Create application at [dashboard.clerk.com](https://dashboard.clerk.com)
      - Application name: HackRadar
      - Sign-in options: Google + Email link (no passwords — less friction)

- [ ] Copy keys:
      ```
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = pk_live_xxx
      CLERK_SECRET_KEY                  = sk_live_xxx
      ```

- [ ] Create admin user:
      - Sign in once via Clerk-hosted UI
      - In Clerk dashboard → Users → your user → Metadata:
        ```json
        { "role": "admin" }
        ```

- [ ] Set up Clerk webhook:
      - Clerk Dashboard → Webhooks → Add endpoint
      - URL: `https://hackradar.in/api/webhooks/clerk`
      - Events: `user.created`, `user.updated`
      - Copy signing secret → `CLERK_WEBHOOK_SECRET`


### 1.5 Resend (Email)

- [ ] Sign up at [resend.com](https://resend.com)

- [ ] Add and verify domain: `hackradar.in`
      - Add DNS records: SPF, DKIM, DMARC (Resend provides exact records)
      - Verification takes ~5 minutes

- [ ] Create API key with "Send access" only:
      ```
      RESEND_API_KEY = re_xxxxxxxxxx
      ```

- [ ] Test send:
      ```bash
      curl -X POST https://api.resend.com/emails \
        -H "Authorization: Bearer $RESEND_API_KEY" \
        -H "Content-Type: application/json" \
        -d '{"from":"HackRadar <alerts@hackradar.in>","to":["you@gmail.com"],"subject":"Test","html":"<p>Works!</p>"}'
      ```


### 1.6 Mapbox

- [ ] Sign up at [account.mapbox.com](https://account.mapbox.com)

- [ ] Create a public token scoped to:
      - `styles:read`, `tiles:read`, `geocoding:read`
      - URL restrictions: `hackradar.in` (prevents token abuse)

- [ ] Copy to env:
      ```
      NEXT_PUBLIC_MAPBOX_TOKEN = pk.eyJ1...
      ```


### 1.7 OpenAI (Enricher)

- [ ] Create API key at [platform.openai.com](https://platform.openai.com)

- [ ] Set a monthly spend limit: ₹500–1,000 is plenty for the enricher volume

- [ ] Copy to env:
      ```
      OPENAI_API_KEY = sk-proj-xxx
      ```

- [ ] Test enricher in isolation:
      ```bash
      cd scraper-service
      npx ts-node --transpile-only src/pipeline/normalizer.ts
      ```


### 1.8 Apify (Instagram scraper)

- [ ] Sign up at [console.apify.com](https://console.apify.com)
      - Free tier: 5 USD compute/month
      - The Instagram scraper actor costs ~$0.50–1 per full run (20 college handles)

- [ ] Get API token from Settings → Integrations:
      ```
      APIFY_TOKEN = apify_api_xxx
      ```

- [ ] Test one actor run manually in the Apify console with one handle before enabling in cron


---

## Phase 2: Repository & CI/CD

### 2.1 GitHub

- [ ] Push code to GitHub:
      ```bash
      git init
      git add .
      git commit -m "feat: initial HackRadar implementation"
      git remote add origin https://github.com/your-org/hackradar.git
      git push -u origin main
      ```

- [ ] Add branch protection on `main`:
      - Require PRs (even from you)
      - Require CI to pass before merge
      - No force-push

- [ ] Add GitHub Secrets (Settings → Secrets → Actions):
      ```
      DATABASE_URL
      DIRECT_URL
      UPSTASH_REDIS_REST_URL
      UPSTASH_REDIS_REST_TOKEN
      MEILISEARCH_HOST
      MEILISEARCH_API_KEY
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
      CLERK_SECRET_KEY
      NEXT_PUBLIC_MAPBOX_TOKEN
      ```


### 2.2 GitHub Actions (CI)

- [ ] Verify CI runs on first push:
      - Go to Actions tab → see "CI" workflow running
      - All 4 jobs must pass: Lint ✓ TypeCheck ✓ Test ✓ Build ✓

- [ ] If CI fails, common fixes:
      ```bash
      # Lint errors
      npx next lint --fix

      # Type errors
      npx tsc --noEmit 2>&1 | head -40

      # Test failures
      npm test -- --reporter=verbose
      ```


---

## Phase 3: Vercel (Main App)

### 3.1 Deploy

- [ ] Connect GitHub repo at [vercel.com/new](https://vercel.com/new)
      - Framework: **Next.js** (auto-detected)
      - Root directory: `.` (repo root)
      - Build command: `prisma generate && next build`

- [ ] Add all environment variables in Vercel dashboard:
      - Settings → Environment Variables
      - Add each variable from `.env.example` (production values)
      - Make sure `NEXT_PUBLIC_*` vars are marked as "Exposed to browser"

- [ ] Set `NEXT_PUBLIC_APP_URL=https://hackradar.in`

- [ ] Trigger first deployment → visit preview URL → verify landing page loads

- [ ] Check Vercel Function logs for any startup errors


### 3.2 Custom Domain

- [ ] Add `hackradar.in` in Vercel → Settings → Domains

- [ ] Add DNS records at your registrar:
      ```
      A     @    76.76.21.21      (Vercel IP)
      CNAME www  cname.vercel-dns.com
      ```

- [ ] Wait for SSL certificate (usually <5 minutes)

- [ ] Verify: `curl -I https://hackradar.in` → should return `200 OK`


### 3.3 Vercel Cron

- [ ] Verify `vercel.json` is in repo root with cron config

- [ ] Generate `CRON_SECRET`:
      ```bash
      openssl rand -hex 32
      ```

- [ ] Add `CRON_SECRET` to Vercel environment variables

- [ ] After deployment: Vercel Dashboard → Project → Cron Jobs
      - Should show two crons: `*/30 * * * *` and `0 3 * * *`

- [ ] Trigger crons manually once to verify they work:
      ```bash
      curl -X POST https://hackradar.in/api/scraper/trigger \
        -H "Authorization: Bearer $CRON_SECRET" \
        -H "Content-Type: application/json" \
        -d '{"action":"recompute-statuses"}'
      # Should return: { "ok": true, "updated": N }
      ```


---

## Phase 4: Railway (Scraper Microservice)

### 4.1 Deploy

- [ ] Install Railway CLI:
      ```bash
      npm install -g @railway/cli
      railway login
      ```

- [ ] Create project:
      ```bash
      cd scraper-service
      railway init
      # Choose: Empty Project → name it "hackradar-scraper"
      ```

- [ ] Set build + start commands in Railway dashboard:
      - Build: `npm ci && npm run build`
      - Start: `npm run start`
      - Root directory: `/scraper-service`

- [ ] Add environment variables in Railway:
      ```bash
      railway variables set DATABASE_URL="..."
      railway variables set OPENAI_API_KEY="..."
      railway variables set MEILISEARCH_HOST="..."
      railway variables set MEILISEARCH_API_KEY="..."
      railway variables set UPSTASH_REDIS_REST_URL="..."
      railway variables set UPSTASH_REDIS_REST_TOKEN="..."
      railway variables set APIFY_TOKEN="..."
      railway variables set SCRAPER_INTERNAL_SECRET="..."
      railway variables set AXIOM_TOKEN="..."
      ```

- [ ] Deploy:
      ```bash
      railway up
      ```

- [ ] Verify health endpoint:
      ```bash
      curl https://hackradar-scraper.up.railway.app/health
      # → { "ok": true, "ts": "...", "uptime": N }
      ```

- [ ] Add Railway URL to Vercel:
      ```
      SCRAPER_SERVICE_URL = https://hackradar-scraper.up.railway.app
      ```


### 4.2 First Full Pipeline Run

- [ ] Trigger manually from admin dashboard:
      - Visit `https://hackradar.in/admin/scraper`
      - Click "Trigger Full Sync"
      - Watch live log — should see Unstop, Devfolio, HackerEarth complete

- [ ] Verify results:
      ```bash
      curl "https://hackradar.in/api/hackathons?limit=5" | jq '.meta'
      # total should be > 20 now
      ```

- [ ] Check Meilisearch index updated:
      ```bash
      curl "https://hackradar.in/api/search?q=hackathon" | jq '.hits | length'
      ```


---

## Phase 5: Monitoring

### 5.1 Sentry

- [ ] Create project at [sentry.io](https://sentry.io)
      - Platform: **Next.js**

- [ ] Install Sentry:
      ```bash
      npx @sentry/wizard@latest -i nextjs
      ```
      - This auto-configures `sentry.client.config.ts` and `sentry.server.config.ts`

- [ ] Add to env:
      ```
      NEXT_PUBLIC_SENTRY_DSN = https://xxx@xxx.ingest.sentry.io/xxx
      SENTRY_AUTH_TOKEN      = sntrys_xxx
      ```

- [ ] Verify: trigger a test error → check Sentry dashboard → error appears


### 5.2 Vercel Analytics

- [ ] Enable in Vercel Dashboard → Project → Analytics → Enable
      - No code changes needed — Vercel injects the script automatically

- [ ] Verify: visit the site from a private browser window → Analytics tab shows the pageview


### 5.3 Axiom (Structured Logging)

- [ ] Create dataset `hackradar` at [axiom.co](https://axiom.co)
      - Free tier: 500GB/month ingestion

- [ ] Create API token → copy to `AXIOM_TOKEN`

- [ ] Add to scraper service environment variables

- [ ] After first pipeline run: Axiom dashboard → filter by `type:scraper.run.complete`


### 5.4 Uptime monitoring

- [ ] Add [Better Uptime](https://betterstack.com/better-uptime) or [UptimeRobot](https://uptimerobot.com) monitor:
      - URL: `https://hackradar.in/api/hackathons?limit=1`
      - Check interval: 5 minutes
      - Alert: email + Slack when down > 2 minutes


---

## Phase 6: Pre-launch Verification

### Functional checks

- [ ] Landing page loads in < 2s (Vercel Edge cache hit)
- [ ] Search works: type "SPIT" → see HackSPIT in results
- [ ] Filter works: select "Pune" → only Pune events visible
- [ ] Countdown timers are ticking (check browser console for errors)
- [ ] "Register Now" buttons open correct URLs in new tab
- [ ] Map page loads and shows pins correctly
- [ ] Calendar page shows events on correct dates
- [ ] Detail page shows round timeline and sticky register card
- [ ] Admin dashboard accessible only when signed in as admin
- [ ] Admin "Trigger Full Sync" works and updates the listing

### API checks

```bash
# List (with cache)
curl -I "https://hackradar.in/api/hackathons?limit=5"
# X-Cache: HIT after second request ✓

# Single hackathon
curl "https://hackradar.in/api/hackathons/hackspit-2026" | jq '.data.title'

# Search
curl "https://hackradar.in/api/search?q=ideathon" | jq '.hits[0].title'

# Featured
curl "https://hackradar.in/api/hackathons/featured" | jq '.data | length'

# Rate limit: 61 requests should get 429
for i in $(seq 1 62); do curl -s -o /dev/null -w "%{http_code}\n" "https://hackradar.in/api/hackathons"; done | tail -5
```

### Performance checks

```bash
# Install Lighthouse CLI
npm install -g lighthouse

# Run audit
lighthouse https://hackradar.in --only-categories=performance --output=json | jq '.categories.performance.score'
# Target: > 0.85

# Core Web Vitals via PageSpeed Insights
curl "https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=https://hackradar.in&strategy=mobile" \
  | jq '.loadingExperience.metrics'
```

Target scores:
- LCP  < 1.5s ✓
- CLS  = 0    ✓
- INP  < 100ms✓
- TTFB < 200ms✓ (Vercel Edge + Redis cache hit)

### Security checks

```bash
# Check headers
curl -I https://hackradar.in | grep -E "X-Frame|X-Content|Referrer"

# Verify admin is gated (should 302 to sign-in)
curl -I https://hackradar.in/admin/dashboard
# Location: /sign-in?redirect_url=...

# Verify API rate limiting
# (60 req/min limit — see rate limit test above)

# Check no secrets in client bundle
curl https://hackradar.in/_next/static/chunks/pages/index*.js | grep -i "sk_live\|DATABASE\|REDIS"
# Should return nothing
```

### E2E tests against production

```bash
PLAYWRIGHT_BASE_URL=https://hackradar.in npm run test:e2e
```


---

## Phase 7: Launch

- [ ] Update `NEXT_PUBLIC_APP_URL` from preview URL to `https://hackradar.in` → redeploy

- [ ] Announce on:
      - [ ] Twitter/X — tag @DevfolioHQ @unstop_official + relevant Mumbai tech communities
      - [ ] LinkedIn — post with screenshots
      - [ ] Reddit r/indiasocial r/developersIndia
      - [ ] College Discord servers (SPIT, VJTI, COEP, etc.)
      - [ ] WhatsApp groups of Mumbai/Pune tech communities

- [ ] Email seeded colleges' E-Cells:
      - Template: "Your events are now on HackRadar — verify and feature them at hackradar.in/admin"

- [ ] Submit to:
      - [ ] Product Hunt (schedule for Tuesday 12:01 AM PST)
      - [ ] IndiaHacks / YC startup directory
      - [ ] Mumbai Startup community newsletters


---

## Phase 8: Post-launch (Week 1)

### Day 1
- [ ] Monitor Sentry for errors every few hours
- [ ] Check Vercel Analytics → top pages, bounce rate
- [ ] Verify crons ran: check `/api/admin/stats` for new scraper runs
- [ ] Respond to feedback on Twitter/LinkedIn

### Day 2–3
- [ ] Review moderation queue for new Instagram-sourced events
- [ ] Monitor Axiom logs for scraper pipeline errors
- [ ] Check Redis hit rate: `curl "https://hackradar.in/api/hackathons" -I | grep X-Cache`

### Week 1 targets
- [ ] 500+ unique visitors
- [ ] 20+ verified events beyond seed data
- [ ] < 5 Sentry errors per day
- [ ] Scraper success rate > 90%
- [ ] Core Web Vitals all green in Vercel dashboard


---

## Rollback Procedure

If a deployment breaks production:

```bash
# Revert to previous deployment
vercel rollback [deployment-url]

# Or via Vercel dashboard:
# Deployments tab → previous deployment → Promote to Production

# If DB migration caused issues:
DATABASE_URL="..." npx prisma migrate resolve --rolled-back [migration-name]
DATABASE_URL="..." npx prisma migrate deploy  # re-apply previous
```


---

## Useful Commands (Ongoing)

```bash
# Force-refresh Redis cache
curl -X POST https://hackradar.in/api/scraper/trigger \
  -H "Authorization: Bearer $CRON_SECRET" \
  -d '{"action":"recompute-statuses"}'

# Trigger full scrape
curl -X POST https://hackradar-scraper.up.railway.app/trigger \
  -H "X-Internal-Secret: $SCRAPER_INTERNAL_SECRET"

# Re-index Meilisearch (from DB)
npx ts-node scripts/reindex-meilisearch.ts

# Check DB size (Supabase free tier limit: 500MB)
psql $DATABASE_URL -c "SELECT pg_size_pretty(pg_database_size(current_database()));"

# Inspect rate limit hits
railway logs --service hackradar-scraper | grep "429"
```


---

*Last updated: June 2026. Estimated setup time for an experienced dev: 3–4 hours end to end.*
