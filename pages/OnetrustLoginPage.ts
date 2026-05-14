import { Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * OnetrustLoginPage - Handles login functionality
 */
export class OnetrustLoginPage extends BasePage {
  constructor(page: Page) {
    super(
      page,
      "resources/locators/AccessRequestLocators.json",
      "resources/testdata/AccessRequestData.json"
    );
  }

  /**
   * Check if bypass mode is enabled
   */
  private isBypassModeEnabled(): boolean {
    return process.env.BYPASS_LOGIN === "true" || process.env.BYPASS_SSO === "true";
  }

  /**
   * Navigate to login page with optional bypass
   */
  async navigateToLoginPage(): Promise<void> {
    const bypassMode = this.isBypassModeEnabled();
    if (bypassMode) {
      console.log("🔓 BYPASS MODE ENABLED - Navigating directly to dashboard");
      await this.page.goto(this.testData.environment.queueUrl, { waitUntil: "networkidle" });
      await this.sleep(3000);
    } else {
      await this.page.goto(this.testData.environment.baseUrl);
      await this.sleep(5000);
    }
  }

  /**
   * Maximize browser window
   */
  async maximize(): Promise<void> {
    await this.maximizeWindow();
  }

  /**
   * Enter email and submit login form
   */
  async loginWithEmail(email: string = this.testData.credentials.email): Promise<void> {
    const bypassMode = this.isBypassModeEnabled();
    if (bypassMode) {
      console.log("🔓 BYPASS MODE ENABLED - Skipping email login");
      return;
    }

    const emailSelector = this.locators.login.emailInput;
    const submitSelector = this.locators.login.submitButton;

    await this.waitForElement(emailSelector);
    await this.clearInput(emailSelector);
    await this.fillInput(emailSelector, email);
    await this.click(submitSelector);
    await this.sleep(3000);
  }

  /**
   * Verify user is on welcome page
   */
  async verifyWelcomePage(): Promise<void> {
    const bypassMode = this.isBypassModeEnabled();
    if (bypassMode) {
      console.log("🔓 BYPASS MODE ENABLED - Skipping welcome page verification");
      return;
    }

    await this.sleep(5000);
    const expectedUrl = this.testData.environment.welcomeUrl;
    const actualUrl = await this.getCurrentURL();
    if (actualUrl !== expectedUrl) {
      throw new Error(`Expected URL: ${expectedUrl}, but got: ${actualUrl}`);
    }
  }

  /**
   * Click on DSAR tile
   */
  async clickDSARTile(): Promise<void> {
    const dsarTileSelector = this.locators.welcome.dsarTile;
    await this.waitForElement(dsarTileSelector);
    await this.click(dsarTileSelector);
    await this.sleep(3000);
  }
}
