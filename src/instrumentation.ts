import { validateEnv } from "@/lib/env";
import { logger, startTimer } from "@/lib/logger";

// Runs once per server start. Bad config is logged, not thrown, so the site stays up.
export function register() {
  const elapsed = startTimer();
  const result = validateEnv();
  if (!result.ok) {
    logger.warn("Invalid environment variables", {
      route: "startup",
      durationMs: elapsed(),
      issues: result.issues,
    });
  }
}
