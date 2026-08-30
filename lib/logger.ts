type LogLevel = "error" | "info" | "warn";
type LogValue = boolean | number | string | undefined;

export type LogContext = Record<string, LogValue>;

const sensitiveKeyPattern = /authorization|cookie|key|password|secret|token/i;

function sanitizeContext(context: LogContext): Record<string, Exclude<LogValue, undefined>> {
  return Object.fromEntries(
    Object.entries(context).filter(
      ([key, value]): value is Exclude<LogValue, undefined> =>
        !sensitiveKeyPattern.test(key) && value !== undefined,
    ),
  );
}

function writeLog(level: LogLevel, event: string, context: LogContext = {}) {
  const entry = {
    context: sanitizeContext(context),
    event,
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
