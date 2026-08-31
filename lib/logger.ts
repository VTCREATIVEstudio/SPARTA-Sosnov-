type LogLevel = "error" | "info" | "warn";
type LogValue = boolean | number | string | undefined;

export type LogContext = Record<string, LogValue>;

const sensitiveKeyPattern = /authorization|cookie|key|password|secret|token/i;
const safeEventPattern = /^[a-z0-9._:-]+$/i;

function sanitizeEvent(event: string) {
  return safeEventPattern.test(event) ? event : "redacted_event";
}

function sanitizeContext(context: LogContext): Record<string, Exclude<LogValue, undefined>> {
  const sanitizedContext: Record<string, Exclude<LogValue, undefined>> = {};

  for (const [key, value] of Object.entries(context)) {
    if (!sensitiveKeyPattern.test(key) && value !== undefined) {
      sanitizedContext[key] = value;
    }
  }

  return sanitizedContext;
}

function writeLog(level: LogLevel, event: string, context: LogContext = {}) {
  const entry = {
    context: sanitizeContext(context),
    event: sanitizeEvent(event),
    level,
    timestamp: new Date().toISOString(),
  };

  console[level](JSON.stringify(entry));
}

export const logger = {
  error: (event: string, context?: LogContext) => writeLog("error", event, context),
  info: (event: string, context?: LogContext) => writeLog("info", event, context),
  warn: (event: string, context?: LogContext) => writeLog("warn", event, context),
};
