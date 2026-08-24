"use client";

import type { ReactNode, CSSProperties, MouseEventHandler } from "react";

interface GlowCardProps {
  children:   ReactNode;
  color?:     string;
  style?:     CSSProperties;
  className?: string;
  // HTMLElement, not HTMLDivElement: `as` spans div/article/section/li, so the
  // handler has to be assignable to all of them.
  onClick?:   MouseEventHandler<HTMLElement>;
  as?:        "div" | "article" | "section" | "li";
  "data-testid"?: string;
}

function CornerBrackets({ color }: { color: string }) {
  const sz = 14, T = 1.5;
  const s  = sz - 1;
  return (
    <>
      <svg className="bkt bkt-tl" style={{ position:"absolute", top:-1, left:-1 }}
        width={sz} height={sz} viewBox={`0 0 ${sz} ${sz}`} aria-hidden="true">
        <path d={`M${sz} 1 L1 1 L1 ${sz}`} fill="none" stroke={color} strokeWidth={T}/>
      </svg>
      <svg className="bkt bkt-tr" style={{ position:"absolute", top:-1, right:-1 }}
        width={sz} height={sz} viewBox={`0 0 ${sz} ${sz}`} aria-hidden="true">
        <path d={`M0 1 L${s} 1 L${s} ${sz}`} fill="none" stroke={color} strokeWidth={T}/>
      </svg>
      <svg className="bkt bkt-bl" style={{ position:"absolute", bottom:-1, left:-1 }}
        width={sz} height={sz} viewBox={`0 0 ${sz} ${sz}`} aria-hidden="true">
        <path d={`M${sz} ${s} L1 ${s} L1 0`} fill="none" stroke={color} strokeWidth={T}/>
      </svg>
      <svg className="bkt bkt-br" style={{ position:"absolute", bottom:-1, right:-1 }}
        width={sz} height={sz} viewBox={`0 0 ${sz} ${sz}`} aria-hidden="true">
        <path d={`M0 ${s} L${s} ${s} L${s} 0`} fill="none" stroke={color} strokeWidth={T}/>
      </svg>
    </>
  );
}

export function GlowCard({
  children, color = "#00D4FF", style, className = "", onClick,
  as: Tag = "div",
  "data-testid": testId,
}: GlowCardProps) {
  return (
    <Tag
      className={`gc ${className}`}
      onClick={onClick}
      data-testid={testId}
      style={{ position:"relative", ...style }}
    >
      <CornerBrackets color={color}/>
      <div
        className="gc-i"
        style={{
          background:  "var(--srf, #0A0B12)",
          border:      "1px solid rgba(0,212,255,0.15)",
          borderRadius:8,
          position:    "relative",
          overflow:    "hidden",
          transition:  "border-color 0.22s, box-shadow 0.22s",
          height:      "100%",
        }}
      >
        <div className="sw" aria-hidden="true"/>
        {children}
      </div>
    </Tag>
  );
}
