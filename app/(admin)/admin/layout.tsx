// Admin layout — Clerk auth guard + admin role check.

import { auth }       from "@clerk/nextjs/server";
import { redirect }   from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title:  { default:"Admin", template:"%s · HackRadar Admin" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { userId, sessionClaims } = auth();

  // Not signed in → redirect to sign-in with return URL
  if (!userId) {
    redirect("/sign-in?redirect_url=/admin/dashboard");
  }

  // Signed in but not admin → 403
  if (sessionClaims?.metadata?.role !== "admin") {
    redirect("/?error=unauthorized");
  }

  return (
    <div style={{ minHeight:"100vh", background:"#050508" }}>
      {children}
    </div>
  );
}
