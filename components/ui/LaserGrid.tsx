"use client";

import { useMemo } from "react";

export function LaserGrid() {
  const W = 1440, H = 900, VX = 720, VY = -60;

  const cols = useMemo(() => Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    return { x1: VX, y1: VY, x2: -400 + t * (W + 800), y2: H + 60, i };
  }), []);

  const rows = useMemo(() => Array.from({ length: 9 }, (_, i) => {
    const t  = Math.pow((i + 1) / 10, 0.65);
    const y  = VY + t * (H - VY + 80);
    const hw = t * 820;
    return { x1: VX - hw, y1: y, x2: VX + hw, y2: y, op: 0.04 + t * 0.1, i };
  }), []);

  const nodes = useMemo(() => ([
    [420,220],[600,220],[720,220],[840,220],[1020,220],
    [280,400],[480,400],[640,400],[720,400],[800,400],[960,400],[1160,400],
    [200,580],[380,580],[540,580],[680,580],[720,580],[760,580],[880,580],[1060,580],[1240,580],
  ] as [number,number][]), []);

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      style={{ position:"fixed", inset:0, width:"100%", height:"100%", pointerEvents:"none", zIndex:0 }}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <filter id="laser-glow">
          <feGaussianBlur stdDeviation="1.5" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      {/* Perspective column lines with scanning animation */}
      {cols.map(l => (
        <line key={l.i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2}
          stroke="#00D4FF" strokeWidth="0.5" strokeOpacity="0.065"
          strokeDasharray="5 30"
          style={{ animation: `scan ${6 + l.i * 0.45}s linear ${l.i * 0.18}s infinite` }}
        />
      ))}

      {/* Horizontal perspective rows */}
      {rows.map(r => (
        <line key={r.i} x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2}
          stroke="#00D4FF" strokeWidth="0.5" strokeOpacity={r.op}
        />
      ))}

      {/* Pulsing node dots at grid intersections */}
      {nodes.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.8" fill="#00D4FF"
          style={{ animation: `np ${1.8 + i * 0.12}s ease-in-out ${i * 0.08}s infinite` }}
        />
      ))}

      {/* Animated laser beams */}
      <line x1="-60" y1="200" x2="1500" y2="680"
        stroke="#00D4FF" strokeWidth="1" strokeOpacity="0.35"
        strokeDasharray="1800 1800" strokeDashoffset="1800"
        filter="url(#laser-glow)"
        style={{ animation: "bfly 9s 1.5s ease-in-out infinite" }}
      />
      <line x1="1500" y1="150" x2="-60" y2="560"
        stroke="#00D4FF" strokeWidth="0.7" strokeOpacity="0.2"
        strokeDasharray="1800 1800" strokeDashoffset="1800"
        filter="url(#laser-glow)"
        style={{ animation: "bfly 12s 6s ease-in-out infinite" }}
      />
    </svg>
  );
}
