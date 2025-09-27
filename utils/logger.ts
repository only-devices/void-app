import * as Sentry from "@sentry/nextjs";

// Define log levels
type LogLevel = 'debug' | 'info' | 'warning' | 'error';

interface LogContext {
  [key: string]: any;
}

class Logger {
  private log(level: LogLevel, message: string, context?: LogContext) {
    // Add the log to Sentry
    Sentry.addBreadcrumb({
      message,
      level,
      data: context,
      timestamp: Date.now() / 1000,
    });

    // Also log to console for development
    if (process.env.NODE_ENV === 'development') {
      const consoleLevel = level === 'warning' ? 'warn' : level;
      let logFn: (...args: any[]) => void;

      switch (consoleLevel) {
        case 'debug':
          logFn = console.debug;
          break;
        case 'info':
          logFn = console.info;
          break;
        case 'warn':
          logFn = console.warn;
          break;
        case 'error':
          logFn = console.error;
          break;
        default:
          logFn = console.log;
      }

      if (context) {
        logFn(`[${level.toUpperCase()}] ${message}`, context);
      } else {
        logFn(`[${level.toUpperCase()}] ${message}`);
      }
    }
  }

  debug(message: string, context?: LogContext) {
    this.log('debug', message, context);
  }

  info(message: string, context?: LogContext) {
    this.log('info', message, context);
  }

  warn(message: string, context?: LogContext) {
    this.log('warning', message, context);
  }

  error(message: string, error?: Error | unknown, context?: LogContext) {
    // For errors, we want to capture them in Sentry as well
    if (error instanceof Error) {
      Sentry.captureException(error, {
        tags: { level: 'error' },
        extra: { message, ...context },
      });
    } else if (error) {
      Sentry.captureMessage(`${message}: ${String(error)}`, 'error');
    } else {
      Sentry.captureMessage(message, 'error');
    }

    this.log('error', message, { error: error?.toString(), ...context });
  }

  // Convenience method for capturing user actions
  logUserAction(action: string, userId?: string, metadata?: LogContext) {
    this.info(`User action: ${action}`, {
      userId,
      action,
      ...metadata,
    });
  }

  // Convenience method for capturing API calls
  logApiCall(method: string, url: string, status?: number, duration?: number, metadata?: LogContext) {
    this.info(`API call: ${method} ${url}`, {
      method,
      url,
      status,
      duration,
      ...metadata,
    });
  }

  // Convenience method for capturing performance metrics
  logPerformance(metric: string, value: number, unit: string = 'ms', metadata?: LogContext) {
    this.info(`Performance: ${metric}`, {
      metric,
      value,
      unit,
      ...metadata,
    });
  }
}

// Export a singleton instance
export const logger = new Logger();

// Export the class for testing or custom instances
export { Logger };