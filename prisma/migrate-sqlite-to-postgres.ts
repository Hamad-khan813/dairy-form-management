import { loadEnvConfig } from "@next/env";
import { PrismaClient } from "@prisma/client";
import { PrismaClient as LegacyPrismaClient } from "../generated/legacy-client";

loadEnvConfig(process.cwd());

async function migrate() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl || databaseUrl.startsWith("file:")) {
    throw new Error("Set DATABASE_URL to the Supabase PostgreSQL connection URL before migrating.");
  }

  const legacyDatabaseUrl = process.env.LEGACY_DATABASE_URL ?? "file:../dev.db";
  if (!legacyDatabaseUrl.startsWith("file:")) {
    throw new Error("LEGACY_DATABASE_URL must point to the existing SQLite database file.");
  }

  const source = new LegacyPrismaClient({ datasources: { db: { url: legacyDatabaseUrl } } });
  const target = new PrismaClient();

  try {
    const targetCounts = await Promise.all([
      target.user.count(),
      target.session.count(),
      target.setting.count(),
      target.customer.count(),
      target.customerRate.count(),
      target.sale.count(),
      target.customerPayment.count(),
      target.supplier.count(),
      target.supplierRate.count(),
      target.purchase.count(),
      target.supplierPayment.count(),
      target.auditLog.count(),
    ]);

    if (targetCounts.some((count) => count > 0)) {
      throw new Error("Supabase contains app records; migration stopped without writing. Use an empty target database.");
    }

    const [
      users,
      settings,
      customers,
      suppliers,
      customerRates,
      supplierRates,
      sales,
      customerPayments,
      purchases,
      supplierPayments,
      auditLogs,
    ] = await Promise.all([
      source.user.findMany(),
      source.setting.findMany(),
      source.customer.findMany(),
      source.supplier.findMany(),
      source.customerRate.findMany(),
      source.supplierRate.findMany(),
      source.sale.findMany(),
      source.customerPayment.findMany(),
      source.purchase.findMany(),
      source.supplierPayment.findMany(),
      source.auditLog.findMany(),
    ]);

    await target.$transaction(async (tx) => {
      await tx.user.createMany({ data: users });
      await tx.setting.createMany({ data: settings });
      await tx.customer.createMany({ data: customers });
      await tx.supplier.createMany({ data: suppliers });
      await tx.customerRate.createMany({ data: customerRates });
      await tx.supplierRate.createMany({ data: supplierRates });
      await tx.sale.createMany({ data: sales });
      await tx.customerPayment.createMany({ data: customerPayments });
      await tx.purchase.createMany({ data: purchases });
      await tx.supplierPayment.createMany({ data: supplierPayments });
      await tx.auditLog.createMany({ data: auditLogs });
    }, { maxWait: 10_000, timeout: 60_000 });

    console.log("SQLite data migration complete. Existing sessions were not copied; sign in again.");
    console.log(`Migrated ${users.length} users, ${settings.length} settings, ${customers.length} customers, ${customerRates.length} customer rates, ${suppliers.length} suppliers, ${supplierRates.length} supplier rates, ${sales.length} sales, ${customerPayments.length} customer payments, ${purchases.length} purchases, ${supplierPayments.length} supplier payments, and ${auditLogs.length} audit logs.`);
  } finally {
    await Promise.all([source.$disconnect(), target.$disconnect()]);
  }
}

migrate().catch((error: unknown) => {
  console.error("SQLite data migration failed.", error);
  process.exitCode = 1;
});
