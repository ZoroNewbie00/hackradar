# Found while testing: Clerk v5 is installed, but the code imports v4-era APIs

Your `package.json` pins `@clerk/nextjs@^5.1.0`, but `auth` and `authMiddleware`
were moved from the main `@clerk/nextjs` export to `@clerk/nextjs/server` in v5.
Every file below currently imports them from the wrong place, which fails at
build time with "has no exported member 'auth'" / "'authMiddleware'".

**The fix is just the import path — no logic changes needed.** Change:
```ts
import { auth } from "@clerk/nextjs";
```
to:
```ts
import { auth } from "@clerk/nextjs/server";
```

Affected files (same fix in each):
- `middleware.ts` (`authMiddleware`)
- `app/(admin)/admin/layout.tsx`
- `app/api/admin/stats/route.ts`
- `app/api/scraper/trigger/route.ts`
- `app/api/hackathons/route.ts`
- `app/api/hackathons/[id]/route.ts`

(`components/layout/Navbar.tsx` is fine as-is — `useAuth` is a client hook and
is still correctly exported from the main `@clerk/nextjs` package.)

## Also needed: a session-claims type declaration

Every one of those files also checks `sessionClaims?.metadata?.role === "admin"`,
but nothing in the codebase ever declared that `metadata.role` claim shape to
Clerk's types — it was silently masked before because the `auth` import was
already broken for an unrelated reason. Once the import path above is fixed,
this becomes a real (correct!) type error: `Property 'role' does not exist on
type '{}'`.

Add `types/globals.d.ts` (included in this folder) — this is Clerk's documented
pattern for typing custom JWT/session claims:
```ts
export {};

declare global {
  interface CustomJwtSessionClaims {
    metadata?: {
      role?: "admin" | "user";
    };
  }
}
```
