import { NextResponse } from "next/server";
import { logger, startTimer } from "@/lib/logger";
import packageJson from "../../../../package.json";

export const dynamic = "force-dynamic";

export function GET() {
  const elapsed = startTimer();

  const response = NextResponse.json(
    {
      status: "ok",
      service: "unihub-ai",
      version: packageJson.version,
      timestamp: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );

  logger.info("Health check ok", {
    route: "/api/health",
    durationMs: elapsed(),
    status: response.status,
  });

  return response;
}
