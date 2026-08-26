// POST — subscribe to email notifications for a hackathon
// ════════════════════════════════════════════════════════════════

/**
 * Flow:
 *   1. Validate hackathonId + email
 *   2. Check hackathon exists
 *   3. Upsert Notification record (unique on hackathonId + email)
 *   4. Send confirmation email via Resend
 *   5. Return 201
 *
 * Resend sends the actual reminder emails via a separate daily cron
 * that checks for notifications where sentAt IS NULL and
 * hackathon.registrationClose is within 3 days.
 */

import { NextRequest as NR, NextResponse as NRE } from "next/server";
import { Resend } from "resend";
import { z as zz } from "zod";

// Constructed per-request, not at module load: the Resend SDK throws when the
// key is absent, which broke `next build`'s page-data collection for this route
// on any machine without RESEND_API_KEY set.
function getResend(): Resend {
  return new Resend(process.env.RESEND_API_KEY!);
}

const NotifySchema = zz.object({
  hackathonId: zz.string().min(1).max(64),
  email:       zz.string().email().max(254),
});

export async function POST(req: NR): Promise<NRE> {
  const body: unknown = await req.json().catch(() => null);
  const parsed = NotifySchema.safeParse(body);

  if (!parsed.success) {
    return NRE.json({ error: "Invalid request" }, { status: 400 });
  }

  const { hackathonId, email } = parsed.data;

  // Lazy import to avoid circular deps
  const { prisma: db } = await import("@/lib/prisma");

  const hackathon = await db.hackathon.findUnique({
    where:  { id: hackathonId },
    select: { id:true, title:true, registrationClose:true, registrationUrl:true, city:true },
  });

  if (!hackathon) {
    return NRE.json({ error: "Hackathon not found" }, { status: 404 });
  }

  // Upsert (idempotent — re-subscribing is fine)
  await db.notification.upsert({
    where:  { hackathonId_email: { hackathonId, email } },
    create: { hackathonId, email },
    update: {}, // no-op if already subscribed
  });

  // Send confirmation email
  const closingDate = hackathon.registrationClose.toLocaleDateString("en-IN", {
    day:"numeric", month:"long", year:"numeric",
  });

  await getResend().emails.send({
    from:    "HackRadar <alerts@mail.zoronewbie.xyz>",
    to:      [email],
    subject: `✅ You're subscribed: ${hackathon.title}`,
    html:    `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="background:#050508;color:#F0F4FF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;margin:0;padding:40px 20px;">
  <div style="max-width:520px;margin:0 auto;">
    <div style="text-align:center;margin-bottom:32px;">
      <span style="font-size:28px;font-weight:800;color:#F0F4FF;letter-spacing:-0.03em;">
        Hack<span style="color:#00D4FF">Radar</span>
      </span>
    </div>
    <div style="background:#0A0B12;border:1px solid #1C1E2E;border-radius:8px;padding:32px;">
      <h1 style="font-size:20px;font-weight:700;margin:0 0 16px;color:#F0F4FF;">You're subscribed 🎯</h1>
      <p style="color:#6B7A99;font-size:14px;line-height:1.7;margin:0 0 24px;">
        We'll send you a reminder 48 hours before <strong style="color:#F0F4FF">${hackathon.title}</strong> 
        closes registrations on <strong style="color:#00D4FF">${closingDate}</strong>.
      </p>
      <a href="${hackathon.registrationUrl}" 
         style="display:inline-block;background:rgba(0,212,255,0.1);border:1px solid rgba(0,212,255,0.4);color:#00D4FF;text-decoration:none;padding:12px 24px;border-radius:6px;font-weight:700;font-size:14px;">
        Register Now →
      </a>
    </div>
    <p style="text-align:center;font-size:11px;color:#3D4466;margin-top:24px;">
      HackRadar · Mumbai & Pune · 
      <a href="${process.env.NEXT_PUBLIC_APP_URL ?? "https://hackradar.in"}/unsubscribe?email=${encodeURIComponent(email)}&id=${hackathonId}" style="color:#3D4466;">
        Unsubscribe
      </a>
    </p>
  </div>
</body>
</html>`,
  });

  return NRE.json({ ok: true, subscribed: true }, { status: 201 });
}

// DELETE — unsubscribe (used by /unsubscribe, linked from every reminder email)
const UnsubscribeSchema = zz.object({
  hackathonId: zz.string().min(1).max(64),
  email:       zz.string().email().max(254),
});

export async function DELETE(req: NR): Promise<NRE> {
  const body: unknown = await req.json().catch(() => null);
  const parsed = UnsubscribeSchema.safeParse(body);

  if (!parsed.success) {
    return NRE.json({ error: "Invalid request" }, { status: 400 });
  }

  const { hackathonId, email } = parsed.data;
  const { prisma: db } = await import("@/lib/prisma");

  // deleteMany (not delete) so unsubscribing twice, or an already-expired
  // link, doesn't 500 — it just reports whether a row was actually removed.
  const result = await db.notification.deleteMany({
    where: { hackathonId, email },
  });

  return NRE.json({ ok: true, unsubscribed: result.count > 0 });
}
