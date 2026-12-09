import { loadEnvConfig } from "@next/env";
import { PrismaClient } from "@prisma/client";

// Next loads .env files during startup. Load explicitly here as well so Prisma
// works when this module is imported by scripts or a server launched elsewhere.
loadEnvConfig(process.cwd());

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is missing. Copy .env.example to .env in the project root and restart the app.",
  );
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
