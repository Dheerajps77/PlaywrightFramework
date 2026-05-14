/**
 * AllureReportHelper - Allure reporting utility
 */
import * as fs from "fs";
import * as path from "path";
import { Logger } from "./Logger";

export type AllureStatus = "passed" | "failed" | "broken" | "skipped" | "unknown";
export type AllureSeverity = "blocker" | "critical" | "normal" | "minor" | "trivial";

interface AllureLabel { name: string; value: string; }
interface AllureLink { name?: string; url: string; type: "issue" | "tms" | "custom"; }
interface AllureStep {
  name: string; status: AllureStatus; stage: "finished" | "pending" | "running";
  start: number; stop: number; steps?: AllureStep[]; attachments?: AllureAttachment[];
  parameters?: AllureParameter[]; statusDetails?: { message?: string; trace?: string; };
}
interface AllureAttachment { name: string; source: string; type: string; }
interface AllureParameter { name: string; value: string; }

interface AllureTestResult {
  uuid: string; historyId: string; name: string; fullName: string; status: AllureStatus;
  statusDetails?: { message?: string; trace?: string; };
  stage: "finished" | "pending" | "running"; start: number; stop: number;
  labels: AllureLabel[]; links: AllureLink[]; steps: AllureStep[];
  attachments: AllureAttachment[]; parameters: AllureParameter[];
  description?: string; descriptionHtml?: string;
}

interface AllureContainer {
  uuid: string; name: string; children: string[];
  befores?: AllureStep[]; afters?: AllureStep[]; start: number; stop: number;
}

interface AllureConfig {
  resultsDir: string; reportDir: string; cleanPreviousResults: boolean;
  environmentInfo: Record<string, string>; categories: AllureCategory[];
}

interface AllureCategory {
  name: string; matchedStatuses: AllureStatus[];
  messageRegex?: string; traceRegex?: string; flaky?: boolean;
}

export class AllureReportHelper {
  private static config: AllureConfig = {
    resultsDir: "allure-results", reportDir: "allure-report", cleanPreviousResults: true,
    environmentInfo: {
      Browser: "Chromium", Platform: process.platform,
      "Node Version": process.version, Environment: process.env.NODE_ENV || "development",
    },
    categories: [
      { name: "Product Defects", matchedStatuses: ["failed"] },
      { name: "Test Defects", matchedStatuses: ["broken"] },
      { name: "Known Issues", matchedStatuses: ["failed"], messageRegex: ".*known.*issue.*", flaky: true },
    ],
  };

  private static currentTest: AllureTestResult | null = null;
  private static currentContainer: AllureContainer | null = null;
  private static currentStepStack: AllureStep[] = [];
  private static testResults: AllureTestResult[] = [];
  private static containers: AllureContainer[] = [];
  private static initialized: boolean = false;
  private static attachmentCounter: number = 0;

  static initialize(customConfig?: Partial<AllureConfig>): void {
    if (customConfig) { this.config = { ...this.config, ...customConfig }; }
    if (this.config.cleanPreviousResults && fs.existsSync(this.config.resultsDir)) {
      this.cleanDirectory(this.config.resultsDir);
    }
    if (!fs.existsSync(this.config.resultsDir)) { fs.mkdirSync(this.config.resultsDir, { recursive: true }); }
    this.writeEnvironmentInfo();
    this.writeCategories();
    this.initialized = true;
    Logger.info(`Allure initialized - Results will be saved to: ${this.config.resultsDir}`);
  }

  private static cleanDirectory(dirPath: string): void {
    const files = fs.readdirSync(dirPath);
    for (const file of files) {
      const filePath = path.join(dirPath, file);
      if (fs.lstatSync(filePath).isDirectory()) { this.cleanDirectory(filePath); fs.rmdirSync(filePath); }
      else { fs.unlinkSync(filePath); }
    }
  }

  private static writeEnvironmentInfo(): void {
    const envContent = Object.entries(this.config.environmentInfo).map(([key, value]) => `${key}=${value}`).join("\n");
    fs.writeFileSync(path.join(this.config.resultsDir, "environment.properties"), envContent);
  }

  private static writeCategories(): void {
    fs.writeFileSync(path.join(this.config.resultsDir, "categories.json"), JSON.stringify(this.config.categories, null, 2));
  }

  private static generateUUID(): string {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  private static generateHistoryId(testName: string): string {
    let hash = 0;
    for (let i = 0; i < testName.length; i++) { const char = testName.charCodeAt(i); hash = (hash << 5) - hash + char; hash = hash & hash; }
    return Math.abs(hash).toString(16);
  }

  static startSuite(suiteName: string): void {
    if (!this.initialized) { this.initialize(); }
    this.currentContainer = { uuid: this.generateUUID(), name: suiteName, children: [], start: Date.now(), stop: 0 };
    Logger.info(`Allure Suite Started: ${suiteName}`);
  }

  static endSuite(): void {
    if (this.currentContainer) {
      this.currentContainer.stop = Date.now();
      this.containers.push(this.currentContainer);
      const containerPath = path.join(this.config.resultsDir, `${this.currentContainer.uuid}-container.json`);
      fs.writeFileSync(containerPath, JSON.stringify(this.currentContainer, null, 2));
      Logger.info(`Allure Suite Ended: ${this.currentContainer.name}`);
      this.currentContainer = null;
    }
  }

  static startTest(testName: string, options?: {
    description?: string; severity?: AllureSeverity; feature?: string; story?: string;
    epic?: string; owner?: string; layer?: string; tags?: string[];
  }): void {
    if (!this.initialized) { this.initialize(); }
    const uuid = this.generateUUID();
    const labels: AllureLabel[] = [];
    labels.push({ name: "host", value: require("os").hostname() });
    labels.push({ name: "thread", value: process.pid.toString() });
    labels.push({ name: "framework", value: "Playwright" });
    labels.push({ name: "language", value: "TypeScript" });
    if (options?.severity) { labels.push({ name: "severity", value: options.severity }); }
    if (options?.feature) { labels.push({ name: "feature", value: options.feature }); }
    if (options?.story) { labels.push({ name: "story", value: options.story }); }
    if (options?.epic) { labels.push({ name: "epic", value: options.epic }); }
    if (options?.owner) { labels.push({ name: "owner", value: options.owner }); }
    if (options?.layer) { labels.push({ name: "layer", value: options.layer }); }
    if (options?.tags) { options.tags.forEach((tag) => { labels.push({ name: "tag", value: tag }); }); }
    this.currentTest = {
      uuid, historyId: this.generateHistoryId(testName), name: testName, fullName: testName,
      status: "unknown", stage: "running", start: Date.now(), stop: 0,
      labels, links: [], steps: [], attachments: [], parameters: [], description: options?.description,
    };
    if (this.currentContainer) { this.currentContainer.children.push(uuid); }
    this.currentStepStack = [];
    Logger.setTestName(testName);
    Logger.info(`Allure Test Started: ${testName}`);
  }

  static endTest(status: AllureStatus, error?: Error): void {
    if (this.currentTest) {
      this.currentTest.status = status;
      this.currentTest.stage = "finished";
      this.currentTest.stop = Date.now();
      if (error) { this.currentTest.statusDetails = { message: error.message, trace: error.stack }; }
      this.testResults.push(this.currentTest);
      const resultPath = path.join(this.config.resultsDir, `${this.currentTest.uuid}-result.json`);
      fs.writeFileSync(resultPath, JSON.stringify(this.currentTest, null, 2));
      Logger.info(`Allure Test Ended: ${this.currentTest.name} - Status: ${status}`);
      Logger.clearTestName();
      this.currentTest = null;
    }
  }

  static startStep(stepName: string): void {
    const step: AllureStep = { name: stepName, status: "unknown", stage: "running", start: Date.now(), stop: 0, steps: [], attachments: [], parameters: [] };
    if (this.currentStepStack.length > 0) {
      const parentStep = this.currentStepStack[this.currentStepStack.length - 1];
      if (!parentStep.steps) { parentStep.steps = []; }
      parentStep.steps.push(step);
    } else if (this.currentTest) { this.currentTest.steps.push(step); }
    this.currentStepStack.push(step);
    Logger.info(`  Step Started: ${stepName}`);
  }

  static endStep(status: AllureStatus = "passed", error?: Error): void {
    const step = this.currentStepStack.pop();
    if (step) {
      step.status = status; step.stage = "finished"; step.stop = Date.now();
      if (error) { step.statusDetails = { message: error.message, trace: error.stack }; }
      Logger.info(`  Step Ended: ${step.name} - ${status}`);
    }
  }

  static async step<T>(stepName: string, fn: () => Promise<T> | T): Promise<T> {
    this.startStep(stepName);
    try { const result = await fn(); this.endStep("passed"); return result; }
    catch (error) { this.endStep("failed", error as Error); throw error; }
  }

  static addParameter(name: string, value: string): void { if (this.currentTest) { this.currentTest.parameters.push({ name, value }); } }
  static addLink(url: string, name?: string, type: "issue" | "tms" | "custom" = "custom"): void { if (this.currentTest) { this.currentTest.links.push({ url, name, type }); } }
  static addIssue(issueId: string, issueUrl?: string): void { const url = issueUrl || `https://jira.example.com/browse/${issueId}`; this.addLink(url, issueId, "issue"); }
  static addTmsLink(testId: string, tmsUrl?: string): void { const url = tmsUrl || `https://tms.example.com/test/${testId}`; this.addLink(url, testId, "tms"); }
  static addLabel(name: string, value: string): void { if (this.currentTest) { this.currentTest.labels.push({ name, value }); } }
  static setSeverity(severity: AllureSeverity): void { this.addLabel("severity", severity); }
  static setFeature(feature: string): void { this.addLabel("feature", feature); }
  static setStory(story: string): void { this.addLabel("story", story); }
  static setEpic(epic: string): void { this.addLabel("epic", epic); }
  static setOwner(owner: string): void { this.addLabel("owner", owner); }
  static addTag(tag: string): void { this.addLabel("tag", tag); }
  static setDescription(description: string): void { if (this.currentTest) { this.currentTest.description = description; } }
  static setDescriptionHtml(html: string): void { if (this.currentTest) { this.currentTest.descriptionHtml = html; } }

  static attachFile(name: string, filePath: string, mimeType: string = "application/octet-stream"): void {
    if (!fs.existsSync(filePath)) { Logger.warning(`Attachment file not found: ${filePath}`); return; }
    const content = fs.readFileSync(filePath);
    this.attachContent(name, content, mimeType);
  }

  static attachContent(name: string, content: Buffer | string, mimeType: string = "text/plain"): void {
    const extension = this.getExtensionFromMimeType(mimeType);
    const fileName = `${this.generateUUID()}-attachment.${extension}`;
    const filePath = path.join(this.config.resultsDir, fileName);
    fs.writeFileSync(filePath, content);
    const attachment: AllureAttachment = { name, source: fileName, type: mimeType };
    if (this.currentStepStack.length > 0) {
      const currentStep = this.currentStepStack[this.currentStepStack.length - 1];
      if (!currentStep.attachments) { currentStep.attachments = []; }
      currentStep.attachments.push(attachment);
    } else if (this.currentTest) { this.currentTest.attachments.push(attachment); }
    Logger.info(`Attachment added: ${name}`);
  }

  static attachScreenshot(screenshotPath: string, name: string = "Screenshot"): void { this.attachFile(name, screenshotPath, "image/png"); }
  static attachScreenshotBuffer(buffer: Buffer, name: string = "Screenshot"): void { this.attachContent(name, buffer, "image/png"); }
  static attachJson(name: string, data: object): void { this.attachContent(name, JSON.stringify(data, null, 2), "application/json"); }
  static attachText(name: string, text: string): void { this.attachContent(name, text, "text/plain"); }
  static attachHtml(name: string, html: string): void { this.attachContent(name, html, "text/html"); }
  static attachVideo(videoPath: string, name: string = "Video"): void { this.attachFile(name, videoPath, "video/webm"); }

  private static getExtensionFromMimeType(mimeType: string): string {
    const mimeToExtension: Record<string, string> = {
      "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "text/plain": "txt",
      "text/html": "html", "text/csv": "csv", "application/json": "json", "application/xml": "xml",
      "video/webm": "webm", "video/mp4": "mp4", "application/pdf": "pdf",
    };
    return mimeToExtension[mimeType] || "bin";
  }

  static updateEnvironmentInfo(info: Record<string, string>): void {
    this.config.environmentInfo = { ...this.config.environmentInfo, ...info };
    this.writeEnvironmentInfo();
  }

  static getSummary(): { total: number; passed: number; failed: number; broken: number; skipped: number; unknown: number } {
    return {
      total: this.testResults.length,
      passed: this.testResults.filter((t) => t.status === "passed").length,
      failed: this.testResults.filter((t) => t.status === "failed").length,
      broken: this.testResults.filter((t) => t.status === "broken").length,
      skipped: this.testResults.filter((t) => t.status === "skipped").length,
      unknown: this.testResults.filter((t) => t.status === "unknown").length,
    };
  }

  static finalize(executorInfo?: {
    name?: string; type?: string; url?: string; buildOrder?: number;
    buildName?: string; buildUrl?: string; reportUrl?: string; reportName?: string;
  }): void {
    const executor = {
      name: executorInfo?.name || "Local Machine", type: executorInfo?.type || "local",
      url: executorInfo?.url || "", buildOrder: executorInfo?.buildOrder || 1,
      buildName: executorInfo?.buildName || `Build-${Date.now()}`, buildUrl: executorInfo?.buildUrl || "",
      reportUrl: executorInfo?.reportUrl || "", reportName: executorInfo?.reportName || "Allure Report",
    };
    fs.writeFileSync(path.join(this.config.resultsDir, "executor.json"), JSON.stringify(executor, null, 2));
    const summary = this.getSummary();
    Logger.info(`Allure Report Finalized. Total: ${summary.total}, Passed: ${summary.passed}, Failed: ${summary.failed}`);
    Logger.info(`Run 'npx allure generate ${this.config.resultsDir} --clean -o ${this.config.reportDir}' to generate HTML report`);
    Logger.info(`Run 'npx allure open ${this.config.reportDir}' to view the report`);
  }

  static getResultsDir(): string { return this.config.resultsDir; }
  static getReportDir(): string { return this.config.reportDir; }
}

/**
 * Allure Decorator for Test Methods
 * Usage: @AllureTest({ feature: 'Login', severity: 'critical' })
 */
export function AllureTest(options?: { feature?: string; story?: string; severity?: AllureSeverity; description?: string; }) {
  return function (target: object, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;
    descriptor.value = async function (...args: unknown[]) {
      AllureReportHelper.startTest(propertyKey, options);
      try { const result = await originalMethod.apply(this, args); AllureReportHelper.endTest("passed"); return result; }
      catch (error) { AllureReportHelper.endTest("failed", error as Error); throw error; }
    };
    return descriptor;
  };
}

/**
 * Allure Step Decorator
 * Usage: @allureStep('Click login button')
 */
export function allureStep(stepName: string) {
  return function (target: object, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;
    descriptor.value = async function (...args: unknown[]) {
      AllureReportHelper.startStep(stepName);
      try { const result = await originalMethod.apply(this, args); AllureReportHelper.endStep("passed"); return result; }
      catch (error) { AllureReportHelper.endStep("failed", error as Error); throw error; }
    };
    return descriptor;
  };
}