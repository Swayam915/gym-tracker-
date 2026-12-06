import { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { prisma?: PrismaClient };

const debugQueries = process.env.NODE_ENV === "development" && process.env.DEBUG_PRISMA_QUERIES === "true";

export const db =
  g.prisma ??
  new PrismaClient({
    log: debugQueries ? [{ emit: "event", level: "query" }] : undefined,
    transactionOptions: {
      timeout: 15000, // 15 seconds instead of default 5 seconds
    },
  });

if (process.env.NODE_ENV !== "production") {
  g.prisma = db;
  if (debugQueries) {
    // @ts-expect-error Prisma query event typing
    db.$on("query", (e: { query: string; duration: number }) => {
      console.log(`[Prisma Query] (${e.duration}ms) ${e.query}`);
    });
  }
}

