"use client";

import { useState } from "react";
import Link from "next/link";
import { BellOff, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { LaserButton } from "@/components/ui/LaserButton";

interface UnsubscribeCardProps {
  state: "confirm" | "invalid";
  email: string;
  hackathonId: string;
  hackathonTitle: string | null;
}

export function UnsubscribeCard({ state, email, hackathonId, hackathonTitle }: UnsubscribeCardProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");

  const handleUnsubscribe = async () => {
    setStatus("loading");
    try {
      const res = await fetch("/api/notify", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hackathonId, email }),
      });
      if (!res.ok) throw new Error();
      setStatus("done");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div
      style={{
        minHeight: "calc(100vh - 60px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 24px",
        position: "relative",
        zIndex: 1,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 420,
          background: "#0A0B12",
          border: "1px solid #1C1E2E",
          borderRadius: 10,
          padding: 32,
          textAlign: "center",
        }}
      >
        {state === "invalid" ? (
          <>
            <div style={{ width: 44, height: 44, margin: "0 auto 18px", borderRadius: 10, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", display: "flex", alignItems: "center", justifyContent: "center", color: "#EF4444" }}>
              <XCircle size={20} />
            </div>
            <h1 style={{ fontFamily: "var(--font-display,'Space Grotesk',sans-serif)", fontSize: 18, fontWeight: 700, color: "#F0F4FF", margin: "0 0 10px" }}>
              This link isn't valid
            </h1>
            <p style={{ fontSize: 13.5, color: "#6B7A99", lineHeight: 1.7, margin: "0 0 22px" }}>
              This unsubscribe link is missing information or points to an event that no longer exists. If you're still getting emails you don't want, reply to any of them and we'll remove you manually.
            </p>
            <LaserButton secondary href="/">Back to HackRadar</LaserButton>
          </>
        ) : status === "done" ? (
          <>
            <div style={{ width: 44, height: 44, margin: "0 auto 18px", borderRadius: 10, background: "rgba(0,230,118,0.1)", border: "1px solid rgba(0,230,118,0.3)", display: "flex", alignItems: "center", justifyContent: "center", color: "#00E676" }}>
              <CheckCircle size={20} />
            </div>
            <h1 style={{ fontFamily: "var(--font-display,'Space Grotesk',sans-serif)", fontSize: 18, fontWeight: 700, color: "#F0F4FF", margin: "0 0 10px" }}>
              You're unsubscribed
            </h1>
            <p style={{ fontSize: 13.5, color: "#6B7A99", lineHeight: 1.7, margin: "0 0 22px" }}>
              You won't get any more closing reminders for <strong style={{ color: "#F0F4FF" }}>{hackathonTitle}</strong>.
            </p>
            <LaserButton secondary href="/hackathons">Browse other events</LaserButton>
          </>
        ) : (
          <>
            <div style={{ width: 44, height: 44, margin: "0 auto 18px", borderRadius: 10, background: "rgba(0,212,255,0.1)", border: "1px solid rgba(0,212,255,0.3)", display: "flex", alignItems: "center", justifyContent: "center", color: "#00D4FF" }}>
              <BellOff size={20} />
            </div>
            <h1 style={{ fontFamily: "var(--font-display,'Space Grotesk',sans-serif)", fontSize: 18, fontWeight: 700, color: "#F0F4FF", margin: "0 0 10px" }}>
              Unsubscribe from reminders?
            </h1>
            <p style={{ fontSize: 13.5, color: "#6B7A99", lineHeight: 1.7, margin: "0 0 8px" }}>
              You'll stop getting closing reminders for
            </p>
            <p style={{ fontSize: 14.5, color: "#F0F4FF", fontWeight: 600, margin: "0 0 22px" }}>
              {hackathonTitle}
            </p>
            {status === "error" && (
              <p style={{ fontSize: 12.5, color: "#EF4444", margin: "0 0 14px" }}>
                Something went wrong — please try again.
              </p>
            )}
            <button
              onClick={handleUnsubscribe}
              disabled={status === "loading"}
              style={{
                width: "100%",
                padding: "11px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                background: "rgba(239,68,68,0.1)",
                border: "1px solid rgba(239,68,68,0.4)",
                borderRadius: 6,
                color: "#EF4444",
                fontSize: 14,
                fontWeight: 700,
                fontFamily: "var(--font-display,'Space Grotesk',sans-serif)",
                cursor: status === "loading" ? "not-allowed" : "pointer",
                opacity: status === "loading" ? 0.6 : 1,
                marginBottom: 10,
              }}
            >
              {status === "loading" ? (
                <>
                  <Loader2 size={14} className="hr-spin" /> Unsubscribing…
                </>
              ) : (
                "Unsubscribe"
              )}
            </button>
            <Link href="/" style={{ fontSize: 12.5, color: "#3D4466", textDecoration: "none" }}>
              Never mind, keep me subscribed
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
