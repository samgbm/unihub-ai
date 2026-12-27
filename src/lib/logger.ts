type LogLevel = "info" | "warn" | "error";

type LogContext = {
  route: string;
  durationMs: number;
  [key: string]: unknown;
};

const sinks: Record<LogLevel, (line: string) => void> = {
  info: (line) => console.log(line),
  warn: (line) => console.warn(line),
  error: (line) => console.error(line),
};

// Error properties are non-enumerable, so JSON.stringify would emit "{}".
function serializeErrors(_key: string, value: unknown) {
  return value instanceof Error
    ? { name: value.name, message: value.message, stack: value.stack }
    : value;
}

function write(level: LogLevel, message: string, context: LogContext) {
  const entry = {
    ...context,
    timestamp: new Date().toISOString(),
    level,
    message,
  };
  sinks[level](JSON.stringify(entry, serializeErrors));
}

export const logger = {
  info: (message: string, context: LogContext) => write("info", message, context),
  warn: (message: string, context: LogContext) => write("warn", message, context),
  error: (message: string, context: LogContext) => write("error", message, context),
};

/** Starts a timer; call the returned function to get elapsed milliseconds. */
export function startTimer() {
  const start = performance.now();
  return () => Math.round((performance.now() - start) * 100) / 100;
}
