import { prisma } from "./prisma";

export async function logAudit({
  userId,
  action,
  entityType,
  entityId,
  details,
  ipAddress,
}: {
  userId?: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: Record<string, unknown> | string;
  ipAddress?: string;
}) {
  try {
    const detailsString = typeof details === "object" ? JSON.stringify(details) : details;
    return await prisma.auditLog.create({
      data: {
        userId,
        action,
        entityType,
        entityId,
        details: detailsString,
        ipAddress,
      },
    });
  } catch (error) {
    console.error("Failed to write audit log:", error);
  }
}
