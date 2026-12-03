import { PrismaClient } from "@prisma/client";
import { getDatabaseUrl } from "@/server/env";
import { HttpError } from "@/server/http";

const globalForPrisma = globalThis as unknown as {
  __babysitterPrisma?: PrismaClient;
};

export function getPrisma(): PrismaClient {
  try {
    getDatabaseUrl();
  } catch {
    throw new HttpError(
      "The database is not configured. Set DATABASE_URL to use the live backend.",
      503,
    );
  }

  const client =
    globalForPrisma.__babysitterPrisma ??
    new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });

  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.__babysitterPrisma = client;
  }

  return client;
}
