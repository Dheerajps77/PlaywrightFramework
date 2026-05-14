import { defineConfig, devices } from '@playwright/test';
import * as path from 'path';

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// Uncomment to use dotenv for environment configuration
// import dotenv from 'dotenv';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * Get environment variable with default value
 */
const getEnvVar = (key: string, defaultValue: string): string => {
  return process.env[key] || defaultValue;
};

/**
 * Configuration Constants
 */
const CONFIG = {
  // Test directories
  testDir: './tests',
  outputDir: './test-results',
  
  // Timeouts (in milliseconds)
  timeout: 60000,
  expectTimeout: 10000,
  navigationTimeout: 30000,
  
  // Retry configuration
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  
  // Report directories
  allureResultsDir: './allure-results',
  htmlReportDir: './playwright-report',
  
  // Base URL
  baseURL: getEnvVar('BASE_URL', 'http://localhost:3000'),
};

/**
 * Playwright Test Configuration
 * See https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: CONFIG.testDir,
  
  /* Maximum time one test can run */
  timeout: CONFIG.timeout,
  
  /* Expect timeout */
  expect: {
    timeout: CONFIG.expectTimeout,
  },
  
  /* Run tests in files in parallel */
  fullyParallel: false,
  
  /* Fail the build on CI if you accidentally left test.only in the source code */
  forbidOnly: !!process.env.CI,
  
  /* Retry on CI only */
  retries: CONFIG.retries,
  
  /* Disable parallel tests to avoid report conflicts and data corruption */
  workers: 1,
  
  /* Output directory for test artifacts */
  outputDir: CONFIG.outputDir,
  
  /* Reporter configuration */
  reporter: [
    // Console reporter for terminal output
    ['list'],
    
    // HTML reporter for detailed visual reports
    ['html', { 
      outputFolder: CONFIG.htmlReportDir,
      open: 'never' // Change to 'on-failure' or 'always' as needed
    }],
    
    // JSON reporter for CI/CD integration
    ['json', { 
      outputFile: path.join(CONFIG.outputDir, 'test-results.json') 
    }],
    
    // JUnit reporter for CI/CD systems like Jenkins
    ['junit', { 
      outputFile: path.join(CONFIG.outputDir, 'junit-results.xml') 
    }],
    
    // Allure reporter for comprehensive test reports
    ['allure-playwright', {
      detail: true,
      outputFolder: CONFIG.allureResultsDir,
      suiteTitle: true,
      categories: [
        {
          name: 'Outdated tests',
          messageRegex: '.*FileNotFound.*',
        },
        {
          name: 'Product defects',
          messageRegex: '.*AssertionError.*',
        },
        {
          name: 'Test defects',
          messageRegex: '.*Error.*',
        },
      ],
      environmentInfo: {
        Framework: 'Playwright',
        Language: 'TypeScript',
        Platform: process.platform,
        Node_Version: process.version,
        CI: process.env.CI || 'false',
      },
    }],
  ],
  
  /* Shared settings for all the projects below */
  use: {
    /* Base URL to use in actions like `await page.goto('')` */
    baseURL: CONFIG.baseURL,

    /* Collect trace when retrying the failed test */
    trace: 'on-first-retry',
    
    /* Screenshot settings */
    screenshot: 'only-on-failure',
    
    /* Video settings */
    video: 'retain-on-failure',
    
    /* Navigation timeout */
    navigationTimeout: CONFIG.navigationTimeout,
    
    /* Action timeout */
    actionTimeout: 15000,
    
    /* Viewport settings */
    viewport: { width: 1920, height: 1080 },
    
    /* Ignore HTTPS errors */
    ignoreHTTPSErrors: true,
    
    /* Geolocation, locale, and timezone */
    locale: 'en-US',
    timezoneId: 'America/New_York',
    
    /* Color scheme */
    colorScheme: 'light',
    
    /* Extra HTTP headers */
    extraHTTPHeaders: {
      'Accept-Language': 'en-US,en;q=0.9',
    },
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { 
        ...devices['Desktop Chrome'],
        // Chrome-specific options
        launchOptions: {
          args: [
            '--disable-web-security',
            '--disable-features=IsolateOrigins,site-per-process',
          ],
        },
      },
    },

    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },

    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },

    {
      name: 'edge',
      use: { ...devices['Desktop Edge'], channel: 'msedge' },
    },

    /* Test against mobile viewports */
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 12'] },
    },

    /* Headed mode for debugging */
    {
      name: 'chromium-headed',
      use: {
        ...devices['Desktop Chrome'],
        headless: false,
        launchOptions: {
          slowMo: 100, // Slow down actions by 100ms
        },
      },
    },
  ],

  /* Global setup and teardown */
  // globalSetup: require.resolve('./global-setup'),
  // globalTeardown: require.resolve('./global-teardown'),

  /* Run your local dev server before starting the tests */
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  //   timeout: 120000,
  // },
});