import express from "express";
import { runFullPipeline } from "../scheduler/cron";

const app  = express();
const PORT = parseInt(process.env.PORT ?? "4000", 10);

app.use(express.json());

// Health check — Railway uses this to determine if the service is up
app.get("/health", (_req, res) => {
  res.json({ ok: true, ts: new Date().toISOString(), uptime: process.uptime() });
});

// Manual trigger — called by Vercel admin dashboard or CI
app.post("/trigger", async (req, res) => {
  const secret = req.headers["x-internal-secret"];
  if (secret !== process.env.SCRAPER_INTERNAL_SECRET) {
    return res.status(403).json({ error: "Forbidden" });
  }

  // Respond immediately — pipeline runs async
  res.json({ ok: true, message: "Pipeline triggered" });

  // Fire and forget
  runFullPipeline().catch(err =>
    console.error("[api/trigger] Pipeline error:", err)
  );
});

app.listen(PORT, () => {
  console.log(`[api] Scraper service listening on port ${PORT}`);
});

export default app;
