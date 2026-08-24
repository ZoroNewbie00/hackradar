import { authMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";

export default authMiddleware({
  // Public routes — no auth required
  publicRoutes: [
    "/",
    "/hackathons",
    "/hackathons/(.*)",
    "/ideathons",
    "/case-studies",
    "/datathons",
    "/design",
    "/discover",
    "/map",
    "/calendar",
    "/colleges",
    "/colleges/(.*)",
    "/search",
    "/api/hackathons",
    "/api/hackathons/(.*)",
    "/api/search",
    "/api/notify",
    // Vercel Cron (auth checked inside the handler)
    "/api/scraper/trigger",
  ],

  // Protect admin routes — Clerk redirects to sign-in
  afterAuth(auth, req) {
    const url  = req.nextUrl;
    const isAdmin = url.pathname.startsWith("/admin");

    if (isAdmin && !auth.userId) {
      const signIn = new URL("/sign-in", req.url);
      signIn.searchParams.set("redirect_url", url.pathname);
      return NextResponse.redirect(signIn);
    }

    // Admin role check (set in Clerk dashboard under user metadata)
    if (isAdmin && auth.sessionClaims?.metadata?.role !== "admin") {
      return NextResponse.redirect(new URL("/", req.url));
    }

    return NextResponse.next();
  },
});

export const config = {
  matcher: [
    // Match all routes except Next.js internals and static files
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};
