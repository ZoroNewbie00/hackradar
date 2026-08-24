import { z } from "zod";

const serverEnvSchema = z.object({
  // Supabase
  DATABASE_URL:               z.string().url(),
  DIRECT_URL:                 z.string().url(),

  // Upstash Redis
  UPSTASH_REDIS_REST_URL:     z.string().url(),
  UPSTASH_REDIS_REST_TOKEN:   z.string().min(20),

  // Meilisearch
  MEILISEARCH_HOST:           z.string().url(),
  MEILISEARCH_API_KEY:        z.string().min(10),

  // Auth
  CLERK_SECRET_KEY:           z.string().startsWith("sk_"),
  CLERK_WEBHOOK_SECRET:       z.string().startsWith("whsec_"),

  // OpenAI (enricher)
  OPENAI_API_KEY:             z.string().startsWith("sk-"),

  // Scraper microservice
  SCRAPER_SERVICE_URL:        z.string().url(),
  SCRAPER_INTERNAL_SECRET:    z.string().min(32),

  // Apify (Instagram scraper)
  APIFY_TOKEN:                z.string().min(20),

  // Email
  RESEND_API_KEY:             z.string().startsWith("re_"),

  // Cron auth
  CRON_SECRET:                z.string().min(32),

  // Monitoring
  NEXT_PUBLIC_SENTRY_DSN:     z.string().url().optional(),
  SENTRY_AUTH_TOKEN:          z.string().optional(),
  AXIOM_TOKEN:                z.string().optional(),

  // Node env
  NODE_ENV:                   z.enum(["development", "test", "production"]).default("development"),
});

const clientEnvSchema = z.object({
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().startsWith("pk_"),
  NEXT_PUBLIC_MAPBOX_TOKEN:          z.string().min(10),
  NEXT_PUBLIC_APP_URL:               z.string().url().default("https://hackradar.in"),
});

// Only validate server env on the server to avoid leaking to client bundle
function validateEnv() {
  if (typeof window !== "undefined") return; // client-side: skip server vars

  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error("❌  Invalid environment variables:");
    parsed.error.issues.forEach(issue => {
      console.error(`  ${issue.path.join(".")}: ${issue.message}`);
    });
    // In production, throw to prevent a misconfigured deployment from starting
    if (process.env.NODE_ENV === "production") {
      throw new Error("Missing required environment variables. See logs above.");
    }
  }
}

const clientParsed = clientEnvSchema.safeParse({
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  NEXT_PUBLIC_MAPBOX_TOKEN:          process.env.NEXT_PUBLIC_MAPBOX_TOKEN,
  NEXT_PUBLIC_APP_URL:               process.env.NEXT_PUBLIC_APP_URL,
});

export const clientEnv = clientParsed.success ? clientParsed.data : {
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "",
  NEXT_PUBLIC_MAPBOX_TOKEN:          "",
  NEXT_PUBLIC_APP_URL:               "https://hackradar.in",
};

// Called once in next.config.js to validate at build time
export { validateEnv };
