import { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  g.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? [{ emit: "event", level: "query" }]
        : undefined,
    transactionOptions: {
      timeout: 15000, // 15 seconds instead of default 5 seconds
    },
  });

if (process.env.NODE_ENV !== "production") {
  g.prisma = db;
  // Query logging with duration for development profiling
  // @ts-expect-error Prisma query event typing
  db.$on("query", (e: { query: string; params: string; duration: number }) => {
    console.log(`[Prisma Query] (${e.duration}ms) ${e.query}`);
  });
}

