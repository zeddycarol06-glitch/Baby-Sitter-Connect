import { NextResponse } from "next/server";
import { mocksEnabled } from "@/server/mode";

export const runtime = "nodejs";

export async function GET(): Promise<NextResponse> {
  const mode = mocksEnabled() ? "mock" : "live";
  const checks: Record<string, string> = { app: "ok" };

  if (process.env.DATABASE_URL) {
    try {
      const { getPrisma } = await import("@/server/prisma");
      await getPrisma().$queryRaw`SELECT 1`;
      checks.database = "ok";
    } catch (error) {
      console.error("[health] database check failed", error);
      checks.database = "error";
    }
  } else {
    checks.database = "not_configured";
  }

  const healthy = Object.values(checks).every((value) => value !== "error");

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      mode,
      checks,
      timestamp: new Date().toISOString(),
    },
    { status: healthy ? 200 : 503 },
  );
}
