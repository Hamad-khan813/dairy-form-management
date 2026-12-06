import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const day = (offset: number) => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() + offset); return d; };
async function main() {
  const ownerPass = await bcrypt.hash("owner12345", 10);
  const staffPass = await bcrypt.hash("staff12345", 10);
  const owner = await prisma.user.upsert({ where: { username: "owner" }, update: {}, create: { name: "Farm Owner", username: "owner", phone: "03000000001", passwordHash: ownerPass, role: "OWNER" } });
  const staff = await prisma.user.upsert({ where: { username: "staff" }, update: {}, create: { name: "Farm Staff", username: "staff", phone: "03000000002", passwordHash: staffPass, role: "STAFF", createdById: owner.id } });
  const settings: [string, string][] = [["farmName", "Green Valley Dairy"], ["currency", "PKR"], ["rounding", "NEAREST"], ["standardSellRate", "220"], ["standardBuyRate", "170"], ["timezone", "Asia/Karachi"]];
  for (const [key, value] of settings) await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value, updatedById: owner.id } });
  const names = ["Amina Khan", "Bilal Ahmed", "Sara Noor", "Usman Ali", "Fatima Raza", "Hamza Iqbal", "Zainab Malik", "Omar Shah", "Hira Javed", "Danish Akram"];
  const cycles = ["DAILY", "WEEKLY", "MONTHLY", "DAILY", "WEEKLY", "MONTHLY", "DAILY", "WEEKLY", "MONTHLY", "DAILY"] as const;
  const customers = [];
  for (let i = 0; i < names.length; i++) {
    const customer = await prisma.customer.upsert({ where: { id: `seed-customer-${i + 1}` }, update: {}, create: { id: `seed-customer-${i + 1}`, name: names[i], phone: `030100000${String(i + 1).padStart(2, "0")}`, cycle: cycles[i], defaultQtyGrams: (i % 4 + 1) * 500, status: "ACTIVE", openingBalanceMinor: 0, createdById: owner.id } });
    customers.push(customer);
    await prisma.customerRate.upsert({ where: { id: `seed-cr-${i + 1}` }, update: {}, create: { id: `seed-cr-${i + 1}`, customerId: customer.id, rateMinorPerKg: (220 + i * 5) * 100, effectiveFrom: day(-30), createdById: owner.id } });
  }
  const suppliers = [];
  for (let i = 0; i < 4; i++) {
    const supplier = await prisma.supplier.upsert({ where: { id: `seed-supplier-${i + 1}` }, update: {}, create: { id: `seed-supplier-${i + 1}`, name: ["Village Cooperative", "Rashid Farms", "Noor Dairy", "Al-Rehman Livestock"][i], phone: `0302000000${i + 1}`, location: "Green Valley", paymentTerms: ["DAILY", "WEEKLY", "MONTHLY", "DAILY"][i] as "DAILY" | "WEEKLY" | "MONTHLY", openingBalanceMinor: 0, createdById: owner.id } });
    suppliers.push(supplier);
    await prisma.supplierRate.upsert({ where: { id: `seed-sr-${i + 1}` }, update: {}, create: { id: `seed-sr-${i + 1}`, supplierId: supplier.id, rateMinorPerKg: (170 + i * 3) * 100, effectiveFrom: day(-30), createdById: owner.id } });
  }
  for (let offset = -14; offset < 0; offset++) {
    for (let i = 0; i < customers.length; i++) {
      const rateMinor = (220 + i * 5) * 100;
      const grams = (i % 4 + 1) * 500;
      const amountMinor = Math.round(grams * rateMinor / 1000);
      await prisma.sale.upsert({ where: { id: `seed-sale-${offset}-${i}` }, update: {}, create: { id: `seed-sale-${offset}-${i}`, date: day(offset), customerId: customers[i].id, qtyGrams: grams, rateMinorPerKg: rateMinor, amountMinor, createdById: staff.id } });
    }
    for (let i = 0; i < suppliers.length; i++) {
      const rateMinor = (170 + i * 3) * 100;
      const grams = 10000 + (i * 1250);
      await prisma.purchase.upsert({ where: { id: `seed-purchase-${offset}-${i}` }, update: {}, create: { id: `seed-purchase-${offset}-${i}`, date: day(offset), supplierId: suppliers[i].id, qtyGrams: grams, rateMinorPerKg: rateMinor, amountMinor: Math.round(grams * rateMinor / 1000), createdById: staff.id } });
    }
  }
  console.log(`Seeded owner (${owner.username}), staff (${staff.username}), ${customers.length} customers, ${suppliers.length} suppliers and 14 days of activity.`);
}
main().finally(() => prisma.$disconnect());
