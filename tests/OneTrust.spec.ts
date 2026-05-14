import { test, expect } from "@playwright/test";
import fs from "fs";
import path from "path";
import { Logger, LogLevel } from "../utils/Logger";
import { ExtentReportHelper } from "../utils/ExtentReportHelper";

// Initialize logger at module level for enterprise-grade logging
Logger.initialize({
  logLevel: process.env.CI ? LogLevel.INFO : LogLevel.DEBUG, // Reduce verbosity in CI
  logToConsole: true,
  logToFile: true,
});

// Define test data directory path
const testDataDir = "test-data";

// Helper function to read test data files
function getTestData(fileName: string) {
  const filePath = path.join(testDataDir, fileName);
  if (fs.existsSync(filePath)) {
    return JSON.parse(fs.readFileSync(filePath, "utf-8"));
  }
  return {};
}

// Base URL and headers configuration
const BASE_URL = "https://tmdptc-dsrcreaterequestservice.qlab03.npe.tedge.adn-gw.t-mobile.com/privacy-compliance/v1/data-subject-rights/dsr-request";
const REQUEST_HEADER_JSON = { "Content-Type": "application/json" };
const APPLICATION_ID = { "application-id": "PRIDA-MagentaPostpaid" };
const APPLICATION_ID_METRO = { "application-id": "PRIDA-MbyT" };
const CHANNEL_ID = { "channel-id": "PRIDA-WEB" };

// Test configuration
const testConfig = {
  applicationId: APPLICATION_ID,
  channelId: CHANNEL_ID,
  requestHeader: REQUEST_HEADER_JSON,
};

// Initialize extent report before tests
test.beforeAll(async () => {
  ExtentReportHelper.initialize();
  Logger.startSection("DSR CREATE REQUEST API TEST SUITE STARTED");
  Logger.info("Initializing test environment");
  Logger.pass("Test suite ready");
});

// Generate report after all tests complete
test.afterAll(async () => {
  Logger.startSection("DSR CREATE REQUEST API TEST SUITE COMPLETED");
  Logger.info("Generating test reports...");
  ExtentReportHelper.generateReport();
  Logger.pass("Test reports generated successfully");
});

test.describe("DSRCreateRequestAPI Error Handling scenarios", () => {
  let accessToken: string;
  let popToken: string;

  test.beforeAll(async () => {
    accessToken = process.env.ACCESS_TOKEN || "your_access_token";
    popToken = process.env.POP_TOKEN || "your_pop_token";
    Logger.info(`Tokens initialized - AccessToken: ${accessToken.substring(0, 10)}...`);
  });

  async function makeRequest(request: any, body: any, headers: Record<string, string>, expectedStatus: number) {
    const response = await request.post(BASE_URL, { data: body, headers: { ...REQUEST_HEADER_JSON, ...headers } });
    return response;
  }

  test("TC-4944: Validate 401 if mandatory field Authorization is missing", async ({ request }) => {
    const testName = "TC-4944: Validate 401 if mandatory field Authorization is missing";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing missing Authorization header");
      const headers = { "x-auth-originator": accessToken, ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("DSRCreateRequestAccessPostpaid.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(401);
      const body = await response.json();
      expect(body.code).toBe("Security-1001");
      expect(body.userMessage).toBe("Unauthorized");
      expect(body.systemMessage).toBe("Unauthorized");
      Logger.pass("Assertion passed: 401 status with correct error code");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "Authorization validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "Authorization validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4946: Validate 400 if X-Authorization header is missing", async ({ request }) => {
    const testName = "TC-4946: Validate 400 if X-Authorization header is missing";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing missing X-Authorization header");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("DSRCreateRequestAccessPostpaid.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("invalid_pop_token");
      expect(body.userMessage).toBe("Bad Request");
      Logger.pass("Assertion passed: 400 status with invalid_pop_token");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "X-Authorization validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "X-Authorization validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4948: Validate 400 if invalid token in X-Auth-Originator header", async ({ request }) => {
    const testName = "TC-4948: Validate 400 if invalid token in X-Auth-Originator header";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing invalid X-Auth-Originator token");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": "invalid_token", ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("DSRCreateRequestAccessPostpaid.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("invalid_pop_token");
      Logger.pass("Assertion passed: 400 status with invalid token");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "Invalid token validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "Invalid token validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4950: Validate 401 if X-auth-originator header is missing", async ({ request }) => {
    const testName = "TC-4950: Validate 401 if X-auth-originator header is missing";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing missing X-auth-originator header");
      const headers = { Authorization: `Bearer ${accessToken}`, ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("DSRCreateRequestAccessPostpaid.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(401);
      const body = await response.json();
      expect(body.code).toBe("Security-1001");
      Logger.pass("Assertion passed: 401 status");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "X-auth-originator header validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "X-auth-originator header validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4953: Validate 400 if application-id header is missing", async ({ request }) => {
    const testName = "TC-4953: Validate 400 if application-id header is missing";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing missing application-id header");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...CHANNEL_ID };
      const requestBody = getTestData("DSRCreateRequestAccessPostpaid.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4009");
      expect(body.userMessage).toBe("Application-id is missing");
      Logger.pass("Assertion passed: 400 status with correct error code");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "Application-id header validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "Application-id header validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4956: Validate 400 if channel-id header is missing", async ({ request }) => {
    const testName = "TC-4956: Validate 400 if channel-id header is missing";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing missing channel-id header");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID };
      const requestBody = getTestData("DSRCreateRequestAccessPostpaid.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4011");
      expect(body.userMessage).toBe("Channel-id is missing");
      Logger.pass("Assertion passed: 400 status with correct error code");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "Channel-id header validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "Channel-id header validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4959: Validate 400 if requestType field is missing", async ({ request }) => {
    const testName = "TC-4959: Validate 400 if requestType field is missing";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing missing requestType field");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("MissingRequestType.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4001");
      expect(body.userMessage).toBe("RequestType is missing or not valid");
      Logger.pass("Assertion passed: 400 status with correct error code");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "RequestType validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "RequestType validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4962: Validate 400 if requestType field is null", async ({ request }) => {
    const testName = "TC-4962: Validate 400 if requestType field is null";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing null requestType field");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("NullRequestType.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4001");
      Logger.pass("Assertion passed: 400 status");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "Null requestType validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "Null requestType validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4964: Validate 400 if userInfo field is missing", async ({ request }) => {
    const testName = "TC-4964: Validate 400 if userInfo field is missing";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing missing userInfo field");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("MissingUserInfo.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4002");
      expect(body.userMessage).toBe("UserInfo is missing");
      Logger.pass("Assertion passed: 400 status with correct error code");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "UserInfo validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "UserInfo validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4967: Validate 400 if authService field is missing", async ({ request }) => {
    const testName = "TC-4967: Validate 400 if authService field is missing";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing missing authService field");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("MissingAuthService.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4003");
      expect(body.userMessage).toBe("AuthService is missing");
      Logger.pass("Assertion passed: 400 status with correct error code");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "AuthService validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "AuthService validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4945: Validate 400 if authService field is null", async ({ request }) => {
    const testName = "TC-4945: Validate 400 if authService field is null";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing null authService field");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("NullAuthService.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4003");
      Logger.pass("Assertion passed: 400 status");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "Null authService validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "Null authService validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4947: Validate 400 if email field is missing", async ({ request }) => {
    const testName = "TC-4947: Validate 400 if email field is missing";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing missing email field");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("MissingEmail.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4005");
      expect(body.userMessage).toBe("Email is missing");
      Logger.pass("Assertion passed: 400 status with correct error code");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "Email validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "Email validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4949: Validate 400 if email field is null", async ({ request }) => {
    const testName = "TC-4949: Validate 400 if email field is null";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing null email field");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("NullEmail.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4005");
      Logger.pass("Assertion passed: 400 status");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "Null email validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "Null email validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4951: Validate 400 if country field is missing", async ({ request }) => {
    const testName = "TC-4951: Validate 400 if country field is missing";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing missing country field");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("MissingCountry.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4006");
      expect(body.userMessage).toBe("Country is missing or not valid");
      Logger.pass("Assertion passed: 400 status with correct error code");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "Country validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "Country validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4954: Validate 400 if country field is null", async ({ request }) => {
    const testName = "TC-4954: Validate 400 if country field is null";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing null country field");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("NullCountry.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4006");
      Logger.pass("Assertion passed: 400 status");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "Null country validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "Null country validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4957: Validate 400 if state field is missing", async ({ request }) => {
    const testName = "TC-4957: Validate 400 if state field is missing";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing missing state field");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("MissingStateField.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4007");
      expect(body.userMessage).toBe("State is missing or not valid");
      Logger.pass("Assertion passed: 400 status with correct error code");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "State validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "State validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4960: Validate 400 if state field is null", async ({ request }) => {
    const testName = "TC-4960: Validate 400 if state field is null";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing null state field");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("NullStateField.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4007");
      Logger.pass("Assertion passed: 400 status");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "Null state validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "Null state validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4963: Validate 400 if RequestSubmittedDate field is missing", async ({ request }) => {
    const testName = "TC-4963: Validate 400 if RequestSubmittedDate field is missing";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing missing RequestSubmittedDate field");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("MissingRequestSubmittedDate.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4008");
      expect(body.userMessage).toBe("RequestSubmittedDate is missing");
      Logger.pass("Assertion passed: 400 status with correct error code");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "RequestSubmittedDate validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "RequestSubmittedDate validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4965: Validate 400 if RequestSubmittedDate field is null", async ({ request }) => {
    const testName = "TC-4965: Validate 400 if RequestSubmittedDate field is null";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing null RequestSubmittedDate field");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID, ...CHANNEL_ID };
      const requestBody = getTestData("NullRequestSubmittedDate.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4008");
      Logger.pass("Assertion passed: 400 status");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "Null RequestSubmittedDate validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "Null RequestSubmittedDate validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4968: Validate 400 if msisdn is missing for Metro Customer", async ({ request }) => {
    const testName = "TC-4968: Validate 400 if msisdn is missing for Metro Customer";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing missing msisdn for Metro customer");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID_METRO, ...CHANNEL_ID, "x-auth-originator-metro": accessToken };
      const requestBody = getTestData("MissingMsisdnForMetroCustomer.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4019");
      expect(body.userMessage).toBe("MSISDN is missing");
      Logger.pass("Assertion passed: 400 status with correct error code");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "MSISDN validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "MSISDN validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4952: Validate 400 if x-auth-originator-metro header is missing", async ({ request }) => {
    const testName = "TC-4952: Validate 400 if x-auth-originator-metro header is missing";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing missing x-auth-originator-metro header");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID_METRO, ...CHANNEL_ID };
      const requestBody = getTestData("DSRCreateRequestAccessMetro.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4016");
      expect(body.userMessage).toBe("Missing X-auth-originator-metro header");
      Logger.pass("Assertion passed: 400 status with correct error code");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "X-auth-originator-metro header validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "X-auth-originator-metro header validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4955: Validate 400 if application-id header is missing for Metro Customer", async ({ request }) => {
    const testName = "TC-4955: Validate 400 if application-id header is missing for Metro Customer";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing missing application-id header for Metro customer");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...CHANNEL_ID, "x-auth-originator-metro": accessToken };
      const requestBody = getTestData("DSRCreateRequestAccessMetro.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.code).toBe("DU0254264_4009");
      expect(body.userMessage).toBe("Application-id is missing");
      Logger.pass("Assertion passed: 400 status with correct error code");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "Application-id header validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "Application-id header validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });

  test("TC-4958: Validate 400 if channel-id is missing for Metro customer", async ({ request }) => {
    const testName = "TC-4958: Validate 400 if channel-id is missing for Metro customer";
    const startTime = Date.now();
    try {
      Logger.startSection(testName);
      Logger.info("Testing missing channel-id for Metro customer");
      const headers = { Authorization: `Bearer ${accessToken}`, "x-auth-originator": accessToken, ...APPLICATION_ID_METRO, "x-auth-originator-metro": accessToken };
      const requestBody = getTestData("DSRCreateRequestAccessMetro.json");
      const response = await request.post(BASE_URL, { data: requestBody, headers });
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body).toHaveProperty("error");
      Logger.pass("Assertion passed: 400 status with error property");
      const duration = Date.now() - startTime;
      ExtentReportHelper.addTestResult(testName, "PASS", duration, "Channel-id validation successful");
      Logger.endSection();
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.fail(`Test failed: ${error}`);
      Logger.error("Error Details:", error as Error);
      ExtentReportHelper.addTestResult(testName, "FAIL", duration, "Channel-id validation failed", (error as Error).message);
      Logger.endSection();
      throw error;
    }
  });
});