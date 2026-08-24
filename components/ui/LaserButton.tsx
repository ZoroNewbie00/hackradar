// components/ui/LaserButton.tsx
// Primary CTA button with shimmer sweep on hover.
// Renders as: next/link <Link> for internal hrefs, <a> for external hrefs
// (external / target=_blank), <button> otherwise.
//
// CHANGE: internal links (href set, external not set) previously rendered as
// a plain <a href>, which forces a full page reload on every click — every
// "Browse All Events" / "View Details" button was opting out of Next.js's
// client-side navigation. Now uses <Link> so those transitions are instant
// and actually trigger app/(site)/loading.tsx when a route needs data.
// ═══════════════════════════════════════════════════════════════

"use client";

import Link from "next/link";
import type { ReactNode, CSSProperties, MouseEventHandler } from "react";

interface LaserButtonProps {
  children: ReactNode;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  href?: string;
  external?: boolean;
  secondary?: boolean;
  small?: boolean;
  full?: boolean;
  disabled?: boolean;
  style?: CSSProperties;
  "aria-label"?: string;
  type?: "button" | "submit" | "reset";
}

export function LaserButton({
  children,
  onClick,
  href,
  external = false,
  secondary = false,
  small = false,
  full = false,
  disabled = false,
  style,
  "aria-label": ariaLabel,
  type = "button",
}: LaserButtonProps) {
  const base: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    padding: small ? "8px 16px" : "11px 22px",
    borderRadius: 6,
    fontSize: small ? 13 : 14,
    fontWeight: 700,
    fontFamily: "var(--font-display, 'Space Grotesk', sans-serif)",
    letterSpacing: "0.02em",
    textDecoration: "none",
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.5 : 1,
    transition: "all 0.2s",
    width: full ? "100%" : undefined,
    justifyContent: full ? "center" : undefined,
    color: "#00D4FF",
    background: secondary ? "transparent" : "rgba(0,212,255,0.1)",
    border: secondary ? "1px solid rgba(0,212,255,0.3)" : "1px solid rgba(0,212,255,0.4)",
    ...style,
  };

  if (href && external) {
    return (
      <a href={href} className="lb" aria-label={ariaLabel} style={base} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  }

  if (href) {
    return (
      <Link href={href} className="lb" aria-label={ariaLabel} style={base}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} className="lb" onClick={onClick} disabled={disabled} aria-label={ariaLabel} style={base}>
      {children}
    </button>
  );
}
