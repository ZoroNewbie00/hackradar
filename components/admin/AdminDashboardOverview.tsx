// components/admin/AdminDashboardOverview.tsx
// The real /admin/dashboard page content — KPI cards, prize stats, genre/city/
// source breakdowns, and a recent-scraper-runs glance, all from the same data
// shape /api/admin/stats already returns (this queries Prisma directly
// instead of round-tripping through that route, matching how the other three
// admin pages fetch their own data server-side).
//
// This replaces AdminDashboard.jsx, which was a self-contained preview
// artifact (its own docstring says as much) never actually wired to real
// data — this component is a plain server component, no client state needed
// for a read-only overview.
// ═══════════════════════════════════════════════════════════════

import Link from "next/link";
import { Users, Trophy, Clock, AlertTriangle, Calendar, Database, ArrowRight, Activity } from "lucide-react";
import { GENRE_LABELS, GENRE_COLORS, CITY_LABELS } from "@/lib/utils";

interface GroupCount<T extends string> {
  genre?: T;
  city?: T;
  source?: T;
  count: number;
}

interface ScraperRunSummary {
  id: string;
  startedAt: Date;
  completedAt: Date | null;
  status: string;
  fetched: number;
  created: number;
  updated: number;
  errors: number;
  durationMs: number | null;
}

export interface AdminDashboardStats {
  overview: {
    total: number;
    registrationOpen: number;
    pending: number;
    thisWeek: number;
    totalColleges: number;
  };
  prizes: { avg: number; total: number };
  byGenre: GroupCount<string>[];
  byCity: GroupCount<string>[];
  bySource: GroupCount<string>[];
  scraper: ScraperRunSummary[];
}

const SOURCE_LABELS: Record<string, string> = {
  UNSTOP: "Unstop", DEVFOLIO: "Devfolio", HACKEREARTH: "HackerEarth",
  INSTAGRAM: "Instagram", GOOGLE: "Google", MLH: "MLH", MANUAL: "Manual", CTFTIME: "CTFtime",
};

const RUN_STATUS_COLORS: Record<string, string> = {
  success: "#00E676", partial: "#F59E0B", failed: "#EF4444", running: "#00D4FF",
};

function fmtCurrency(n: number) {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(0)}K`;
  return `₹${n}`;
}

function fmtTimeAgo(d: Date) {
  const mins = Math.round((Date.now() - new Date(d).getTime()) / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

function KpiCard({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: string | number; accent: string }) {
  return (
    <div style={{ background: "rgba(10,11,18,0.6)", border: "1px solid #1C1E2E", borderRadius: 10, padding: "20px 22px", display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ width: 34, height: 34, borderRadius: 8, background: `${accent}18`, border: `1px solid ${accent}44`, display: "flex", alignItems: "center", justifyContent: "center", color: accent }}>
        {icon}
      </div>
      <div>
        <div style={{ fontFamily: "var(--font-display,'Space Grotesk',sans-serif)", fontSize: 28, fontWeight: 800, color: "#F0F4FF", lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: 12, color: "#6B7A99", marginTop: 6 }}>{label}</div>
      </div>
    </div>
  );
}

function BreakdownBar({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 12.5 }}>
        <span style={{ color: "#F0F4FF" }}>{label}</span>
        <span style={{ color: "#6B7A99" }}>{count}</span>
      </div>
      <div style={{ height: 6, background: "#0F1018", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 3, transition: "width 0.4s ease" }} />
      </div>
    </div>
  );
}

function AdminNavCard({ href, label, sub, icon, accent }: { href: string; label: string; sub: string; icon: React.ReactNode; accent: string }) {
  return (
    <Link
      href={href}
      style={{
        display: "flex", alignItems: "center", gap: 14, padding: "16px 18px",
        background: "rgba(10,11,18,0.6)", border: "1px solid #1C1E2E", borderRadius: 10,
        textDecoration: "none", transition: "border-color 0.15s",
      }}
    >
      <div style={{ width: 38, height: 38, borderRadius: 8, background: `${accent}18`, border: `1px solid ${accent}44`, display: "flex", alignItems: "center", justifyContent: "center", color: accent, flexShrink: 0 }}>
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "#F0F4FF" }}>{label}</div>
        <div style={{ fontSize: 12, color: "#6B7A99" }}>{sub}</div>
      </div>
      <ArrowRight size={15} style={{ color: "#3D4466", flexShrink: 0 }} />
    </Link>
  );
}

export function AdminDashboardOverview({ stats }: { stats: AdminDashboardStats }) {
  const { overview, prizes, byGenre, byCity, bySource, scraper } = stats;
  const genreTotal = byGenre.reduce((s, g) => s + g.count, 0);
  const cityTotal = byCity.reduce((s, c) => s + c.count, 0);
  const sourceTotal = bySource.reduce((s, s2) => s + s2.count, 0);
  const lastRun = scraper[0];

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "32px 28px 80px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontFamily: "var(--font-display,'Space Grotesk',sans-serif)", fontSize: 24, fontWeight: 800, color: "#F0F4FF", margin: 0 }}>Dashboard</h1>
          <p style={{ fontSize: 13, color: "#6B7A99", margin: "4px 0 0" }}>Live overview · refreshes on every page load</p>
        </div>
        {lastRun && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#6B7A99" }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: RUN_STATUS_COLORS[lastRun.status] ?? "#6B7A99" }} />
            Last scrape {fmtTimeAgo(lastRun.startedAt)} · {lastRun.status}
          </div>
        )}
      </div>

      {/* KPI row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16, marginBottom: 32 }}>
        <KpiCard icon={<Database size={16} />} label="Total Events" value={overview.total} accent="#00D4FF" />
        <KpiCard icon={<Clock size={16} />} label="Registration Open" value={overview.registrationOpen} accent="#00E676" />
        <KpiCard icon={<AlertTriangle size={16} />} label="Pending Moderation" value={overview.pending} accent="#F59E0B" />
        <KpiCard icon={<Calendar size={16} />} label="Happening This Week" value={overview.thisWeek} accent="#7B2FBE" />
        <KpiCard icon={<Users size={16} />} label="Colleges Tracked" value={overview.totalColleges} accent="#FF6B9D" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 32 }}>
        {/* Prize summary */}
        <div style={{ background: "rgba(10,11,18,0.6)", border: "1px solid #1C1E2E", borderRadius: 10, padding: "22px 24px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18 }}>
            <Trophy size={15} style={{ color: "#F59E0B" }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: "#F0F4FF" }}>Prize Pools</span>
          </div>
          <div style={{ display: "flex", gap: 32 }}>
            <div>
              <div style={{ fontFamily: "var(--font-display,'Space Grotesk',sans-serif)", fontSize: 26, fontWeight: 800, color: "#F59E0B" }}>{fmtCurrency(prizes.total)}</div>
              <div style={{ fontSize: 11.5, color: "#6B7A99", marginTop: 4 }}>Total across all events</div>
            </div>
            <div>
              <div style={{ fontFamily: "var(--font-display,'Space Grotesk',sans-serif)", fontSize: 26, fontWeight: 800, color: "#F0F4FF" }}>{fmtCurrency(prizes.avg)}</div>
              <div style={{ fontSize: 11.5, color: "#6B7A99", marginTop: 4 }}>Average per event</div>
            </div>
          </div>
        </div>

        {/* By source */}
        <div style={{ background: "rgba(10,11,18,0.6)", border: "1px solid #1C1E2E", borderRadius: 10, padding: "22px 24px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18 }}>
            <Activity size={15} style={{ color: "#00D4FF" }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: "#F0F4FF" }}>Events by Source</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {bySource.slice(0, 5).map((s) => (
              <BreakdownBar key={s.source} label={SOURCE_LABELS[s.source ?? ""] ?? s.source ?? "Unknown"} count={s.count} total={sourceTotal} color="#00D4FF" />
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 32 }}>
        {/* By genre */}
        <div style={{ background: "rgba(10,11,18,0.6)", border: "1px solid #1C1E2E", borderRadius: 10, padding: "22px 24px" }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#F0F4FF", marginBottom: 18 }}>By Genre</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {byGenre.map((g) => (
              <BreakdownBar key={g.genre} label={GENRE_LABELS[g.genre ?? ""] ?? g.genre ?? "Unknown"} count={g.count} total={genreTotal} color={GENRE_COLORS[g.genre ?? ""] ?? "#00D4FF"} />
            ))}
          </div>
        </div>

        {/* By city */}
        <div style={{ background: "rgba(10,11,18,0.6)", border: "1px solid #1C1E2E", borderRadius: 10, padding: "22px 24px" }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#F0F4FF", marginBottom: 18 }}>By City</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {byCity.map((c) => (
              <BreakdownBar key={c.city} label={CITY_LABELS[c.city ?? ""] ?? c.city ?? "Unknown"} count={c.count} total={cityTotal} color="#7B2FBE" />
            ))}
          </div>
        </div>
      </div>

      {/* Recent scraper runs */}
      <div style={{ background: "rgba(10,11,18,0.6)", border: "1px solid #1C1E2E", borderRadius: 10, padding: "22px 24px", marginBottom: 32 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#F0F4FF" }}>Recent Scraper Runs</span>
          <Link href="/admin/scraper" style={{ fontSize: 12, color: "#00D4FF", textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}>
            Full panel <ArrowRight size={12} />
          </Link>
        </div>
        {scraper.length === 0 ? (
          <div style={{ fontSize: 13, color: "#3D4466", padding: "8px 0" }}>No runs yet.</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {scraper.map((run) => (
              <div key={run.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid rgba(28,30,46,0.5)", fontSize: 12.5 }}>
                <span style={{ width: 7, height: 7, borderRadius: "50%", background: RUN_STATUS_COLORS[run.status] ?? "#6B7A99", flexShrink: 0 }} />
                <span style={{ color: "#6B7A99", width: 90, flexShrink: 0 }}>{fmtTimeAgo(run.startedAt)}</span>
                <span style={{ color: "#F0F4FF", width: 70, flexShrink: 0, textTransform: "capitalize" }}>{run.status}</span>
                <span style={{ color: "#6B7A99", flex: 1 }}>
                  {run.fetched} fetched · {run.created} new · {run.updated} updated{run.errors > 0 && <span style={{ color: "#EF4444" }}> · {run.errors} errors</span>}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick nav to the other admin sections */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
        <AdminNavCard href="/admin/hackathons" label="Manage Hackathons" sub={`${overview.total} total events`} icon={<Database size={17} />} accent="#00D4FF" />
        <AdminNavCard href="/admin/moderation" label="Moderation Queue" sub={`${overview.pending} pending review`} icon={<AlertTriangle size={17} />} accent="#F59E0B" />
        <AdminNavCard href="/admin/scraper" label="Scraper Control" sub={lastRun ? `Last run ${fmtTimeAgo(lastRun.startedAt)}` : "No runs yet"} icon={<Activity size={17} />} accent="#7B2FBE" />
      </div>
    </div>
  );
}
