/**
 * prisma/seed.ts
 * Run with: npx prisma db seed
 * Config in package.json: "prisma": { "seed": "ts-node --compiler-options {\"module\":\"CommonJS\"} prisma/seed.ts" }
 *
 * Seeds:
 *   - 12 colleges across Mumbai + Pune
 *   - 20 hackathons (cross-genre, cross-city, realistic data)
 *   - Meilisearch index populated after DB seed
 */

import { PrismaClient, HackathonGenre, LocationType, City, DataSource, HackathonStatus } from "@prisma/client";
import { MeiliSearch } from "meilisearch";

const prisma = new PrismaClient();
const meili  = new MeiliSearch({
  host:   process.env.MEILISEARCH_HOST   ?? "http://localhost:7700",
  apiKey: process.env.MEILISEARCH_API_KEY ?? "masterKey",
});

// ─── Date helpers ─────────────────────────────────────────────────────────────

const NOW   = new Date();
const dPlus = (days: number) => new Date(NOW.getTime() + days * 86_400_000);

function calcStatus(regClose: Date, evStart: Date, evEnd: Date): HackathonStatus {
  const now = Date.now();
  if (now > evEnd.getTime())    return "CLOSED";
  if (now >= evStart.getTime()) return "ONGOING";
  if (now > regClose.getTime()) return "RESULTS_PENDING";
  const daysLeft = (regClose.getTime() - now) / 86_400_000;
  if (daysLeft <= 3)            return "REGISTRATION_CLOSING_SOON";
  return "REGISTRATION_OPEN";
}

function prizeNum(s?: string): number {
  if (!s) return 0;
  return parseInt(s.replace(/[^0-9]/g, "")) || 0;
}

// ─── College data ─────────────────────────────────────────────────────────────

const COLLEGES = [
  { name:"Sardar Patel Institute of Technology", shortName:"SPIT",      city:"MUMBAI" as City, instagramHandle:"@spit_mumbai",    website:"https://spit.ac.in",      latitude:19.1136, longitude:72.8697, coverColor:"#1E40AF" },
  { name:"Veermata Jijabai Technological Institute", shortName:"VJTI", city:"MUMBAI"     as City, instagramHandle:"@vjti_mumbai",    website:"https://vjti.ac.in",      latitude:19.0233, longitude:72.8562, coverColor:"#991B1B" },
  { name:"Dwarkadas J. Sanghvi College of Engineering", shortName:"DJSCE", city:"MUMBAI" as City, instagramHandle:"@djsce_mumbai", website:"https://djsce.ac.in",    latitude:19.1104, longitude:72.8372, coverColor:"#1E3A5F" },
  { name:"KJ Somaiya Institute of Engineering", shortName:"KJSIEIT",   city:"MUMBAI" as City, instagramHandle:"@kjsieit",        website:"https://kjsieit.in",      latitude:19.0726, longitude:72.8926, coverColor:"#7C3AED" },
  { name:"Thadomal Shahani Engineering College",shortName:"TSEC",      city:"MUMBAI" as City, instagramHandle:"@tsecofficial",   website:"https://tsec.edu",        latitude:19.0607, longitude:72.8362, coverColor:"#065F46" },
  { name:"NMIMS Mumbai",                        shortName:"NMIMS",     city:"MUMBAI"     as City, instagramHandle:"@nmims_mumbai",   website:"https://nmims.edu",       latitude:19.1071, longitude:72.8370, coverColor:"#92400E" },
  { name:"SIES Graduate School of Technology",  shortName:"SIES GST",  city:"NAVI_MUMBAI"     as City, instagramHandle:"@siesgst",        website:"https://siesgst.ac.in",   latitude:19.0201, longitude:73.0199, coverColor:"#1D4ED8" },
  { name:"COEP Technological University",       shortName:"COEP",      city:"PUNE"             as City, instagramHandle:"@coep_pune",      website:"https://coep.org.in",     latitude:18.5308, longitude:73.8475, coverColor:"#B45309" },
  { name:"MIT World Peace University",          shortName:"MIT WPU",   city:"PUNE"             as City, instagramHandle:"@mitwpu",         website:"https://mitwpu.edu.in",   latitude:18.5073, longitude:73.8077, coverColor:"#047857" },
  { name:"Symbiosis International University",  shortName:"SIU",       city:"PUNE"             as City, instagramHandle:"@siuofficial",    website:"https://siu.edu.in",      latitude:18.5247, longitude:73.8126, coverColor:"#B91C1C" },
  { name:"Vishwakarma Institute of Technology", shortName:"VIT Pune",  city:"PUNE"             as City, instagramHandle:"@vitpune",        website:"https://vit.edu",         latitude:18.4588, longitude:73.8640, coverColor:"#6D28D9" },
  { name:"Pune Institute of Computer Technology",shortName:"PICT",     city:"PUNE"             as City, instagramHandle:"@pictpune",       website:"https://pict.edu",        latitude:18.4529, longitude:73.8498, coverColor:"#0E7490" },
  // Delhi NCR
  { name:"Indian Institute of Management Delhi", shortName:"IIM Delhi", city:"DELHI"           as City, instagramHandle:"@iimdelhi",       website:"https://iimdelhi.ac.in",  latitude:28.5090, longitude:77.1560, coverColor:"#7C2D12" },
  { name:"Delhi Technological University",       shortName:"DTU",       city:"DELHI"           as City, instagramHandle:"@dtu_delhi",       website:"https://dtu.ac.in",       latitude:28.7500, longitude:77.1180, coverColor:"#1E3A8A" },
];

// ─── Hackathon seed data ───────────────────────────────────────────────────────

const HACKATHONS = [
  {
    slug:"hackspit-2026", title:"HackSPIT 2026",
    shortDescription:"36-hour national hackathon. Build for the future at SPIT Mumbai.",
    fullDescription:`HackSPIT is SPIT's flagship annual hackathon — 36 hours of intense building with 500+ participants across AI/ML, Web3, IoT, and Social Impact tracks.

Theme: "Tech for Bharat" — solutions that scale for India's next billion users. Facilities include 24/7 hacking space, sleeping pods, high-speed internet (1Gbps symmetric), and a mentoring lounge staffed by startup founders from Mumbai's tech ecosystem.

Previous editions have produced startups that went on to raise seed funding. HackSPIT 2025 saw 140 teams from 38 colleges across India.`,
    genre:"HACKATHON" as HackathonGenre, subGenre:"Open Innovation",
    collegeShortName:"SPIT", locationType:"OFFLINE" as LocationType,
    venueName:"SPIT Campus, Andheri West", venueAddress:"Bhavans Campus, Munshi Nagar, Andheri West, Mumbai 400058",
    city:"MUMBAI" as City, latitude:19.1136, longitude:72.8697,
    registrationOpen:dPlus(-20), registrationClose:dPlus(28),
    eventStartDate:dPlus(42), eventEndDate:dPlus(43),
    minTeamSize:2, maxTeamSize:4, soloAllowed:false, registrationFee:0,
    prizeAmount:100000, prizePot:"₹1,00,000", prizeBreakdown:{ first:"₹50,000", second:"₹30,000", third:"₹20,000" },
    registrationUrl:"https://unstop.com/hackathons/hackspit-2026",
    tags:["AI/ML","Web3","IoT","Social Impact","Open Innovation"],
    isFeatured:true, isVerified:true, dataSource:"UNSTOP" as DataSource,
    rounds:[
      { roundNumber:1, name:"Idea Submission", description:"Submit a 10-slide deck describing your problem statement and proposed solution.", startDate:dPlus(10), endDate:dPlus(28), isOnline:true, submissionType:"PPT Deck (10 slides)" },
      { roundNumber:2, name:"Shortlisting",    description:"Top 100 teams selected and notified via email.", startDate:dPlus(31), endDate:dPlus(31), isOnline:true, submissionType:"Results via email" },
      { roundNumber:3, name:"Grand Finale — 36 Hours", description:"On-campus 36-hour hackathon. Sleeping pods, food, and 1Gbps internet provided.", startDate:dPlus(42), endDate:dPlus(43), isOnline:false, submissionType:"Working Prototype + Demo" },
    ],
  },
  {
    slug:"vjti-hackfest-2026", title:"VJTI HackFest 2026",
    shortDescription:"VJTI's premier 48-hour hackathon. Hardware, software, everything.",
    fullDescription:`VJTI HackFest is Veermata Jijabai Technological Institute's annual hackathon — focused on deep tech and hardware+software integration. Tracks include Embedded Systems, Robotics, IoT, and Systems Programming.

VJTI's electronics and mechanical labs are open during the hackathon. Access to oscilloscopes, 3D printers, soldering stations, and Raspberry Pi/Arduino component libraries included for all teams.`,
    genre:"HACKATHON" as HackathonGenre, subGenre:"Deep Tech / Hardware",
    collegeShortName:"VJTI", locationType:"OFFLINE" as LocationType,
    venueName:"VJTI Main Campus", venueAddress:"H.R. Mahajani Road, Matunga East, Mumbai 400019",
    city:"MUMBAI" as City, latitude:19.0233, longitude:72.8562,
    registrationOpen:dPlus(-10), registrationClose:dPlus(44),
    eventStartDate:dPlus(59), eventEndDate:dPlus(61),
    minTeamSize:2, maxTeamSize:5, soloAllowed:false, registrationFee:0,
    prizeAmount:75000, prizePot:"₹75,000", prizeBreakdown:{ first:"₹35,000", second:"₹25,000", third:"₹15,000" },
    registrationUrl:"https://devfolio.co/hackathons/vjti-hackfest-2026",
    tags:["Hardware","Embedded Systems","Robotics","IoT","Systems Programming"],
    isFeatured:true, isVerified:true, dataSource:"DEVFOLIO" as DataSource,
    rounds:[
      { roundNumber:1, name:"Abstract Submission", description:"Submit a 2-page technical abstract with architecture diagram.", startDate:dPlus(20), endDate:dPlus(44), isOnline:true, submissionType:"Technical Abstract PDF" },
      { roundNumber:2, name:"Grand Finale — 48 Hours", description:"On-campus hackathon with full hardware lab access.", startDate:dPlus(59), endDate:dPlus(61), isOnline:false, submissionType:"Working Prototype + Presentation" },
    ],
  },
  {
    slug:"djsce-ideathon-2026", title:"DJ IdeaThon 2026",
    shortDescription:"Pitch your idea. Win without writing a single line of code.",
    fullDescription:`DJ IdeaThon at Dwarkadas J. Sanghvi College of Engineering. No code required — pitch a compelling problem statement to a panel of VCs and industry experts from Mumbai's startup ecosystem.

Domains: EdTech, HealthTech, FinTech, Sustainability, AgriTech. Teams are judged on problem clarity, market size, solution viability, and presentation quality. Top 3 teams get 3-month incubation at the DJ Sanghvi E-Cell incubator.`,
    genre:"IDEATHON" as HackathonGenre, subGenre:"EdTech / HealthTech",
    collegeShortName:"DJSCE", locationType:"HYBRID" as LocationType,
    venueName:"DJSCE Seminar Hall", venueAddress:"Vile Parle West, Mumbai 400056",
    city:"MUMBAI" as City, latitude:19.1104, longitude:72.8372,
    registrationOpen:dPlus(-30), registrationClose:dPlus(2),
    eventStartDate:dPlus(18), eventEndDate:dPlus(18),
    minTeamSize:2, maxTeamSize:4, soloAllowed:true, registrationFee:0,
    prizeAmount:50000, prizePot:"₹50,000", prizeBreakdown:{ first:"₹25,000", second:"₹15,000", third:"₹10,000" },
    registrationUrl:"https://unstop.com/ideathons/dj-ideathon-2026",
    tags:["EdTech","HealthTech","Sustainability","FinTech","No Code Required"],
    isFeatured:false, isVerified:true, dataSource:"UNSTOP" as DataSource,
    rounds:[
      { roundNumber:1, name:"Idea Deck Submission", description:"Submit a 10-slide PDF deck covering problem, solution, market, and team.", startDate:dPlus(-5), endDate:dPlus(2), isOnline:true, submissionType:"PDF Deck (10 slides)" },
      { roundNumber:2, name:"Virtual Presentation", description:"Top 30 teams present online for 5 minutes + Q&A.", startDate:dPlus(11), endDate:dPlus(11), isOnline:true, submissionType:"5-min Zoom Pitch" },
      { roundNumber:3, name:"Grand Finale", description:"Top 10 teams pitch on-campus to a jury of VCs and founders.", startDate:dPlus(18), endDate:dPlus(18), isOnline:false, submissionType:"10-min Pitch + Q&A" },
    ],
  },
  {
    slug:"coep-techtatva-2026", title:"COEP TechTatva 2026",
    shortDescription:"Pune's biggest hackathon. 72 hours, 300+ teams, ₹2L prizes.",
    fullDescription:`TechTatva is COEP Technological University's national hackathon — 72 hours across Smart Cities, Sustainable Energy, Healthcare, Education, Agriculture, and Defence tracks.

Expert mentors from Google, Microsoft, Persistent Systems, and Tata Technologies rotate through the venue. Campus residency (hostel accommodation) available for outstation teams. 3D printing, IoT component library, and cloud credits provided.

TechTatva 2025 had 340 teams from across India. Three past TechTatva projects are now funded startups.`,
    genre:"HACKATHON" as HackathonGenre, subGenre:"Smart City / Sustainability",
    collegeShortName:"COEP", locationType:"OFFLINE" as LocationType,
    venueName:"COEP Main Campus", venueAddress:"Wellesley Road, Shivajinagar, Pune 411005",
    city:"PUNE" as City, latitude:18.5308, longitude:73.8475,
    registrationOpen:dPlus(-7), registrationClose:dPlus(38),
    eventStartDate:dPlus(51), eventEndDate:dPlus(54),
    minTeamSize:3, maxTeamSize:5, soloAllowed:false, registrationFee:0,
    prizeAmount:200000, prizePot:"₹2,00,000", prizeBreakdown:{ first:"₹1,00,000", second:"₹60,000", third:"₹40,000" },
    registrationUrl:"https://devfolio.co/hackathons/coep-techtatva-2026",
    tags:["Smart Cities","Sustainability","HealthTech","Defence","AgriTech","Education"],
    isFeatured:true, isVerified:true, dataSource:"DEVFOLIO" as DataSource,
    rounds:[
      { roundNumber:1, name:"Abstract Submission", description:"2-page technical abstract.", startDate:dPlus(15), endDate:dPlus(38), isOnline:true, submissionType:"2-page PDF Abstract" },
      { roundNumber:2, name:"Virtual Mentoring", description:"Shortlisted teams meet mentors online to refine their approach.", startDate:dPlus(45), endDate:dPlus(48), isOnline:true, submissionType:"Progress Report + Call" },
      { roundNumber:3, name:"Grand Finale — 72 Hours", description:"On-campus 72-hour hackathon at COEP. Food and accommodation provided.", startDate:dPlus(51), endDate:dPlus(54), isOnline:false, submissionType:"Working Product + Pitch Deck" },
    ],
  },
  {
    slug:"symbiosis-bizcase-2026", title:"Symbiosis BizCase 2026",
    shortDescription:"Real cases from top Indian corporates. Strategy, numbers, poise.",
    fullDescription:`Symbiosis BizCase is SIU's premier case competition. Teams get 48 hours to analyze real business challenges from sponsor companies and build a 20-slide boardroom-ready deck.

Past sponsor cases: Deloitte (supply chain optimization), McKinsey (healthcare GTM), HDFC Bank (MSME credit), Tata Motors (EV adoption).

Judged by C-suite executives and management consultants. Scoring: 40% analysis rigor, 30% solution viability, 30% presentation quality.`,
    genre:"CASE_STUDY" as HackathonGenre, subGenre:"Finance / Consulting",
    collegeShortName:"SIU", locationType:"OFFLINE" as LocationType,
    venueName:"Symbiosis Law Campus", venueAddress:"Senapati Bapat Road, Pune 411004",
    city:"PUNE" as City, latitude:18.5247, longitude:73.8126,
    registrationOpen:dPlus(8), registrationClose:dPlus(49),
    eventStartDate:dPlus(65), eventEndDate:dPlus(65),
    minTeamSize:2, maxTeamSize:4, soloAllowed:false, registrationFee:500,
    prizeAmount:40000, prizePot:"₹40,000", prizeBreakdown:{ first:"₹20,000", second:"₹12,000", third:"₹8,000" },
    registrationUrl:"https://unstop.com/case-competitions/symbiosis-bizcase-2026",
    tags:["Strategy","Finance","Marketing","Consulting","Operations","Management"],
    isFeatured:false, isVerified:true, dataSource:"UNSTOP" as DataSource,
    rounds:[
      { roundNumber:1, name:"Case Submission (48 Hours)", description:"Receive case on Friday 9 AM, submit by Sunday 9 AM.", startDate:dPlus(62), endDate:dPlus(64), isOnline:true, submissionType:"20-slide PPT + Executive Summary" },
      { roundNumber:2, name:"Final Presentation", description:"Top 8 teams present to a panel of corporate judges.", startDate:dPlus(65), endDate:dPlus(65), isOnline:false, submissionType:"Boardroom Presentation + Q&A" },
    ],
  },
  {
    slug:"kjsieit-datadiven-2026", title:"KJ DataDriven 2026",
    shortDescription:"Real datasets. Real impact. Predict, classify, win.",
    fullDescription:`KJ DataDriven is KJ Somaiya SIEIT's 2-day datathon where teams tackle curated datasets from Indian fintech and agritech domains. Build end-to-end ML pipelines, deliver insights, and present actionable models.

Dataset domains: crop yield prediction (AgriTech), loan default risk (FinTech), urban traffic pattern clustering (Smart Cities). All datasets are anonymized and cleared for use. Python, R, and Julia are all accepted.`,
    genre:"DATATHON" as HackathonGenre, subGenre:"ML / Analytics",
    collegeShortName:"KJSIEIT", locationType:"OFFLINE" as LocationType,
    venueName:"KJ Somaiya Campus", venueAddress:"Eastern Highway, Sion, Mumbai 400022",
    city:"MUMBAI" as City, latitude:19.0726, longitude:72.8926,
    registrationOpen:dPlus(-7), registrationClose:dPlus(18),
    eventStartDate:dPlus(33), eventEndDate:dPlus(34),
    minTeamSize:2, maxTeamSize:3, soloAllowed:true, registrationFee:200,
    prizeAmount:60000, prizePot:"₹60,000", prizeBreakdown:{ first:"₹30,000", second:"₹20,000", third:"₹10,000" },
    registrationUrl:"https://hackerearth.com/challenges/hackathon/kj-datadriven-2026",
    tags:["Machine Learning","Python","FinTech","Data Visualization","AgriTech"],
    isFeatured:false, isVerified:true, dataSource:"HACKEREARTH" as DataSource,
    rounds:[
      { roundNumber:1, name:"Dataset Exploration Phase", description:"Teams receive 3 datasets and explore, clean, and model overnight.", startDate:dPlus(33), endDate:dPlus(33), isOnline:false, submissionType:"Jupyter Notebook" },
      { roundNumber:2, name:"Model Presentation", description:"Each team presents their pipeline, findings, and business recommendations.", startDate:dPlus(34), endDate:dPlus(34), isOnline:false, submissionType:"Live Demo + 15-min Q&A" },
    ],
  },
  {
    slug:"nmims-designx-2026", title:"NMIMS DesignX 2026",
    shortDescription:"UI/UX marathon. Solve user problems with design, not code.",
    fullDescription:`DesignX is NMIMS's annual design sprint challenge. Teams tackle UX problems assigned by sponsor companies — past sponsors include Meesho, Zepto, and Razorpay.

No coding required. Focus on user research, journey mapping, wireframing, and high-fidelity Figma prototyping. Teams must conduct at least 3 user interviews during the sprint and document their research process.

Judged on: Research depth, problem framing, visual design, prototype fidelity, and pitch quality.`,
    genre:"DESIGN_SPRINT" as HackathonGenre, subGenre:"UI/UX / Product Design",
    collegeShortName:"NMIMS", locationType:"HYBRID" as LocationType,
    venueName:"NMIMS Vile Parle Campus", venueAddress:"Vile Parle West, Mumbai 400056",
    city:"MUMBAI" as City, latitude:19.1071, longitude:72.8370,
    registrationOpen:dPlus(-2), registrationClose:dPlus(23),
    eventStartDate:dPlus(36), eventEndDate:dPlus(36),
    minTeamSize:2, maxTeamSize:3, soloAllowed:true, registrationFee:0,
    prizeAmount:25000, prizePot:"₹25,000", prizeBreakdown:{ first:"₹12,000", second:"₹8,000", third:"₹5,000" },
    registrationUrl:"https://unstop.com/design-competitions/nmims-designx-2026",
    tags:["UI/UX","Figma","User Research","Product Design","No Code"],
    isFeatured:false, isVerified:true, dataSource:"UNSTOP" as DataSource,
    rounds:[
      { roundNumber:1, name:"Brief Drop + 36-Hour Sprint", description:"Brief revealed at 9 AM. Teams submit by 9 PM next day.", startDate:dPlus(34), endDate:dPlus(35), isOnline:true, submissionType:"Figma Prototype Link + Research Documentation" },
      { roundNumber:2, name:"Design Critique Session", description:"10-minute walkthrough of design decisions to a panel.", startDate:dPlus(36), endDate:dPlus(36), isOnline:false, submissionType:"Live Figma walkthrough" },
    ],
  },
  {
    slug:"sies-buildblitz-2026", title:"SIES BuildBlitz 2026",
    shortDescription:"Build it in 8 hours. Ship, demo, repeat. No excuses.",
    fullDescription:`BuildBlitz by SIES Graduate School of Technology — 8 hours to conceptualize, build, and demo a working product. Problem statements revealed at 9 AM; demos begin at 5 PM.

Beginner-friendly with dedicated mentor support. All tech stacks welcome. Great for first-time hackathon participants. API credits from Razorpay, Twilio, and AWS provided. Certificates for all participants.`,
    genre:"BUILD_SPRINT" as HackathonGenre, subGenre:"Web / App / Bot",
    collegeShortName:"SIES GST", locationType:"OFFLINE" as LocationType,
    venueName:"SIES GST Campus, Nerul", venueAddress:"Plot 1-E, Sector V, Nerul, Navi Mumbai 400706",
    city:"NAVI_MUMBAI" as City, latitude:19.0201, longitude:73.0199,
    registrationOpen:dPlus(-6), registrationClose:dPlus(13),
    eventStartDate:dPlus(20), eventEndDate:dPlus(20),
    minTeamSize:2, maxTeamSize:4, soloAllowed:false, registrationFee:0,
    prizeAmount:15000, prizePot:"₹15,000", prizeBreakdown:{ first:"₹8,000", second:"₹4,000", third:"₹3,000" },
    registrationUrl:"https://devfolio.co/hackathons/sies-buildblitz-2026",
    tags:["Beginner Friendly","Web Dev","App Dev","8-Hour Sprint","API Integration"],
    isFeatured:false, isVerified:true, dataSource:"DEVFOLIO" as DataSource,
    rounds:[
      { roundNumber:1, name:"Build Sprint — 8 Hours", description:"Build and ship in one day. Problem statements revealed at 9 AM sharp.", startDate:dPlus(20), endDate:dPlus(20), isOnline:false, submissionType:"Live Demo + 3-min Pitch" },
    ],
  },
  {
    slug:"tsec-codestorm-2026", title:"TSEC CodeStorm 2026",
    shortDescription:"DSA meets system design. Individual and team tracks.",
    fullDescription:`CodeStorm by Thadomal Shahani Engineering College features individual DSA rounds (LeetCode-style) and team system design challenges. Problem sets crafted by TSEC alumni at Google, Microsoft, and Atlassian.

Individual track: 3 DSA problems in 90 minutes (rated contest on HackerEarth).
Team track: Real-world system design problem — design, whiteboard, and defend your architecture.`,
    genre:"CODING_CONTEST" as HackathonGenre, subGenre:"DSA / System Design",
    collegeShortName:"TSEC", locationType:"OFFLINE" as LocationType,
    venueName:"TSEC Campus", venueAddress:"S.V. Road, Bandra West, Mumbai 400050",
    city:"MUMBAI" as City, latitude:19.0607, longitude:72.8362,
    registrationOpen:dPlus(-12), registrationClose:dPlus(3),
    eventStartDate:dPlus(16), eventEndDate:dPlus(16),
    minTeamSize:1, maxTeamSize:3, soloAllowed:true, registrationFee:0,
    prizeAmount:30000, prizePot:"₹30,000", prizeBreakdown:{ first:"₹15,000", second:"₹10,000", third:"₹5,000" },
    registrationUrl:"https://hackerearth.com/challenges/hackathon/tsec-codestorm-2026",
    tags:["DSA","Competitive Programming","System Design","C++","Python","Java"],
    isFeatured:false, isVerified:true, dataSource:"HACKEREARTH" as DataSource,
    rounds:[
      { roundNumber:1, name:"Online Qualifier (Rated)", description:"3 DSA problems in 90 minutes on HackerEarth. Top 50 individuals and 20 teams advance.", startDate:dPlus(3), endDate:dPlus(3), isOnline:true, submissionType:"HackerEarth Rated Submission" },
      { roundNumber:2, name:"On-Campus Finals", description:"Individual: 3-hour coding contest. Team: System design whiteboard challenge.", startDate:dPlus(16), endDate:dPlus(16), isOnline:false, submissionType:"Live Coding + Whiteboard" },
    ],
  },
  {
    slug:"devfolio-buildathonx-mumbai-2026", title:"Devfolio BuildathonX Mumbai 2026",
    shortDescription:"Community hackathon by Devfolio. Powered by builders, for builders.",
    fullDescription:`BuildathonX Mumbai is Devfolio's city-level hackathon series — 36 hours of community-driven building at a premium co-working venue in Andheri.

Beginner-friendly with dedicated mentor tracks for first-timers. All stacks welcome. Devfolio project credits, AWS credits ($500/team), and SaaS tool sponsorships (Notion, Figma, Linear) for all participants.

Web3 track: Additional Polygon and Ethereum Foundation prizes. Open Innovation track: No restrictions — build anything you believe in.`,
    genre:"HACKATHON" as HackathonGenre, subGenre:"Open Source / Web3",
    collegeShortName:undefined, locationType:"OFFLINE" as LocationType,
    venueName:"Awfis Space Solutions, Andheri", venueAddress:"Infiniti Mall, 2nd Floor, Andheri West, Mumbai 400053",
    city:"MUMBAI" as City, latitude:19.1360, longitude:72.8296,
    registrationOpen:dPlus(-7), registrationClose:dPlus(26),
    eventStartDate:dPlus(42), eventEndDate:dPlus(43),
    minTeamSize:1, maxTeamSize:4, soloAllowed:true, registrationFee:0,
    prizeAmount:150000, prizePot:"₹1,50,000", prizeBreakdown:{ first:"₹75,000", second:"₹45,000", third:"₹30,000", web3:"₹25,000 Polygon Prize" },
    registrationUrl:"https://devfolio.co/hackathons/buildathonx-mumbai-2026",
    tags:["Open Source","Web3","DeFi","Beginner Friendly","Community"],
    isFeatured:true, isVerified:true, dataSource:"DEVFOLIO" as DataSource,
    rounds:[
      { roundNumber:1, name:"Open Hackathon — 36 Hours", description:"Show up, build, submit. Judging starts at 10 PM on Day 2.", startDate:dPlus(42), endDate:dPlus(43), isOnline:false, submissionType:"Devfolio Project Submission" },
    ],
  },
  {
    slug:"mit-wpu-innovision-2026", title:"MIT WPU InnoVision 2026",
    shortDescription:"Turn social challenges into scalable solutions.",
    fullDescription:`InnoVision at MIT World Peace University focuses on UN Sustainable Development Goals. Teams pitch innovative solutions to civic, social, and environmental challenges.

Domains aligned with SDGs: Clean Energy, Quality Education, Zero Hunger, Good Health, Sustainable Cities, Climate Action. Top 3 teams receive 3-month incubation support at MIT WPU's i2e Innovation Hub, including mentorship, workspace, and seed funding access.`,
    genre:"IDEATHON" as HackathonGenre, subGenre:"Social Impact / SDG",
    collegeShortName:"MIT WPU", locationType:"OFFLINE" as LocationType,
    venueName:"MIT WPU Campus", venueAddress:"Paud Road, Kothrud, Pune 411038",
    city:"PUNE" as City, latitude:18.5073, longitude:73.8077,
    registrationOpen:dPlus(-21), registrationClose:dPlus(1),
    eventStartDate:dPlus(13), eventEndDate:dPlus(13),
    minTeamSize:2, maxTeamSize:4, soloAllowed:true, registrationFee:0,
    prizeAmount:30000, prizePot:"₹30,000", prizeBreakdown:{ first:"₹15,000", second:"₹10,000", third:"₹5,000" },
    registrationUrl:"https://unstop.com/ideathons/mit-wpu-innovision-2026",
    tags:["SDG","Social Impact","Sustainability","Urban","Climate","Education"],
    isFeatured:false, isVerified:true, dataSource:"UNSTOP" as DataSource,
    rounds:[
      { roundNumber:1, name:"Concept Note", description:"1-page concept note covering problem, target audience, and proposed solution.", startDate:dPlus(-3), endDate:dPlus(1), isOnline:true, submissionType:"1-page PDF + 2-min video" },
      { roundNumber:2, name:"Pitch Day", description:"Top 15 teams pitch in-person for 7 minutes with Q&A.", startDate:dPlus(13), endDate:dPlus(13), isOnline:false, submissionType:"7-min Pitch + Poster" },
    ],
  },
  {
    slug:"vit-pune-openinnovate-2026", title:"VIT Pune OpenInnovate 2026",
    shortDescription:"No boundaries. Any domain, any stack, any idea.",
    fullDescription:`OpenInnovate at Vishwakarma Institute of Technology is fully open-domain. Teams tackle any problem from gaming to govtech. The only rule: build something real that solves a genuine problem.

Judges include startup founders from Pune's tech ecosystem (Pune Startup Ecosystem network), VCs from Kalaari Capital and Blume Ventures, and product leaders from top Pune tech companies (Persistent, Cummins, KPIT).`,
    genre:"OPEN_INNOVATION" as HackathonGenre, subGenre:"Cross-Domain",
    collegeShortName:"VIT Pune", locationType:"OFFLINE" as LocationType,
    venueName:"VIT Campus, Bibwewadi", venueAddress:"Upper Indiranagar, Bibwewadi, Pune 411037",
    city:"PUNE" as City, latitude:18.4588, longitude:73.8640,
    registrationOpen:dPlus(9), registrationClose:dPlus(54),
    eventStartDate:dPlus(71), eventEndDate:dPlus(72),
    minTeamSize:2, maxTeamSize:4, soloAllowed:false, registrationFee:100,
    prizeAmount:50000, prizePot:"₹50,000", prizeBreakdown:{ first:"₹25,000", second:"₹15,000", third:"₹10,000" },
    registrationUrl:"https://devfolio.co/hackathons/vit-pune-openinnovate-2026",
    tags:["Open Domain","Startup","GovTech","AgriTech","GameDev","FinTech"],
    isFeatured:false, isVerified:true, dataSource:"DEVFOLIO" as DataSource,
    rounds:[
      { roundNumber:1, name:"Idea Validation", description:"Submit a 1-page problem statement and proposed approach.", startDate:dPlus(44), endDate:dPlus(54), isOnline:true, submissionType:"1-page Problem Statement" },
      { roundNumber:2, name:"Open Hackathon — 24 Hours", description:"Build a working demo on campus.", startDate:dPlus(71), endDate:dPlus(72), isOnline:false, submissionType:"Live Product Demo" },
    ],
  },
  {
    slug:"coep-coderush-2026", title:"COEP CodeRush 2026",
    shortDescription:"Individual coding excellence. COEP's speed-coding championship.",
    fullDescription:`CodeRush is COEP's annual competitive programming championship. Problem sets crafted by COEP alumni at Google, Microsoft, Amazon, and Flipkart.

Individual track only. 5 problems in 3 hours. Problems range from basic (greedy/sorting) to advanced (graph theory, DP, segment trees). The top 10 individuals solve an additional whiteboard system design problem in Round 2.`,
    genre:"CODING_CONTEST" as HackathonGenre, subGenre:"Competitive Programming",
    collegeShortName:"COEP", locationType:"OFFLINE" as LocationType,
    venueName:"COEP CS Lab Block", venueAddress:"Wellesley Road, Shivajinagar, Pune 411005",
    city:"PUNE" as City, latitude:18.5308, longitude:73.8475,
    registrationOpen:dPlus(-2), registrationClose:dPlus(16),
    eventStartDate:dPlus(23), eventEndDate:dPlus(23),
    minTeamSize:1, maxTeamSize:2, soloAllowed:true, registrationFee:0,
    prizeAmount:40000, prizePot:"₹40,000", prizeBreakdown:{ first:"₹20,000", second:"₹12,000", third:"₹8,000" },
    registrationUrl:"https://hackerrank.com/coep-coderush-2026",
    tags:["DSA","C++","Python","Graph Theory","Dynamic Programming","Greedy"],
    isFeatured:false, isVerified:true, dataSource:"HACKEREARTH" as DataSource,
    rounds:[
      { roundNumber:1, name:"Online Qualifier", description:"3-hour rated contest on HackerRank. Top 50 advance.", startDate:dPlus(16), endDate:dPlus(16), isOnline:true, submissionType:"HackerRank Submission" },
      { roundNumber:2, name:"On-Campus Finals", description:"3-hour coding contest + whiteboard system design for finalists.", startDate:dPlus(23), endDate:dPlus(23), isOnline:false, submissionType:"3-hour Contest + Whiteboard" },
    ],
  },
  {
    slug:"pict-bizcase-2026", title:"PICT BizCase 2026",
    shortDescription:"Pune's top case challenge. Real problems from real corporates.",
    fullDescription:`PICT BizCase is hosted by Pune Institute of Computer Technology. Past editions had cases from Zomato, Ather Energy, SBI Cards, and Reliance Retail.

Teams receive the case brief 24 hours before the final presentation. Strategic thinking + data analysis + presentation skill = win. Eligible domains: tech companies, startups, and traditional businesses undergoing digital transformation.`,
    genre:"CASE_STUDY" as HackathonGenre, subGenre:"Business Strategy / Digital",
    collegeShortName:"PICT", locationType:"OFFLINE" as LocationType,
    venueName:"PICT Auditorium", venueAddress:"Trimurti Chowk, Dhankawadi, Pune 411043",
    city:"PUNE" as City, latitude:18.4529, longitude:73.8498,
    registrationOpen:dPlus(18), registrationClose:dPlus(59),
    eventStartDate:dPlus(75), eventEndDate:dPlus(75),
    minTeamSize:2, maxTeamSize:4, soloAllowed:false, registrationFee:250,
    prizeAmount:25000, prizePot:"₹25,000", prizeBreakdown:{ first:"₹12,000", second:"₹8,000", third:"₹5,000" },
    registrationUrl:"https://unstop.com/case-competitions/pict-bizcase-2026",
    tags:["Business Strategy","Marketing","Growth Hacking","Digital Transformation"],
    isFeatured:false, isVerified:true, dataSource:"UNSTOP" as DataSource,
    rounds:[
      { roundNumber:1, name:"Case Analysis (24 Hours)", description:"Receive brief on Day 0, submit 15-slide deck by Day 1 at noon.", startDate:dPlus(73), endDate:dPlus(74), isOnline:true, submissionType:"15-slide Deck" },
      { roundNumber:2, name:"Final Presentation", description:"10 teams present boardroom-style to corporate panel.", startDate:dPlus(75), endDate:dPlus(75), isOnline:false, submissionType:"Boardroom Presentation + Q&A" },
    ],
  },
  {
    slug:"somaiya-design-challenge-2026", title:"Somaiya Design Challenge 2026",
    shortDescription:"36 hours to define, design, and prototype.",
    fullDescription:`The Somaiya Design Challenge is KJ Somaiya College of Engineering's annual UI/UX competition. Teams conduct user interviews, build journey maps, create information architectures, and deliver high-fidelity Figma prototypes for a real brief from a sponsor company.

Past briefs: redesign of a government e-service portal, B2B dashboard for MSME lending, consumer app for tier-2 city users. Figma licenses and Adobe Creative Cloud access provided during the sprint.`,
    genre:"DESIGN_SPRINT" as HackathonGenre, subGenre:"Product Design / UX Research",
    collegeShortName:"KJSIEIT", locationType:"OFFLINE" as LocationType,
    venueName:"KJ Somaiya Campus", venueAddress:"Vidyavihar East, Mumbai 400077",
    city:"MUMBAI" as City, latitude:19.0726, longitude:72.8926,
    registrationOpen:dPlus(3), registrationClose:dPlus(30),
    eventStartDate:dPlus(44), eventEndDate:dPlus(45),
    minTeamSize:2, maxTeamSize:3, soloAllowed:false, registrationFee:0,
    prizeAmount:30000, prizePot:"₹30,000", prizeBreakdown:{ first:"₹15,000", second:"₹10,000", third:"₹5,000" },
    registrationUrl:"https://unstop.com/design-competitions/somaiya-design-challenge-2026",
    tags:["Figma","UX Research","User Interviews","Information Architecture","Prototype"],
    isFeatured:false, isVerified:true, dataSource:"UNSTOP" as DataSource,
    rounds:[
      { roundNumber:1, name:"Brief Drop + 36-Hour Sprint", description:"Brief revealed at 9 AM on Day 1. Submit Figma link + research deck by 9 PM Day 2.", startDate:dPlus(44), endDate:dPlus(45), isOnline:false, submissionType:"Figma Prototype + Research Documentation" },
    ],
  },
  {
    slug:"sit-datashark-2026", title:"SIT DataShark 2026",
    shortDescription:"Crunch numbers. Surface insights. Win. 24-hour data sprint.",
    fullDescription:`DataShark at Symbiosis Institute of Technology challenges teams on surprise datasets from Indian healthcare and logistics sectors. Teams must visualize insights, deploy a predictive model, and present business recommendations in 24 hours.

Datasets released at 10 AM. Submissions by 10 AM next day. Judged on: data cleaning approach, model accuracy, visualization quality, and business actionability of insights.`,
    genre:"DATATHON" as HackathonGenre, subGenre:"Healthcare / Logistics",
    collegeShortName:"SIU", locationType:"OFFLINE" as LocationType,
    venueName:"SIT Campus, Lavale", venueAddress:"Lavale Hill Top, Mulshi, Pune 412115",
    city:"PUNE" as City, latitude:18.5460, longitude:73.7209,
    registrationOpen:dPlus(-14), registrationClose:dPlus(2),
    eventStartDate:dPlus(13), eventEndDate:dPlus(14),
    minTeamSize:2, maxTeamSize:3, soloAllowed:false, registrationFee:0,
    prizeAmount:20000, prizePot:"₹20,000", prizeBreakdown:{ first:"₹10,000", second:"₹6,000", third:"₹4,000" },
    registrationUrl:"https://unstop.com/datathons/sit-datashark-2026",
    tags:["Data Science","Python","Visualization","Healthcare","Logistics","Pandas"],
    isFeatured:false, isVerified:true, dataSource:"UNSTOP" as DataSource,
    rounds:[
      { roundNumber:1, name:"Data Sprint — 24 Hours", description:"Surprise dataset at 10 AM. Submit notebook + slides by 10 AM next day.", startDate:dPlus(13), endDate:dPlus(14), isOnline:false, submissionType:"Jupyter Notebook + 10-slide Deck" },
    ],
  },
  {
    slug:"nmims-navi-ideaverse-2026", title:"NMIMS Ideaverse 2026",
    shortDescription:"Navi Mumbai's biggest ideathon. From campus to the boardroom.",
    fullDescription:`NMIMS Navi Mumbai's Ideaverse focuses on sustainable business models and social entrepreneurship. Teams pitch scalable ideas with clear revenue models and go-to-market strategies.

Top 3 teams get invited to a 3-month incubation programme with NMIMS's startup cell, including mentorship, co-working space access, and connections to the Mumbai investor community.`,
    genre:"IDEATHON" as HackathonGenre, subGenre:"Social Enterprise / Business Model",
    collegeShortName:undefined, locationType:"OFFLINE" as LocationType,
    venueName:"NMIMS Navi Mumbai Campus", venueAddress:"Dr. Bhanuben Nanavati Road, Nerul, Navi Mumbai 400706",
    city:"NAVI_MUMBAI" as City, latitude:19.0330, longitude:73.0235,
    registrationOpen:dPlus(0), registrationClose:dPlus(33),
    eventStartDate:dPlus(47), eventEndDate:dPlus(47),
    minTeamSize:2, maxTeamSize:4, soloAllowed:false, registrationFee:0,
    prizeAmount:35000, prizePot:"₹35,000", prizeBreakdown:{ first:"₹18,000", second:"₹10,000", third:"₹7,000" },
    registrationUrl:"https://unstop.com/ideathons/nmims-ideaverse-2026",
    tags:["Social Enterprise","Business Model","Revenue Model","Incubation","Sustainability"],
    isFeatured:false, isVerified:true, dataSource:"UNSTOP" as DataSource,
    rounds:[
      { roundNumber:1, name:"Concept Note", description:"Submit a business model canvas + 2-min elevator pitch video.", startDate:dPlus(20), endDate:dPlus(33), isOnline:true, submissionType:"Business Canvas + 2-min Video" },
      { roundNumber:2, name:"Semi-Finals", description:"Top 20 teams present online for 10 minutes each.", startDate:dPlus(40), endDate:dPlus(40), isOnline:true, submissionType:"10-min Virtual Presentation" },
      { roundNumber:3, name:"Grand Pitch Day", description:"Top 8 teams pitch in-person to a panel including VCs and NMIMS alumni investors.", startDate:dPlus(47), endDate:dPlus(47), isOnline:false, submissionType:"15-min Pitch to Investors" },
    ],
  },
  {
    slug:"iitb-datachallenge-2026", title:"IIT Bombay Techfest DataChallenge 2026",
    shortDescription:"Asia's largest techfest. ₹3L prizes. Bring your best model.",
    fullDescription:`The IIT Bombay Techfest DataChallenge is held at Techfest — Asia's largest science & technology festival. Real-world datasets from fintech, logistics, and healthcare, provided by sponsor companies.

Kaggle-style leaderboard during qualification round. Top 20 teams invited to IIT Bombay's Powai campus for the final presentation. Jury includes IIT Bombay professors and data science leads from top product companies.`,
    genre:"DATATHON" as HackathonGenre, subGenre:"Advanced ML / Deep Learning",
    collegeShortName:undefined, locationType:"HYBRID" as LocationType,
    venueName:"IIT Bombay Main Campus", venueAddress:"Powai, Mumbai 400076",
    city:"MUMBAI" as City, latitude:19.1330, longitude:72.9178,
    registrationOpen:dPlus(70), registrationClose:dPlus(130),
    eventStartDate:dPlus(156), eventEndDate:dPlus(158),
    minTeamSize:1, maxTeamSize:4, soloAllowed:true, registrationFee:300,
    prizeAmount:300000, prizePot:"₹3,00,000", prizeBreakdown:{ first:"₹1,50,000", second:"₹1,00,000", third:"₹50,000" },
    registrationUrl:"https://techfest.org/competitions/datachallenge-2026",
    tags:["Deep Learning","NLP","Computer Vision","Kaggle-Style","Leaderboard","IIT Bombay"],
    isFeatured:false, isVerified:true, dataSource:"MANUAL" as DataSource,
    rounds:[
      { roundNumber:1, name:"Online Leaderboard Qualifier", description:"3-month online competition on a private Kaggle-style platform. Top 20 teams advance.", startDate:dPlus(80), endDate:dPlus(130), isOnline:true, submissionType:"Model Submission (Platform)" },
      { roundNumber:2, name:"On-Campus Finals", description:"Top 20 teams present at IIT Bombay during Techfest.", startDate:dPlus(156), endDate:dPlus(158), isOnline:false, submissionType:"Presentation + Code Review" },
    ],
  },
  {
    slug:"manipal-mumbai-hackblitz-2026", title:"Manipal Mumbai HackBlitz 2026",
    shortDescription:"8-hour micro hackathon. Speed, execution, innovation.",
    fullDescription:`HackBlitz by Manipal University Mumbai is an intense 8-hour build competition designed for beginners and sophomore developers. All domains welcome — Mobile App, Web App, Bot/Automation, or any creative build.

Certificates for all participants. AWS credits and Postman workspace access provided. Great entry point for students participating in their first hackathon.`,
    genre:"BUILD_SPRINT" as HackathonGenre, subGenre:"Beginner Friendly",
    collegeShortName:undefined, locationType:"OFFLINE" as LocationType,
    venueName:"Manipal University Mumbai Campus", venueAddress:"Dr. Pillai College Area, Chembur, Mumbai 400071",
    city:"MUMBAI" as City, latitude:19.0544, longitude:72.9005,
    registrationOpen:dPlus(-12), registrationClose:dPlus(1),
    eventStartDate:dPlus(6), eventEndDate:dPlus(6),
    minTeamSize:2, maxTeamSize:3, soloAllowed:false, registrationFee:0,
    prizeAmount:20000, prizePot:"₹20,000", prizeBreakdown:{ first:"₹10,000", second:"₹6,000", third:"₹4,000" },
    registrationUrl:"https://devfolio.co/hackathons/manipal-hackblitz-2026",
    tags:["Beginner Friendly","Mobile","Web","Automation","First Hackathon"],
    isFeatured:false, isVerified:false, dataSource:"DEVFOLIO" as DataSource,
    rounds:[
      { roundNumber:1, name:"Build Sprint — 8 Hours", description:"9 AM briefing, 5 PM demos. Mentors available throughout.", startDate:dPlus(6), endDate:dPlus(6), isOnline:false, submissionType:"Live Demo + 3-min Pitch" },
    ],
  },
  {
    slug:"kjsieit-hackfest-2026", title:"KJSIEIT HackFest 2026",
    shortDescription:"48-hour national hackathon. Re-imagine governance through tech.",
    fullDescription:`HackFest by KJ Somaiya Institute of Engineering & Information Technology — 48-hour national hackathon. Theme: "Re-imagining Governance Through Technology."

Categories: Smart Cities (urban mobility, waste management), Digital Judiciary (e-courts, legal aid), Financial Inclusion (rural banking, UPI for agriculture), and Public Health Infrastructure (telemedicine, last-mile delivery). Blockchain-specific prize track sponsored by the Ethereum Foundation.`,
    genre:"HACKATHON" as HackathonGenre, subGenre:"GovTech / Civic Tech",
    collegeShortName:"KJSIEIT", locationType:"OFFLINE" as LocationType,
    venueName:"KJSIEIT Campus, Sion", venueAddress:"Eastern Highway, Sion, Mumbai 400022",
    city:"MUMBAI" as City, latitude:19.0393, longitude:72.8607,
    registrationOpen:dPlus(23), registrationClose:dPlus(70),
    eventStartDate:dPlus(84), eventEndDate:dPlus(86),
    minTeamSize:2, maxTeamSize:4, soloAllowed:false, registrationFee:0,
    prizeAmount:80000, prizePot:"₹80,000", prizeBreakdown:{ first:"₹40,000", second:"₹25,000", third:"₹15,000", blockchain:"₹10,000 Ethereum Track" },
    registrationUrl:"https://devfolio.co/hackathons/kjsieit-hackfest-2026",
    tags:["GovTech","Civic Tech","Smart City","Blockchain","Ethereum","Financial Inclusion"],
    isFeatured:false, isVerified:true, dataSource:"DEVFOLIO" as DataSource,
    rounds:[
      { roundNumber:1, name:"Idea Submission", description:"5-slide deck describing problem, approach, and tech stack.", startDate:dPlus(50), endDate:dPlus(70), isOnline:true, submissionType:"Idea Deck (5 slides)" },
      { roundNumber:2, name:"Team Confirmation", description:"Shortlisted teams confirmed via email with venue details.", startDate:dPlus(77), endDate:dPlus(77), isOnline:true, submissionType:"Shortlist Announced" },
      { roundNumber:3, name:"Grand Finale — 48 Hours", description:"On-campus 48-hour hackathon.", startDate:dPlus(84), endDate:dPlus(86), isOnline:false, submissionType:"Working MVP + Demo + Pitch" },
    ],
  },
];

// ─── Meilisearch index setup ───────────────────────────────────────────────────

async function setupMeilisearch(): Promise<void> {
  const index = meili.index("hackathons");

  await index.updateSettings({
    searchableAttributes: ["title","organizer","shortDescription","tags","subGenre","venueName"],
    filterableAttributes:  ["genre","city","locationType","status","registrationFee","isFeatured","isVerified"],
    sortableAttributes:    ["registrationClose","eventStartDate","prizeAmount","createdAt"],
    typoTolerance: {
      enabled: true,
      minWordSizeForTypos: { oneTypo: 4, twoTypos: 8 },
    },
    faceting: {
      maxValuesPerFacet: 20,
    },
  });

  console.log("[meili] Index settings configured");
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  console.log("🌱 Starting HackRadar seed...");

  // Wipe existing data (dev only)
  await prisma.notification.deleteMany();
  await prisma.round.deleteMany();
  await prisma.hackathon.deleteMany();
  await prisma.college.deleteMany();
  console.log("🧹 Cleared existing data");

  // Seed colleges
  const collegeMap = new Map<string, string>();
  // shortName -> full college name, used to fill each hackathon's required
  // `organizer` field (no entry in HACKATHONS carries one of its own).
  const collegeNames = new Map<string, string>();

  for (const c of COLLEGES) {
    const col = await prisma.college.create({ data: c });
    collegeMap.set(c.shortName, col.id);
    collegeNames.set(c.shortName, c.name);
    console.log(`  ✓ College: ${c.shortName}`);
  }

  // Seed hackathons
  const meiliDocs: object[] = [];
  for (const h of HACKATHONS) {
    const { rounds, collegeShortName, ...hackData } = h;
    const regClose = hackData.registrationClose;
    const evStart  = hackData.eventStartDate;
    const evEnd    = hackData.eventEndDate;
    // Resolve first so the id is a plain string: Map.get is possibly-undefined,
    // and connecting the relation (rather than setting the collegeId scalar)
    // keeps this on Prisma's checked CreateInput branch, which nested
    // `rounds.create` already commits us to.
    const collegeId = collegeShortName ? collegeMap.get(collegeShortName) : undefined;

    // No HACKATHONS entry sets `organizer`, which the schema requires. Derive it
    // from the college that runs the event; the four entries with no college
    // (collegeShortName: undefined) fall back to the source platform, which is
    // right for the Devfolio listing but a placeholder for the other three —
    // set a real organizer on those when you have one.
    const organizer =
      (collegeShortName ? collegeNames.get(collegeShortName) ?? collegeShortName : undefined)
      ?? (hackData.dataSource.charAt(0) + hackData.dataSource.slice(1).toLowerCase());

    const created = await prisma.hackathon.create({
      data: {
        ...hackData,
        organizer,
        status:  calcStatus(regClose, evStart, evEnd),
        prizeAmount: hackData.prizeAmount,
        ...(collegeId ? { college: { connect: { id: collegeId } } } : {}),
        rounds: { create: rounds },
      },
    });

    meiliDocs.push({
      id:               created.id,
      slug:             created.slug,
      title:            created.title,
      shortDescription: created.shortDescription,
      organizer:        created.organizer,
      genre:            created.genre,
      subGenre:         created.subGenre,
      city:             created.city,
      locationType:     created.locationType,
      status:           created.status,
      tags:             created.tags,
      registrationFee:  created.registrationFee,
      prizeAmount:      created.prizeAmount,
      prizePot:         created.prizePot,
      registrationClose:created.registrationClose.getTime(),
      eventStartDate:   created.eventStartDate.getTime(),
      isFeatured:       created.isFeatured,
      isVerified:       created.isVerified,
      ...(created.latitude && created.longitude
        ? { _geo: { lat: created.latitude, lng: created.longitude } }
        : {}),
    });

    console.log(`  ✓ Hackathon: ${created.title} [${created.status}]`);
  }

  // Index into Meilisearch
  try {
    await setupMeilisearch();
    const index = meili.index("hackathons");
    await index.addDocuments(meiliDocs, { primaryKey: "id" });
    console.log(`📦 Meilisearch: indexed ${meiliDocs.length} documents`);
  } catch (err) {
    console.warn("⚠️  Meilisearch unavailable (run locally first): ", err);
  }

  // Summary
  const counts = {
    colleges:   await prisma.college.count(),
    hackathons: await prisma.hackathon.count(),
    rounds:     await prisma.round.count(),
  };

  console.log(`\n✅ Seed complete:`, counts);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
