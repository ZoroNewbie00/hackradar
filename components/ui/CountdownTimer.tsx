"use client";

import { Clock } from "lucide-react";
import { useCountdown } from "@/lib/hooks/utils";

interface CountdownTimerProps {
  target:     Date | string;
  label?:     string;
  showIcon?:  boolean;
  compact?:   boolean;
}

export function CountdownTimer({
  target,
  label    = "Closes in",
  showIcon = true,
  compact  = false,
}: CountdownTimerProps) {
  const { d, h, m, s, ms } = useCountdown(target);
  const pad = (n: number) => String(n).padStart(2, "0");

  if (ms <= 0) {
    return (
      <span
        data-testid="countdown-timer"
        style={{ fontFamily:"var(--font-mono,'JetBrains Mono',monospace)", fontSize:12, color:"#3D4466" }}>
        Registration closed
      </span>
    );
  }

  const isUrgent = ms < 86_400_000;          // < 1 day
  const isSoon   = ms < 3 * 86_400_000;      // < 3 days
  const color    = isUrgent ? "#FF6B35" : isSoon ? "#FF6B35" : "#00D4FF";

  const display = compact
    ? d > 0 ? `${d}d ${pad(h)}h` : `${pad(h)}:${pad(m)}:${pad(s)}`
    : d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s` : `${pad(h)}:${pad(m)}:${pad(s)}`;

  return (
    <span
      data-testid="countdown-timer"
      style={{ display:"inline-flex", alignItems:"center", gap:5, color, fontFamily:"var(--font-mono,'JetBrains Mono',monospace)", fontSize: compact ? 12 : 13, letterSpacing:"0.04em" }}>
      {showIcon && <Clock size={11}/>}
      {!compact && `${label}: `}
      {display}
    </span>
  );
}
