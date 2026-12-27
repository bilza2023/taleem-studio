
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

// Reuse Prisma client during Vite hot reload.
const g = globalThis;
export const db = g.__taleemDb ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") g.__taleemDb = db;
export default db;
