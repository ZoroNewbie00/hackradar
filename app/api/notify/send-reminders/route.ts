// POST — Vercel Cron (daily 9 AM IST) — sends 48-hour reminders
// ════════════════════════════════════════════════════════════════

import { NextRequest as NR, NextResponse as NRE } from "next/server";
import { Resend } from "resend";

export async function POST(req: NR): Promise<NRE> {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NRE.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { prisma: db } = await import("@/lib/prisma");
  const resendClient   = new Resend(process.env.RESEND_API_KEY!);

  const in48h  = new Date(Date.now() + 48 * 3600_000);
  const in24h  = new Date(Date.now() + 24 * 3600_000);

  // Find unsent notifications for hackathons closing in 24–48 hours
  const pending = await db.notification.findMany({
    where: {
      sentAt:    null,
      hackathon: {
        registrationClose: { gte: in24h, lte: in48h },
        status:            { notIn: ["CLOSED","CANCELLED"] },
      },
    },
    include: {
      hackathon: {
        select: { title:true, registrationClose:true, registrationUrl:true, slug:true },
      },
    },
    take: 100, // max 100 per cron run to stay within Resend limits
  });

  let sent = 0;
  for (const notif of pending) {
    const { hackathon } = notif;
    const closingDate = hackathon.registrationClose.toLocaleDateString("en-IN", {
      day:"numeric", month:"long",
    });

    try {
      await resendClient.emails.send({
        from:    "HackRadar <alerts@mail.zoronewbie.xyz>",
        to:      [notif.email],
        subject: `⚠️ Closing Soon: ${hackathon.title} — Registrations end ${closingDate}`,
        html:    `
<!DOCTYPE html>
<html>
<body style="background:#050508;color:#F0F4FF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;margin:0;padding:40px 20px;">
  <div style="max-width:520px;margin:0 auto;">
    <div style="text-align:center;margin-bottom:32px;">
      <span style="font-size:24px;font-weight:800;">Hack<span style="color:#00D4FF">Radar</span></span>
    </div>
    <div style="background:#0A0B12;border:1px solid rgba(255,107,53,0.4);border-radius:8px;padding:32px;">
      <div style="color:#FF6B35;font-size:12px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:12px;">⚠️ Registration Closing Soon</div>
      <h1 style="font-size:22px;font-weight:700;margin:0 0 12px;color:#F0F4FF;">${hackathon.title}</h1>
      <p style="color:#6B7A99;font-size:14px;margin:0 0 24px;">
        Registrations close on <strong style="color:#FF6B35">${closingDate}</strong>. Don't miss your spot.
      </p>
      <a href="${hackathon.registrationUrl}"
         style="display:inline-block;background:rgba(255,107,53,0.1);border:1px solid rgba(255,107,53,0.4);color:#FF6B35;text-decoration:none;padding:12px 24px;border-radius:6px;font-weight:700;font-size:14px;">
        Register Before It Closes →
      </a>
    </div>
    <p style="text-align:center;font-size:11px;color:#3D4466;margin-top:24px;">
      <a href="${process.env.NEXT_PUBLIC_APP_URL ?? "https://hackradar.in"}/hackathons/${hackathon.slug}" style="color:#3D4466;">View on HackRadar</a> · 
      <a href="${process.env.NEXT_PUBLIC_APP_URL ?? "https://hackradar.in"}/unsubscribe?email=${encodeURIComponent(notif.email)}&id=${notif.hackathonId}" style="color:#3D4466;">Unsubscribe</a>
    </p>
  </div>
</body>
</html>`,
      });

      await db.notification.update({
        where: { id: notif.id },
        data:  { sentAt: new Date() },
      });
      sent++;
    } catch (err) {
      console.error(`[notify] Failed to send to ${notif.email}:`, err);
    }
  }

  return NRE.json({ ok: true, sent, total: pending.length });
}

// Vercel Cron Jobs invoke via GET.
export const GET = POST;
