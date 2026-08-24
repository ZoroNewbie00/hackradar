import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        void:    "#050508",
        surface: { DEFAULT:"#0A0B12", alt:"#0F1018" },
        border:  "#1C1E2E",
        laser:   { DEFAULT:"#00D4FF", dim:"rgba(0,212,255,0.13)" },
        pulse:   { DEFAULT:"#7B2FBE", dim:"rgba(123,47,190,0.13)" },
        warn:    "#FF6B35",
        success: "#00E676",
        text:    { primary:"#F0F4FF", secondary:"#6B7A99", tertiary:"#3D4466" },
      },
      fontFamily: {
        display: ["Space Grotesk", "sans-serif"],
        body:    ["Inter",          "sans-serif"],
        mono:    ["JetBrains Mono", "monospace"],
      },
      animation: {
        scan:   "scan 6s linear infinite",
        bfly:   "bfly 9s ease-in-out infinite",
        np:     "np 2s ease-in-out infinite alternate",
        fup:    "fup 0.5s ease both",
        gblink: "gblink 2s ease-in-out infinite",
        swp:    "swp 0.65s ease forwards",
      },
      keyframes: {
        scan:   { to: { strokeDashoffset: "-80" } },
        bfly:   {
          "0%":   { strokeDashoffset:"2200", opacity:"0" },
          "8%":   { opacity:"0.5" },
          "88%":  { opacity:"0.25" },
          "100%": { strokeDashoffset:"0", opacity:"0" },
        },
        np:     { "0%,100%":{ opacity:"0.2" }, "50%":{ opacity:"0.7" } },
        fup:    { from:{ opacity:"0", transform:"translateY(18px)" }, to:{ opacity:"1", transform:"translateY(0)" } },
        gblink: {
          "0%,100%":{ boxShadow:"0 0 0 1px rgba(0,230,118,0.3)" },
          "50%":    { boxShadow:"0 0 0 1px rgba(0,230,118,0.6), 0 0 10px rgba(0,230,118,0.2)" },
        },
        swp:    { from:{ left:"-65%" }, to:{ left:"165%" } },
      },
      boxShadow: {
        laser:       "0 0 0 1px #00D4FF, 0 0 20px rgba(0,212,255,0.2)",
        "laser-lg":  "0 0 0 1px #00D4FF, 0 0 32px rgba(0,212,255,0.3), 0 8px 32px rgba(0,0,0,0.5)",
        "card":      "0 0 0 1px rgba(0,212,255,0.15), 0 4px 16px rgba(0,0,0,0.4)",
        "card-hover":"0 0 0 1px rgba(0,212,255,0.4), 0 0 28px rgba(0,212,255,0.12), 0 8px 32px rgba(0,0,0,0.6)",
      },
      backdropBlur: { xs:"2px" },
      borderRadius: { card:"8px" },
    },
  },
  plugins: [],
};

export default config;
