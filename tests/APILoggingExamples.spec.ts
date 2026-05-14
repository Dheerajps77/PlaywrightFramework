/**
 * API Logging Examples - Various usage scenarios
 * Demonstrates how to use API logging in different test scenarios
 */

import { test, expect } from "@playwright/test";
import { BrowserConfig } from "../utils/BrowserConfig";
import { OnetrustLoginPage } from "../pages/OnetrustLoginPage";
import { DSARQueuePage } from "../pages/DSARQueuePage";
import { AccessRequestWebFormPage } from "../pages/AccessRequestWebFormPage";
import { Logger } from "../utils/Logger";
import { ExtentReportHelper } from "../utils/ExtentReportHelper";
import { APICallDetails } from "../utils/APILogger";

// Initialize extent report before tests
test.beforeAll(async () => {
  ExtentReportHelper.initialize();
  Logger.startSection("API LOGGING EXAMPLES TEST SUITE STARTED");
});

test.afterAll(async () => {
  Logger.startSection("API LOGGING EXAMPLES TEST SUITE COMPLETED");
  ExtentReportHelper.generateReport();
});

test.describe("API Logging Examples", () => {
  let browserConfig: BrowserConfig;

  test.beforeAll(async () => {
    browserConfig = new BrowserConfig();
    Logger.info("Browser configuration initialized");
  });

  /**
   * Example 1: Basic form submission with API logging
   */
  test("Example 1: Basic form submission with API logging", async () => {
    const testName = "Example 1: Basic form submission with API logging";
    const startTime = Date.now();

    let browser: any, context: any, page: any;

    try {
      Logger.startSection(testName);

      const browserInstance = await browserConfig.launchEdgeBrowser();
      browser = browserInstance.browser;
      context = browserInstance.context;
      page = browserInstance.page;

      const loginPage = new OnetrustLoginPage(page);
      const dsarQueuePage = new DSARQueuePage(page);

      // Login and navigate to form
      await loginPage.navigateToLoginPage();
      await loginPage.loginWithEmail();
      await loginPage.clickDSARTile();
      await dsarQueuePage.waitForQueuePageLoad();
      await dsarQueuePage.clickCreateRequestButton();
      await dsarQueuePage.selectConsumerOption();
      await dsarQueuePage.clickCreateButton();

      const newPagePromise = context.waitForEvent("page");
      const webformPageInstance = await newPagePromise;
      const webformPage = new AccessRequestWebFormPage(webformPageInstance);

      // Fill and submit form with API logging
      Logger.info("Filling form...");
      await webformPage.selectRequestorType();
      await webformPage.selectRequestType();
      await webformPage.selectSubjectType();
      await webformPage.selectState();
      await webformPage.selectPhoneCountry();
      Logger.pass("Form filled");

      // Submit form with API logging
      Logger.info("Submitting form...");
      await webformPage.submitForm();

      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "Form submitted with API logging");
      Logger.endSection();
    } catch (error) {
      Logger.fail(`Test failed: ${error}`);
      ExtentReportHelper.addTestResult(testName, "FAIL", Date.now() - startTime, (error as Error).message);
    } finally {
      if (context) await context.close();
      if (browser) await browser.close();
    }
  });

  /**
   * Example 2: Verify specific API call details
   */
  test("Example 2: Verify specific API call details", async () => {
    const testName = "Example 2: Verify specific API call details";
    const startTime = Date.now();

    let browser: any, context: any, page: any;

    try {
      Logger.startSection(testName);

      const browserInstance = await browserConfig.launchEdgeBrowser();
      browser = browserInstance.browser;
      context = browserInstance.context;
      page = browserInstance.page;

      const loginPage = new OnetrustLoginPage(page);
      const dsarQueuePage = new DSARQueuePage(page);

      // Setup and navigate
      await loginPage.navigateToLoginPage();
      await loginPage.loginWithEmail();
      await loginPage.clickDSARTile();
      await dsarQueuePage.waitForQueuePageLoad();
      await dsarQueuePage.clickCreateRequestButton();
      await dsarQueuePage.selectConsumerOption();
      await dsarQueuePage.clickCreateButton();

      const newPagePromise = context.waitForEvent("page");
      const webformPageInstance = await newPagePromise;
      const webformPage = new AccessRequestWebFormPage(webformPageInstance);

      // Fill and submit form
      await webformPage.selectRequestorType();
      await webformPage.selectRequestType();
      await webformPage.selectSubjectType();
      await webformPage.selectState();
      await webformPage.selectPhoneCountry();
      await webformPage.submitForm();

      // Verify API calls
      Logger.startSection("VERIFYING API CALLS");
      const apiCalls: APICallDetails[] = webformPage.getAPICallDetails();
      Logger.info(`Total API calls: ${apiCalls.length}`);

      // Check for DSR request API call
      const dsrCall = apiCalls.find((call) => call.request.url.includes("dsr-request") && call.request.method === "POST");

      if (dsrCall) {
        Logger.pass("DSR request API call found");
        Logger.info(`Status: ${dsrCall.response.status} ${dsrCall.response.statusText}`);
        Logger.info(`Response time: ${dsrCall.response.responseTime}ms`);

        expect(dsrCall.response.status).toBe(200);
        Logger.pass("DSR request API returned status 200");

        // Verify response contains expected fields
        if (dsrCall.response.body && typeof dsrCall.response.body === "object") {
          Logger.info(`Response body keys: ${Object.keys(dsrCall.response.body).join(", ")}`);
        }
      } else {
        Logger.warning("DSR request API call not found");
      }

      Logger.endSection();

      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "API call verification completed");
      Logger.endSection();
    } catch (error) {
      Logger.fail(`Test failed: ${error}`);
      ExtentReportHelper.addTestResult(testName, "FAIL", Date.now() - startTime, (error as Error).message);
    } finally {
      if (context) await context.close();
      if (browser) await browser.close();
    }
  });

  /**
   * Example 3: Export and analyze API logs
   */
  test("Example 3: Export and analyze API logs", async () => {
    const testName = "Example 3: Export and analyze API logs";
    const startTime = Date.now();

    let browser: any, context: any, page: any;

    try {
      Logger.startSection(testName);

      const browserInstance = await browserConfig.launchEdgeBrowser();
      browser = browserInstance.browser;
      context = browserInstance.context;
      page = browserInstance.page;

      const loginPage = new OnetrustLoginPage(page);
      const dsarQueuePage = new DSARQueuePage(page);

      // Setup and navigate
      await loginPage.navigateToLoginPage();
      await loginPage.loginWithEmail();
      await loginPage.clickDSARTile();
      await dsarQueuePage.waitForQueuePageLoad();
      await dsarQueuePage.clickCreateRequestButton();
      await dsarQueuePage.selectConsumerOption();
      await dsarQueuePage.clickCreateButton();

      const newPagePromise = context.waitForEvent("page");
      const webformPageInstance = await newPagePromise;
      const webformPage = new AccessRequestWebFormPage(webformPageInstance);

      // Fill and submit form
      await webformPage.selectRequestorType();
      await webformPage.selectRequestType();
      await webformPage.selectSubjectType();
      await webformPage.selectState();
      await webformPage.selectPhoneCountry();
      await webformPage.submitForm();

      // Export logs
      Logger.startSection("EXPORTING API LOGS");
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const logFile = `test-results/api-logs/example-3-logs-${timestamp}.json`;
      webformPage.exportAPILogs(logFile);
      Logger.pass(`Logs exported to: ${logFile}`);
      Logger.endSection();

      // Analyze logs
      Logger.startSection("ANALYZING API LOGS");
      const apiCalls: APICallDetails[] = webformPage.getAPICallDetails();

      // Count by method
      const byMethod = apiCalls.reduce(
        (acc, call) => {
          acc[call.request.method] = (acc[call.request.method] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>
      );
      Logger.info("API calls by method:");
      Object.entries(byMethod).forEach(([method, count]) => {
        Logger.info(`  ${method}: ${count}`);
      });

      // Count by status
      const byStatus = apiCalls.reduce(
        (acc, call) => {
          const status = call.response.status;
          acc[status] = (acc[status] || 0) + 1;
          return acc;
        },
        {} as Record<number, number>
      );
      Logger.info("API calls by status:");
      Object.entries(byStatus).forEach(([status, count]) => {
        Logger.info(`  ${status}: ${count}`);
      });

      // Calculate timing
      const totalTime = apiCalls.reduce((sum, call) => sum + call.response.responseTime, 0);
      const avgTime = totalTime / apiCalls.length;
      Logger.info(`Total response time: ${totalTime}ms`);
      Logger.info(`Average response time: ${avgTime.toFixed(2)}ms`);

      Logger.endSection();

      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "API logs exported and analyzed");
      Logger.endSection();
    } catch (error) {
      Logger.fail(`Test failed: ${error}`);
      ExtentReportHelper.addTestResult(testName, "FAIL", Date.now() - startTime, (error as Error).message);
    } finally {
      if (context) await context.close();
      if (browser) await browser.close();
    }
  });

  /**
   * Example 4: Check for failed API calls
   */
  test("Example 4: Verify no failed API calls", async () => {
    const testName = "Example 4: Verify no failed API calls";
    const startTime = Date.now();

    let browser: any, context: any, page: any;

    try {
      Logger.startSection(testName);

      const browserInstance = await browserConfig.launchEdgeBrowser();
      browser = browserInstance.browser;
      context = browserInstance.context;
      page = browserInstance.page;

      const loginPage = new OnetrustLoginPage(page);
      const dsarQueuePage = new DSARQueuePage(page);

      // Setup and navigate
      await loginPage.navigateToLoginPage();
      await loginPage.loginWithEmail();
      await loginPage.clickDSARTile();
      await dsarQueuePage.waitForQueuePageLoad();
      await dsarQueuePage.clickCreateRequestButton();
      await dsarQueuePage.selectConsumerOption();
      await dsarQueuePage.clickCreateButton();

      const newPagePromise = context.waitForEvent("page");
      const webformPageInstance = await newPagePromise;
      const webformPage = new AccessRequestWebFormPage(webformPageInstance);

      // Fill and submit form
      await webformPage.selectRequestorType();
      await webformPage.selectRequestType();
      await webformPage.selectSubjectType();
      await webformPage.selectState();
      await webformPage.selectPhoneCountry();
      await webformPage.submitForm();

      // Check for failed calls
      Logger.startSection("CHECKING API CALL STATUS");
      const apiCalls: APICallDetails[] = webformPage.getAPICallDetails();

      const failedCalls: APICallDetails[] = apiCalls.filter((call) => call.response.status >= 400);
      const successCalls: APICallDetails[] = apiCalls.filter((call) => call.response.status < 400);

      Logger.info(`Total calls: ${apiCalls.length}`);
      Logger.info(`Successful calls: ${successCalls.length}`);
      Logger.info(`Failed calls: ${failedCalls.length}`);

      if (failedCalls.length > 0) {
        Logger.startSection("FAILED API CALLS");
        failedCalls.forEach((call) => {
          Logger.fail(
            `${call.request.method} ${call.request.url} - ${call.response.status} ${call.response.statusText}`
          );
        });
        Logger.endSection();
      } else {
        Logger.pass("No failed API calls detected");
      }

      expect(failedCalls.length).toBe(0);
      Logger.endSection();

      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "API call status verification completed");
      Logger.endSection();
    } catch (error) {
      Logger.fail(`Test failed: ${error}`);
      ExtentReportHelper.addTestResult(testName, "FAIL", Date.now() - startTime, (error as Error).message);
    } finally {
      if (context) await context.close();
      if (browser) await browser.close();
    }
  });
});