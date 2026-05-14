import { Page, Browser, chromium } from "@playwright/test";
import { TokenGenerationPage } from "../pages/TokenGenerationPage";

/**
 * TokenUtility - Provides helper functions for token generation
 * This utility can be used across different test files
 */
export class TokenUtility {
  /**
   * Generate and return token from privacy utility
   * This function automates the entire token generation flow
   *
   * @returns Promise<string> - The generated token
   */
  static async getTokenFromURL(
    browser?: Browser
  ): Promise<{ token: string; page: Page; browser?: Browser }> {
    let page: Page;
    let launchBrowser = browser;
    let browserInstance: Browser | undefined;

    try {
      // Launch browser if not provided
      if (!launchBrowser) {
        browserInstance = await chromium.launch({
          headless: false,
          executablePath:
            "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
          args: [
            "--no-first-run",
            "--disable-first-run-ui",
            "--disable-sync",
            "--headless=new",
            "--disable-popup-blocking",
            "--disable-features=EdgeSigninPromo,msEdgeSignInPromos",
            "--no-default-browser-check",
            "--remote-allow-origins=*",
            "--start-maximized",
            "--disable-session-crashed-bubble",
          ],
        });
        launchBrowser = browserInstance;
      }

      // Create new page context
      const context = await launchBrowser.newContext();
      page = await context.newPage();

      // Initialize token generation page
      const tokenPage = new TokenGenerationPage(page);

      // Navigate to token generation URL
      await tokenPage.navigateToTokenURL();

      // Fill form with all required fields
      await tokenPage.selectBusiness();
      await tokenPage.selectEnvironment();
      await tokenPage.selectService();
      await tokenPage.selectPath();
      await tokenPage.selectMethod();
      await tokenPage.selectDeployment();
      await tokenPage.selectTag();

      // Submit the form
      await tokenPage.submitForm();

      // Extract token from the result field
      const token = await tokenPage.extractToken();

      console.log("Token generation completed successfully");
      console.log("Generated Token: " + token);

      return {
        token,
        page,
        browser: browserInstance,
      };
    } catch (error) {
      console.error("Error generating token: ", error);
      throw error;
    }
  }

  /**
   * Clean up resources after token generation
   *
   * @param page - The page instance to close
   * @param browser - Optional browser instance to close
   */
  static async cleanup(page: Page, browser?: Browser): Promise<void> {
    try {
      if (page) {
        await page.close();
      }
      if (browser) {
        await browser.close();
      }
      console.log("Resources cleaned up successfully");
    } catch (error) {
      console.error("Error during cleanup: ", error);
    }
  }
}