import { prisma } from "@/lib/prisma";

export async function audit(userId: string, tableName: string, recordId: string, action: string, oldValue: unknown, newValue: unknown) {
  await prisma.auditLog.create({ data: { userId, tableName, recordId, action, oldValue: oldValue == null ? null : JSON.stringify(oldValue), newValue: newValue == null ? null : JSON.stringify(newValue) } });
}
