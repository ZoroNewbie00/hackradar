// components/ui/NotifyModal.tsx
// Small modal used by the "Notify me about updates" button on the detail page.
// The backend for this already existed and was fully built
// (/api/notify + a daily cron that sends 48h-before reminders via Resend) —
// it just had nothing calling it. This is that missing piece.
// ═══════════════════════════════════════════════════════════════

"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { X, Bell, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface NotifyModalProps {
  open: boolean;
  onClose: () => void;
  hackathonId: string;
  hackathonTitle: string;
}

export function NotifyModal({ open, onClose, hackathonId, hackathonTitle }: NotifyModalProps) {
  const { user, isSignedIn } = useUser();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Prefill with the signed-in user's email, but still let them edit it
  // (they may want reminders at a different address).
  useEffect(() => {
    if (isSignedIn && user?.primaryEmailAddress?.emailAddress) {
      setEmail(user.primaryEmailAddress.emailAddress);
    }
  }, [isSignedIn, user]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hackathonId, email: email.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data?.error ?? "Couldn't subscribe — please try again.");
        return;
      }
      toast.success("You're subscribed! Check your inbox for confirmation.");
      onClose();
    } catch {
      toast.error("Network error — please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="notify-modal-title"
      style={{ position: "fixed", inset: 0, zIndex: 600, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
    >
      {/* Backdrop */}
      <div onClick={onClose} aria-hidden="true" style={{ position: "absolute", inset: 0, background: "rgba(5,5,8,0.72)", backdropFilter: "blur(4px)" }} />

      {/* Card */}
      <form
        onSubmit={handleSubmit}
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 380,
          background: "#0A0B12",
          border: "1px solid rgba(0,212,255,0.25)",
          borderRadius: 10,
          padding: 24,
          boxShadow: "0 0 0 1px rgba(0,212,255,0.1), 0 20px 60px rgba(0,0,0,0.6)",
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          style={{ position: "absolute", top: 14, right: 14, background: "transparent", border: "1px solid #1C1E2E", borderRadius: 5, width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center", color: "#6B7A99", cursor: "pointer" }}
        >
          <X size={13} />
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: "rgba(0,212,255,0.1)", border: "1px solid rgba(0,212,255,0.3)", display: "flex", alignItems: "center", justifyContent: "center", color: "#00D4FF", flexShrink: 0 }}>
            <Bell size={16} />
          </div>
          <h2 id="notify-modal-title" style={{ fontFamily: "var(--font-display,'Space Grotesk',sans-serif)", fontSize: 16, fontWeight: 700, color: "#F0F4FF", margin: 0 }}>
            Get a closing reminder
          </h2>
        </div>

        <p style={{ fontSize: 13, color: "#6B7A99", lineHeight: 1.6, margin: "0 0 18px" }}>
          We'll email you 48 hours before <strong style={{ color: "#F0F4FF" }}>{hackathonTitle}</strong> closes registrations. One email, no spam.
        </p>

        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          aria-label="Email address"
          autoFocus
          style={{ width: "100%", padding: "10px 12px", background: "#050508", border: "1px solid #1C1E2E", borderRadius: 6, color: "#F0F4FF", fontSize: 14, outline: "none", marginBottom: 14, fontFamily: "inherit", boxSizing: "border-box" }}
        />

        <button
          type="submit"
          disabled={submitting || !email.trim()}
          style={{
            width: "100%",
            padding: "11px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            background: "rgba(0,212,255,0.1)",
            border: "1px solid rgba(0,212,255,0.4)",
            borderRadius: 6,
            color: "#00D4FF",
            fontSize: 14,
            fontWeight: 700,
            fontFamily: "var(--font-display,'Space Grotesk',sans-serif)",
            cursor: submitting || !email.trim() ? "not-allowed" : "pointer",
            opacity: submitting || !email.trim() ? 0.6 : 1,
          }}
        >
          {submitting ? (
            <>
              <Loader2 size={14} className="hr-spin" /> Subscribing…
            </>
          ) : (
            "Notify Me"
          )}
        </button>
      </form>
    </div>
  );
}
