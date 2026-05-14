import * as fs from "fs";
import * as path from "path";

/**
 * Log Level Enum
 */
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  PASS = 4,
  FAIL = 5,
}

/**
 * Logger Configuration Interface
 */
interface LoggerConfig {
  logLevel: LogLevel;
  logToConsole: boolean;
  logToFile: boolean;
  logFilePath: string;
  includeTimestamp: boolean;
  includeStackTrace: boolean;
  maxLogFileSize: number; // in bytes
  maxLogFiles: number;
}

/**
 * Log Entry Interface
 */
interface LogEntry {
  timestamp: string;
  level: string;
  message: string;
  testName?: string;
  stackTrace?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Advanced Logger Utility - Provides comprehensive logging functionality for tests
 * Supports console logging, file logging, log rotation, and multiple log levels
 */
export class Logger {
  private static config: LoggerConfig = {
    logLevel: LogLevel.DEBUG,
    logToConsole: true,
    logToFile: true,
    logFilePath: "test-results/logs",
    includeTimestamp: true,
    includeStackTrace: true,
    maxLogFileSize: 10 * 1024 * 1024, // 10MB
    maxLogFiles: 5,
  };

  private static currentLogFile: string = "";
  private static logBuffer: LogEntry[] = [];
  private static currentTestName: string = "";
  private static initialized: boolean = false;

  private static LOG_COLORS = {
    INFO: "\x1b[36m", // Cyan
    PASS: "\x1b[32m", // Green
    FAIL: "\x1b[31m", // Red
    WARNING: "\x1b[33m", // Yellow
    ERROR: "\x1b[31m", // Red
    DEBUG: "\x1b[35m", // Magenta
    RESET: "\x1b[0m", // Reset
  };

  private static LOG_ICONS = {
    INFO: "ℹ️",
    PASS: "✅",
    FAIL: "❌",
    WARNING: "⚠️",
    ERROR: "🔴",
    DEBUG: "🐛",
  };

  /**
   * Initialize the logger with explicit configuration
   * IMPORTANT: Call this in test.beforeAll() to set proper log levels
   */
  static initialize(customConfig?: Partial<LoggerConfig>): void {
    if (customConfig) {
      this.config = { ...this.config, ...customConfig };
    }

    if (this.config.logToFile) {
      this.ensureLogDirectory();
      this.createNewLogFile();
    }

    this.initialized = true;
    this.info(
      `Logger initialized - Level: ${LogLevel[this.config.logLevel]}, Console: ${this.config.logToConsole}, File: ${this.config.logToFile}`
    );
  }

  /**
   * Check if a log level should be logged based on configuration
   * @private
   */
  private static shouldLog(levelString: string): boolean {
    const levelMap: { [key: string]: LogLevel } = {
      DEBUG: LogLevel.DEBUG,
      INFO: LogLevel.INFO,
      WARN: LogLevel.WARN,
      ERROR: LogLevel.ERROR,
      PASS: LogLevel.PASS,
      FAIL: LogLevel.FAIL,
    };

    const messageLevel = levelMap[levelString];
    if (messageLevel === undefined) return true;

    return messageLevel >= this.config.logLevel;
  }

  /**
   * Ensure log directory exists
   */
  private static ensureLogDirectory(): void {
    if (!fs.existsSync(this.config.logFilePath)) {
      fs.mkdirSync(this.config.logFilePath, { recursive: true });
    }
  }

  /**
   * Create a new log file with timestamp
   */
  private static createNewLogFile(): void {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    this.currentLogFile = path.join(
      this.config.logFilePath,
      `test-log-${timestamp}.log`
    );

    // Write header to log file
    const header = `
================================================================================
                           TEST EXECUTION LOG
================================================================================
Log Started: ${new Date().toISOString()}
Environment: ${process.env.NODE_ENV || "development"}
Platform: ${process.platform}
Node Version: ${process.version}
================================================================================

`;
    fs.writeFileSync(this.currentLogFile, header);
  }

  /**
   * Set current test name for context
   */
  static setTestName(testName: string): void {
    this.currentTestName = testName;
    this.info(`Starting test: ${testName}`);
  }

  /**
   * Clear current test name
   */
  static clearTestName(): void {
    if (this.currentTestName) {
      this.info(`Ending test: ${this.currentTestName}`);
    }
    this.currentTestName = "";
  }

  /**
   * Log info message
   */
  static info(message: string, metadata?: Record<string, unknown>): void {
    this.log("INFO", message, metadata);
  }

  /**
   * Log pass message
   */
  static pass(message: string, metadata?: Record<string, unknown>): void {
    this.log("PASS", message, metadata);
  }

  /**
   * Log fail message
   */
  static fail(message: string, metadata?: Record<string, unknown>): void {
    this.log("FAIL", message, metadata);
  }

  /**
   * Log warning message
   */
  static warning(message: string, metadata?: Record<string, unknown>): void {
    this.log("WARNING", message, metadata);
  }

  /**
   * Log error message with optional Error object
   */
  static error(
    message: string,
    error?: Error,
    metadata?: Record<string, unknown>
  ): void {
    const errorMetadata = error
      ? {
          ...metadata,
          errorName: error.name,
          errorMessage: error.message,
          stackTrace: error.stack,
        }
      : metadata;
    this.log("ERROR", message, errorMetadata);
  }

  /**
   * Log debug message
   */
  static debug(message: string, metadata?: Record<string, unknown>): void {
    this.log("DEBUG", message, metadata);
  }

  /**
   * Log step in test execution
   */
  static step(stepNumber: number, description: string): void {
    this.info(`Step ${stepNumber}: ${description}`);
  }

  /**
   * Log API request
   */
  static logRequest(
    method: string,
    url: string,
    headers?: Record<string, string>,
    body?: unknown
  ): void {
    this.info(`API Request: ${method} ${url}`, {
      method,
      url,
      headers,
      body,
    });
  }

  /**
   * Log API response
   */
  static logResponse(
    status: number,
    statusText: string,
    responseTime: number,
    body?: unknown
  ): void {
    const level = status >= 400 ? "ERROR" : "INFO";
    this.log(level, `API Response: ${status} ${statusText} (${responseTime}ms)`, {
      status,
      statusText,
      responseTime,
      body,
    });
  }

  /**
   * Redact sensitive data from metadata to prevent credential exposure
   * SECURITY: Prevents passwords, tokens, API keys from being logged
   * @private
   */
  private static redactSensitiveData(
    metadata: Record<string, unknown>
  ): Record<string, unknown> {
    const sensitivePatterns = [
      /password/i,
      /token/i,
      /apikey/i,
      /api_key/i,
      /secret/i,
      /credential/i,
      /bearer/i,
      /authorization/i,
      /auth/i,
      /x-auth/i,
      /access_token/i,
      /refresh_token/i,
    ];

    try {
      const redacted = JSON.parse(JSON.stringify(metadata));

      const walk = (obj: any): void => {
        if (!obj || typeof obj !== "object") {
          return;
        }

        Object.keys(obj).forEach((key) => {
          const value = obj[key];

          // Check if key matches sensitive patterns
          if (sensitivePatterns.some((pattern) => pattern.test(key))) {
            obj[key] = typeof value === "string" ? "***" : "***";
            return;
          }

          // Check for bearer tokens in string values
          if (typeof value === "string") {
            if (/Bearer\s+[A-Za-z0-9._-]+/.test(value)) {
              obj[key] = value.replace(/Bearer\s+[A-Za-z0-9._-]+/, "Bearer ***");
            }
            return;
          }

          // Recursively check nested objects
          if (typeof value === "object") {
            walk(value);
          }
        });
      };

      walk(redacted);
      return redacted;
    } catch (error) {
      // If redaction fails, return redacted version of entire metadata
      return { redacted: "***" };
    }
  }

  /**
   * Core logging method with level checking and data redaction
   */
  private static log(
    level: string,
    message: string,
    metadata?: Record<string, unknown>
  ): void {
    if (!this.initialized) {
      this.initialize();
    }

    // Check if this log level should be logged
    if (!this.shouldLog(level)) {
      return;
    }

    const timestamp = this.getTimestamp();
    const fullTimestamp = this.getFullTimestamp();

    // Redact sensitive data from metadata
    const redactedMetadata = metadata ? this.redactSensitiveData(metadata) : undefined;

    const logEntry: LogEntry = {
      timestamp: fullTimestamp,
      level,
      message,
      testName: this.currentTestName || undefined,
      metadata: redactedMetadata,
    };

    // Console logging
    if (this.config.logToConsole) {
      const color = this.LOG_COLORS[level as keyof typeof this.LOG_COLORS] || "";
      const icon = this.LOG_ICONS[level as keyof typeof this.LOG_ICONS] || "";
      const reset = this.LOG_COLORS.RESET;
      const testContext = this.currentTestName
        ? `[${this.currentTestName}] `
        : "";

      const consoleMessage = `${color}[${timestamp}] [${level}] ${icon} ${testContext}${message}${reset}`;

      if (level === "ERROR" || level === "FAIL") {
        console.error(consoleMessage);
      } else if (level === "WARNING") {
        console.warn(consoleMessage);
      } else {
        console.log(consoleMessage);
      }

      if (redactedMetadata && Object.keys(redactedMetadata).length > 0) {
        console.log(
          `${color}  └─ Metadata: ${JSON.stringify(redactedMetadata, null, 2)}${reset}`
        );
      }
    }

    // File logging
    if (this.config.logToFile) {
      this.writeToFile(logEntry);
    }

    // Buffer the log
    this.logBuffer.push(logEntry);
  }

  /**
   * Write log entry to file
   */
  private static writeToFile(logEntry: LogEntry): void {
    try {
      this.checkRotation();

      const testContext = logEntry.testName ? `[${logEntry.testName}] ` : "";
      let logLine = `[${logEntry.timestamp}] [${logEntry.level}] ${testContext}${logEntry.message}\n`;

      if (logEntry.metadata && Object.keys(logEntry.metadata).length > 0) {
        logLine += `  └─ Metadata: ${JSON.stringify(logEntry.metadata)}\n`;
      }

      fs.appendFileSync(this.currentLogFile, logLine);
    } catch (error) {
      console.error("Failed to write to log file:", error);
    }
  }

  /**
   * Check and perform log rotation if needed
   */
  private static checkRotation(): void {
    try {
      if (!fs.existsSync(this.currentLogFile)) {
        return;
      }

      const stats = fs.statSync(this.currentLogFile);
      if (stats.size >= this.config.maxLogFileSize) {
        this.rotateLogFiles();
        this.createNewLogFile();
      }
    } catch (error) {
      console.error("Failed to check log rotation:", error);
    }
  }

  /**
   * Rotate log files
   */
  private static rotateLogFiles(): void {
    const logFiles = fs
      .readdirSync(this.config.logFilePath)
      .filter((file) => file.endsWith(".log"))
      .map((file) => ({
        name: file,
        path: path.join(this.config.logFilePath, file),
        mtime: fs.statSync(path.join(this.config.logFilePath, file)).mtime,
      }))
      .sort((a, b) => b.mtime.getTime() - a.mtime.getTime());

    // Remove old log files if exceeding max
    while (logFiles.length >= this.config.maxLogFiles) {
      const oldestFile = logFiles.pop();
      if (oldestFile) {
        fs.unlinkSync(oldestFile.path);
        this.debug(`Deleted old log file: ${oldestFile.name}`);
      }
    }
  }

  /**
   * Get formatted timestamp (time only)
   */
  private static getTimestamp(): string {
    const now = new Date();
    const time = now.toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const ms = now.getMilliseconds().toString().padStart(3, "0");
    return `${time}.${ms}`;
  }

  /**
   * Get full timestamp (date and time)
   */
  private static getFullTimestamp(): string {
    return new Date().toISOString();
  }

  /**
   * Start test section
   */
  static startSection(sectionName: string): void {
    const separator = "=".repeat(70);
    const message = `\n${separator}\n  ${sectionName}\n${separator}`;
    this.info(message);
  }

  /**
   * End test section
   */
  static endSection(): void {
    const separator = "=".repeat(70);
    this.info(separator);
  }

  /**
   * Create a test summary
   */
  static createSummary(): {
    total: number;
    passed: number;
    failed: number;
    errors: number;
    warnings: number;
  } {
    return {
      total: this.logBuffer.length,
      passed: this.logBuffer.filter((l) => l.level === "PASS").length,
      failed: this.logBuffer.filter((l) => l.level === "FAIL").length,
      errors: this.logBuffer.filter((l) => l.level === "ERROR").length,
      warnings: this.logBuffer.filter((l) => l.level === "WARNING").length,
    };
  }

  /**
   * Get all log entries
   */
  static getLogBuffer(): LogEntry[] {
    return [...this.logBuffer];
  }

  /**
   * Clear log buffer
   */
  static clearBuffer(): void {
    this.logBuffer = [];
  }

  /**
   * Get current log file path
   */
  static getLogFilePath(): string {
    return this.currentLogFile;
  }

  /**
   * Finalize logging - write summary and close
   */
  static finalize(): void {
    const summary = this.createSummary();
    const summaryMessage = `
================================================================================
                           TEST EXECUTION SUMMARY
================================================================================
Total Logs: ${summary.total}
Passed: ${summary.passed}
Failed: ${summary.failed}
Errors: ${summary.errors}
Warnings: ${summary.warnings}
Log Ended: ${new Date().toISOString()}
================================================================================
`;

    if (this.config.logToFile && this.currentLogFile) {
      fs.appendFileSync(this.currentLogFile, summaryMessage);
    }

    this.info("Logger finalized");
  }

  /**
   * Screenshot logger - log screenshot capture
   */
  static logScreenshot(screenshotPath: string, description?: string): void {
    this.info(`Screenshot captured: ${description || "Screenshot"}`, {
      screenshotPath,
      description,
    });
  }

  /**
   * Performance logger - log performance metrics
   */
  static logPerformance(action: string, duration: number): void {
    this.info(`Performance: ${action} completed in ${duration}ms`, {
      action,
      duration,
      unit: "ms",
    });
  }

  /**
   * Assertion logger - log test assertions
   */
  static logAssertion(
    expected: unknown,
    actual: unknown,
    passed: boolean,
    message?: string
  ): void {
    const level = passed ? "PASS" : "FAIL";
    this.log(level, message || "Assertion", {
      expected,
      actual,
      passed,
    });
  }
}