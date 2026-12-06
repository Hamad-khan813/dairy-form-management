import { prisma } from "@/lib/prisma";
import { Rounding } from "@/lib/domain";

export async function getSettings() {
  const entries = await prisma.setting.findMany();
  const values = Object.fromEntries(entries.map((entry) => [entry.key, entry.value]));
  return { farmName: values.farmName ?? "Dairy Farm", currency: values.currency ?? "PKR", rounding: (values.rounding ?? "NEAREST") as Rounding, standardSellRate: Number(values.standardSellRate ?? "220"), standardBuyRate: Number(values.standardBuyRate ?? "170"), timezone: values.timezone ?? "Asia/Karachi" };
}

export async function updateSettings(userId: string, input: { farmName: string; currency: string; rounding: Rounding; standardSellRate: number; standardBuyRate: number }) {
  for (const [key, value] of Object.entries(input)) {
    const old = await prisma.setting.findUnique({ where: { key } });
    await prisma.setting.upsert({ where: { key }, update: { value: String(value), updatedById: userId }, create: { key, value: String(value), updatedById: userId } });
    const { audit } = await import("@/lib/services/audit");
    await audit(userId, "settings", key, old ? "UPDATE" : "CREATE", old, { value });
  }
  return getSettings();
}
