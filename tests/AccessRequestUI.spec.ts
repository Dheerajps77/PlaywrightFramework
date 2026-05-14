import { test, expect } from "@playwright/test";
import { BrowserConfig } from "../utils/BrowserConfig";
import { OnetrustLoginPage } from "../pages/OnetrustLoginPage";
import { DSARQueuePage } from "../pages/DSARQueuePage";
import { AccessRequestWebFormPage } from "../pages/AccessRequestWebFormPage";
import { Logger, LogLevel } from "../utils/Logger";
import { ExtentReportHelper } from "../utils/ExtentReportHelper";

/**
 * Access Request UI Tests
 * Tests the complete flow of creating a DSAR access request in OneTrast application
 */

// Initialize logger at module level for enterprise-grade logging
Logger.initialize({
  logLevel: process.env.CI ? LogLevel.INFO : LogLevel.DEBUG,
  logToConsole: true,
  logToFile: true,
});

// Initialize extent report before tests
test.beforeAll(async () => {
  ExtentReportHelper.initialize();
  Logger.startSection("ACCESS REQUEST UI TEST SUITE STARTED");
  Logger.info("Initializing test environment");
  Logger.pass("Test suite ready");
});

// Generate report after all tests complete
test.afterAll(async () => {
  Logger.startSection("ACCESS REQUEST UI TEST SUITE COMPLETED");
  Logger.info("Generating test reports...");
  ExtentReportHelper.generateReport();
  Logger.pass("Test reports generated successfully");
});

test.describe("Access Request Data - UI Tests", () => {
  let browserConfig: BrowserConfig;
  let loginPage: OnetrustLoginPage;
  let dsarQueuePage: DSARQueuePage;
  let webformPage: AccessRequestWebFormPage;

  test.beforeAll(async () => {
    browserConfig = new BrowserConfig();
    Logger.info("Browser configuration initialized");
  });

  test("TC-UI-001: Validate Access request data in OneTrast Application", async () => {
    const testName = "TC-UI-001: Validate Access request data in OneTrast Application";
    const startTime = Date.now();

    let browser: any, context: any, page: any;

    try {
      Logger.startSection(testName);
      Logger.info("Starting Access Request UI flow");

      // Launch browser with Edge configuration
      const browserInstance = await browserConfig.launchEdgeBrowser();
      browser = browserInstance.browser;
      context = browserInstance.context;
      page = browserInstance.page;

      // Initialize page objects
      loginPage = new OnetrustLoginPage(page);
      dsarQueuePage = new DSARQueuePage(page);

      // Step 1-11: Full login -> DSAR queue -> Create request -> Fill webform -> Submit
      Logger.info("Step 1: Navigating to login page...");
      await loginPage.navigateToLoginPage();
      await loginPage.maximize();

      Logger.info("Step 2: Logging in with email...");
      await loginPage.loginWithEmail();
      await loginPage.verifyWelcomePage();

      Logger.info("Step 3: Clicking DSAR tile...");
      await loginPage.clickDSARTile();

      Logger.info("Step 4: Waiting for DSAR queue page...");
      await dsarQueuePage.waitForQueuePageLoad();

      Logger.info("Step 5: Clicking create request button...");
      await dsarQueuePage.clickCreateRequestButton();

      Logger.info("Step 6: Verifying create request modal...");
      await dsarQueuePage.verifyCreateRequestModal();

      Logger.info("Step 7: Selecting consumer option...");
      await dsarQueuePage.selectConsumerOption();

      Logger.info("Step 8: Clicking create button...");
      await dsarQueuePage.clickCreateButton();

      // Switch to webform popup
      const newPagePromise = context.waitForEvent("page");
      const webformPageInstance = await newPagePromise;
      await webformPageInstance.waitForLoadState("networkidle");

      webformPage = new AccessRequestWebFormPage(webformPageInstance);

      // Step 10: Fill form
      Logger.info("Step 10: Filling access request form...");
      await webformPage.selectRequestorType();
      await webformPage.selectRequestType();
      await webformPage.selectSubjectType();
      await webformPage.selectState();
      await webformPage.selectPhoneCountry();

      // Step 11: Submit with API logging
      Logger.info("Step 11: Submitting webform with API logging...");
      await webformPage.setupAPILogging();
      await webformPage.submitForm();

      // Verify webform URL
      const webformURL = await webformPage.getCurrentURL();
      expect(webformURL).toContain("privacyportaluat.onetrust.com");

      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "Access request flow completed successfully");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "Access request flow failed", (error as Error).message);
      Logger.endSection();
      throw error;
    } finally {
      try {
        if (context) await context.close();
        if (browser) await browser.close();
      } catch (cleanupError) {
        Logger.warning(`Cleanup error: ${cleanupError}`);
      }
    }
  });
});