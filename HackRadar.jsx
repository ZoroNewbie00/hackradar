// HackRadar — Every Hackathon. Every City. One Pulse.
// Mumbai & Pune Region | Full-Stack Laser Aesthetic UI

import { useState, useEffect, useMemo, useCallback, useRef, cloneElement, Fragment } from "react";
import {
  Search, MapPin, Calendar, Users, Trophy, Zap, Code2, Palette,
  Brain, BarChart2, Globe, ChevronRight, ExternalLink, X, Bell, Share2,
  ArrowRight, Cpu, Lightbulb, Filter, ChevronDown, LayoutGrid, List,
  Menu, Star, CheckCircle, Clock, Building2, Hash, Activity, Shield
} from "lucide-react";
import * as THREE from "three";

// ═══════════════════════════════════════════════════════════════
// 1 · GLOBAL CSS INJECTION
// ═══════════════════════════════════════════════════════════════
const RAW_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700;800&family=JetBrains+Mono:wght@400;500&display=swap');

:root {
  --void:#050508; --srf:#0A0B12; --srf2:#0F1018; --bdr:#1C1E2E;
  --laser:#00D4FF; --pulse:#7B2FBE; --warn:#FF6B35;
  --ok:#00E676; --amber:#F59E0B;
  --t1:#F0F4FF; --t2:#6B7A99; --t3:#3D4466;
  --fd:'Space Grotesk',sans-serif;
  --fm:'JetBrains Mono',monospace;
}

*,*::before,*::after { box-sizing:border-box; }
html { scroll-behavior:smooth; }
body,#root {
  background:#050508 !important;
  color:#F0F4FF !important;
  font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif !important;
  margin:0; padding:0; min-height:100vh; overflow-x:hidden;
  -webkit-font-smoothing:antialiased;
}

::-webkit-scrollbar { width:3px; height:3px; }
::-webkit-scrollbar-track { background:transparent; }
::-webkit-scrollbar-thumb { background:#1C1E2E; border-radius:2px; }
::-webkit-scrollbar-thumb:hover { background:#00D4FF44; }
*:focus-visible { outline:2px solid #00D4FF; outline-offset:2px; }
::selection { background:rgba(0,212,255,0.18); }

/* ── Corner Brackets ── */
.bkt {
  position:absolute; pointer-events:none; z-index:5;
  transition:transform 0.22s cubic-bezier(0.4,0,0.2,1);
}
.gc:hover .bkt-tl { transform:translate(-5px,-5px); }
.gc:hover .bkt-tr { transform:translate(5px,-5px); }
.gc:hover .bkt-bl { transform:translate(-5px,5px); }
.gc:hover .bkt-br { transform:translate(5px,5px); }

/* ── Card Hover ── */
.gc:hover .gc-i {
  border-color:rgba(0,212,255,0.5) !important;
  box-shadow:0 0 0 1px rgba(0,212,255,0.25),0 0 28px rgba(0,212,255,0.12),0 8px 24px rgba(0,0,0,0.5) !important;
}

/* ── Laser Sweep ── */
.sw {
  position:absolute; top:0; bottom:0; left:-65%; width:55%;
  background:linear-gradient(90deg,transparent,rgba(0,212,255,0.065),transparent);
  pointer-events:none; opacity:0;
}
.gc:hover .sw { animation:swp 0.65s ease forwards; opacity:1; }

/* ── Laser Button ── */
.lb {
  position:relative; overflow:hidden; cursor:pointer;
  border:none; outline:none; transition:box-shadow 0.2s;
  font-family:'Space Grotesk',sans-serif;
}
.lb::after {
  content:''; position:absolute; inset:0;
  background:linear-gradient(90deg,transparent,rgba(0,212,255,0.13),transparent);
  transform:translateX(-120%); transition:transform 0.38s ease;
}
.lb:hover::after { transform:translateX(120%); }
.lb:hover { box-shadow:0 0 0 1px #00D4FF,0 0 20px rgba(0,212,255,0.2),0 4px 16px rgba(0,0,0,0.3); }
.lb:active { transform:scale(0.97); }

/* ── Horizontal Scroll ── */
.hsc { overflow-x:auto; scrollbar-width:none; -webkit-overflow-scrolling:touch; }
.hsc::-webkit-scrollbar { display:none; }

/* ── Keyframes ── */
@keyframes scan { to { stroke-dashoffset:-80; } }
@keyframes bfly {
  0%   { stroke-dashoffset:2200; opacity:0; }
  8%   { opacity:0.5; }
  88%  { opacity:0.25; }
  100% { stroke-dashoffset:0; opacity:0; }
}
@keyframes swp  { from { left:-65%; } to { left:165%; } }
@keyframes fup  { from { opacity:0; transform:translateY(18px); } to { opacity:1; transform:translateY(0); } }
@keyframes np   { 0%,100% { opacity:0.2; } 50% { opacity:0.7; } }
@keyframes gblink {
  0%,100% { box-shadow:0 0 0 1px rgba(0,230,118,0.3); }
  50%     { box-shadow:0 0 0 1px rgba(0,230,118,0.6),0 0 10px rgba(0,230,118,0.2); }
}
@keyframes carouselSlide {
  from { opacity:0; transform:translateX(24px); }
  to   { opacity:1; transform:translateX(0); }
}

.au  { animation:fup 0.5s ease both; }
.d1  { animation-delay:0.1s; } .d2 { animation-delay:0.2s; } .d3 { animation-delay:0.3s; }
.d4  { animation-delay:0.4s; } .d5 { animation-delay:0.5s; } .d6 { animation-delay:0.6s; }
.d7  { animation-delay:0.7s; } .d8 { animation-delay:0.8s; }

/* ── Range Slider ── */
input[type=range] {
  appearance:none; width:100%; height:2px;
  background:#1C1E2E; border-radius:1px; cursor:pointer; outline:none;
}
input[type=range]::-webkit-slider-thumb {
  appearance:none; width:13px; height:13px; border-radius:50%;
  background:#00D4FF; cursor:pointer; box-shadow:0 0 8px rgba(0,212,255,0.4);
}
input[type=range]::-moz-range-thumb {
  width:13px; height:13px; border-radius:50%; border:none;
  background:#00D4FF; cursor:pointer;
}

/* ── Live dot ── */
.ldot {
  display:inline-block; width:6px; height:6px;
  border-radius:50%; background:#00E676;
  animation:gblink 2s ease-in-out infinite;
}

/* ── Sidebar glass ── */
.glass {
  background:rgba(10,11,18,0.82);
  backdrop-filter:blur(14px);
  -webkit-backdrop-filter:blur(14px);
}

/* ═══════════════════════════════════════════════════════════════
   RESPONSIVE — breakpoint tiers used across the site:
   860px = major layout shift (nav collapse, sidebar drawer, 2-col→1-col)
   700px = medium content reflow (how-it-works steps)
   640px = general mobile tightening (padding, single-column grids)
   480px = small-phone final pass
   ═══════════════════════════════════════════════════════════════ */

/* ── Navbar ── */
.hr-navbar { padding:0 28px; }
.hr-nav-links { display:flex; align-items:center; gap:4px; }
.hr-nav-burger {
  display:none; background:transparent; border:1px solid #1C1E2E; border-radius:6px;
  padding:7px; color:#00D4FF; cursor:pointer; align-items:center; justify-content:center;
}
.hr-mobile-menu {
  position:absolute; top:60px; left:0; right:0; z-index:99;
  background:rgba(5,5,8,0.97); backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px);
  border-bottom:1px solid #1C1E2E;
  display:flex; flex-direction:column; padding:6px 20px 18px;
  animation:fup 0.22s ease both;
}
.hr-mobile-link {
  background:transparent; border:none; text-align:left; cursor:pointer;
  padding:13px 4px; font-size:15px; font-weight:600; letter-spacing:0.01em;
  border-bottom:1px solid #1C1E2E11; display:flex; align-items:center; justify-content:space-between;
  font-family:'Space Grotesk',sans-serif;
}
@media (max-width:860px) {
  .hr-navbar { padding:0 16px; }
  .hr-nav-links { display:none; }
  .hr-nav-burger { display:flex; }
}

/* ── Filter sidebar ── */
.hr-sidebar {
  width:266px; flex-shrink:0;
  border-right:1px solid #1C1E2E;
  padding:20px 20px 24px;
  overflow-y:auto; overflow-x:hidden;
}
.hr-sidebar-close {
  background:transparent; border:1px solid #1C1E2E; border-radius:5px;
  width:22px; height:22px; display:flex; align-items:center; justify-content:center;
  color:#6B7A99; cursor:pointer; transition:all 0.15s; flex-shrink:0; padding:0;
}
.hr-sidebar-close:hover { color:#00D4FF; border-color:rgba(0,212,255,0.4); background:rgba(0,212,255,0.08); }
.hr-sidebar-backdrop {
  position:fixed; inset:0; z-index:390;
  background:rgba(5,5,8,0.6); backdrop-filter:blur(2px); -webkit-backdrop-filter:blur(2px);
  animation:hrFadeIn 0.2s ease both;
}
@keyframes hrFadeIn { from { opacity:0; } to { opacity:1; } }
@keyframes hrDrawerIn { from { transform:translateX(-100%); } to { transform:translateX(0); } }
@media (max-width:860px) {
  .hr-sidebar {
    position:fixed; top:60px; left:0; bottom:0; z-index:400;
    width:min(84vw, 300px);
    border-right:1px solid rgba(0,212,255,0.18);
    box-shadow:12px 0 40px rgba(0,0,0,0.5);
    animation:hrDrawerIn 0.26s cubic-bezier(0.16,1,0.3,1) both;
  }
}

/* ── Discovery page ── */
.hr-discover-header {
  padding:20px 28px 16px; border-bottom:1px solid #1C1E2E;
  display:flex; align-items:center; gap:12px; flex-wrap:wrap;
}
.hr-discover-gridwrap { padding:24px 28px; }
.hr-card-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(280px,1fr)); gap:20px; }
@media (max-width:640px) {
  .hr-discover-header { padding:14px 16px 12px; }
  .hr-discover-gridwrap { padding:16px; }
}
@media (max-width:480px) {
  .hr-card-grid { grid-template-columns:1fr; gap:14px; }
}

/* ── Landing hero ── */
.hr-hero {
  min-height:calc(100vh - 60px);
  padding:60px 24px 80px;
}
@supports (height: 100dvh) {
  .hr-hero { min-height:calc(100dvh - 60px); }
}
@media (max-width:640px) {
  .hr-hero { padding:44px 18px 60px; }
}

.hr-section { padding:0 24px 80px; }
@media (max-width:640px) {
  .hr-section { padding:0 16px 56px; }
}

.hr-stats-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:32px 40px; padding:32px 40px; }
@media (max-width:760px) {
  .hr-stats-grid { grid-template-columns:repeat(2,1fr); gap:28px 24px; padding:26px 28px; }
}
@media (max-width:420px) {
  .hr-stats-grid { padding:22px 18px; gap:22px 16px; }
}

.hr-feature-grid { display:grid; grid-template-columns:1fr 360px; }
.hr-feature-main { padding:32px 36px; }
.hr-feature-side { border-left:1px solid #1C1E2E; padding:32px 28px; }
@media (max-width:860px) {
  .hr-feature-grid { grid-template-columns:1fr; }
  .hr-feature-side { border-left:none; border-top:1px solid #1C1E2E; }
}
@media (max-width:640px) {
  .hr-feature-main { padding:24px 20px; }
  .hr-feature-side { padding:24px 20px; }
}

.hr-week-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(260px,1fr)); gap:32px; }
@media (max-width:640px) {
  .hr-week-grid { grid-template-columns:1fr; gap:28px; }
}

.hr-how-grid { display:grid; grid-template-columns:1fr auto 1fr auto 1fr; gap:0; align-items:center; }
@media (max-width:700px) {
  .hr-how-grid { grid-template-columns:1fr; gap:14px; }
  .hr-how-grid .hr-how-arrow { transform:rotate(90deg); margin:4px auto; }
}

/* ── Detail page ── */
.hr-detail-container { padding:32px 24px 80px; }
@media (max-width:640px) {
  .hr-detail-container { padding:20px 16px 56px; }
}
.hr-detail-hero { height:180px; padding:0 32px 28px; }
@media (max-width:640px) {
  .hr-detail-hero { height:auto; min-height:150px; padding:20px 20px 22px; }
}
.hr-detail-grid { display:grid; grid-template-columns:1fr 340px; gap:28px; align-items:start; }
.hr-detail-side { position:sticky; top:80px; display:flex; flex-direction:column; gap:16px; }
@media (max-width:860px) {
  .hr-detail-grid { grid-template-columns:1fr; }
  .hr-detail-side { position:static; order:-1; }
}
.hr-card-pad { padding:24px 28px; }
@media (max-width:640px) {
  .hr-card-pad { padding:18px 18px; }
}
.hr-details-2col { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
@media (max-width:480px) {
  .hr-details-2col { grid-template-columns:1fr; }
}

/* ── 3D page-transition loader ── */
.hr-pt-overlay {
  position:fixed; inset:0; z-index:500;
  display:flex; align-items:center; justify-content:center;
  background:rgba(5,5,8,0.74);
  backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px);
  animation:hrPtFade 0.62s ease both;
}
@keyframes hrPtFade {
  0%   { opacity:0; }
  14%  { opacity:1; }
  78%  { opacity:1; }
  100% { opacity:0; }
}
.hr-pt-label {
  position:absolute; bottom:calc(50% - 108px);
  font-family:var(--fm); font-size:11px; letter-spacing:0.25em; text-transform:uppercase;
  color:#00D4FF; opacity:0.75;
}

/* ── Yarn cat widget ── */
.hr-cat-wrap { position:absolute; top:2px; right:14px; pointer-events:none; z-index:2; }
@media (max-width:640px) {
  .hr-cat-wrap { top:-2px; right:2px; }
}
`;

function Styles() {
  useEffect(() => {
    const el = document.createElement("style");
    el.textContent = RAW_CSS;
    document.head.appendChild(el);
    return () => { try { document.head.removeChild(el); } catch (_) {} };
  }, []);
  return null;
}

// ═══════════════════════════════════════════════════════════════
// 2 · SEED DATA  (dates relative to NOW so countdowns always work)
// ═══════════════════════════════════════════════════════════════
const NOW = new Date();
const dPlus = (days) => new Date(NOW.getTime() + days * 86400000);

const calcStatus = (ro, rc, es, ee) => {
  const t = Date.now();
  if (t < ro.getTime()) return "UPCOMING";
  if (t > ee.getTime()) return "CLOSED";
  if (t >= es.getTime()) return "ONGOING";
  if (t > rc.getTime()) return "CLOSED";
  if ((rc.getTime() - t) / 86400000 <= 3) return "REGISTRATION_CLOSING_SOON";
  return "REGISTRATION_OPEN";
};

const mkH = ({ roo = -14, rco, eso, eeo, ...rest }) => {
  const ro = dPlus(roo), rc = dPlus(rco), es = dPlus(eso), ee = dPlus(eeo ?? eso + 1);
  return { ...rest, registrationOpen: ro, registrationClose: rc, eventStartDate: es, eventEndDate: ee, status: calcStatus(ro, rc, es, ee) };
};

const formatDate = (dt) => dt.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

const HACKS = [
  mkH({ id:"h1", slug:"hackspit-2026", genre:"HACKATHON", subGenre:"Open Innovation",
    title:"HackSPIT 2026", short:"36-hour national hackathon. Build for the future at SPIT Mumbai.",
    full:"HackSPIT is SPIT's flagship annual hackathon — 36 hours of intense building with 500+ participants across AI/ML, Web3, IoT, and Social Impact tracks.\n\nTheme: \"Tech for Bharat\" — solutions that scale for India's next billion users. Facilities include 24/7 hacking space, sleeping pods, high-speed internet, and a mentoring lounge staffed by startup founders from Mumbai's tech ecosystem.",
    org:"SP Jain Institute of Technology", osh:"SPIT", city:"MUMBAI", loc:"OFFLINE",
    venue:"SPIT Campus, Andheri West", addr:"Bhavans Campus, Andheri West, Mumbai 400058",
    tmin:2, tmax:4, solo:false, fee:0, prize:"₹1,00,000",
    pb:{ first:"₹50,000", second:"₹30,000", third:"₹20,000", special:"₹15,000 Best Social Impact" },
    url:"https://unstop.com/hackathons/hackspit-2026", tags:["AI/ML","Web3","IoT","Social Impact"], featured:true, verified:true,
    rounds:[
      { n:1, name:"Idea Submission",           sd:dPlus(10), ed:dPlus(28),  online:true,  sub:"PPT Deck (10 slides)" },
      { n:2, name:"Shortlisting",              sd:dPlus(31), ed:dPlus(31),  online:true,  sub:"Results via email" },
      { n:3, name:"Grand Finale — 36 Hours",   sd:dPlus(42), ed:dPlus(43),  online:false, sub:"Working Prototype + Demo" },
    ], roo:-20, rco:28, eso:42, eeo:43 }),

  mkH({ id:"h2", slug:"vjti-hackfest-2026", genre:"HACKATHON", subGenre:"Deep Tech",
    title:"VJTI HackFest 2026", short:"VJTI's premier 48-hour hackathon. Hardware, software, everything.",
    full:"VJTI HackFest is Veermata Jijabai Technological Institute's annual hackathon — focused on deep tech, hardware+software integration, embedded systems, and robotics. Teams compete across Robotics, IoT, and Systems Programming tracks.",
    org:"Veermata Jijabai Technological Institute", osh:"VJTI", city:"MUMBAI", loc:"OFFLINE",
    venue:"VJTI Main Campus", addr:"H.R. Mahajani Road, Matunga, Mumbai 400019",
    tmin:2, tmax:5, solo:false, fee:0, prize:"₹75,000",
    pb:{ first:"₹35,000", second:"₹25,000", third:"₹15,000" },
    url:"https://devfolio.co/hackathons/vjti-hackfest-2026", tags:["Hardware","Embedded","Robotics","AI/ML"], featured:true, verified:true,
    rounds:[
      { n:1, name:"Abstract Submission",         sd:dPlus(20), ed:dPlus(44), online:true,  sub:"Technical Abstract + Team Profile" },
      { n:2, name:"Grand Finale — 48 Hours",     sd:dPlus(59), ed:dPlus(61), online:false, sub:"Working Prototype + Presentation" },
    ], roo:-10, rco:44, eso:59, eeo:61 }),

  mkH({ id:"h3", slug:"djsce-ideathon-2026", genre:"IDEATHON", subGenre:"EdTech / HealthTech",
    title:"DJ IdeaThon 2026", short:"Pitch your idea. Win without writing a single line of code.",
    full:"DJ IdeaThon at Dwarkadas J. Sanghvi College of Engineering. No code required — pitch a compelling problem statement to a panel of VCs and industry experts from Mumbai's startup ecosystem.",
    org:"DJ Sanghvi College of Engineering", osh:"DJSCE", city:"MUMBAI", loc:"HYBRID",
    venue:"DJSCE Seminar Hall", addr:"Vile Parle West, Mumbai 400056",
    tmin:2, tmax:4, solo:true, fee:0, prize:"₹50,000",
    pb:{ first:"₹25,000", second:"₹15,000", third:"₹10,000" },
    url:"https://unstop.com/ideathons/dj-ideathon-2026", tags:["EdTech","HealthTech","Sustainability","FinTech"], featured:false, verified:true,
    rounds:[
      { n:1, name:"Idea Deck Submission",  sd:dPlus(-5), ed:dPlus(2),  online:true,  sub:"PDF Deck (10 slides)" },
      { n:2, name:"Virtual Presentation",  sd:dPlus(11), ed:dPlus(11), online:true,  sub:"5-min pitch + Q&A" },
      { n:3, name:"Grand Finale",          sd:dPlus(18), ed:dPlus(18), online:false, sub:"10-min pitch to jury" },
    ], roo:-30, rco:2, eso:18, eeo:18 }),

  mkH({ id:"h4", slug:"kj-datadriven-2026", genre:"DATATHON", subGenre:"ML / Analytics",
    title:"K.J. DataDriven 2026", short:"Real datasets. Real impact. Predict, classify, win.",
    full:"KJ DataDriven is a 2-day datathon where teams tackle curated datasets from Indian fintech and agritech domains. Build end-to-end ML pipelines, deliver insights, and present actionable models.",
    org:"KJ Somaiya Institute of Engineering", osh:"KJSIEIT", city:"MUMBAI", loc:"OFFLINE",
    venue:"KJ Somaiya Campus", addr:"Vidyavihar East, Mumbai 400077",
    tmin:2, tmax:3, solo:true, fee:200, prize:"₹60,000",
    pb:{ first:"₹30,000", second:"₹20,000", third:"₹10,000" },
    url:"https://hackerearth.com/challenges/hackathon/kj-datadriven-2026", tags:["Machine Learning","Python","FinTech","Data Viz"], featured:false, verified:true,
    rounds:[
      { n:1, name:"Dataset Exploration Phase",  sd:dPlus(33), ed:dPlus(33), online:false, sub:"Jupyter Notebook" },
      { n:2, name:"Model Presentation",         sd:dPlus(34), ed:dPlus(34), online:false, sub:"Live Demo + Q&A" },
    ], roo:-7, rco:18, eso:33, eeo:34 }),

  mkH({ id:"h5", slug:"coep-techtatva-2026", genre:"HACKATHON", subGenre:"Smart City",
    title:"COEP TechTatva 2026", short:"Pune's biggest hackathon. 72 hours, 300+ teams, ₹2L prizes.",
    full:"TechTatva is COEP Technological University's national hackathon — 72 hours across Smart Cities, Sustainable Energy, Healthcare, Education, Agriculture, and Defence tracks. Expert mentors and campus residency included.",
    org:"COEP Technological University", osh:"COEP", city:"PUNE", loc:"OFFLINE",
    venue:"COEP Main Campus", addr:"Wellesley Road, Shivajinagar, Pune 411005",
    tmin:3, tmax:5, solo:false, fee:0, prize:"₹2,00,000",
    pb:{ first:"₹1,00,000", second:"₹60,000", third:"₹40,000" },
    url:"https://devfolio.co/hackathons/coep-techtatva-2026", tags:["Smart Cities","Sustainability","HealthTech","Defence"], featured:true, verified:true,
    rounds:[
      { n:1, name:"Abstract Submission",         sd:dPlus(15), ed:dPlus(38), online:true,  sub:"2-page abstract" },
      { n:2, name:"Virtual Mentoring Round",     sd:dPlus(45), ed:dPlus(48), online:true,  sub:"Progress Report" },
      { n:3, name:"Grand Finale — 72 Hours",     sd:dPlus(51), ed:dPlus(54), online:false, sub:"Working Product + Pitch" },
    ], roo:-7, rco:38, eso:51, eeo:54 }),

  mkH({ id:"h6", slug:"mitwpu-innovision-2026", genre:"IDEATHON", subGenre:"Social Impact / SDG",
    title:"MIT WPU InnoVision 2026", short:"Turn social challenges into scalable solutions.",
    full:"InnoVision at MIT World Peace University focuses on UN SDGs. Teams pitch innovative solutions to civic, social, and environmental challenges. Top 3 teams receive 3-month incubation support.",
    org:"MIT World Peace University", osh:"MIT WPU", city:"PUNE", loc:"OFFLINE",
    venue:"MIT WPU Campus", addr:"Paud Road, Kothrud, Pune 411038",
    tmin:2, tmax:4, solo:true, fee:0, prize:"₹30,000",
    pb:{ first:"₹15,000", second:"₹10,000", third:"₹5,000" },
    url:"https://unstop.com/ideathons/mit-wpu-innovision-2026", tags:["SDG","Social Impact","Sustainability","Urban"], featured:false, verified:true,
    rounds:[
      { n:1, name:"Concept Note",  sd:dPlus(-3), ed:dPlus(1),  online:true,  sub:"1-page concept note" },
      { n:2, name:"Pitch Day",     sd:dPlus(13), ed:dPlus(13), online:false, sub:"7-min pitch + poster" },
    ], roo:-21, rco:1, eso:13, eeo:13 }),

  mkH({ id:"h7", slug:"symbiosis-bizcase-2026", genre:"CASE_STUDY", subGenre:"Finance / Consulting",
    title:"Symbiosis BizCase 2026", short:"Real cases from top Indian corporates. Strategy, numbers, poise.",
    full:"Symbiosis BizCase is SIU's premier case competition. Teams get 48 hours to analyze real business challenges from sponsor companies (past sponsors: Deloitte, McKinsey, HDFC, Tata Motors) and build a 20-slide deck.",
    org:"Symbiosis International University", osh:"SIU", city:"PUNE", loc:"OFFLINE",
    venue:"Symbiosis Law Campus", addr:"Senapati Bapat Road, Pune 411004",
    tmin:2, tmax:4, solo:false, fee:500, prize:"₹40,000",
    pb:{ first:"₹20,000", second:"₹12,000", third:"₹8,000" },
    url:"https://unstop.com/case-competitions/symbiosis-bizcase-2026", tags:["Strategy","Finance","Marketing","Consulting"], featured:false, verified:true,
    rounds:[
      { n:1, name:"Case Submission",      sd:dPlus(62), ed:dPlus(64), online:true,  sub:"PPT + Executive Summary" },
      { n:2, name:"Final Presentation",   sd:dPlus(65), ed:dPlus(65), online:false, sub:"Boardroom Presentation + Q&A" },
    ], roo:8, rco:49, eso:65, eeo:65 }),

  mkH({ id:"h8", slug:"nmims-designx-2026", genre:"DESIGN_SPRINT", subGenre:"UI/UX / Product",
    title:"NMIMS DesignX 2026", short:"UI/UX marathon. Solve user problems with design, not code.",
    full:"DesignX is NMIMS's annual design sprint challenge. Teams tackle UX problems assigned by sponsor companies. No coding required — focus on user research, wireframing, and high-fidelity Figma prototyping.",
    org:"NMIMS Mumbai", osh:"NMIMS", city:"MUMBAI", loc:"HYBRID",
    venue:"NMIMS Vile Parle Campus", addr:"Vile Parle West, Mumbai 400056",
    tmin:2, tmax:3, solo:true, fee:0, prize:"₹25,000",
    pb:{ first:"₹12,000", second:"₹8,000", third:"₹5,000" },
    url:"https://unstop.com/design-competitions/nmims-designx-2026", tags:["UI/UX","Figma","User Research","Product Design"], featured:false, verified:true,
    rounds:[
      { n:1, name:"Brief Drop + Sprint",  sd:dPlus(34), ed:dPlus(35), online:true,  sub:"Figma Prototype Link" },
      { n:2, name:"Design Critique",      sd:dPlus(36), ed:dPlus(36), online:false, sub:"Live walkthrough (10 min)" },
    ], roo:-2, rco:23, eso:36, eeo:36 }),

  mkH({ id:"h9", slug:"sies-buildblitz-2026", genre:"BUILD_SPRINT", subGenre:"Web / App",
    title:"SIES BuildBlitz 2026", short:"Build it in 8 hours. Ship, demo, repeat. No excuses.",
    full:"BuildBlitz by SIES Graduate School of Technology — 8 hours to conceptualize, build, and demo a working product. Problem statements released at 9 AM; demos at 5 PM. Beginner-friendly, all stacks welcome.",
    org:"SIES Graduate School of Technology", osh:"SIES GST", city:"NAVI_MUMBAI", loc:"OFFLINE",
    venue:"SIES GST Campus", addr:"Plot 1-E, Sector V, Nerul, Navi Mumbai 400706",
    tmin:2, tmax:4, solo:false, fee:0, prize:"₹15,000",
    pb:{ first:"₹8,000", second:"₹4,000", third:"₹3,000" },
    url:"https://devfolio.co/hackathons/sies-buildblitz-2026", tags:["Web Dev","App Dev","Beginner Friendly","8-Hour Sprint"], featured:false, verified:true,
    rounds:[
      { n:1, name:"Build Sprint — 8 Hours",  sd:dPlus(20), ed:dPlus(20), online:false, sub:"Live Demo + 3-min pitch" },
    ], roo:-6, rco:13, eso:20, eeo:20 }),

  mkH({ id:"h10", slug:"tsec-codestorm-2026", genre:"CODING_CONTEST", subGenre:"DSA / Competitive",
    title:"TSEC CodeStorm 2026", short:"DSA meets system design. Individual and team tracks.",
    full:"CodeStorm by Thadomal Shahani Engineering College features individual DSA rounds (LeetCode-style) and team system design challenges. Problem sets crafted by TSEC alumni at top tech companies.",
    org:"Thadomal Shahani Engineering College", osh:"TSEC", city:"MUMBAI", loc:"OFFLINE",
    venue:"TSEC Campus", addr:"Bandra West, Mumbai 400050",
    tmin:1, tmax:3, solo:true, fee:0, prize:"₹30,000",
    pb:{ first:"₹15,000", second:"₹10,000", third:"₹5,000" },
    url:"https://hackerearth.com/challenges/hackathon/tsec-codestorm-2026", tags:["DSA","Competitive Programming","System Design"], featured:false, verified:true,
    rounds:[
      { n:1, name:"Online Qualifier",     sd:dPlus(3),  ed:dPlus(3),  online:true,  sub:"HackerEarth Submission" },
      { n:2, name:"On-Campus Finals",     sd:dPlus(16), ed:dPlus(16), online:false, sub:"Live Coding + System Design" },
    ], roo:-12, rco:3, eso:16, eeo:16 }),

  mkH({ id:"h11", slug:"vit-pune-openinnovate-2026", genre:"OPEN_INNOVATION", subGenre:"Cross-Domain",
    title:"VIT Pune OpenInnovate 2026", short:"No boundaries. Any domain, any stack, any idea.",
    full:"OpenInnovate at VIT Pune is open-domain — teams tackle any problem from gaming to govtech. The only rule: build something real. Judges include startup founders and VCs from Pune's tech ecosystem.",
    org:"Vishwakarma Institute of Technology", osh:"VIT Pune", city:"PUNE", loc:"OFFLINE",
    venue:"VIT Campus, Bibwewadi", addr:"Upper Indiranagar, Bibwewadi, Pune 411037",
    tmin:2, tmax:4, solo:false, fee:100, prize:"₹50,000",
    pb:{ first:"₹25,000", second:"₹15,000", third:"₹10,000" },
    url:"https://devfolio.co/hackathons/vit-pune-openinnovate-2026", tags:["Open Domain","Startup","GovTech","AgriTech"], featured:false, verified:true,
    rounds:[
      { n:1, name:"Idea Validation",          sd:dPlus(44), ed:dPlus(54), online:true,  sub:"1-pager problem statement" },
      { n:2, name:"Open Hackathon — 24 Hrs",  sd:dPlus(71), ed:dPlus(72), online:false, sub:"Live product demo" },
    ], roo:9, rco:54, eso:71, eeo:72 }),

  mkH({ id:"h12", slug:"sit-datashark-2026", genre:"DATATHON", subGenre:"Healthcare / Logistics",
    title:"SIT DataShark 2026", short:"Crunch numbers. Surface insights. Win. 24-hour data sprint.",
    full:"DataShark at SIT Pune challenges teams on surprise datasets from Indian healthcare and logistics sectors. Teams must visualize insights, deploy a model, and present business recommendations in 24 hours.",
    org:"Symbiosis Institute of Technology", osh:"SIT Pune", city:"PUNE", loc:"OFFLINE",
    venue:"SIT Campus, Lavale", addr:"Lavale Hill Top, Mulshi, Pune 412115",
    tmin:2, tmax:3, solo:false, fee:0, prize:"₹20,000",
    pb:{ first:"₹10,000", second:"₹6,000", third:"₹4,000" },
    url:"https://unstop.com/datathons/sit-datashark-2026", tags:["Data Science","Python","Visualization","Healthcare"], featured:false, verified:true,
    rounds:[
      { n:1, name:"Data Sprint — 24 Hours",  sd:dPlus(13), ed:dPlus(14), online:false, sub:"Jupyter Notebook + Slides" },
    ], roo:-14, rco:2, eso:13, eeo:14 }),

  mkH({ id:"h13", slug:"kjsieit-hackfest-2026", genre:"HACKATHON", subGenre:"GovTech / Civic",
    title:"KJSIEIT HackFest 2026", short:"48-hour national hackathon. Re-imagine governance through tech.",
    full:"HackFest by KJ Somaiya SIEIT — 48-hour national hackathon. Theme: \"Re-imagining Governance Through Technology.\" Categories: smart cities, digital judiciary, financial inclusion, and public health infrastructure.",
    org:"KJ Somaiya Institute of Engg. & IT", osh:"KJSIEIT", city:"MUMBAI", loc:"OFFLINE",
    venue:"KJSIEIT Campus", addr:"Eastern Highway, Sion, Mumbai 400022",
    tmin:2, tmax:4, solo:false, fee:0, prize:"₹80,000",
    pb:{ first:"₹40,000", second:"₹25,000", third:"₹15,000" },
    url:"https://devfolio.co/hackathons/kjsieit-hackfest-2026", tags:["GovTech","Civic","Smart City","Blockchain"], featured:false, verified:true,
    rounds:[
      { n:1, name:"Idea Submission",       sd:dPlus(50), ed:dPlus(70), online:true,  sub:"Idea Deck (5 slides)" },
      { n:2, name:"Team Confirmation",     sd:dPlus(77), ed:dPlus(77), online:true,  sub:"Shortlist Announced" },
      { n:3, name:"Grand Finale",          sd:dPlus(84), ed:dPlus(86), online:false, sub:"MVP + Demo + Pitch" },
    ], roo:23, rco:70, eso:84, eeo:86 }),

  mkH({ id:"h14", slug:"nmims-navi-ideaverse-2026", genre:"IDEATHON", subGenre:"Social Enterprise",
    title:"NMIMS Ideaverse 2026", short:"Navi Mumbai's biggest ideathon. From campus to the boardroom.",
    full:"NMIMS Navi Mumbai's Ideaverse focuses on sustainable business models and social entrepreneurship. Teams pitch scalable ideas with clear revenue models. Top 3 teams get invited to a 3-month incubation programme.",
    org:"NMIMS Navi Mumbai", osh:"NMIMS NaviM", city:"NAVI_MUMBAI", loc:"OFFLINE",
    venue:"NMIMS Navi Mumbai Campus", addr:"Nerul, Navi Mumbai 400706",
    tmin:2, tmax:4, solo:false, fee:0, prize:"₹35,000",
    pb:{ first:"₹18,000", second:"₹10,000", third:"₹7,000" },
    url:"https://unstop.com/ideathons/nmims-ideaverse-2026", tags:["Social Enterprise","Business Model","Incubation"], featured:false, verified:true,
    rounds:[
      { n:1, name:"Concept Note",      sd:dPlus(20), ed:dPlus(33), online:true,  sub:"Business Canvas + 2-min video" },
      { n:2, name:"Semi-Finals",       sd:dPlus(40), ed:dPlus(40), online:true,  sub:"10-min virtual presentation" },
      { n:3, name:"Grand Pitch Day",   sd:dPlus(47), ed:dPlus(47), online:false, sub:"15-min pitch to investors" },
    ], roo:0, rco:33, eso:47, eeo:47 }),

  mkH({ id:"h15", slug:"devfolio-buildathonx-2026", genre:"HACKATHON", subGenre:"Community / Web3",
    title:"Devfolio BuildathonX Mumbai 2026", short:"Community hackathon by Devfolio. Powered by builders, for builders.",
    full:"BuildathonX Mumbai is Devfolio's city-level hackathon series — 36 hours of community-driven building. Beginner-friendly with dedicated mentor tracks. All stacks welcome. Devfolio credits and SaaS tool sponsorships for all participants.",
    org:"Devfolio × Mumbai Dev Community", osh:"Devfolio", city:"MUMBAI", loc:"OFFLINE",
    venue:"Awfis Space, Andheri", addr:"Infiniti Mall, Andheri West, Mumbai 400053",
    tmin:1, tmax:4, solo:true, fee:0, prize:"₹1,50,000",
    pb:{ first:"₹75,000", second:"₹45,000", third:"₹30,000" },
    url:"https://devfolio.co/hackathons/buildathonx-mumbai-2026", tags:["Open Source","Web3","DeFi","Beginner Friendly"], featured:true, verified:true,
    rounds:[
      { n:1, name:"Open Hackathon — 36 Hours",  sd:dPlus(42), ed:dPlus(43), online:false, sub:"Devfolio Project Submission" },
    ], roo:-7, rco:26, eso:42, eeo:43 }),

  mkH({ id:"h16", slug:"iitb-datachallenge-2026", genre:"DATATHON", subGenre:"Advanced ML / DL",
    title:"IIT Bombay Techfest DataChallenge 2026", short:"Asia's largest techfest. ₹3L prizes. Bring your best model.",
    full:"The IIT Bombay Techfest DataChallenge is held at Techfest — Asia's largest science & technology festival. Real-world datasets from fintech, logistics, and healthcare. Kaggle-style leaderboard + on-campus finals at IIT Powai.",
    org:"IIT Bombay Techfest", osh:"IIT Bombay", city:"MUMBAI", loc:"HYBRID",
    venue:"IIT Bombay Main Campus", addr:"Powai, Mumbai 400076",
    tmin:1, tmax:4, solo:true, fee:300, prize:"₹3,00,000",
    pb:{ first:"₹1,50,000", second:"₹1,00,000", third:"₹50,000" },
    url:"https://techfest.org/competitions/datachallenge-2026", tags:["Deep Learning","NLP","Computer Vision","Kaggle-Style"], featured:false, verified:true,
    rounds:[
      { n:1, name:"Online Qualifier (Leaderboard)",  sd:dPlus(80),  ed:dPlus(130), online:true,  sub:"Kaggle-Style Submission" },
      { n:2, name:"On-Campus Finals",               sd:dPlus(156), ed:dPlus(158), online:false, sub:"Presentation + Code Review" },
    ], roo:70, rco:130, eso:156, eeo:158 }),

  mkH({ id:"h17", slug:"coep-coderush-2026", genre:"CODING_CONTEST", subGenre:"Competitive Programming",
    title:"COEP CodeRush 2026", short:"Individual coding excellence. COEP's speed-coding championship.",
    full:"CodeRush is COEP's annual competitive programming championship. Problem sets by COEP alumni at Google, Microsoft, and Flipkart. Individual and partner tracks. Rated contest on HackerRank.",
    org:"COEP Technological University", osh:"COEP", city:"PUNE", loc:"OFFLINE",
    venue:"COEP CS Lab", addr:"Wellesley Road, Shivajinagar, Pune 411005",
    tmin:1, tmax:2, solo:true, fee:0, prize:"₹40,000",
    pb:{ first:"₹20,000", second:"₹12,000", third:"₹8,000" },
    url:"https://hackerrank.com/coep-coderush-2026", tags:["DSA","C++","Python","Graph Theory"], featured:false, verified:true,
    rounds:[
      { n:1, name:"Online Qualifier",   sd:dPlus(16), ed:dPlus(16), online:true,  sub:"HackerRank Submission" },
      { n:2, name:"On-Campus Finals",   sd:dPlus(23), ed:dPlus(23), online:false, sub:"3-hour contest + whiteboard" },
    ], roo:-2, rco:16, eso:23, eeo:23 }),

  mkH({ id:"h18", slug:"manipal-hackblitz-2026", genre:"BUILD_SPRINT", subGenre:"Beginner Friendly",
    title:"Manipal Mumbai HackBlitz 2026", short:"8-hour micro hackathon. Speed, execution, innovation.",
    full:"HackBlitz by Manipal University Mumbai is an intense 8-hour build competition for beginners and sophomore developers. All domains — Mobile App, Web App, and Bot/Automation. Certificates for all participants.",
    org:"Manipal University Mumbai", osh:"Manipal Mum", city:"MUMBAI", loc:"OFFLINE",
    venue:"Manipal Mumbai Campus", addr:"Chembur, Mumbai 400071",
    tmin:2, tmax:3, solo:false, fee:0, prize:"₹20,000",
    pb:{ first:"₹10,000", second:"₹6,000", third:"₹4,000" },
    url:"https://devfolio.co/hackathons/manipal-mumbai-hackblitz-2026", tags:["Beginner Friendly","Mobile","Web","Automation"], featured:false, verified:false,
    rounds:[
      { n:1, name:"Build Sprint — 8 Hours",  sd:dPlus(6), ed:dPlus(6), online:false, sub:"Live Demo + 3-min pitch" },
    ], roo:-12, rco:1, eso:6, eeo:6 }),

  mkH({ id:"h19", slug:"pict-bizcase-2026", genre:"CASE_STUDY", subGenre:"Business Strategy",
    title:"PICT BizCase 2026", short:"Pune's top case challenge. Real problems from real corporates.",
    full:"PICT BizCase is hosted by Pune Institute of Computer Technology. Past editions had cases from Zomato, Ather Energy, and SBI Cards. Strategic thinking + data + presentation skill = win.",
    org:"Pune Institute of Computer Technology", osh:"PICT", city:"PUNE", loc:"OFFLINE",
    venue:"PICT Auditorium", addr:"Dhankawadi, Pune 411043",
    tmin:2, tmax:4, solo:false, fee:250, prize:"₹25,000",
    pb:{ first:"₹12,000", second:"₹8,000", third:"₹5,000" },
    url:"https://unstop.com/case-competitions/pict-bizcase-2026", tags:["Business Strategy","Marketing","Growth"], featured:false, verified:true,
    rounds:[
      { n:1, name:"Case Analysis",        sd:dPlus(73), ed:dPlus(74), online:true,  sub:"15-slide deck" },
      { n:2, name:"Final Presentation",   sd:dPlus(75), ed:dPlus(75), online:false, sub:"Boardroom presentation" },
    ], roo:18, rco:59, eso:75, eeo:75 }),

  mkH({ id:"h20", slug:"somaiya-design-challenge-2026", genre:"DESIGN_SPRINT", subGenre:"Product Design / UX",
    title:"Somaiya Design Challenge 2026", short:"36 hours to define, design, and prototype.",
    full:"The Somaiya Design Challenge is KJ Somaiya College's annual UI/UX competition. Teams conduct user interviews, build journey maps, and create high-fidelity Figma prototypes for a brief from a sponsor company.",
    org:"KJ Somaiya College of Engineering", osh:"KJ Somaiya", city:"MUMBAI", loc:"OFFLINE",
    venue:"KJ Somaiya Campus", addr:"Vidyavihar East, Mumbai 400077",
    tmin:2, tmax:3, solo:false, fee:0, prize:"₹30,000",
    pb:{ first:"₹15,000", second:"₹10,000", third:"₹5,000" },
    url:"https://unstop.com/design-competitions/somaiya-design-challenge-2026", tags:["Figma","UX Research","User Interviews","Prototype"], featured:false, verified:true,
    rounds:[
      { n:1, name:"Brief Drop + 36h Sprint",  sd:dPlus(44), ed:dPlus(45), online:false, sub:"Figma Prototype + Research Deck" },
    ], roo:3, rco:30, eso:44, eeo:45 }),

  mkH({ id:"h21", slug:"picoctf-2026", genre:"CTF", subGenre:"Jeopardy — Beginner Track",
    title:"picoCTF 2026", short:"CMU's free beginner CTF. Two weeks, online, no experience required.",
    full:"picoCTF is Carnegie Mellon University's annual computer security education competition, built for beginners and students of all levels. Challenges span binary exploitation, cryptography, web security, reverse engineering, and forensics — with a built-in learning path so newcomers with zero security background can start solving problems on day one.\n\nFully online, fully free, no team size cap. Runs for approximately two weeks. High school and college students are the primary audience, but it's open to anyone.",
    org:"Carnegie Mellon University", osh:"picoCTF", city:"OTHER", loc:"ONLINE",
    venue:"Online", addr:"Fully remote — no physical venue",
    tmin:1, tmax:5, solo:true, fee:0, prize:"Certificates + CMU Recognition",
    pb:{}, url:"https://picoctf.org/", tags:["Cybersecurity","Beginner Friendly","Online","Binary Exploitation","Cryptography","Forensics"],
    featured:true, verified:true,
    rounds:[
      { n:1, name:"Open Competition — 2 Weeks", sd:dPlus(35), ed:dPlus(49), online:true, sub:"Solve challenges on the picoCTF platform" },
    ], roo:-5, rco:35, eso:35, eeo:49 }),

  mkH({ id:"h22", slug:"nullcon-hackim-2026", genre:"CTF", subGenre:"Jeopardy",
    title:"Nullcon HackIM 2026", short:"India's top-rated CTF on CTFtime. 48-hour jeopardy-style online competition.",
    full:"HackIM by Nullcon is one of the highest-weighted CTFs on CTFtime originating from India — a 48-hour jeopardy-style competition covering web exploitation, reverse engineering, pwn, crypto, and OSINT categories.\n\nOpen to all skill levels but leaderboard-competitive at the top end. Winning teams get invited to present at the Nullcon security conference. Fully online, team size uncapped.",
    org:"Nullcon Security Conference", osh:"Nullcon", city:"OTHER", loc:"ONLINE",
    venue:"Online", addr:"Fully remote — no physical venue",
    tmin:1, tmax:6, solo:true, fee:0, prize:"$3,000 + Nullcon Conference Invite",
    pb:{ first:"$1,500", second:"$1,000", third:"$500" },
    url:"https://ctftime.org/event/nullcon-hackim-2026", tags:["Cybersecurity","Advanced","Online","Web Exploitation","Reverse Engineering","OSINT","Elite / High Difficulty"],
    featured:false, verified:true,
    rounds:[
      { n:1, name:"Jeopardy CTF — 48 Hours", sd:dPlus(60), ed:dPlus(62), online:true, sub:"Flag submission on CTFd platform" },
    ], roo:-10, rco:60, eso:60, eeo:62 }),

  mkH({ id:"h23", slug:"iim-delhi-consult-case-2026", genre:"CASE_STUDY", subGenre:"Strategy / Consulting",
    title:"IIM Delhi ConsultCase 2026", short:"Delhi's premier consulting case competition. Real briefs, real judges.",
    full:"ConsultCase by IIM Delhi's Consulting Club brings real strategy problems from BCG, Bain, and McKinsey India offices. Teams get 48 hours to build a boardroom-ready deck and defend it to a panel of actual consultants.\n\nOpen to students across Delhi NCR — DTU, NSIT, IIT Delhi, and other regional colleges regularly compete. Winning teams get fast-tracked interview slots at partner consulting firms.",
    org:"Indian Institute of Management Delhi", osh:"IIM Delhi", city:"DELHI", loc:"OFFLINE",
    venue:"IIM Delhi Campus", addr:"Vasant Kunj, New Delhi 110070",
    tmin:2, tmax:4, solo:false, fee:400, prize:"₹1,00,000",
    pb:{ first:"₹50,000", second:"₹30,000", third:"₹20,000" },
    url:"https://unstop.com/case-competitions/iim-delhi-consultcase-2026",
    tags:["Strategy","Consulting","Finance","Delhi NCR"], featured:true, verified:true,
    rounds:[
      { n:1, name:"Case Submission (48 Hours)", sd:dPlus(40), ed:dPlus(42), online:true,  sub:"Deck + Executive Summary" },
      { n:2, name:"Final Presentation",         sd:dPlus(48), ed:dPlus(48), online:false, sub:"Boardroom Pitch + Q&A" },
    ], roo:5, rco:35, eso:48, eeo:48 }),

  mkH({ id:"h24", slug:"dtu-bizquest-2026", genre:"CASE_STUDY", subGenre:"Marketing / Growth",
    title:"DTU BizQuest 2026", short:"Delhi Technological University's flagship case challenge. Growth, GTM, and market entry cases.",
    full:"BizQuest by DTU's E-Cell tackles real go-to-market and growth strategy problems, often sourced directly from Delhi-based D2C and SaaS startups. Cases released 24 hours before the final round — teams work fast under pressure.",
    org:"Delhi Technological University", osh:"DTU", city:"DELHI", loc:"OFFLINE",
    venue:"DTU Main Auditorium", addr:"Bawana Road, Rohini, Delhi 110042",
    tmin:2, tmax:4, solo:false, fee:150, prize:"₹40,000",
    pb:{ first:"₹20,000", second:"₹12,000", third:"₹8,000" },
    url:"https://unstop.com/case-competitions/dtu-bizquest-2026",
    tags:["Marketing","Growth Strategy","GTM","Delhi NCR"], featured:false, verified:true,
    rounds:[
      { n:1, name:"Case Release + 24h Sprint", sd:dPlus(52), ed:dPlus(53), online:true,  sub:"12-slide Deck" },
      { n:2, name:"Final Pitch",               sd:dPlus(54), ed:dPlus(54), online:false, sub:"Boardroom Presentation" },
    ], roo:15, rco:46, eso:54, eeo:54 }),

  mkH({ id:"h25", slug:"smart-india-hackathon-2026", genre:"HACKATHON", subGenre:"National / Government",
    title:"Smart India Hackathon 2026", short:"India's largest national hackathon. Government + industry problem statements, 45+ nodal centres.",
    full:"Smart India Hackathon (SIH) is the Government of India's flagship nationwide hackathon, run by the Ministry of Education's Innovation Cell (MIC) and AICTE. Hundreds of problem statements from central ministries, state governments, and PSUs — teams compete at nodal centres across the country before national finals.\n\nOpen to every college in India. Mumbai, Pune, and Delhi teams typically compete at regional nodal centres before advancing. This is the single highest-prestige student hackathon in the country — SIH alumni teams have gone on to build real government-adopted products.",
    org:"Ministry of Education, Govt. of India (AICTE + MIC)", osh:"SIH", city:"NATIONAL", loc:"HYBRID",
    venue:"45+ Nodal Centres Nationwide", addr:"Regional nodal centres across India — check portal for your zone",
    tmin:6, tmax:6, solo:false, fee:0, prize:"₹1,00,000 per winning team",
    pb:{ first:"₹1,00,000 per team", special:"Govt. adoption pathway for top solutions" },
    url:"https://www.sih.gov.in/",
    tags:["National","Government","AICTE","Smart India Hackathon","GovTech","All India"],
    featured:true, verified:true,
    rounds:[
      { n:1, name:"Internal College Hackathon", sd:dPlus(18), ed:dPlus(19), online:false, sub:"College-level shortlisting round" },
      { n:2, name:"Software Edition Submission", sd:dPlus(30), ed:dPlus(45), online:true,  sub:"Idea + Prototype Submission on SIH Portal" },
      { n:3, name:"Grand Finale — 36 Hours",     sd:dPlus(70), ed:dPlus(71), online:false, sub:"National Nodal Centre — Live Build" },
    ], roo:0, rco:45, eso:70, eeo:71 }),

  mkH({ id:"h26", slug:"google-devfest-india-2026", genre:"OPEN_INNOVATION", subGenre:"Tech Conference / Community",
    title:"Google DevFest India 2026", short:"Google's biggest India developer event. Talks, workshops, and a build challenge track.",
    full:"DevFest is Google Developer Groups' flagship annual conference, run simultaneously across major Indian cities including Mumbai, Pune, and Delhi NCR chapters. Beyond talks on Android, Cloud, AI, and Web, most DevFest chapters run an associated build challenge or hackathon track judged by Google Developer Experts (GDEs).\n\nThis listing tracks announcement timing and hackathon-track registration — the core conference itself is usually free, with build challenges requiring separate signup.",
    org:"Google Developer Groups (GDG)", osh:"GDG DevFest", city:"NATIONAL", loc:"HYBRID",
    venue:"Multi-city — GDG Mumbai, Pune & Delhi Chapters", addr:"Check your city's GDG chapter for exact venue",
    tmin:1, tmax:4, solo:true, fee:0, prize:"Google Swag + Cloud Credits",
    pb:{ special:"$500 Google Cloud credits for top build-challenge teams" },
    url:"https://devfest.withgoogle.com/",
    tags:["Tech Conference","Google","Cloud","AI","Android","Community","National"],
    featured:true, verified:true,
    rounds:[
      { n:1, name:"Registrations Open",        sd:dPlus(25), ed:dPlus(55), online:true,  sub:"Free conference + optional build-track signup" },
      { n:2, name:"DevFest Conference Day",     sd:dPlus(60), ed:dPlus(60), online:false, sub:"Talks, workshops, build challenge demos" },
    ], roo:20, rco:55, eso:60, eeo:60 }),

  mkH({ id:"h27", slug:"microsoft-imagine-cup-india-2026", genre:"HACKATHON", subGenre:"National / Corporate",
    title:"Microsoft Imagine Cup India 2026", short:"Microsoft's global student tech competition — India regional finals. AI-first problem statements.",
    full:"Imagine Cup is Microsoft's flagship global student competition — India's regional round feeds into the World Championship. 2026's theme centres on AI-first solutions built on Azure. Teams from any Indian college can enter online; top India teams get flown to represent the country at Microsoft's global finals.\n\nHeavy Azure credits, direct mentorship from Microsoft engineers, and a fast-tracked path to Microsoft for Startups for winning teams.",
    org:"Microsoft India", osh:"Microsoft", city:"NATIONAL", loc:"ONLINE",
    venue:"Online — India Regional Round", addr:"Fully remote submission, in-person India finals venue TBA",
    tmin:1, tmax:4, solo:true, fee:0, prize:"$100,000 (Global Finals) + Azure Credits",
    pb:{ special:"India Regional Winner advances to World Championship in Seattle" },
    url:"https://imaginecup.microsoft.com/en-us/Compete",
    tags:["National","Microsoft","Azure","AI","Corporate","Global Finals Pathway"],
    featured:true, verified:true,
    rounds:[
      { n:1, name:"Online Submission Round",    sd:dPlus(28), ed:dPlus(58), online:true,  sub:"Pitch Deck + Working Prototype" },
      { n:2, name:"India Regional Finals",      sd:dPlus(72), ed:dPlus(72), online:false, sub:"Live Demo to Microsoft Judges" },
    ], roo:12, rco:58, eso:72, eeo:72 }),
];

// ═══════════════════════════════════════════════════════════════
// 3 · DESIGN TOKENS
// ═══════════════════════════════════════════════════════════════
const GC = {
  HACKATHON:      { label:"Hackathon",       c:"#00D4FF", bg:"rgba(0,212,255,0.1)",   icon:<Cpu     size={13}/>, hbg:"linear-gradient(140deg,#020d1a,#031e33,#052c48)" },
  IDEATHON:       { label:"Ideathon",        c:"#7B2FBE", bg:"rgba(123,47,190,0.1)",  icon:<Lightbulb size={13}/>, hbg:"linear-gradient(140deg,#0a0318,#140525,#1e0733)" },
  CASE_STUDY:     { label:"Case Study",      c:"#F59E0B", bg:"rgba(245,158,11,0.1)",  icon:<BarChart2 size={13}/>, hbg:"linear-gradient(140deg,#140a00,#1e1000,#2a1800)" },
  DATATHON:       { label:"Datathon",        c:"#00E676", bg:"rgba(0,230,118,0.1)",   icon:<Brain   size={13}/>, hbg:"linear-gradient(140deg,#001a0a,#002814,#003820)" },
  DESIGN_SPRINT:  { label:"Design Sprint",   c:"#FF6B9D", bg:"rgba(255,107,157,0.1)", icon:<Palette size={13}/>, hbg:"linear-gradient(140deg,#1a0010,#280018,#380022)" },
  BUILD_SPRINT:   { label:"Build Sprint",    c:"#FF6B35", bg:"rgba(255,107,53,0.1)",  icon:<Zap     size={13}/>, hbg:"linear-gradient(140deg,#1a0800,#281000,#381800)" },
  CODING_CONTEST: { label:"Coding Contest",  c:"#4299E1", bg:"rgba(66,153,225,0.1)",  icon:<Code2   size={13}/>, hbg:"linear-gradient(140deg,#010c2a,#011238,#011846)" },
  OPEN_INNOVATION:{ label:"Open Innovation", c:"#38B2AC", bg:"rgba(56,178,172,0.1)",  icon:<Globe   size={13}/>, hbg:"linear-gradient(140deg,#001a18,#002824,#003630)" },
  CTF:            { label:"CTF",             c:"#39FF14", bg:"rgba(57,255,20,0.1)",   icon:<Shield  size={13}/>, hbg:"linear-gradient(140deg,#001500,#002200,#003000)" },
};

const SC = {
  UPCOMING:                  { label:"Upcoming",       c:"#6B7A99", bg:"rgba(107,122,153,0.1)" },
  REGISTRATION_OPEN:         { label:"Open",           c:"#00E676", bg:"rgba(0,230,118,0.1)"   },
  REGISTRATION_CLOSING_SOON: { label:"Closing Soon",   c:"#FF6B35", bg:"rgba(255,107,53,0.1)"  },
  ONGOING:                   { label:"LIVE",           c:"#00D4FF", bg:"rgba(0,212,255,0.1)"   },
  RESULTS_PENDING:           { label:"Results",        c:"#7B2FBE", bg:"rgba(123,47,190,0.1)"  },
  CLOSED:                    { label:"Closed",         c:"#3D4466", bg:"rgba(61,68,102,0.1)"   },
  CANCELLED:                 { label:"Cancelled",      c:"#FF4444", bg:"rgba(255,68,68,0.1)"   },
};

const CL = {
  MUMBAI:          "Mumbai",
  NAVI_MUMBAI:     "Navi Mumbai",
  PUNE:            "Pune",
  DELHI:           "Delhi NCR",
  NATIONAL:        "National",
  OTHER:           "Other",
};

const ALL_GENRES   = Object.keys(GC);
const ALL_CITIES   = Object.keys(CL);
const ALL_LOCTYPES = ["OFFLINE","ONLINE","HYBRID"];

// ═══════════════════════════════════════════════════════════════
// 4 · HOOKS
// ═══════════════════════════════════════════════════════════════
function useCountdown(target) {
  const calc = () => {
    const diff = +target - Date.now();
    if (diff <= 0) return { d:0, h:0, m:0, s:0, ms:0 };
    return {
      d:  Math.floor(diff / 86400000),
      h:  Math.floor((diff % 86400000) / 3600000),
      m:  Math.floor((diff % 3600000)  / 60000),
      s:  Math.floor((diff % 60000)    / 1000),
      ms: diff,
    };
  };
  const [t, setT] = useState(calc);
  useEffect(() => {
    const iv = setInterval(() => setT(calc()), 1000);
    return () => clearInterval(iv);
  }, [target]);
  return t;
}

function useAnimatedNum(target, go, dur = 2000) {
  const [v, setV] = useState(0);
  const ref = useCallback(() => {}, []);
  useEffect(() => {
    if (!go) return;
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min((now - t0) / dur, 1);
      const e = 1 - Math.pow(1 - p, 3);
      setV(Math.round(e * target));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [go, target]);
  return v;
}

/* Tracks viewport width (debounced via rAF) so components can react to breakpoints in JS,
   not just CSS — used for the mobile nav, filter drawer, and sizing the 3D widgets. */
function useViewportWidth() {
  const [w, setW] = useState(() => (typeof window !== "undefined" ? window.innerWidth : 1280));
  useEffect(() => {
    let raf = null;
    const onResize = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setW(window.innerWidth));
    };
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("resize", onResize); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return w;
}

/* Respects OS-level "reduce motion" — the 3D widgets check this before animating. */
function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fn = () => setReduced(mq.matches);
    mq.addEventListener ? mq.addEventListener("change", fn) : mq.addListener(fn);
    return () => { mq.removeEventListener ? mq.removeEventListener("change", fn) : mq.removeListener(fn); };
  }, []);
  return reduced;
}

// ═══════════════════════════════════════════════════════════════
// 5 · LASER GRID SVG
// ═══════════════════════════════════════════════════════════════
function LaserGrid() {
  const W = 1440, H = 900, VX = 720, VY = -60;

  const cols = Array.from({ length:13 }, (_, i) => {
    const t = i / 12;
    return { x1:VX, y1:VY, x2:-400 + t*(W+800), y2:H+60 };
  });

  const rows = Array.from({ length:9 }, (_, i) => {
    const t = Math.pow((i+1)/10, 0.65);
    const y = VY + t*(H - VY + 80);
    const hw = t * 820;
    return { x1:VX-hw, y1:y, x2:VX+hw, y2:y, op: 0.04 + t*0.1 };
  });

  const nodes = [
    [420,220],[600,220],[720,220],[840,220],[1020,220],
    [280,400],[480,400],[640,400],[720,400],[800,400],[960,400],[1160,400],
    [200,580],[380,580],[540,580],[680,580],[720,580],[760,580],[880,580],[1060,580],[1240,580],
  ];

  return (
    <svg aria-hidden="true"
      style={{ position:"fixed", inset:0, width:"100%", height:"100%", pointerEvents:"none", zIndex:0 }}
      viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
      <defs>
        <filter id="glw">
          <feGaussianBlur stdDeviation="1.5" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      {cols.map((l, i) => (
        <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2}
          stroke="#00D4FF" strokeWidth="0.5" strokeOpacity="0.065"
          strokeDasharray="5 30"
          style={{ animation:`scan ${6 + i*0.45}s linear ${i*0.18}s infinite` }}
        />
      ))}

      {rows.map((r, i) => (
        <line key={i} x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2}
          stroke="#00D4FF" strokeWidth="0.5" strokeOpacity={r.op}
        />
      ))}

      {nodes.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.8" fill="#00D4FF"
          style={{ animation:`np ${1.8 + i*0.12}s ease-in-out ${i*0.08}s infinite` }}
        />
      ))}

      <line x1="-60" y1="200" x2="1500" y2="680"
        stroke="#00D4FF" strokeWidth="1" strokeOpacity="0.35"
        strokeDasharray="1800 1800" strokeDashoffset="1800"
        filter="url(#glw)"
        style={{ animation:"bfly 9s 1.5s ease-in-out infinite" }}
      />
      <line x1="1500" y1="150" x2="-60" y2="560"
        stroke="#00D4FF" strokeWidth="0.7" strokeOpacity="0.2"
        strokeDasharray="1800 1800" strokeDashoffset="1800"
        filter="url(#glw)"
        style={{ animation:"bfly 12s 6s ease-in-out infinite" }}
      />
    </svg>
  );
}

// ═══════════════════════════════════════════════════════════════
// 5B · THREE.JS DECOR — ambient radar field, yarn cat, page loader
// ═══════════════════════════════════════════════════════════════

/* Ambient 3D radar sweep + floating blips, sitting behind the hero copy.
   Ties directly into the "Radar" brand — rings/sweep/blips echo the logo mark. */
function HeroRadarField() {
  const mountRef = useRef(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const disposables = [];
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, mount.clientWidth / Math.max(mount.clientHeight, 1), 0.1, 100);
    camera.position.set(0, 2.4, 9.5);
    camera.lookAt(0, 0.2, 0);

    const renderer = new THREE.WebGLRenderer({ alpha:true, antialias:true });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    const group = new THREE.Group();
    group.rotation.x = -0.6;
    scene.add(group);

    const CYAN = 0x00D4FF, PURPLE = 0x7B2FBE;

    [1.5, 2.6, 3.7, 4.8].forEach((r, i) => {
      const curve = new THREE.EllipseCurve(0, 0, r, r, 0, Math.PI * 2);
      const pts = curve.getPoints(96).map(p => new THREE.Vector3(p.x, p.y, 0));
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: i % 2 === 0 ? CYAN : PURPLE, transparent:true, opacity: 0.32 - i * 0.045 });
      group.add(new THREE.LineLoop(geo, mat));
      disposables.push(geo, mat);
    });

    const spokeMat = new THREE.LineBasicMaterial({ color:CYAN, transparent:true, opacity:0.09 });
    disposables.push(spokeMat);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(Math.cos(a) * 4.8, Math.sin(a) * 4.8, 0),
      ]);
      group.add(new THREE.Line(geo, spokeMat));
      disposables.push(geo);
    }

    const sweepGeo = new THREE.CircleGeometry(4.8, 56, 0, Math.PI / 5);
    const sweepMat = new THREE.MeshBasicMaterial({ color:CYAN, transparent:true, opacity:0.08, side:THREE.DoubleSide });
    const sweep = new THREE.Mesh(sweepGeo, sweepMat);
    group.add(sweep);
    disposables.push(sweepGeo, sweepMat);

    const blipGeo = new THREE.IcosahedronGeometry(0.075, 0);
    disposables.push(blipGeo);
    const blips = [];
    for (let i = 0; i < 22; i++) {
      const r = 0.9 + Math.random() * 3.7;
      const a = Math.random() * Math.PI * 2;
      const mat = new THREE.MeshBasicMaterial({ color: Math.random() > 0.45 ? CYAN : PURPLE, transparent:true, opacity:0.85 });
      const m = new THREE.Mesh(blipGeo, mat);
      m.position.set(Math.cos(a) * r, Math.sin(a) * r, Math.random() * 0.5);
      m.userData = { phase: Math.random() * Math.PI * 2, speed: 0.5 + Math.random() * 0.9 };
      group.add(m);
      blips.push(m);
      disposables.push(mat);
    }

    const clock = new THREE.Clock();
    let raf = null;
    const renderFrame = () => renderer.render(scene, camera);

    const tick = () => {
      const t = clock.getElapsedTime();
      sweep.rotation.z = t * 0.5;
      group.rotation.z = Math.sin(t * 0.07) * 0.06;
      blips.forEach(b => {
        b.position.z = 0.15 + Math.sin(t * b.userData.speed + b.userData.phase) * 0.28;
        b.rotation.x += 0.006;
        b.rotation.y += 0.009;
      });
      renderFrame();
      raf = requestAnimationFrame(tick);
    };

    if (reduced) renderFrame(); else tick();

    const onResize = () => {
      const w = mount.clientWidth, h = Math.max(mount.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderFrame();
    };
    window.addEventListener("resize", onResize);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      disposables.forEach(d => d.dispose && d.dispose());
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, [reduced]);

  return <div ref={mountRef} aria-hidden="true" style={{ position:"absolute", inset:0, pointerEvents:"none" }}/>;
}

/* Small low-poly cat, batting a yarn ball on a string in the hero's top-right corner.
   Every hue is pulled from the site's own palette (void navy body, laser-cyan glow,
   pulse-purple yarn) so it reads as part of the brand, not a random asset. */
function YarnCat({ size = 168 }) {
  const mountRef = useRef(null);
  const reduced = usePrefersReducedMotion();
  const boostRef = useRef(0);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const disposables = [];
    const W = mount.clientWidth, H = mount.clientHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, W / Math.max(H, 1), 0.1, 30);
    camera.position.set(0.35, 1.3, 5.3);
    camera.lookAt(0.05, 0.55, 0);

    const renderer = new THREE.WebGLRenderer({ alpha:true, antialias:true });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H);
    mount.appendChild(renderer.domElement);

    const key = new THREE.DirectionalLight(0xF0F4FF, 1.15); key.position.set(2, 3.5, 4);
    const rim = new THREE.DirectionalLight(0x00D4FF, 0.55); rim.position.set(-3, 1.2, -2);
    const amb = new THREE.AmbientLight(0x2A2E44, 1.1);
    scene.add(key, rim, amb);

    const bodyMat   = new THREE.MeshStandardMaterial({ color:0x151726, flatShading:true, roughness:0.75, metalness:0.08 });
    const liteMat   = new THREE.MeshStandardMaterial({ color:0xE9EDFB, flatShading:true, roughness:0.65 });
    const collarMat = new THREE.MeshStandardMaterial({ color:0x00D4FF, emissive:0x00A8CC, emissiveIntensity:0.55, flatShading:true, roughness:0.4 });
    const eyeMat    = new THREE.MeshStandardMaterial({ color:0x9FF3FF, emissive:0x00D4FF, emissiveIntensity:1, roughness:0.3 });
    const yarnMat   = new THREE.MeshStandardMaterial({ color:0x8B3FE0, emissive:0x4C1C82, emissiveIntensity:0.45, flatShading:true, roughness:0.55 });
    const wrapMat   = new THREE.MeshStandardMaterial({ color:0xB07CF0, flatShading:true, roughness:0.6 });
    const shadowMat = new THREE.MeshBasicMaterial({ color:0x000000, transparent:true, opacity:0.4 });
    disposables.push(bodyMat, liteMat, collarMat, eyeMat, yarnMat, wrapMat, shadowMat);

    const cat = new THREE.Group();

    const bodyGeo = new THREE.IcosahedronGeometry(0.6, 0);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.scale.set(0.92, 1.05, 0.78);
    body.position.set(0, 0.5, 0);
    cat.add(body);
    disposables.push(bodyGeo);

    const headGeo = new THREE.IcosahedronGeometry(0.38, 0);
    const head = new THREE.Mesh(headGeo, bodyMat);
    head.position.set(0, 1.2, 0.14);
    cat.add(head);
    disposables.push(headGeo);

    const muzzleGeo = new THREE.IcosahedronGeometry(0.165, 0);
    const muzzle = new THREE.Mesh(muzzleGeo, liteMat);
    muzzle.position.set(0, 1.1, 0.42);
    cat.add(muzzle);
    disposables.push(muzzleGeo);

    const earGeo = new THREE.ConeGeometry(0.15, 0.26, 4);
    disposables.push(earGeo);
    const earL = new THREE.Mesh(earGeo, bodyMat); earL.position.set(-0.21, 1.52, 0.08); earL.rotation.z = 0.28; earL.rotation.y = -0.2; cat.add(earL);
    const earR = new THREE.Mesh(earGeo, bodyMat); earR.position.set(0.21, 1.52, 0.08); earR.rotation.z = -0.28; earR.rotation.y = 0.2; cat.add(earR);

    const eyeGeo = new THREE.IcosahedronGeometry(0.042, 0);
    disposables.push(eyeGeo);
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat); eyeL.position.set(-0.13, 1.22, 0.4); cat.add(eyeL);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat); eyeR.position.set(0.13, 1.22, 0.4); cat.add(eyeR);

    const collarGeo = new THREE.TorusGeometry(0.21, 0.032, 6, 12);
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.set(0, 0.92, 0.16); collar.rotation.x = Math.PI / 2.25;
    cat.add(collar);
    disposables.push(collarGeo);

    const pawGeo = new THREE.IcosahedronGeometry(0.125, 0);
    disposables.push(pawGeo);
    [[-0.3, 0.02, 0.26], [0.3, 0.02, 0.3]].forEach(p => {
      const paw = new THREE.Mesh(pawGeo, liteMat);
      paw.position.set(p[0], p[1], p[2]);
      cat.add(paw);
    });

    const tailGeo = new THREE.CylinderGeometry(0.045, 0.085, 0.8, 5);
    const tail = new THREE.Mesh(tailGeo, bodyMat);
    tail.position.set(-0.04, 0.55, -0.52); tail.rotation.x = 1.05; tail.rotation.z = 0.18;
    cat.add(tail);
    disposables.push(tailGeo);

    // Animated swiping paw — the limb that bats the yarn ball
    const arm = new THREE.Group();
    arm.position.set(0.32, 0.78, 0.2);
    const upperGeo = new THREE.CylinderGeometry(0.07, 0.085, 0.38, 5);
    const upper = new THREE.Mesh(upperGeo, bodyMat);
    upper.position.set(0, -0.17, 0);
    arm.add(upper);
    disposables.push(upperGeo);
    const frontPawGeo = new THREE.IcosahedronGeometry(0.11, 0);
    const frontPaw = new THREE.Mesh(frontPawGeo, liteMat);
    frontPaw.position.set(0, -0.37, 0.02);
    arm.add(frontPaw);
    disposables.push(frontPawGeo);
    cat.add(arm);

    // soft contact shadow under the cat
    const shadowGeo = new THREE.CircleGeometry(0.52, 24);
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, -0.615, 0.08);
    cat.add(shadow);
    disposables.push(shadowGeo);

    cat.scale.setScalar(0.86);
    cat.position.set(-0.15, -0.58, 0);
    scene.add(cat);

    // yarn ball + string, hanging from a fixed anchor above the cat
    const anchor = new THREE.Vector3(0.42, 1.72, 0.32);
    const stringMat = new THREE.LineBasicMaterial({ color:0x4A5578, transparent:true, opacity:0.85 });
    const stringGeo = new THREE.BufferGeometry().setFromPoints([anchor.clone(), anchor.clone()]);
    const string = new THREE.Line(stringGeo, stringMat);
    scene.add(string);
    disposables.push(stringMat, stringGeo);

    const ballGeo = new THREE.IcosahedronGeometry(0.155, 0);
    const ball = new THREE.Mesh(ballGeo, yarnMat);
    ball.position.copy(anchor);
    scene.add(ball);
    disposables.push(ballGeo);

    const wrapGeo = new THREE.TorusGeometry(0.165, 0.013, 5, 10);
    disposables.push(wrapGeo);
    const wrap1 = new THREE.Mesh(wrapGeo, wrapMat); wrap1.rotation.set(0.6, 0.3, 0);
    const wrap2 = new THREE.Mesh(wrapGeo, wrapMat); wrap2.rotation.set(-0.4, 1.1, 0.35);
    ball.add(wrap1, wrap2);

    const clock = new THREE.Clock();
    const CYCLE = 6.4;       // seconds per swing→fall→reset loop
    const FALL_AT = CYCLE - 1.7;
    const GRAVITY = 3.1;     // world-units/s² — tuned for a satisfying drop, not real-world accurate
    let lastLocalT = 0;
    let raf = null;
    const renderFrame = () => renderer.render(scene, camera);

    const tick = () => {
      const t = clock.getElapsedTime();

      // Idle bob + sway — always present (kept small/slow under reduced motion,
      // never fully off, so the mascot never reads as frozen/broken).
      cat.position.y = -0.58 + Math.sin(t * (reduced ? 0.6 : 1.5)) * (reduced ? 0.01 : 0.018);
      cat.rotation.y = 0.78 + Math.sin(t * (reduced ? 0.15 : 0.4)) * (reduced ? 0.02 : 0.05);

      const swipeFreq = reduced ? 0.9 : (2.4 + boostRef.current);
      const swipe = Math.max(0, Math.sin(t * swipeFreq)) ** (reduced ? 2 : 3);
      arm.rotation.z = -0.32 + swipe * (reduced ? 0.4 : 1.15);
      arm.rotation.x = swipe * (reduced ? 0.1 : 0.35);

      if (reduced) {
        // Gentle, continuous sway on the string — no dramatic fall/tumble.
        const sw = Math.sin(t * 0.5) * 0.22;
        const target = anchor.clone().add(new THREE.Vector3(sw, -1 + Math.sin(t * 0.5) * 0.04, 0.15));
        ball.position.lerp(target, 0.05);
        ball.material.opacity = 1;
      } else {
        const localT = t % CYCLE;
        if (localT < FALL_AT) {
          const sw = Math.sin(localT * 2.15) * 0.26 + Math.sin(localT * 0.6) * 0.05;
          const target = anchor.clone().add(new THREE.Vector3(sw, -0.98 + Math.sin(localT * 2.15) * 0.05, 0.14));
          ball.position.lerp(target, 0.22);
          ball.rotation.y += 0.02;
          ball.material.opacity = 1;
        } else {
          // Time-based kinematics (not per-frame accumulation) so the drop looks
          // identical at 60Hz, 120Hz, or any other display refresh rate.
          const ft = localT - FALL_AT;
          ball.position.y = anchor.y - 0.98 - 0.5 * GRAVITY * ft * ft;
          ball.position.x = anchor.x + Math.sin(ft * 9) * 0.004;
          ball.rotation.x += 0.22; ball.rotation.z += 0.16;
          const fade = Math.max(0, 1 - ft / 1.4);
          ball.material.transparent = true; ball.material.opacity = fade;
          wrap1.material.transparent = true; wrap1.material.opacity = fade;
          wrap2.material.transparent = true; wrap2.material.opacity = fade;
        }
        if (localT < lastLocalT) { ball.position.copy(anchor); ball.material.opacity = 1; } // cycle wrapped — reset
        lastLocalT = localT;
      }

      const showString = reduced || (t % CYCLE) < FALL_AT;
      const pts = string.geometry.attributes.position;
      pts.setXYZ(0, anchor.x, anchor.y, anchor.z);
      pts.setXYZ(1, showString ? ball.position.x : anchor.x, showString ? ball.position.y : anchor.y, showString ? ball.position.z : anchor.z);
      pts.needsUpdate = true;
      string.visible = showString;

      renderFrame();
      raf = requestAnimationFrame(tick);
    };

    tick();

    const onResize = () => {
      const w = mount.clientWidth, h = mount.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h; camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderFrame();
    };
    window.addEventListener("resize", onResize);

    const onPointerDown = () => { boostRef.current = 3; setTimeout(() => { boostRef.current = 0; }, 350); };
    mount.addEventListener("pointerdown", onPointerDown);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      mount.removeEventListener("pointerdown", onPointerDown);
      disposables.forEach(d => d.dispose && d.dispose());
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, [reduced]);

  return <div ref={mountRef} aria-hidden="true" style={{ width:size, height:size, cursor:"pointer", pointerEvents:"auto" }}/>;
}

/* Brief full-screen 3D radar burst shown between page navigations — same visual
   language as the hero field, so the "loading" moment feels like part of the brand
   rather than a generic spinner. Calls onSwap() once hidden behind the overlay,
   then onDone() a moment later so the parent can unmount it. */
function PageTransitionOverlay({ onSwap, onDone }) {
  const mountRef = useRef(null);
  const reduced = usePrefersReducedMotion();
  const onSwapRef = useRef(onSwap);
  const onDoneRef = useRef(onDone);
  onSwapRef.current = onSwap;
  onDoneRef.current = onDone;

  useEffect(() => {
    if (reduced) {
      onSwapRef.current && onSwapRef.current();
      const tm = setTimeout(() => { onDoneRef.current && onDoneRef.current(); }, 140);
      return () => clearTimeout(tm);
    }

    const mount = mountRef.current;
    if (!mount) return undefined;

    const disposables = [];
    const W = mount.clientWidth, H = mount.clientHeight;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, W / Math.max(H, 1), 0.1, 20);
    camera.position.set(0, 0, 6);

    const renderer = new THREE.WebGLRenderer({ alpha:true, antialias:true });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H);
    mount.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    [1, 1.55, 2.1].forEach((r, i) => {
      const curve = new THREE.EllipseCurve(0, 0, r, r, 0, Math.PI * 2);
      const pts = curve.getPoints(72).map(p => new THREE.Vector3(p.x, p.y, 0));
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color:0x00D4FF, transparent:true, opacity:0.55 - i * 0.14 });
      group.add(new THREE.LineLoop(geo, mat));
      disposables.push(geo, mat);
    });

    const sweepGeo = new THREE.CircleGeometry(2.1, 40, 0, Math.PI / 3.2);
    const sweepMat = new THREE.MeshBasicMaterial({ color:0x00D4FF, transparent:true, opacity:0.28, side:THREE.DoubleSide });
    const sweep = new THREE.Mesh(sweepGeo, sweepMat);
    group.add(sweep);
    disposables.push(sweepGeo, sweepMat);

    const coreGeo = new THREE.IcosahedronGeometry(0.2, 0);
    const coreMat = new THREE.MeshBasicMaterial({ color:0x00D4FF });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);
    disposables.push(coreGeo, coreMat);

    let swapped = false, doneCalled = false, raf = null;
    const clock = new THREE.Clock();

    const tick = () => {
      const t = clock.getElapsedTime();
      sweep.rotation.z = -t * 4.4;
      core.scale.setScalar(1 + Math.sin(t * 11) * 0.14);
      group.rotation.z = t * 0.35;
      renderer.render(scene, camera);
      if (!swapped && t > 0.22) { swapped = true; onSwapRef.current && onSwapRef.current(); }
      if (!doneCalled && t > 0.6) { doneCalled = true; onDoneRef.current && onDoneRef.current(); }
      raf = requestAnimationFrame(tick);
    };
    tick();

    const onResize = () => {
      const w = mount.clientWidth, h = mount.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h; camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      disposables.forEach(d => d.dispose && d.dispose());
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, [reduced]);

  return (
    <div className="hr-pt-overlay" aria-hidden="true">
      <div ref={mountRef} style={{ width:176, height:176 }}/>
      <span className="hr-pt-label">Scanning</span>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// 6 · DESIGN SYSTEM PRIMITIVES
// ═══════════════════════════════════════════════════════════════

/* Corner Brackets */
function Brackets({ c = "#00D4FF", sz = 14 }) {
  const p = (pts) => pts.join(" ");
  const s = sz;
  const T = 1.5;
  return (
    <>
      <svg className="bkt bkt-tl" style={{ top:-1, left:-1 }}   width={s} height={s} viewBox={`0 0 ${s} ${s}`}><path d={`M${s} 1 L1 1 L1 ${s}`} fill="none" stroke={c} strokeWidth={T}/></svg>
      <svg className="bkt bkt-tr" style={{ top:-1, right:-1 }}  width={s} height={s} viewBox={`0 0 ${s} ${s}`}><path d={`M0 1 L${s-1} 1 L${s-1} ${s}`} fill="none" stroke={c} strokeWidth={T}/></svg>
      <svg className="bkt bkt-bl" style={{ bottom:-1, left:-1 }} width={s} height={s} viewBox={`0 0 ${s} ${s}`}><path d={`M${s} ${s-1} L1 ${s-1} L1 0`} fill="none" stroke={c} strokeWidth={T}/></svg>
      <svg className="bkt bkt-br" style={{ bottom:-1, right:-1}} width={s} height={s} viewBox={`0 0 ${s} ${s}`}><path d={`M0 ${s-1} L${s-1} ${s-1} L${s-1} 0`} fill="none" stroke={c} strokeWidth={T}/></svg>
    </>
  );
}

/* Glow Card */
function GlowCard({ children, color = "#00D4FF", style, onClick, className = "" }) {
  return (
    <div className={`gc ${className}`} onClick={onClick}
      style={{ position:"relative", ...style }}>
      <Brackets c={color} />
      <div className="gc-i" style={{
        background:"#0A0B12",
        border:"1px solid rgba(0,212,255,0.15)",
        borderRadius:8,
        position:"relative",
        overflow:"hidden",
        transition:"border-color 0.22s, box-shadow 0.22s",
        height:"100%",
      }}>
        <div className="sw"/>
        {children}
      </div>
    </div>
  );
}

/* Laser Button */
function LaserBtn({ children, onClick, secondary, sm, full, style, href }) {
  const base = {
    display:"inline-flex", alignItems:"center", gap:8,
    padding: sm ? "8px 16px" : "11px 22px",
    borderRadius:6,
    fontSize: sm ? 13 : 14,
    fontWeight:700,
    letterSpacing:"0.02em",
    transition:"all 0.2s",
    width: full ? "100%" : undefined,
    justifyContent: full ? "center" : undefined,
    color:"#00D4FF",
    cursor:"pointer",
    textDecoration:"none",
    ...style,
  };
  const cls = "lb";
  const bg  = secondary
    ? "transparent"
    : "rgba(0,212,255,0.1)";
  const bdr = secondary
    ? "1px solid rgba(0,212,255,0.3)"
    : "1px solid rgba(0,212,255,0.4)";

  if (href) {
    return (
      <a className={cls} href={href} target="_blank" rel="noopener noreferrer"
        style={{ ...base, background:bg, border:bdr }}>
        {children}
      </a>
    );
  }
  return (
    <button className={cls} onClick={onClick}
      style={{ ...base, background:bg, border:bdr }}>
      {children}
    </button>
  );
}

/* Badges */
const pill = (c, bg) => ({
  display:"inline-flex", alignItems:"center", gap:4,
  padding:"3px 8px",
  background: bg,
  border:`1px solid ${c}33`,
  borderRadius:4,
  fontSize:11,
  fontWeight:600,
  color: c,
  letterSpacing:"0.06em",
  textTransform:"uppercase",
  whiteSpace:"nowrap",
  fontFamily:"'Space Grotesk',sans-serif",
});

function StatusBadge({ status }) {
  const cfg = SC[status] || SC.UPCOMING;
  return <span style={pill(cfg.c, cfg.bg)}>{status === "ONGOING" && <span className="ldot" style={{ marginRight:3 }}/>}{cfg.label}</span>;
}

function GenreBadge({ genre }) {
  const cfg = GC[genre];
  if (!cfg) return null;
  return <span style={pill(cfg.c, cfg.bg)}>{cloneElement(cfg.icon, { size:11 })} {cfg.label}</span>;
}

function CityBadge({ city, loc }) {
  const label = CL[city] || city;
  const sub   = loc !== "OFFLINE" ? ` · ${loc === "ONLINE" ? "Online" : "Hybrid"}` : "";
  return (
    <span style={pill("#6B7A99","rgba(107,122,153,0.1)")}>
      <MapPin size={10}/>{label}{sub}
    </span>
  );
}

function PrizeBadge({ prize }) {
  if (!prize) return null;
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:4, color:"#F59E0B", fontWeight:700, fontSize:14, fontFamily:"'Space Grotesk',sans-serif" }}>
      <Trophy size={13}/>{prize}
    </span>
  );
}

/* Countdown Timer */
function CountdownTimer({ target, label = "Closes in" }) {
  const { d, h, m, s, ms } = useCountdown(target);
  const pad = (n) => String(n).padStart(2, "0");

  if (ms <= 0) {
    return (
      <span style={{ fontFamily:"var(--fm)", fontSize:12, color:"#3D4466" }}>
        Registration closed
      </span>
    );
  }

  const urgent = ms < 86400000;
  const color  = urgent ? "#FF6B35" : ms < 3 * 86400000 ? "#FF6B35" : "#00D4FF";
  const display = d > 0
    ? `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s`
    : `${pad(h)}:${pad(m)}:${pad(s)}`;

  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:6, color, fontFamily:"var(--fm)", fontSize:13, letterSpacing:"0.04em" }}>
      <Clock size={12}/>{label}: {display}
    </span>
  );
}

// ═══════════════════════════════════════════════════════════════
// 7 · HACKATHON CARD
// ═══════════════════════════════════════════════════════════════

/* Card cover with circuit-board graphic */
function HackCover({ genre, osh }) {
  const cfg = GC[genre] || GC.HACKATHON;
  return (
    <div style={{ height:90, background:cfg.hbg, position:"relative", overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 18px" }}>
      {/* Circuit SVG decoration */}
      <svg style={{ position:"absolute", inset:0, width:"100%", height:"100%", opacity:0.28 }} viewBox="0 0 300 90" preserveAspectRatio="xMidYMid slice">
        <line x1="30"  y1="30" x2="90"  y2="30" stroke={cfg.c} strokeWidth="0.8"/>
        <line x1="90"  y1="30" x2="90"  y2="65" stroke={cfg.c} strokeWidth="0.8"/>
        <line x1="90"  y1="65" x2="140" y2="65" stroke={cfg.c} strokeWidth="0.8"/>
        <circle cx="30"  cy="30" r="3"  fill={cfg.c}/>
        <circle cx="90"  cy="47" r="2"  fill={cfg.c}/>
        <circle cx="140" cy="65" r="3"  fill={cfg.c}/>
        <line x1="200" y1="20" x2="260" y2="20" stroke={cfg.c} strokeWidth="0.8"/>
        <line x1="260" y1="20" x2="260" y2="70" stroke={cfg.c} strokeWidth="0.8"/>
        <line x1="180" y1="70" x2="260" y2="70" stroke={cfg.c} strokeWidth="0.8"/>
        <circle cx="200" cy="20" r="2.5" fill={cfg.c}/>
        <circle cx="180" cy="70" r="2.5" fill={cfg.c}/>
        <line x1="145" y1="10" x2="195" y2="80" stroke={cfg.c} strokeWidth="0.4" strokeOpacity="0.5"/>
        <rect  x="155" y="36" width="8" height="8" fill="none" stroke={cfg.c} strokeWidth="0.6"/>
      </svg>

      {/* Genre icon box */}
      <div style={{
        width:38, height:38, border:`1px solid ${cfg.c}55`,
        borderRadius:6, background:`${cfg.c}15`,
        display:"flex", alignItems:"center", justifyContent:"center",
        color:cfg.c, position:"relative", zIndex:1, flexShrink:0,
      }}>
        {cloneElement(cfg.icon, { size:18 })}
      </div>

      {/* College code */}
      <span style={{ fontFamily:"var(--fm)", fontSize:10, color:`${cfg.c}88`, letterSpacing:"0.1em", textTransform:"uppercase", position:"relative", zIndex:1 }}>
        {osh}
      </span>
    </div>
  );
}

function HackCard({ hack, navigate }) {
  const cfg = GC[hack.genre];
  const isOpen = ["REGISTRATION_OPEN","REGISTRATION_CLOSING_SOON","ONGOING"].includes(hack.status);
  const teamStr = hack.solo ? `Solo or ${hack.tmax} max` : `${hack.tmin}–${hack.tmax} members`;
  const feeStr  = hack.fee === 0 ? "Free" : `₹${hack.fee.toLocaleString("en-IN")}`;
  const evDates = hack.eventStartDate.toDateString() === hack.eventEndDate.toDateString()
    ? formatDate(hack.eventStartDate)
    : `${formatDate(hack.eventStartDate)} – ${formatDate(hack.eventEndDate)}`;

  return (
    <GlowCard color={cfg?.c} onClick={() => navigate("detail", hack)}
      style={{ cursor:"pointer", height:"100%" }}>
      <HackCover genre={hack.genre} osh={hack.osh}/>

      {/* Badges */}
      <div style={{ padding:"12px 16px 8px", display:"flex", gap:6, flexWrap:"wrap" }}>
        <GenreBadge genre={hack.genre}/>
        <StatusBadge status={hack.status}/>
        <CityBadge city={hack.city} loc={hack.loc}/>
      </div>

      {/* Title */}
      <div style={{ padding:"0 16px 14px" }}>
        <h3 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:17, fontWeight:700, color:"#F0F4FF", margin:"0 0 3px", lineHeight:1.3 }}>
          {hack.title}
          {hack.verified && <CheckCircle size={13} style={{ marginLeft:6, color:"#00E676", verticalAlign:"middle" }}/>}
        </h3>
        <p style={{ fontSize:12, color:"#6B7A99", margin:0 }}>by {hack.org}</p>
      </div>

      {/* Details grid */}
      <div style={{ padding:"0 16px", borderTop:"1px solid #1C1E2E" }}>
        {[
          { icon:<Calendar size={12}/>, val: evDates },
          { icon:<MapPin   size={12}/>, val: hack.venue },
          { icon:<Users    size={12}/>, val: teamStr },
          { icon:<Star     size={12}/>, val: feeStr === "Free" ? "Free to register" : `₹${hack.fee} registration` },
        ].map((row, i) => (
          <div key={i} style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 0", borderBottom: i < 3 ? "1px solid #1C1E2E11" : "none", color:"#6B7A99", fontSize:12 }}>
            <span style={{ color:"#3D4466", flexShrink:0 }}>{row.icon}</span>
            <span style={{ overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{row.val}</span>
          </div>
        ))}

        {/* Prize */}
        <div style={{ padding:"10px 0 8px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <PrizeBadge prize={hack.prize}/>
          {hack.subGenre && <span style={{ fontSize:11, color:"#3D4466", fontStyle:"italic" }}>{hack.subGenre}</span>}
        </div>
      </div>

      {/* Footer */}
      <div style={{ padding:"12px 16px", borderTop:"1px solid #1C1E2E" }}>
        {isOpen && (
          <div style={{ marginBottom:10 }}>
            <CountdownTimer target={hack.registrationClose}/>
          </div>
        )}
        <LaserBtn full onClick={(e) => { e.stopPropagation(); window.open(hack.url, "_blank", "noopener noreferrer"); }}>
          Register Now <ExternalLink size={13}/>
        </LaserBtn>
      </div>
    </GlowCard>
  );
}

// ═══════════════════════════════════════════════════════════════
// 8 · NAVBAR
// ═══════════════════════════════════════════════════════════════
function Navbar({ page, navigate }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", fn, { passive:true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  // Close the mobile panel on any navigation so it never lingers over the new page.
  useEffect(() => { setMenuOpen(false); }, [page]);

  const links = [
    { label:"Hackathons",     page:"hackathons" },
    { label:"Ideathons",      page:"ideathons"  },
    { label:"Case Studies",   page:"casestudies"},
    { label:"Browse All",     page:"discover"   },
  ];

  const navStyle = {
    position:"sticky", top:0, zIndex:100, height:60,
    display:"flex", alignItems:"center", justifyContent:"space-between",
    background: scrolled ? "rgba(5,5,8,0.88)" : "transparent",
    backdropFilter: scrolled ? "blur(16px)" : "none",
    WebkitBackdropFilter: scrolled ? "blur(16px)" : "none",
    borderBottom: scrolled ? "1px solid rgba(28,30,46,0.7)" : "1px solid transparent",
    transition:"all 0.3s ease",
  };

  return (
    <nav style={navStyle} className="hr-navbar" aria-label="Main navigation">
      {/* Logo */}
      <button onClick={() => navigate("landing")} className="lb"
        style={{ background:"transparent", border:"none", padding:0, cursor:"pointer", display:"flex", alignItems:"center", gap:10 }}>
        {/* Radar icon */}
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <circle cx="14" cy="14" r="12" stroke="#00D4FF" strokeWidth="1" strokeOpacity="0.4"/>
          <circle cx="14" cy="14" r="7"  stroke="#00D4FF" strokeWidth="1" strokeOpacity="0.6"/>
          <circle cx="14" cy="14" r="2.5" fill="#00D4FF"/>
          <line x1="14" y1="14" x2="22" y2="6" stroke="#00D4FF" strokeWidth="1.2" strokeOpacity="0.8"/>
          <circle cx="22" cy="6" r="1.5" fill="#00D4FF"/>
        </svg>
        <span style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:20, fontWeight:800, color:"#F0F4FF", letterSpacing:"-0.02em" }}>
          Hack<span style={{ color:"#00D4FF" }}>Radar</span>
        </span>
      </button>

      {/* Desktop links */}
      <div className="hr-nav-links">
        {links.map(l => (
          <button key={l.page} onClick={() => navigate(l.page)} className="lb"
            style={{
              background:"transparent", border:"none", padding:"6px 14px",
              borderRadius:6, cursor:"pointer",
              fontSize:14, fontWeight:600,
              color: page === l.page ? "#00D4FF" : "#6B7A99",
              letterSpacing:"0.01em",
              borderBottom: page === l.page ? "1px solid #00D4FF" : "1px solid transparent",
            }}>
            {l.label}
          </button>
        ))}
        <LaserBtn sm onClick={() => navigate("discover")} style={{ marginLeft:8 }}>
          Browse All <ChevronRight size={14}/>
        </LaserBtn>
      </div>

      {/* Mobile burger */}
      <button className="hr-nav-burger" onClick={() => setMenuOpen(o => !o)}
        aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen}>
        {menuOpen ? <X size={18}/> : <Menu size={18}/>}
      </button>

      {menuOpen && (
        <div className="hr-mobile-menu">
          {links.map(l => (
            <button key={l.page} className="hr-mobile-link" onClick={() => navigate(l.page)}
              style={{ color: page === l.page ? "#00D4FF" : "#F0F4FF" }}>
              {l.label} <ChevronRight size={15} style={{ opacity:0.4 }}/>
            </button>
          ))}
          <LaserBtn full style={{ marginTop:10 }} onClick={() => navigate("discover")}>
            Browse All <ChevronRight size={14}/>
          </LaserBtn>
        </div>
      )}
    </nav>
  );
}

// ═══════════════════════════════════════════════════════════════
// 9 · LANDING PAGE
// ═══════════════════════════════════════════════════════════════

/* Animated stat counter */
function StatNum({ n, suffix = "", prefix = "", label }) {
  const [go, setGo] = useState(false);
  const val = useAnimatedNum(n, go);
  const ref = useCallback((el) => { if (!el) return; const ob = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setGo(true); ob.disconnect(); } }, { threshold:0.3 }); ob.observe(el); return () => ob.disconnect(); }, []);
  return (
    <div ref={ref} style={{ textAlign:"center" }}>
      <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:36, fontWeight:800, color:"#00D4FF", lineHeight:1 }}>
        {prefix}{val.toLocaleString("en-IN")}{suffix}
      </div>
      <div style={{ fontSize:12, color:"#6B7A99", marginTop:4, letterSpacing:"0.08em", textTransform:"uppercase", fontWeight:600 }}>
        {label}
      </div>
    </div>
  );
}

function LandingPage({ navigate }) {
  const [query, setQuery]     = useState("");
  const [carousel, setCarousel] = useState(0);
  const vw = useViewportWidth();
  const showCat = vw >= 560;
  const catSize = vw < 860 ? 104 : 142;

  const featured = HACKS.filter(h => h.featured);
  const thisWeekMumbai = HACKS.filter(h =>
    ["MUMBAI","NAVI_MUMBAI"].includes(h.city) &&
    ["REGISTRATION_OPEN","REGISTRATION_CLOSING_SOON","UPCOMING"].includes(h.status)
  ).slice(0, 4);
  const thisWeekPune = HACKS.filter(h =>
    h.city === "PUNE" &&
    ["REGISTRATION_OPEN","REGISTRATION_CLOSING_SOON","UPCOMING"].includes(h.status)
  ).slice(0, 4);
  const thisWeekDelhi = HACKS.filter(h =>
    h.city === "DELHI" &&
    ["REGISTRATION_OPEN","REGISTRATION_CLOSING_SOON","UPCOMING"].includes(h.status)
  ).slice(0, 4);
  const nationalHacks = HACKS.filter(h =>
    h.city === "NATIONAL" &&
    ["REGISTRATION_OPEN","REGISTRATION_CLOSING_SOON","UPCOMING"].includes(h.status)
  ).slice(0, 4);

  const searchResults = useMemo(() => {
    if (query.trim().length < 2) return [];
    const q = query.toLowerCase();
    return HACKS.filter(h =>
      h.title.toLowerCase().includes(q) ||
      h.org.toLowerCase().includes(q) ||
      h.tags.some(t => t.toLowerCase().includes(q)) ||
      (GC[h.genre]?.label || "").toLowerCase().includes(q)
    ).slice(0, 5);
  }, [query]);

  // Auto-rotate carousel
  useEffect(() => {
    const iv = setInterval(() => setCarousel(c => (c + 1) % featured.length), 4000);
    return () => clearInterval(iv);
  }, [featured.length]);

  const cur = featured[carousel] || HACKS[0];
  const curCfg = GC[cur.genre];

  const genreList = [
    { key:"HACKATHON",      nav:"hackathons" },
    { key:"IDEATHON",       nav:"ideathons"  },
    { key:"CASE_STUDY",     nav:"casestudies"},
    { key:"DATATHON",       nav:"discover"   },
    { key:"DESIGN_SPRINT",  nav:"discover"   },
    { key:"BUILD_SPRINT",   nav:"discover"   },
    { key:"CODING_CONTEST", nav:"discover"   },
    { key:"OPEN_INNOVATION",nav:"discover"   },
    { key:"CTF",             nav:"discover"   },
  ];

  return (
    <div style={{ position:"relative", zIndex:1 }}>

      {/* ── HERO ── */}
      <section className="hr-hero" style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", textAlign:"center", position:"relative" }}>

        {/* Ambient 3D radar field, behind everything in the hero */}
        <HeroRadarField/>

        {/* Yarn cat mascot, top-right of the hero — hidden on very small phones to keep the headline clear */}
        {showCat && (
          <div className="hr-cat-wrap">
            <YarnCat size={catSize}/>
          </div>
        )}

        {/* Eyebrow */}
        <div className="au" style={{ display:"flex", alignItems:"center", gap:8, marginBottom:24, padding:"6px 16px", background:"rgba(0,212,255,0.08)", border:"1px solid rgba(0,212,255,0.2)", borderRadius:20 }}>
          <span className="ldot"/>
          <span style={{ fontSize:12, color:"#00D4FF", fontWeight:600, letterSpacing:"0.1em", textTransform:"uppercase" }}>Live — Updated Every 6 Hours</span>
        </div>

        {/* Headline */}
        <h1 className="au d1" style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:"clamp(40px,7vw,76px)", fontWeight:800, lineHeight:1.05, color:"#F0F4FF", margin:"0 0 20px", maxWidth:900, letterSpacing:"-0.03em" }}>
          Find Your Next <span style={{ color:"#00D4FF" }}>Hackathon.</span>
        </h1>

        <p className="au d2" style={{ fontSize:"clamp(15px,2vw,19px)", color:"#6B7A99", maxWidth:640, margin:"0 0 48px", lineHeight:1.6 }}>
          Every ideathon, hackathon, and case competition across Mumbai &amp; Pune — in one live feed. Verified data. Real countdowns.
        </p>

        {/* Search bar */}
        <div className="au d3" style={{ position:"relative", width:"100%", maxWidth:560, marginBottom:32 }}>
          <div style={{ display:"flex", alignItems:"center", gap:12, background:"#0A0B12", border:"1px solid rgba(0,212,255,0.3)", borderRadius:8, padding:"0 16px", boxShadow:"0 0 0 1px rgba(0,212,255,0.1),0 4px 24px rgba(0,0,0,0.4)" }}>
            <Search size={18} style={{ color:"#00D4FF", flexShrink:0 }}/>
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search hackathons, colleges, tracks..."
              style={{ flex:1, background:"transparent", border:"none", outline:"none", color:"#F0F4FF", fontSize:15, padding:"14px 0", fontFamily:"inherit" }}
            />
            {query && <button onClick={() => setQuery("")} style={{ background:"transparent", border:"none", color:"#3D4466", cursor:"pointer", padding:0 }}><X size={14}/></button>}
          </div>

          {/* Search results dropdown */}
          {searchResults.length > 0 && (
            <div style={{ position:"absolute", top:"calc(100% + 6px)", left:0, right:0, background:"#0F1018", border:"1px solid #1C1E2E", borderRadius:8, zIndex:200, overflow:"hidden", boxShadow:"0 8px 32px rgba(0,0,0,0.6)" }}>
              {searchResults.map(h => (
                <button key={h.id} onClick={() => { setQuery(""); navigate("detail", h); }}
                  style={{ display:"flex", alignItems:"center", gap:12, width:"100%", padding:"12px 16px", background:"transparent", border:"none", borderBottom:"1px solid #1C1E2E", cursor:"pointer", textAlign:"left" }}
                  onMouseEnter={e => e.currentTarget.style.background = "#0A0B12"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                  <span style={{ color:(GC[h.genre]?.c || "#00D4FF"), flexShrink:0 }}>{cloneElement(GC[h.genre]?.icon || <Cpu size={14}/>, { size:14 })}</span>
                  <div>
                    <div style={{ fontSize:14, color:"#F0F4FF", fontWeight:600 }}>{h.title}</div>
                    <div style={{ fontSize:12, color:"#6B7A99" }}>{h.org} · {CL[h.city]}</div>
                  </div>
                  <StatusBadge status={h.status}/>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* CTAs */}
        <div className="au d4" style={{ display:"flex", gap:12, flexWrap:"wrap", justifyContent:"center" }}>
          <LaserBtn onClick={() => navigate("discover")}>
            Browse All Events <ArrowRight size={15}/>
          </LaserBtn>
          <LaserBtn secondary onClick={() => navigate("hackathons")}>
            Hackathons Only <ChevronRight size={15}/>
          </LaserBtn>
        </div>

        {/* Stats */}
        <div className="au d5 hr-stats-grid" style={{ maxWidth:700, width:"100%", marginTop:72, background:"rgba(10,11,18,0.6)", border:"1px solid #1C1E2E", borderRadius:12, backdropFilter:"blur(12px)" }}>
          <StatNum n={247} suffix="+"  label="Events Listed"/>
          <StatNum n={38}              label="Colleges"/>
          <StatNum n={12}  suffix="L+" prefix="₹" label="In Prizes"/>
          <div style={{ textAlign:"center" }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
              <span className="ldot"/>
              <span style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:36, fontWeight:800, color:"#00E676", lineHeight:1 }}>Live</span>
            </div>
            <div style={{ fontSize:12, color:"#6B7A99", marginTop:4, letterSpacing:"0.08em", textTransform:"uppercase", fontWeight:600 }}>Updates</div>
          </div>
        </div>
      </section>

      {/* ── GENRE STRIP ── */}
      <section className="hr-section">
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:24, maxWidth:1200, margin:"0 auto 24px" }}>
          <h2 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:22, fontWeight:700, color:"#F0F4FF", margin:0 }}>Browse by Category</h2>
          <LaserBtn sm secondary onClick={() => navigate("discover")}>View All <ChevronRight size={13}/></LaserBtn>
        </div>
        <div className="hsc" style={{ maxWidth:1200, margin:"0 auto" }}>
          <div style={{ display:"flex", gap:12, paddingBottom:8, width:"max-content" }}>
            {genreList.map(({ key, nav }) => {
              const cfg = GC[key];
              const count = HACKS.filter(h => h.genre === key).length;
              return (
                <GlowCard key={key} color={cfg.c} onClick={() => navigate(nav)}
                  style={{ cursor:"pointer", width:156, flexShrink:0 }}>
                  <div style={{ padding:"18px 16px 16px" }}>
                    <div style={{ width:36, height:36, background:`${cfg.c}18`, border:`1px solid ${cfg.c}44`, borderRadius:6, display:"flex", alignItems:"center", justifyContent:"center", color:cfg.c, marginBottom:12 }}>
                      {cloneElement(cfg.icon, { size:18 })}
                    </div>
                    <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:14, fontWeight:700, color:"#F0F4FF", marginBottom:4 }}>{cfg.label}</div>
                    <div style={{ fontSize:12, color:"#3D4466", fontFamily:"var(--fm)" }}>{count} events</div>
                  </div>
                </GlowCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── FEATURED CAROUSEL ── */}
      <section className="hr-section">
        <div style={{ maxWidth:1200, margin:"0 auto" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:24 }}>
            <h2 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:22, fontWeight:700, color:"#F0F4FF", margin:0 }}>Featured Events</h2>
            <div style={{ display:"flex", gap:8 }}>
              {featured.map((_, i) => (
                <button key={i} onClick={() => setCarousel(i)} style={{ width: i === carousel ? 24 : 8, height:8, borderRadius:4, background: i === carousel ? "#00D4FF" : "#1C1E2E", border:"none", cursor:"pointer", padding:0, transition:"all 0.3s" }}/>
              ))}
            </div>
          </div>

          <GlowCard color={curCfg?.c} key={cur.id}>
            <div className="hr-feature-grid" style={{ animation:"carouselSlide 0.4s ease" }}>
              {/* Left: info */}
              <div className="hr-feature-main">
                <div style={{ display:"flex", gap:8, marginBottom:20, flexWrap:"wrap" }}>
                  <GenreBadge genre={cur.genre}/>
                  <StatusBadge status={cur.status}/>
                  <CityBadge city={cur.city} loc={cur.loc}/>
                </div>
                <h3 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:28, fontWeight:800, color:"#F0F4FF", margin:"0 0 8px" }}>{cur.title}</h3>
                <p style={{ fontSize:14, color:"#6B7A99", marginBottom:24, lineHeight:1.6 }}>{cur.short}</p>
                <div style={{ display:"flex", gap:24, marginBottom:28, flexWrap:"wrap" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:6, color:"#6B7A99", fontSize:13 }}>
                    <Calendar size={14}/>{formatDate(cur.eventStartDate)} – {formatDate(cur.eventEndDate)}
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:6, color:"#6B7A99", fontSize:13 }}>
                    <MapPin size={14}/>{cur.venue}
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:6, color:"#6B7A99", fontSize:13 }}>
                    <Users size={14}/>{cur.tmin}–{cur.tmax} members
                  </div>
                </div>
                <div style={{ display:"flex", gap:12, alignItems:"center", flexWrap:"wrap" }}>
                  <LaserBtn onClick={() => navigate("detail", cur)}>View Details <ChevronRight size={14}/></LaserBtn>
                  <LaserBtn secondary onClick={() => window.open(cur.url,"_blank","noopener noreferrer")}>Register <ExternalLink size={13}/></LaserBtn>
                  <PrizeBadge prize={cur.prize}/>
                </div>
              </div>
              {/* Right: countdown + tags */}
              <div className="hr-feature-side" style={{ background:"rgba(15,16,24,0.5)", display:"flex", flexDirection:"column", gap:20 }}>
                <div>
                  <div style={{ fontSize:11, color:"#3D4466", letterSpacing:"0.1em", textTransform:"uppercase", fontWeight:600, marginBottom:10 }}>Registration</div>
                  <CountdownTimer target={cur.registrationClose}/>
                  <div style={{ fontSize:12, color:"#3D4466", marginTop:6 }}>Closes {formatDate(cur.registrationClose)}</div>
                </div>
                <div>
                  <div style={{ fontSize:11, color:"#3D4466", letterSpacing:"0.1em", textTransform:"uppercase", fontWeight:600, marginBottom:10 }}>Prize Pool</div>
                  <PrizeBadge prize={cur.prize}/>
                  {cur.pb?.first && <div style={{ fontSize:12, color:"#6B7A99", marginTop:6 }}>1st: {cur.pb.first}</div>}
                </div>
                <div>
                  <div style={{ fontSize:11, color:"#3D4466", letterSpacing:"0.1em", textTransform:"uppercase", fontWeight:600, marginBottom:10 }}>Tracks</div>
                  <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                    {cur.tags.map(t => (
                      <span key={t} style={{ padding:"3px 8px", background:"#0F1018", border:"1px solid #1C1E2E", borderRadius:4, fontSize:11, color:"#6B7A99" }}>{t}</span>
                    ))}
                  </div>
                </div>
                {cur.rounds?.length > 0 && (
                  <div>
                    <div style={{ fontSize:11, color:"#3D4466", letterSpacing:"0.1em", textTransform:"uppercase", fontWeight:600, marginBottom:10 }}>Rounds</div>
                    {cur.rounds.map(r => (
                      <div key={r.n} style={{ display:"flex", alignItems:"flex-start", gap:8, marginBottom:8 }}>
                        <span style={{ fontFamily:"var(--fm)", fontSize:10, color:"#00D4FF", marginTop:1 }}>R{r.n}</span>
                        <div>
                          <div style={{ fontSize:12, color:"#F0F4FF" }}>{r.name}</div>
                          <div style={{ fontSize:11, color:"#3D4466" }}>{formatDate(r.ed)} · {r.online ? "Online" : "Offline"}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </GlowCard>
        </div>
      </section>

      {/* ── THIS WEEK ── */}
      <section className="hr-section">
        <div className="hr-week-grid" style={{ maxWidth:1200, margin:"0 auto" }}>
          {[
            { label:"This Week in Mumbai",  hacks: thisWeekMumbai },
            { label:"This Week in Pune",    hacks: thisWeekPune   },
            { label:"This Week in Delhi",   hacks: thisWeekDelhi  },
            { label:"National-Level Events",hacks: nationalHacks  },
          ].filter(({ hacks }) => hacks.length > 0).map(({ label, hacks }) => (
            <div key={label}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:20 }}>
                <h2 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:20, fontWeight:700, color:"#F0F4FF", margin:0 }}>{label}</h2>
                <LaserBtn sm secondary onClick={() => navigate("discover")}> View All <ChevronRight size={13}/></LaserBtn>
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {hacks.map(h => {
                  const cfg = GC[h.genre];
                  return (
                    <GlowCard key={h.id} color={cfg?.c} onClick={() => navigate("detail", h)} style={{ cursor:"pointer" }}>
                      <div style={{ display:"flex", alignItems:"center", gap:14, padding:"14px 16px" }}>
                        <div style={{ width:36, height:36, background:cfg?.hbg, border:`1px solid ${cfg?.c}44`, borderRadius:6, display:"flex", alignItems:"center", justifyContent:"center", color:cfg?.c, flexShrink:0 }}>
                          {cloneElement(cfg?.icon || <Cpu size={14}/>, { size:16 })}
                        </div>
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:14, fontWeight:700, color:"#F0F4FF", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{h.title}</div>
                          <div style={{ fontSize:12, color:"#6B7A99" }}>{formatDate(h.eventStartDate)} · {CL[h.city]}</div>
                        </div>
                        <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:4, flexShrink:0 }}>
                          <StatusBadge status={h.status}/>
                          <PrizeBadge prize={h.prize}/>
                        </div>
                      </div>
                    </GlowCard>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="hr-section">
        <div style={{ maxWidth:900, margin:"0 auto" }}>
          <h2 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:22, fontWeight:700, color:"#F0F4FF", textAlign:"center", marginBottom:48 }}>How HackRadar Works</h2>
          <div className="hr-how-grid">
            {[
              { n:"01", title:"Discover", desc:"Browse verified hackathons from 38+ Mumbai & Pune colleges, updated every 6 hours." },
              { n:"02", title:"Filter & Match", desc:"Narrow by genre, city, prize pool, team size, and registration fee." },
              { n:"03", title:"Register in One Click", desc:"Direct link to the official registration page. No middleman." },
            ].map((step, i) => (
              <Fragment key={step.n}>
                <GlowCard>
                  <div style={{ padding:"28px 24px", textAlign:"center" }}>
                    <div style={{ fontFamily:"var(--fm)", fontSize:11, color:"#00D4FF", letterSpacing:"0.2em", marginBottom:12 }}>{step.n}</div>
                    <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:18, fontWeight:700, color:"#F0F4FF", marginBottom:10 }}>{step.title}</div>
                    <div style={{ fontSize:13, color:"#6B7A99", lineHeight:1.6 }}>{step.desc}</div>
                  </div>
                </GlowCard>
                {i < 2 && (
                  <div className="hr-how-arrow" style={{ textAlign:"center", padding:"0 8px" }}>
                    <svg width="32" height="2" viewBox="0 0 32 2"><line x1="0" y1="1" x2="28" y2="1" stroke="#1C1E2E" strokeWidth="1"/><polygon points="26,0 32,1 26,2" fill="#00D4FF" opacity="0.5"/></svg>
                  </div>
                )}
              </Fragment>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// 10 · FILTER SIDEBAR
// ═══════════════════════════════════════════════════════════════
function FilterSidebar({ filters, setFilters, count, onClose }) {
  const toggle = (key, val) => setFilters(f => {
    const arr = f[key];
    return { ...f, [key]: arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val] };
  });
  const setFee  = (v) => setFilters(f => ({ ...f, fee: v }));
  const setSort = (v) => setFilters(f => ({ ...f, sort: v }));
  const clear   = ()  => setFilters({ genres:[], cities:[], locs:[], fee:"all", sort:"closing", search:"" });

  const Section = ({ title, children }) => (
    <div style={{ marginBottom:24 }}>
      <div style={{ fontSize:10, color:"#3D4466", letterSpacing:"0.12em", textTransform:"uppercase", fontWeight:600, marginBottom:12 }}>{title}</div>
      {children}
    </div>
  );

  const Chk = ({ checked, onChange, label, color }) => (
    <button onClick={onChange} style={{ display:"flex", alignItems:"center", gap:8, background:"transparent", border:"none", cursor:"pointer", padding:"4px 0", width:"100%" }}>
      <div style={{ width:15, height:15, border:`1px solid ${checked ? (color || "#00D4FF") : "#1C1E2E"}`, borderRadius:3, background: checked ? `${color || "#00D4FF"}18` : "transparent", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.15s", flexShrink:0 }}>
        {checked && <svg width="8" height="6" viewBox="0 0 8 6"><polyline points="1,3 3,5 7,1" fill="none" stroke={color || "#00D4FF"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
      </div>
      <span style={{ fontSize:13, color: checked ? "#F0F4FF" : "#6B7A99" }}>{label}</span>
    </button>
  );

  return (
    <div className="glass hr-sidebar">
      {/* Header */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:18 }}>
        <span style={{ fontSize:10, color:"#3D4466", letterSpacing:"0.14em", textTransform:"uppercase", fontWeight:700 }}>Filters</span>
        {onClose && (
          <button onClick={onClose} className="hr-sidebar-close" aria-label="Close filters">
            <X size={13}/>
          </button>
        )}
      </div>
      {/* Search */}
      <div style={{ display:"flex", alignItems:"center", gap:8, background:"#050508", border:"1px solid #1C1E2E", borderRadius:6, padding:"8px 12px", marginBottom:24 }}>
        <Search size={14} style={{ color:"#3D4466" }}/>
        <input
          value={filters.search}
          onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
          placeholder="Search events..."
          style={{ background:"transparent", border:"none", outline:"none", color:"#F0F4FF", fontSize:13, flex:1, fontFamily:"inherit" }}
        />
      </div>

      {/* Genre */}
      <Section title="Genre">
        {ALL_GENRES.map(g => (
          <Chk key={g} checked={filters.genres.includes(g)} onChange={() => toggle("genres", g)}
            label={GC[g].label} color={GC[g].c}/>
        ))}
      </Section>

      {/* City */}
      <Section title="City">
        {ALL_CITIES.map(c => (
          <Chk key={c} checked={filters.cities.includes(c)} onChange={() => toggle("cities", c)}
            label={CL[c]}/>
        ))}
      </Section>

      {/* Location Type */}
      <Section title="Location">
        {ALL_LOCTYPES.map(l => (
          <Chk key={l} checked={filters.locs.includes(l)} onChange={() => toggle("locs", l)}
            label={l.charAt(0) + l.slice(1).toLowerCase()}/>
        ))}
      </Section>

      {/* Fee */}
      <Section title="Registration Fee">
        {[["all","All"],["free","Free Only"],["paid","Paid Only"]].map(([v, label]) => (
          <button key={v} onClick={() => setFee(v)} style={{ display:"flex", alignItems:"center", gap:8, background:"transparent", border:"none", cursor:"pointer", padding:"4px 0", width:"100%" }}>
            <div style={{ width:14, height:14, border:`1.5px solid ${filters.fee === v ? "#00D4FF" : "#1C1E2E"}`, borderRadius:"50%", background: filters.fee === v ? "#00D4FF" : "transparent", transition:"all 0.15s", flexShrink:0 }}/>
            <span style={{ fontSize:13, color: filters.fee === v ? "#F0F4FF" : "#6B7A99" }}>{label}</span>
          </button>
        ))}
      </Section>

      {/* Sort */}
      <Section title="Sort By">
        {[["closing","Closing Soon"],["date","Event Date"],["prize","Prize Pool"],["newest","Newest"]].map(([v, label]) => (
          <button key={v} onClick={() => setSort(v)} style={{ display:"flex", alignItems:"center", gap:8, background:"transparent", border:"none", cursor:"pointer", padding:"4px 0", width:"100%" }}>
            <div style={{ width:14, height:14, border:`1.5px solid ${filters.sort === v ? "#00D4FF" : "#1C1E2E"}`, borderRadius:"50%", background: filters.sort === v ? "#00D4FF" : "transparent", transition:"all 0.15s", flexShrink:0 }}/>
            <span style={{ fontSize:13, color: filters.sort === v ? "#F0F4FF" : "#6B7A99" }}>{label}</span>
          </button>
        ))}
      </Section>

      {/* Footer */}
      <div style={{ borderTop:"1px solid #1C1E2E", paddingTop:16, marginTop:8 }}>
        <div style={{ fontSize:13, color:"#3D4466", marginBottom:12 }}>{count} event{count !== 1 ? "s" : ""} found</div>
        <LaserBtn sm secondary full onClick={clear}>Clear All Filters</LaserBtn>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// 11 · DISCOVERY PAGE
// ═══════════════════════════════════════════════════════════════
function DiscoveryPage({ navigate, genreFilter }) {
  const [filters, setFilters] = useState({
    genres:  genreFilter ? [genreFilter] : [],
    cities:  [],
    locs:    [],
    fee:     "all",
    sort:    "closing",
    search:  "",
  });
  const [view, setView] = useState("grid");
  const vw = useViewportWidth();
  const mobile = vw < 861;
  const [showSidebar, setShowSidebar] = useState(() => (typeof window === "undefined" ? true : window.innerWidth >= 861));
  const prevMobileRef = useRef(mobile);

  // Crossing the mobile/desktop breakpoint should reset the sidebar to the sensible
  // default for that layout (open in-flow on desktop, closed-drawer on mobile).
  useEffect(() => {
    if (prevMobileRef.current !== mobile) {
      setShowSidebar(!mobile);
      prevMobileRef.current = mobile;
    }
  }, [mobile]);

  const sorted = useMemo(() => {
    let list = [...HACKS];

    if (filters.search.trim())  list = list.filter(h => h.title.toLowerCase().includes(filters.search.toLowerCase()) || h.org.toLowerCase().includes(filters.search.toLowerCase()) || h.tags.some(t => t.toLowerCase().includes(filters.search.toLowerCase())));
    if (filters.genres.length)  list = list.filter(h => filters.genres.includes(h.genre));
    if (filters.cities.length)  list = list.filter(h => filters.cities.includes(h.city));
    if (filters.locs.length)    list = list.filter(h => filters.locs.includes(h.loc));
    if (filters.fee === "free") list = list.filter(h => h.fee === 0);
    if (filters.fee === "paid") list = list.filter(h => h.fee > 0);

    const order = { REGISTRATION_CLOSING_SOON:0, REGISTRATION_OPEN:1, ONGOING:2, UPCOMING:3, CLOSED:4, RESULTS_PENDING:5, CANCELLED:6 };
    const prizeNum = (p) => {
      if (!p) return 0;
      const m = p.replace(/[^0-9,]/g, "").replace(",","");
      return parseInt(m) || 0;
    };

    list.sort((a, b) => {
      if (filters.sort === "closing") return (order[a.status] - order[b.status]) || (+a.registrationClose - +b.registrationClose);
      if (filters.sort === "date")    return +a.eventStartDate - +b.eventStartDate;
      if (filters.sort === "prize")   return prizeNum(b.prize) - prizeNum(a.prize);
      if (filters.sort === "newest")  return +b.registrationOpen - +a.registrationOpen;
      return 0;
    });

    return list;
  }, [filters]);

  const genreCfg = genreFilter ? GC[genreFilter] : null;
  const closeSidebar = () => setShowSidebar(false);

  return (
    <div style={{ display:"flex", minHeight:"calc(100vh - 60px)", position:"relative", zIndex:1 }}>
      {/* Backdrop — mobile drawer mode only */}
      {mobile && showSidebar && <div className="hr-sidebar-backdrop" onClick={closeSidebar}/>}

      {/* Sidebar */}
      {showSidebar && <FilterSidebar filters={filters} setFilters={setFilters} count={sorted.length} onClose={closeSidebar}/>}

      {/* Main */}
      <main style={{ flex:1, overflow:"hidden", display:"flex", flexDirection:"column", minWidth:0 }}>
        {/* Header */}
        <div className="hr-discover-header">
          <button onClick={() => setShowSidebar(s => !s)} className="lb"
            style={{ background:"transparent", border:"1px solid #1C1E2E", borderRadius:6, padding:"6px 10px", color:"#6B7A99", cursor:"pointer", display:"flex", alignItems:"center", gap:6, fontSize:13 }}>
            <Filter size={14}/>Filters
          </button>

          {genreCfg && (
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <span style={{ color:genreCfg.c }}>{cloneElement(genreCfg.icon, { size:16 })}</span>
              <span style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:20, fontWeight:700, color:"#F0F4FF" }}>{genreCfg.label}s</span>
            </div>
          )}

          <span style={{ fontSize:14, color:"#6B7A99", flex:1 }}>
            <span style={{ color:"#F0F4FF", fontWeight:600 }}>{sorted.length}</span> events found
          </span>

          {/* Active filter pills */}
          {filters.genres.map(g => (
            <span key={g} onClick={() => setFilters(f => ({ ...f, genres: f.genres.filter(x => x !== g) }))}
              style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"3px 8px 3px 10px", background:`${GC[g].c}15`, border:`1px solid ${GC[g].c}44`, borderRadius:4, fontSize:12, color:GC[g].c, cursor:"pointer" }}>
              {GC[g].label} <X size={11}/>
            </span>
          ))}
          {filters.cities.map(c => (
            <span key={c} onClick={() => setFilters(f => ({ ...f, cities: f.cities.filter(x => x !== c) }))}
              style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"3px 8px 3px 10px", background:"rgba(107,122,153,0.1)", border:"1px solid rgba(107,122,153,0.3)", borderRadius:4, fontSize:12, color:"#6B7A99", cursor:"pointer" }}>
              {CL[c]} <X size={11}/>
            </span>
          ))}

          {/* View toggle */}
          <div style={{ display:"flex", gap:4, marginLeft:"auto" }}>
            {[["grid", <LayoutGrid size={14}/>], ["list", <List size={14}/>]].map(([v, icon]) => (
              <button key={v} onClick={() => setView(v)} className="lb"
                style={{ background: view === v ? "rgba(0,212,255,0.1)" : "transparent", border:`1px solid ${view === v ? "rgba(0,212,255,0.4)" : "#1C1E2E"}`, borderRadius:5, padding:"6px 9px", color: view === v ? "#00D4FF" : "#3D4466", cursor:"pointer" }}>
                {icon}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="hr-discover-gridwrap" style={{ flex:1, overflowY:"auto" }}>
          {sorted.length === 0 ? (
            <div style={{ textAlign:"center", padding:"60px 24px", color:"#3D4466" }}>
              <Search size={32} style={{ marginBottom:12, opacity:0.4 }}/>
              <p style={{ fontSize:16, color:"#6B7A99" }}>No events match your filters.</p>
              <LaserBtn sm style={{ marginTop:12 }} onClick={() => setFilters(f => ({ ...f, genres:[], cities:[], locs:[], fee:"all" }))}>Clear Filters</LaserBtn>
            </div>
          ) : (
            <div className={view === "grid" ? "hr-card-grid" : undefined} style={view === "grid" ? undefined : {
              display:"flex", flexDirection:"column", gap:12,
            }}>
              {sorted.map((hack, i) => (
                <div key={hack.id} className="au" style={{ animationDelay:`${Math.min(i * 0.04, 0.5)}s` }}>
                  {view === "grid" ? (
                    <HackCard hack={hack} navigate={navigate}/>
                  ) : (
                    /* List item */
                    <GlowCard color={GC[hack.genre]?.c} onClick={() => navigate("detail", hack)} style={{ cursor:"pointer" }}>
                      <div style={{ display:"flex", alignItems:"center", gap:16, padding:"14px 20px", flexWrap:"wrap" }}>
                        <div style={{ width:40, height:40, background:GC[hack.genre]?.hbg, border:`1px solid ${GC[hack.genre]?.c}44`, borderRadius:6, display:"flex", alignItems:"center", justifyContent:"center", color:GC[hack.genre]?.c, flexShrink:0 }}>
                          {cloneElement(GC[hack.genre]?.icon || <Cpu size={14}/>, { size:18 })}
                        </div>
                        <div style={{ flex:1, minWidth:160 }}>
                          <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:15, fontWeight:700, color:"#F0F4FF" }}>{hack.title}</div>
                          <div style={{ fontSize:12, color:"#6B7A99" }}>{hack.org} · {CL[hack.city]} · {formatDate(hack.eventStartDate)}</div>
                        </div>
                        <div style={{ display:"flex", alignItems:"center", gap:10, flexShrink:0, flexWrap:"wrap" }}>
                          <PrizeBadge prize={hack.prize}/>
                          <StatusBadge status={hack.status}/>
                          <CountdownTimer target={hack.registrationClose} label=""/>
                          <LaserBtn sm onClick={(e) => { e.stopPropagation(); window.open(hack.url,"_blank","noopener noreferrer"); }}>Register <ExternalLink size={12}/></LaserBtn>
                        </div>
                      </div>
                    </GlowCard>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// 12 · ROUND TIMELINE (SVG)
// ═══════════════════════════════════════════════════════════════
function RoundTimeline({ rounds }) {
  const now = Date.now();
  return (
    <div>
      {rounds.map((r, i) => {
        const past    = +r.ed < now;
        const current = +r.sd <= now && +r.ed >= now;
        const color   = current ? "#00D4FF" : past ? "#3D4466" : "#6B7A99";
        const dotFill = current ? "#00D4FF" : past ? "#1C1E2E" : "#0A0B12";
        return (
          <div key={r.n} style={{ display:"flex", gap:16, position:"relative" }}>
            {/* Line + dot */}
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", flexShrink:0 }}>
              <div style={{ width:12, height:12, borderRadius:"50%", border:`2px solid ${color}`, background:dotFill, flexShrink:0, zIndex:1 }}/>
              {i < rounds.length - 1 && (
                <div style={{ width:1, flex:1, background:"#1C1E2E", minHeight:28 }}/>
              )}
            </div>
            {/* Content */}
            <div style={{ paddingBottom: i < rounds.length - 1 ? 20 : 0, flex:1 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4, flexWrap:"wrap" }}>
                <span style={{ fontFamily:"var(--fm)", fontSize:11, color:"#00D4FF" }}>Round {r.n}</span>
                {current && <span style={{ fontSize:10, color:"#00D4FF", background:"rgba(0,212,255,0.1)", padding:"1px 6px", borderRadius:3 }}>Active</span>}
                {past    && <span style={{ fontSize:10, color:"#3D4466", background:"rgba(61,68,102,0.1)", padding:"1px 6px", borderRadius:3 }}>Completed</span>}
              </div>
              <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:15, fontWeight:600, color: past ? "#3D4466" : "#F0F4FF", marginBottom:3 }}>{r.name}</div>
              <div style={{ fontSize:12, color:"#6B7A99" }}>
                {formatDate(r.sd)}{+r.sd !== +r.ed ? ` – ${formatDate(r.ed)}` : ""} &nbsp;·&nbsp; {r.online ? "Online" : "Offline"} &nbsp;·&nbsp; {r.sub}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// 13 · DETAIL PAGE
// ═══════════════════════════════════════════════════════════════
function DetailPage({ hack, navigate }) {
  if (!hack) return <div style={{ padding:80, textAlign:"center", color:"#6B7A99" }}>Hackathon not found.</div>;

  const cfg   = GC[hack.genre] || GC.HACKATHON;
  const isOpen = ["REGISTRATION_OPEN","REGISTRATION_CLOSING_SOON","ONGOING"].includes(hack.status);
  const teamStr = hack.solo ? `Solo allowed, ${hack.tmax} max` : `${hack.tmin}–${hack.tmax} members`;

  return (
    <div className="hr-detail-container" style={{ position:"relative", zIndex:1, maxWidth:1200, margin:"0 auto" }}>
      {/* Back */}
      <button onClick={() => navigate("discover")} className="lb"
        style={{ background:"transparent", border:"none", color:"#6B7A99", cursor:"pointer", fontSize:13, padding:"0 0 20px", display:"flex", alignItems:"center", gap:6 }}>
        ← Back to all events
      </button>

      {/* Hero banner */}
      <GlowCard color={cfg.c} style={{ marginBottom:32 }}>
        <div className="hr-detail-hero" style={{ background:cfg.hbg, position:"relative", overflow:"hidden", display:"flex", alignItems:"flex-end" }}>
          {/* Large circuit background */}
          <svg style={{ position:"absolute", inset:0, width:"100%", height:"100%", opacity:0.25 }} viewBox="0 0 1200 180" preserveAspectRatio="xMidYMid slice">
            <line x1="0"   y1="90" x2="200" y2="90" stroke={cfg.c} strokeWidth="1"/>
            <line x1="200" y1="90" x2="200" y2="30" stroke={cfg.c} strokeWidth="1"/>
            <line x1="200" y1="30" x2="500" y2="30" stroke={cfg.c} strokeWidth="1"/>
            <circle cx="200" cy="90" r="4" fill={cfg.c}/>
            <circle cx="500" cy="30" r="4" fill={cfg.c}/>
            <line x1="900"  y1="150" x2="1200" y2="150" stroke={cfg.c} strokeWidth="1"/>
            <line x1="900"  y1="150" x2="900"  y2="60"  stroke={cfg.c} strokeWidth="1"/>
            <line x1="600"  y1="60"  x2="900"  y2="60"  stroke={cfg.c} strokeWidth="1"/>
            <circle cx="900"  cy="150" r="4" fill={cfg.c}/>
            <circle cx="600"  cy="60"  r="4" fill={cfg.c}/>
            <rect x="520" y="110" width="160" height="40" fill="none" stroke={cfg.c} strokeWidth="0.8" strokeOpacity="0.5"/>
            <line x1="520" y1="130" x2="680" y2="130" stroke={cfg.c} strokeWidth="0.4" strokeOpacity="0.5"/>
          </svg>

          <div style={{ position:"relative", zIndex:1 }}>
            <div style={{ display:"flex", gap:8, marginBottom:14, flexWrap:"wrap" }}>
              <GenreBadge genre={hack.genre}/>
              <StatusBadge status={hack.status}/>
              <CityBadge city={hack.city} loc={hack.loc}/>
              {hack.verified && <span style={pill("#00E676","rgba(0,230,118,0.1)")}>✓ Verified</span>}
            </div>
            <h1 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:"clamp(22px,4vw,38px)", fontWeight:800, color:"#F0F4FF", margin:0, lineHeight:1.1 }}>{hack.title}</h1>
            <p style={{ color:"#6B7A99", fontSize:14, margin:"8px 0 0" }}>by {hack.org}</p>
          </div>
        </div>
      </GlowCard>

      {/* Two-column layout */}
      <div className="hr-detail-grid">

        {/* LEFT: main content */}
        <div style={{ display:"flex", flexDirection:"column", gap:28 }}>

          {/* About */}
          <GlowCard color={cfg.c}>
            <div className="hr-card-pad">
              <h2 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:17, fontWeight:700, color:"#F0F4FF", margin:"0 0 16px", display:"flex", alignItems:"center", gap:8 }}>
                <Activity size={16} style={{ color:cfg.c }}/>About this event
              </h2>
              {hack.full.split("\n\n").map((para, i) => (
                <p key={i} style={{ fontSize:14, color:"#6B7A99", lineHeight:1.8, margin: i === 0 ? "0 0 14px" : "14px 0 0" }}>{para}</p>
              ))}
            </div>
          </GlowCard>

          {/* Details */}
          <GlowCard color={cfg.c}>
            <div className="hr-card-pad">
              <h2 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:17, fontWeight:700, color:"#F0F4FF", margin:"0 0 20px", display:"flex", alignItems:"center", gap:8 }}>
                <Hash size={16} style={{ color:cfg.c }}/>Event Details
              </h2>
              <div className="hr-details-2col">
                {[
                  { label:"Event Dates",    val:`${formatDate(hack.eventStartDate)} – ${formatDate(hack.eventEndDate)}` },
                  { label:"Venue",          val:hack.venue },
                  { label:"Address",        val:hack.addr },
                  { label:"Location Type",  val:hack.loc },
                  { label:"Team Size",      val:teamStr },
                  { label:"Registration",   val:hack.fee === 0 ? "Free" : `₹${hack.fee.toLocaleString("en-IN")}` },
                  { label:"Reg. Opens",     val:formatDate(hack.registrationOpen) },
                  { label:"Reg. Closes",    val:formatDate(hack.registrationClose) },
                ].map(({ label, val }) => (
                  <div key={label}>
                    <div style={{ fontSize:11, color:"#3D4466", letterSpacing:"0.08em", textTransform:"uppercase", fontWeight:600, marginBottom:4 }}>{label}</div>
                    <div style={{ fontSize:14, color:"#F0F4FF" }}>{val}</div>
                  </div>
                ))}
              </div>
            </div>
          </GlowCard>

          {/* Round Timeline */}
          {hack.rounds?.length > 0 && (
            <GlowCard color={cfg.c}>
              <div className="hr-card-pad">
                <h2 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:17, fontWeight:700, color:"#F0F4FF", margin:"0 0 24px", display:"flex", alignItems:"center", gap:8 }}>
                  <ChevronRight size={16} style={{ color:cfg.c }}/>Competition Rounds
                </h2>
                <RoundTimeline rounds={hack.rounds}/>
              </div>
            </GlowCard>
          )}

          {/* Tags */}
          <GlowCard color={cfg.c}>
            <div className="hr-card-pad">
              <h2 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:17, fontWeight:700, color:"#F0F4FF", margin:"0 0 16px" }}>Tracks &amp; Tags</h2>
              <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                {hack.tags.map(t => (
                  <span key={t} style={{ padding:"5px 12px", background:`${cfg.c}10`, border:`1px solid ${cfg.c}30`, borderRadius:4, fontSize:13, color:cfg.c, fontWeight:500 }}>{t}</span>
                ))}
              </div>
            </div>
          </GlowCard>
        </div>

        {/* RIGHT: sticky register card (order-swapped to appear first on mobile) */}
        <div className="hr-detail-side">
          <GlowCard color={cfg.c}>
            <div style={{ padding:"24px" }}>
              {/* Countdown */}
              <div style={{ textAlign:"center", padding:"16px 0 20px", borderBottom:"1px solid #1C1E2E" }}>
                <div style={{ fontSize:11, color:"#3D4466", letterSpacing:"0.1em", textTransform:"uppercase", fontWeight:600, marginBottom:10 }}>Registration Closes</div>
                <CountdownTimer target={hack.registrationClose}/>
                <div style={{ fontSize:12, color:"#3D4466", marginTop:6 }}>{formatDate(hack.registrationClose)}</div>
              </div>

              {/* Register CTA */}
              <div style={{ padding:"20px 0", borderBottom:"1px solid #1C1E2E" }}>
                <LaserBtn full href={hack.url}>
                  Register Now &nbsp;<ExternalLink size={14}/>
                </LaserBtn>
                {hack.fee === 0
                  ? <div style={{ fontSize:12, color:"#00E676", textAlign:"center", marginTop:8 }}>✓ Free to register</div>
                  : <div style={{ fontSize:12, color:"#6B7A99", textAlign:"center", marginTop:8 }}>₹{hack.fee.toLocaleString("en-IN")} registration fee</div>
                }
              </div>

              {/* Info table */}
              <div style={{ padding:"16px 0" }}>
                {[
                  { label:"Team Size",   val:teamStr },
                  { label:"Mode",        val:hack.loc },
                  { label:"Venue",       val:hack.venue },
                  { label:"Prize Pool",  val:hack.prize || "—" },
                  ...(hack.pb?.first  ? [{ label:"1st Place",  val:hack.pb.first  }] : []),
                  ...(hack.pb?.second ? [{ label:"2nd Place",  val:hack.pb.second }] : []),
                  ...(hack.pb?.third  ? [{ label:"3rd Place",  val:hack.pb.third  }] : []),
                ].map(({ label, val }) => (
                  <div key={label} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"7px 0", borderBottom:"1px solid #1C1E2E11" }}>
                    <span style={{ fontSize:12, color:"#6B7A99" }}>{label}</span>
                    <span style={{ fontSize:13, color:"#F0F4FF", fontWeight:500, textAlign:"right", maxWidth:"55%" }}>{val}</span>
                  </div>
                ))}
              </div>

              {/* Utility actions */}
              <div style={{ paddingTop:16, display:"flex", flexDirection:"column", gap:8 }}>
                {[
                  { icon:<Bell size={14}/>,    label:"Notify me about updates" },
                  { icon:<Share2 size={14}/>,  label:"Share this event" },
                  { icon:<Calendar size={14}/>,label:"Add to calendar (.ics)" },
                ].map(({ icon, label }) => (
                  <button key={label} className="lb"
                    style={{ background:"transparent", border:"1px solid #1C1E2E", borderRadius:6, padding:"9px 14px", color:"#6B7A99", cursor:"pointer", fontSize:13, display:"flex", alignItems:"center", gap:8, width:"100%" }}>
                    {icon}{label}
                  </button>
                ))}
              </div>
            </div>
          </GlowCard>

          {/* Related events hint */}
          <GlowCard color={cfg.c}>
            <div style={{ padding:"18px 20px" }}>
              <div style={{ fontSize:12, color:"#3D4466", letterSpacing:"0.08em", textTransform:"uppercase", fontWeight:600, marginBottom:12 }}>More {cfg.label}s</div>
              {HACKS.filter(h => h.genre === hack.genre && h.id !== hack.id).slice(0,3).map(h => (
                <button key={h.id} onClick={() => navigate("detail", h)} className="lb"
                  style={{ display:"block", width:"100%", background:"transparent", border:"none", textAlign:"left", padding:"8px 0", borderBottom:"1px solid #1C1E2E11", cursor:"pointer" }}>
                  <div style={{ fontSize:13, color:"#F0F4FF", marginBottom:2 }}>{h.title}</div>
                  <div style={{ fontSize:11, color:"#6B7A99" }}>{CL[h.city]} · {formatDate(h.eventStartDate)}</div>
                </button>
              ))}
            </div>
          </GlowCard>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// 14 · ROOT APP
// ═══════════════════════════════════════════════════════════════
export default function HackRadar() {
  const [page,    setPage]    = useState("landing");
  const [selHack, setSelHack] = useState(null);
  const [transitioning, setTransitioning] = useState(false);
  const [transitionKey, setTransitionKey] = useState(0);
  const pendingRef = useRef(null);

  // navigate() no longer swaps the page immediately — it kicks off the radar-burst
  // overlay, which swaps the underlying content while the screen is covered, then
  // fades out. Bumping transitionKey forces a fresh overlay instance (and fresh
  // timers) even if one was already mid-flight, so a quick second click never
  // gets silently dropped.
  const navigate = useCallback((to, hack) => {
    pendingRef.current = { to, hack: hack || null };
    setTransitionKey(k => k + 1);
    setTransitioning(true);
  }, []);

  const handleSwap = useCallback(() => {
    const p = pendingRef.current;
    if (p) {
      setPage(p.to);
      if (p.hack) setSelHack(p.hack);
    }
    window.scrollTo({ top:0, behavior:"auto" });
  }, []);

  const handleDone = useCallback(() => {
    setTransitioning(false);
  }, []);

  const GENRE_PAGE = {
    hackathons:  "HACKATHON",
    ideathons:   "IDEATHON",
    casestudies: "CASE_STUDY",
  };

  return (
    <div style={{ minHeight:"100vh", background:"#050508", color:"#F0F4FF", position:"relative" }}>
      <Styles/>
      <LaserGrid/>
      <Navbar page={page} navigate={navigate}/>

      {page === "landing"    && <LandingPage  navigate={navigate}/>}
      {page === "discover"   && <DiscoveryPage navigate={navigate}/>}
      {page === "detail"     && <DetailPage   hack={selHack} navigate={navigate}/>}
      {GENRE_PAGE[page]      && <DiscoveryPage navigate={navigate} genreFilter={GENRE_PAGE[page]}/>}

      {transitioning && <PageTransitionOverlay key={transitionKey} onSwap={handleSwap} onDone={handleDone}/>}
    </div>
  );
}
