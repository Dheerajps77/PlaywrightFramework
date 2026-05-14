import fs from "fs";
import path from "path";
import { Logger } from "./Logger";

/**
 * Test Result Interface
 */
interface TestResult {
  testName: string;
  status: "PASS" | "FAIL" | "SKIP" | "WARNING";
  message?: string;
  duration: number;
  timestamp: string;
  error?: string;
  screenshot?: string;
  screenshotPath?: string;
  steps?: TestStep[];
  logs?: LogEntry[];
  category?: string;
  author?: string;
  tags?: string[];
}

/**
 * Test Step Interface
 */
interface TestStep {
  stepNumber: number;
  description: string;
  status: "PASS" | "FAIL" | "INFO";
  timestamp: string;
  screenshot?: string;
}

/**
 * Log Entry Interface for Reports
 */
interface LogEntry {
  timestamp: string;
  level: string;
  message: string;
}

/**
 * Report Configuration Interface
 */
interface ReportConfig {
  reportDir: string;
  reportName: string;
  projectName: string;
  environment: string;
  browser: string;
  platform: string;
  includeScreenshots: boolean;
  includeLogs: boolean;
  theme: "dark" | "light";
}

/**
 * ExtentReportHelper - Advanced Test Reporting with Logging Integration
 * Provides comprehensive HTML and JSON reports with embedded logs, screenshots, and metrics
 */
export class ExtentReportHelper {
  private static config: ReportConfig = {
    reportDir: "test-results/reports",
    reportName: "Test Execution Report",
    projectName: "DSR POC Automation",
    environment: process.env.NODE_ENV || "development",
    browser: "chromium",
    platform: process.platform,
    includeScreenshots: true,
    includeLogs: true,
    theme: "dark",
  };

  private static reportPath: string;
  private static testResults: TestResult[] = [];
  private static currentTest: TestResult | null = null;
  private static currentSteps: TestStep[] = [];
  private static currentLogs: LogEntry[] = [];
  private static startTime: Date;
  private static initialized: boolean = false;

  /**
   * Initialize report with optional custom configuration
   */
  static initialize(customConfig?: Partial<ReportConfig>): void {
    if (customConfig) {
      this.config = { ...this.config, ...customConfig };
    }

    if (!fs.existsSync(this.config.reportDir)) {
      fs.mkdirSync(this.config.reportDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    this.reportPath = path.join(this.config.reportDir, `extent-report-${timestamp}.json`);
    this.startTime = new Date();
    this.initialized = true;

    Logger.info(`ExtentReport initialized - Reports will be saved to: ${this.config.reportDir}`);
  }

  /**
   * Start a new test
   */
  static startTest(
    testName: string,
    options?: { category?: string; author?: string; tags?: string[] }
  ): void {
    if (!this.initialized) {
      this.initialize();
    }

    this.currentTest = {
      testName,
      status: "PASS",
      duration: 0,
      timestamp: new Date().toISOString(),
      steps: [],
      logs: [],
      category: options?.category,
      author: options?.author,
      tags: options?.tags,
    };

    this.currentSteps = [];
    this.currentLogs = [];

    Logger.setTestName(testName);
    Logger.info(`Test Started: ${testName}`);
    this.addLog("INFO", `Test Started: ${testName}`);
  }

  /**
   * End current test
   */
  static endTest(
    status: "PASS" | "FAIL" | "SKIP" | "WARNING",
    duration: number,
    message?: string,
    error?: string
  ): void {
    if (this.currentTest) {
      this.currentTest.status = status;
      this.currentTest.duration = duration;
      this.currentTest.message = message;
      this.currentTest.error = error;
      this.currentTest.steps = [...this.currentSteps];
      this.currentTest.logs = [...this.currentLogs];

      this.testResults.push(this.currentTest);

      Logger.info(`Test Ended: ${this.currentTest.testName} - Status: ${status}`);
      this.addLog(status === "PASS" ? "INFO" : "ERROR", `Test Ended: ${status}`);

      Logger.clearTestName();
      this.currentTest = null;
      this.currentSteps = [];
      this.currentLogs = [];
    }
  }

  /**
   * Add a test step
   */
  static addStep(
    stepNumber: number,
    description: string,
    status: "PASS" | "FAIL" | "INFO" = "INFO",
    screenshotPath?: string
  ): void {
    let screenshot: string | undefined;

    if (screenshotPath && fs.existsSync(screenshotPath)) {
      const screenshotBuffer = fs.readFileSync(screenshotPath);
      screenshot = screenshotBuffer.toString("base64");
    }

    const step: TestStep = {
      stepNumber,
      description,
      status,
      timestamp: new Date().toISOString(),
      screenshot,
    };

    this.currentSteps.push(step);
    Logger.step(stepNumber, description);
    this.addLog("INFO", `Step ${stepNumber}: ${description}`);
  }

  /**
   * Add a log entry to current test
   */
  static addLog(level: string, message: string): void {
    this.currentLogs.push({
      timestamp: new Date().toISOString(),
      level,
      message,
    });
  }

  /**
   * Add test result with optional screenshot (legacy method maintained for compatibility)
   */
  static addTestResult(
    testName: string,
    status: "PASS" | "FAIL" | "SKIP",
    duration: number,
    message?: string,
    error?: string,
    screenshotPath?: string
  ): void {
    let screenshot: string | undefined;

    if (screenshotPath && fs.existsSync(screenshotPath)) {
      const screenshotBuffer = fs.readFileSync(screenshotPath);
      screenshot = screenshotBuffer.toString("base64");
    }

    const result: TestResult = {
      testName,
      status,
      message,
      duration,
      timestamp: new Date().toISOString(),
      error,
      screenshot,
      screenshotPath,
    };
    this.testResults.push(result);

    // Log to Logger as well
    if (status === "PASS") {
      Logger.pass(`Test: ${testName} - ${message || "Passed"}`);
    } else if (status === "FAIL") {
      Logger.fail(`Test: ${testName} - ${error || message || "Failed"}`);
    } else {
      Logger.warning(`Test: ${testName} - Skipped`);
    }
  }

  /**
   * Attach screenshot to current test
   */
  static attachScreenshot(screenshotPath: string, description?: string): void {
    if (this.currentTest && fs.existsSync(screenshotPath)) {
      const screenshotBuffer = fs.readFileSync(screenshotPath);
      this.currentTest.screenshot = screenshotBuffer.toString("base64");
      this.currentTest.screenshotPath = screenshotPath;

      Logger.logScreenshot(screenshotPath, description);
      this.addLog("INFO", `Screenshot attached: ${description || screenshotPath}`);
    }
  }

  /**
   * Generate all reports (HTML and JSON)
   */
  static generateReport(): void {
    if (!this.initialized) {
      Logger.warning("ExtentReport not initialized. Initializing now...");
      this.initialize();
    }

    const endTime = new Date();
    const totalDuration = endTime.getTime() - this.startTime.getTime();

    // Generate HTML Report
    const htmlReport = this.generateHTMLReport(totalDuration);
    const htmlReportPath = this.reportPath.replace(".json", ".html");
    fs.writeFileSync(htmlReportPath, htmlReport, "utf-8");
    Logger.pass(`HTML Report generated: ${htmlReportPath}`);

    // Generate JSON Report
    const jsonReport = {
      reportInfo: {
        projectName: this.config.projectName,
        reportName: this.config.reportName,
        environment: this.config.environment,
        browser: this.config.browser,
        platform: this.config.platform,
        generatedAt: endTime.toISOString(),
        startTime: this.startTime.toISOString(),
        endTime: endTime.toISOString(),
        totalDuration: totalDuration,
      },
      summary: this.generateSummary(),
      results: this.testResults,
    };

    fs.writeFileSync(this.reportPath, JSON.stringify(jsonReport, null, 2), "utf-8");
    Logger.pass(`JSON Report generated: ${this.reportPath}`);

    // Log summary
    const summary = this.generateSummary();
    Logger.info(`Test Summary: Total=${summary.total}, Passed=${summary.passed}, Failed=${summary.failed}, Skipped=${summary.skipped}, Pass Rate=${summary.passRate}%`);
  }

  /**
   * Generate comprehensive HTML report
   */
  private static generateHTMLReport(totalDuration: number): string {
    const summary = this.generateSummary();
    const isDark = this.config.theme === "dark";

    const resultsHtml = this.testResults
      .map((result, index) => {
        const stepsHtml = result.steps?.length
          ? `
          <tr class="steps-row">
            <td colspan="7">
              <details>
                <summary>📋 View Steps (${result.steps.length})</summary>
                <div class="steps-container">
                  ${result.steps
                    .map(
                      (step) => `
                    <div class="step step-${step.status.toLowerCase()}">
                      <span class="step-number">${step.stepNumber}</span>
                      <span class="step-desc">${step.description}</span>
                      <span class="step-status">${step.status}</span>
                      <span class="step-time">${new Date(step.timestamp).toLocaleTimeString()}</span>
                    </div>
                  `
                    )
                    .join("")}
                </div>
              </details>
            </td>
          </tr>
        `
          : "";

        const logsHtml = result.logs?.length
          ? `
          <tr class="logs-row">
            <td colspan="7">
              <details>
                <summary>📜 View Logs (${result.logs.length})</summary>
                <div class="logs-container">
                  ${result.logs
                    .map(
                      (log) => `
                    <div class="log-entry log-${log.level.toLowerCase()}">
                      <span class="log-time">${new Date(log.timestamp).toLocaleTimeString()}</span>
                      <span class="log-level">[${log.level}]</span>
                      <span class="log-message">${log.message}</span>
                    </div>
                  `
                    )
                    .join("")}
                </div>
              </details>
            </td>
          </tr>
        `
          : "";

        const screenshotHtml = result.screenshot
          ? `
          <tr class="screenshot-row">
            <td colspan="7">
              <details>
                <summary>📷 View Screenshot</summary>
                <img src="data:image/png;base64,${result.screenshot}" alt="Screenshot" class="screenshot-img">
              </details>
            </td>
          </tr>
        `
          : "";

        const tagsHtml = result.tags?.length
          ? result.tags.map((tag) => `<span class="tag">${tag}</span>`).join("")
          : "";

        return `
        <tr class="result-${result.status.toLowerCase()}" data-index="${index}">
          <td>
            <div class="test-name">${result.testName}</div>
            ${result.category ? `<div class="test-category">📁 ${result.category}</div>` : ""}
            ${tagsHtml ? `<div class="test-tags">${tagsHtml}</div>` : ""}
          </td>
          <td class="status-${result.status.toLowerCase()}">
            <span class="status-badge">${this.getStatusIcon(result.status)} ${result.status}</span>
          </td>
          <td>${this.formatDuration(result.duration)}</td>
          <td>${new Date(result.timestamp).toLocaleString()}</td>
          <td class="message-cell">${result.message || "-"}</td>
          <td class="error-cell">${result.error ? `<span class="error-text">${result.error}</span>` : "-"}</td>
          <td>
            ${result.screenshot ? "📷" : ""}
            ${result.steps?.length ? `📋${result.steps.length}` : ""}
            ${result.logs?.length ? `📜${result.logs.length}` : ""}
          </td>
        </tr>
        ${stepsHtml}
        ${logsHtml}
        ${screenshotHtml}
        `;
      })
      .join("");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${this.config.reportName} - ${this.config.projectName}</title>
    <style>
        :root {
          ${
            isDark
              ? `
            --bg-primary: #1a1a2e;
            --bg-secondary: #16213e;
            --bg-card: #0f3460;
            --text-primary: #eaeaea;
            --text-secondary: #a0a0a0;
            --border-color: #2d3748;
          `
              : `
            --bg-primary: #f8f9fa;
            --bg-secondary: #ffffff;
            --bg-card: #ffffff;
            --text-primary: #2d3748;
            --text-secondary: #718096;
            --border-color: #e2e8f0;
          `
          }
          --color-pass: #48bb78;
          --color-fail: #f56565;
          --color-skip: #ed8936;
          --color-warning: #ecc94b;
          --color-accent: #667eea;
        }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            background: var(--bg-primary); 
            color: var(--text-primary);
            padding: 20px; 
            line-height: 1.6;
        }
        .container { 
            max-width: 1400px; 
            margin: 0 auto; 
            background: var(--bg-secondary); 
            border-radius: 12px; 
            box-shadow: 0 20px 60px rgba(0,0,0,0.3); 
            overflow: hidden; 
        }
        .header { 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
            color: white; 
            padding: 40px 30px; 
            text-align: center; 
        }
        .header h1 { font-size: 2.5em; margin-bottom: 10px; text-shadow: 2px 2px 4px rgba(0,0,0,0.2); }
        .header .subtitle { font-size: 1.1em; opacity: 0.9; }
        .meta-info { display: flex; justify-content: center; gap: 30px; margin-top: 20px; flex-wrap: wrap; }
        .meta-item { background: rgba(255,255,255,0.1); padding: 8px 16px; border-radius: 20px; font-size: 0.9em; }
        .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 20px; padding: 30px; background: var(--bg-card); }
        .summary-card { text-align: center; padding: 25px 20px; background: var(--bg-secondary); border-radius: 12px; border-left: 4px solid var(--color-accent); box-shadow: 0 4px 15px rgba(0,0,0,0.1); transition: transform 0.2s, box-shadow 0.2s; }
        .summary-card:hover { transform: translateY(-5px); box-shadow: 0 8px 25px rgba(0,0,0,0.15); }
        .summary-card h3 { font-size: 2.5em; font-weight: 700; margin-bottom: 8px; }
        .summary-card p { color: var(--text-secondary); font-weight: 500; }
        .summary-card.pass { border-left-color: var(--color-pass); }
        .summary-card.pass h3 { color: var(--color-pass); }
        .summary-card.fail { border-left-color: var(--color-fail); }
        .summary-card.fail h3 { color: var(--color-fail); }
        .summary-card.skip { border-left-color: var(--color-skip); }
        .summary-card.skip h3 { color: var(--color-skip); }
        .content { padding: 30px; }
        .content h2 { margin-bottom: 20px; padding-bottom: 10px; border-bottom: 2px solid var(--border-color); }
        .filters { display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap; }
        .filter-btn { padding: 8px 16px; border: none; border-radius: 20px; cursor: pointer; background: var(--bg-card); color: var(--text-primary); transition: all 0.2s; }
        .filter-btn:hover, .filter-btn.active { background: var(--color-accent); color: white; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 0.95em; }
        thead { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; }
        th { padding: 15px 12px; text-align: left; font-weight: 600; text-transform: uppercase; font-size: 0.85em; letter-spacing: 0.5px; }
        td { padding: 14px 12px; border-bottom: 1px solid var(--border-color); vertical-align: top; }
        tbody tr:hover { background: var(--bg-card); }
        .result-pass { background: rgba(72, 187, 120, 0.1); }
        .result-fail { background: rgba(245, 101, 101, 0.1); }
        .result-skip { background: rgba(237, 137, 54, 0.1); }
        .result-warning { background: rgba(236, 201, 75, 0.1); }
        .status-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-weight: 600; font-size: 0.85em; }
        .status-pass .status-badge { background: var(--color-pass); color: white; }
        .status-fail .status-badge { background: var(--color-fail); color: white; }
        .status-skip .status-badge { background: var(--color-skip); color: white; }
        .status-warning .status-badge { background: var(--color-warning); color: #1a1a2e; }
        .test-name { font-weight: 600; margin-bottom: 5px; }
        .test-category { font-size: 0.85em; color: var(--text-secondary); }
        .test-tags { margin-top: 5px; }
        .tag { display: inline-block; padding: 2px 8px; background: var(--color-accent); color: white; border-radius: 10px; font-size: 0.75em; margin-right: 5px; }
        .message-cell, .error-cell { max-width: 200px; overflow: hidden; text-overflow: ellipsis; }
        .error-text { color: var(--color-fail); font-size: 0.9em; }
        .screenshot-row, .steps-row, .logs-row { background: var(--bg-card); }
        .screenshot-img { max-width: 100%; max-height: 400px; height: auto; border-radius: 8px; margin-top: 15px; box-shadow: 0 4px 15px rgba(0,0,0,0.2); }
        details { cursor: pointer; }
        summary { padding: 10px 15px; background: var(--bg-secondary); border-radius: 6px; font-weight: 600; user-select: none; }
        summary:hover { background: var(--bg-card); }
        .steps-container, .logs-container { margin-top: 10px; padding: 15px; background: var(--bg-secondary); border-radius: 8px; max-height: 300px; overflow-y: auto; }
        .step { display: flex; align-items: center; gap: 15px; padding: 10px; border-radius: 6px; margin-bottom: 8px; background: var(--bg-card); }
        .step-pass { border-left: 3px solid var(--color-pass); }
        .step-fail { border-left: 3px solid var(--color-fail); }
        .step-info { border-left: 3px solid var(--color-accent); }
        .step-number { background: var(--color-accent); color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 600; font-size: 0.85em; }
        .step-desc { flex: 1; }
        .step-status { font-weight: 600; font-size: 0.85em; }
        .step-time { color: var(--text-secondary); font-size: 0.85em; }
        .log-entry { font-family: 'Consolas', 'Monaco', monospace; font-size: 0.85em; padding: 6px 10px; margin-bottom: 4px; border-radius: 4px; background: var(--bg-card); }
        .log-info { border-left: 3px solid var(--color-accent); }
        .log-error { border-left: 3px solid var(--color-fail); }
        .log-warning { border-left: 3px solid var(--color-warning); }
        .log-pass { border-left: 3px solid var(--color-pass); }
        .log-fail { border-left: 3px solid var(--color-fail); }
        .log-time { color: var(--text-secondary); margin-right: 10px; }
        .log-level { font-weight: 600; margin-right: 10px; }
        .footer { background: var(--bg-card); padding: 25px; text-align: center; color: var(--text-secondary); border-top: 1px solid var(--border-color); }
        .footer a { color: var(--color-accent); text-decoration: none; }
        @media (max-width: 768px) {
            .header h1 { font-size: 1.8em; }
            .meta-info { flex-direction: column; gap: 10px; }
            .summary { grid-template-columns: repeat(2, 1fr); }
            table { font-size: 0.85em; }
            th, td { padding: 10px 8px; }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🧪 ${this.config.reportName}</h1>
            <p class="subtitle">${this.config.projectName}</p>
            <div class="meta-info">
                <span class="meta-item">🌐 Environment: ${this.config.environment}</span>
                <span class="meta-item">🌍 Browser: ${this.config.browser}</span>
                <span class="meta-item">💻 Platform: ${this.config.platform}</span>
                <span class="meta-item">⏱️ Duration: ${this.formatDuration(totalDuration)}</span>
            </div>
        </div>
        <div class="summary">
            <div class="summary-card"><h3>${summary.total}</h3><p>📊 Total Tests</p></div>
            <div class="summary-card pass"><h3>${summary.passed}</h3><p>✅ Passed</p></div>
            <div class="summary-card fail"><h3>${summary.failed}</h3><p>❌ Failed</p></div>
            <div class="summary-card skip"><h3>${summary.skipped}</h3><p>⏭️ Skipped</p></div>
            <div class="summary-card"><h3>${summary.passRate}%</h3><p>📈 Pass Rate</p></div>
            <div class="summary-card"><h3>${this.formatDuration(totalDuration)}</h3><p>⏱️ Duration</p></div>
        </div>
        <div class="content">
            <h2>📋 Test Results</h2>
            <div class="filters">
                <button class="filter-btn active" onclick="filterTests('all')">All</button>
                <button class="filter-btn" onclick="filterTests('pass')">✅ Passed</button>
                <button class="filter-btn" onclick="filterTests('fail')">❌ Failed</button>
                <button class="filter-btn" onclick="filterTests('skip')">⏭️ Skipped</button>
            </div>
            <table id="results-table">
                <thead>
                    <tr><th>Test Name</th><th>Status</th><th>Duration</th><th>Timestamp</th><th>Message</th><th>Error</th><th>Attachments</th></tr>
                </thead>
                <tbody>${resultsHtml}</tbody>
            </table>
        </div>
        <div class="footer">
            <p>Generated on ${new Date().toLocaleString()}</p>
            <p>Playwright Automation Framework | <a href="#">View Full Logs</a></p>
        </div>
    </div>
    <script>
        function filterTests(status) {
            const rows = document.querySelectorAll('#results-table tbody tr');
            const buttons = document.querySelectorAll('.filter-btn');
            buttons.forEach(btn => btn.classList.remove('active'));
            event.target.classList.add('active');
            rows.forEach(row => {
                if (status === 'all') { row.style.display = ''; }
                else if (row.classList.contains('result-' + status)) { row.style.display = ''; }
                else if (row.classList.contains('steps-row') || row.classList.contains('logs-row') || row.classList.contains('screenshot-row')) {
                    const prevRow = row.previousElementSibling;
                    if (prevRow && prevRow.classList.contains('result-' + status)) { row.style.display = ''; }
                    else { row.style.display = 'none'; }
                } else { row.style.display = 'none'; }
            });
        }
    </script>
</body>
</html>`;

    return html;
  }

  /**
   * Get status icon
   */
  private static getStatusIcon(status: string): string {
    switch (status) {
      case "PASS": return "✅";
      case "FAIL": return "❌";
      case "SKIP": return "⏭️";
      case "WARNING": return "⚠️";
      default: return "📋";
    }
  }

  /**
   * Format duration in human-readable format
   */
  private static formatDuration(ms: number): string {
    if (ms < 1000) { return `${ms}ms`; }
    else if (ms < 60000) { return `${(ms / 1000).toFixed(2)}s`; }
    else {
      const minutes = Math.floor(ms / 60000);
      const seconds = ((ms % 60000) / 1000).toFixed(0);
      return `${minutes}m ${seconds}s`;
    }
  }

  /**
   * Generate summary statistics
   */
  private static generateSummary() {
    const passed = this.testResults.filter((r) => r.status === "PASS").length;
    const failed = this.testResults.filter((r) => r.status === "FAIL").length;
    const skipped = this.testResults.filter((r) => r.status === "SKIP").length;
    const warnings = this.testResults.filter((r) => r.status === "WARNING").length;
    const total = this.testResults.length;
    const passRate = total > 0 ? Math.round((passed / total) * 100) : 0;
    const totalDuration = this.testResults.reduce((sum, r) => sum + r.duration, 0);
    return { passed, failed, skipped, warnings, total, passRate, totalDuration };
  }

  /**
   * Clear all results
   */
  static clear(): void {
    this.testResults = [];
    this.currentTest = null;
    this.currentSteps = [];
    this.currentLogs = [];
    Logger.info("ExtentReport cleared");
  }

  /**
   * Get current report path
   */
  static getReportPath(): string {
    return this.reportPath;
  }
}