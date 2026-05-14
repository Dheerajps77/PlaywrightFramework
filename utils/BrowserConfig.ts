import { chromium, BrowserContext, LaunchOptions } from "@playwright/test";
import fs from "fs";
import path from "path";

/**
 * Browser Configuration - Handles Edge driver setup and launch options
 */
export class BrowserConfig {
  private testData: any;

  constructor() {
    const testDataPath = path.join(process.cwd(), "resources/testdata/AccessRequestData.json");
    if (fs.existsSync(testDataPath)) {
      this.testData = JSON.parse(fs.readFileSync(testDataPath, "utf-8"));
    }
  }

  /**
   * Get Edge browser launch options from config
   */
  getLaunchOptions(): LaunchOptions {
    const browserConfig = this.testData.browser;

    return {
      executablePath: browserConfig.executable,
      args: [
        "--no-first-run",
        "--disable-first-run-ui",
        "--disable-sync",
        "--disable-popup-blocking",
        "--disable-features=EdgeSigninPromo,msEdgeSignInPromos",
        "--no-default-browser-check",
        "--remote-allow-origins=*",
        "--start-maximized",
        "--disable-session-crashed-bubble",
      ],
      headless: false,
    };
  }

  /**
   * Get context options
   */
  getContextOptions(): any {
    const browserConfig = this.testData.browser;
    return {
      userDataDir: browserConfig.userDataDir,
    };
  }

  /**
   * Launch Edge browser with Playwright
   */
  async launchEdgeBrowser() {
    const browser = await chromium.launch(this.getLaunchOptions());
    const context = await browser.newContext(this.getContextOptions());
    const page = await context.newPage();
    return { browser, context, page };
  }
}