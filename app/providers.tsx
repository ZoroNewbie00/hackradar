"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  // Each browser tab gets its own QueryClient — no shared state across tabs
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime:  5 * 60 * 1000,   // 5 min
            gcTime:     30 * 60 * 1000,  // 30 min
            retry:      (failureCount, error) => {
              // Don't retry 404s
              if ((error as any)?.message?.includes("404")) return false;
              return failureCount < 2;
            },
            refetchOnWindowFocus:      true,
            refetchOnReconnect:        true,
            refetchIntervalInBackground: false,
          },
          mutations: {
            retry: 1,
          },
        },
      })
  );

  return (
    <ClerkProvider
      publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY!}
      appearance={{
        variables: {
          colorPrimary:       "#00D4FF",
          colorBackground:    "#0A0B12",
          colorText:          "#F0F4FF",
          colorTextSecondary: "#6B7A99",
          colorInputBackground:"#050508",
          borderRadius:       "6px",
        },
      }}
    >
      <QueryClientProvider client={queryClient}>
        {children}
        <ReactQueryDevtools initialIsOpen={false} />
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background:  "#0F1018",
              border:      "1px solid #1C1E2E",
              color:       "#F0F4FF",
              borderRadius:"8px",
            },
          }}
        />
      </QueryClientProvider>
    </ClerkProvider>
  );
}
