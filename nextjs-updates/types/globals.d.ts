// types/globals.d.ts
// Clerk v5 types sessionClaims as {} by default — custom claims set via a
// Clerk JWT template (here: a "metadata.role" claim used for admin checks
// throughout middleware.ts and the admin API routes) need to be declared
// here, per Clerk's docs, or every sessionClaims?.metadata?.role access
// fails to compile. This was silently masked before because those files
// were importing `auth` from the wrong path ("@clerk/nextjs" instead of
// "@clerk/nextjs/server"), which failed even earlier/differently — fixing
// that import surfaced this pre-existing gap.
export {};

declare global {
  interface CustomJwtSessionClaims {
    metadata?: {
      role?: "admin" | "user";
    };
  }
}
