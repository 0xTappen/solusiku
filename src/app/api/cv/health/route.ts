import { NextResponse } from "next/server";
import { checkOpenCodeHealth } from "@/lib/opencode/client";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const health = await checkOpenCodeHealth();
  return NextResponse.json({
    connected: health.isHealthy,
    message: health.isHealthy ? "Layanan OpenCode AI aktif dan siap." : health.error,
    ...health,
  });
}
