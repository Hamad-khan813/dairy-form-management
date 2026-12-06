import { z } from "zod";

export const dateSchema = z.iso.date();
export const kgSchema = z.coerce.number().finite().min(0).max(100000).refine((v) => Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-6, "Use at most 3 decimal places");
export const moneySchema = z.coerce.number().finite().min(0).max(100000000).refine(Number.isInteger, "Amount must be a whole currency unit");
export const idSchema = z.string().min(1).max(64);
export const loginSchema = z.object({ username: z.string().min(1).max(80), password: z.string().min(8).max(128) });
export const customerSchema = z.object({ name: z.string().trim().min(1).max(120), phone: z.string().max(40).optional().default(""), address: z.string().max(240).optional().default(""), notes: z.string().max(1000).optional().default(""), cycle: z.enum(["DAILY", "WEEKLY", "MONTHLY"]), defaultKg: kgSchema, rate: z.coerce.number().finite().min(0).max(100000), openingBalance: z.coerce.number().finite().min(-100000000).max(100000000).int(), status: z.enum(["ACTIVE", "PAUSED", "STOPPED"]) });
export const supplierSchema = z.object({ name: z.string().trim().min(1).max(120), phone: z.string().max(40).optional().default(""), location: z.string().max(240).optional().default(""), notes: z.string().max(1000).optional().default(""), paymentTerms: z.enum(["DAILY", "WEEKLY", "MONTHLY"]), rate: z.coerce.number().finite().min(0).max(100000), openingBalance: z.coerce.number().finite().min(-100000000).max(100000000).int() });
export const paymentSchema = z.object({ date: dateSchema, amount: moneySchema.refine((v) => v > 0), method: z.enum(["CASH", "BANK_TRANSFER", "MOBILE_WALLET"]), note: z.string().max(500).optional().default("") });
