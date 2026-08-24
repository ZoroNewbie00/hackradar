import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var _prisma: PrismaClient | undefined;
}

/**
 * In development, Next.js hot-reload creates a new module instance on
 * every reload — which would exhaust PgBouncer connection slots fast.
 * We attach the client to `globalThis` to reuse it across reloads.
 * In production, module-level singletons work correctly.
 */
export const prisma =
  global._prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development"
      ? ["query", "warn", "error"]
      : ["error"],
    errorFormat: "pretty",
  });

if (process.env.NODE_ENV !== "production") {
  global._prisma = prisma;
}
