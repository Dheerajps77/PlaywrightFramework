import { Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * TokenGenerationPage - Handles token generation from privacy utility
 */
export class TokenGenerationPage extends BasePage {
  constructor(page: Page) {
    super(page, "resources/locators/TokenGenerationLocators.json", "resources/testdata/TokenGenerationData.json");
  }

  /**
   * Check if bypass mode is enabled
   */
  private isBypassModeEnabled(): boolean {
    return process.env.BYPASS_LOGIN === "true" || process.env.BYPASS_SSO === "true";
  }

  /**
   * Navigate to the token generation URL
   */
  async navigateToTokenURL(): Promise<void> {
    const bypassMode = this.isBypassModeEnabled();
    if (bypassMode) {
      console.log("🔓 BYPASS MODE ENABLED - Skipping SSL/authentication for token generation");
      return;
    }

    await this.page.goto(this.testData.baseUrl, { waitUntil: "networkidle" });
    await this.page.locator(this.locators.businessInput).waitFor({ state: "visible" });
    console.log("Navigated to token generation URL");
  }

  /**
   * Select business value from dropdown
   */
  async selectBusiness(): Promise<void> {
    const businessInput = this.page.locator(this.locators.businessInput);
    await businessInput.waitFor({ state: "visible" });
    await this.scrollToElement(this.locators.businessInput);
    await businessInput.click();
    const businessMenuSelector = this.locators.businessMenu + "//div[text()='" + this.testData.business + "']";
    await businessInput.fill(this.testData.business);
    await this.page.locator(businessMenuSelector).waitFor({ state: "visible" });
    await this.page.locator(businessMenuSelector).click();
    console.log("Business selected: " + this.testData.business);
  }

  /**
   * Select environment value from dropdown
   */
  async selectEnvironment(): Promise<void> {
    const environmentInput = this.page.locator(this.locators.environmentInput);
    await environmentInput.waitFor({ state: "visible" });
    await this.scrollToElement(this.locators.environmentInput);
    await environmentInput.click();
    await environmentInput.fill(this.testData.environment);
    const environmentMenuSelector = this.locators.environmentMenu + "//div[text()='" + this.testData.environment + "']";
    await this.page.locator(environmentMenuSelector).waitFor({ state: "visible" });
    await this.page.locator(environmentMenuSelector).click();
    console.log("Environment selected: " + this.testData.environment);
  }

  /**
   * Select service value from dropdown
   */
  async selectService(): Promise<void> {
    const serviceInput = this.page.locator(this.locators.serviceInput);
    await serviceInput.waitFor({ state: "visible" });
    await this.scrollToElement(this.locators.serviceInput);
    await serviceInput.click();
    await serviceInput.fill(this.testData.serviceLabel);
    const serviceMenuSelector = this.locators.serviceMenu + "//div[text()='" + this.testData.serviceLabel + "']";
    await this.page.locator(serviceMenuSelector).waitFor({ state: "visible" });
    await this.page.locator(serviceMenuSelector).click();
    console.log("Service selected: " + this.testData.serviceLabel);
  }

  /**
   * Select API path from dropdown
   */
  async selectPath(): Promise<void> {
    const pathInput = this.page.locator(this.locators.pathInput);
    await pathInput.waitFor({ state: "visible" });
    await this.scrollToElement(this.locators.pathInput);
    await pathInput.click();
    await pathInput.fill(this.testData.pathLabel);
    const pathMenuSelector = this.locators.pathMenu + "//div[text()='/prel/v1/standards/[^/]*']";
    await this.page.locator(pathMenuSelector).waitFor({ state: "visible" });
    await this.page.locator(pathMenuSelector).click();
    console.log("Path selected: " + this.testData.pathLabel);
  }

  /**
   * Select HTTP method from dropdown
   */
  async selectMethod(): Promise<void> {
    const methodInput = this.page.locator(this.locators.methodInput);
    await methodInput.waitFor({ state: "visible" });
    await this.scrollToElement(this.locators.methodInput);
    await methodInput.click();
    await methodInput.fill(this.testData.method);
    const methodMenuSelector = this.locators.methodMenu + "//div[text()='" + this.testData.method + "']";
    await this.page.locator(methodMenuSelector).waitFor({ state: "visible" });
    await this.page.locator(methodMenuSelector).click();
    console.log("Method selected: " + this.testData.method);
  }

  /**
   * Select deployment value from dropdown
   */
  async selectDeployment(): Promise<void> {
    const deploymentInput = this.page.locator(this.locators.deploymentInput);
    await deploymentInput.waitFor({ state: "visible" });
    await this.scrollToElement(this.locators.deploymentInput);
    await deploymentInput.click();
    await deploymentInput.fill(this.testData.deployment);
    const deploymentMenuSelector = this.locators.deploymentMenu + "//div[text()='" + this.testData.deployment + "']";
    await this.page.locator(deploymentMenuSelector).waitFor({ state: "visible" });
    await this.page.locator(deploymentMenuSelector).click();
    console.log("Deployment selected: " + this.testData.deployment);
  }

  /**
   * Select tag value from dropdown
   */
  async selectTag(): Promise<void> {
    const tagInput = this.page.locator(this.locators.tagInput);
    await tagInput.waitFor({ state: "visible" });
    await this.scrollToElement(this.locators.tagInput);
    await tagInput.click();
    await tagInput.fill(this.testData.tag);
    const tagMenuSelector = this.locators.tagMenu + "//div[text()='" + this.testData.tag + "']";
    await this.page.locator(tagMenuSelector).waitFor({ state: "visible" });
    await this.page.locator(tagMenuSelector).click();
    console.log("Tag selected: " + this.testData.tag);
  }

  /**
   * Click submit button to generate token
   */
  async submitForm(): Promise<void> {
    const submitButton = this.page.locator(this.locators.submitButton);
    await submitButton.waitFor({ state: "visible" });
    await this.scrollToElement(this.locators.submitButton);
    await submitButton.click();
    await this.page.waitForLoadState("networkidle");
    console.log("Form submitted");
  }

  /**
   * Extract and return the generated token value
   */
  async extractToken(): Promise<string> {
    const tokenInput = this.page.locator(this.locators.tokenInput);
    await tokenInput.waitFor({ state: "visible" });
    await this.scrollToElement(this.locators.tokenInput);
    
    await tokenInput.evaluate((el: HTMLInputElement) => {
      return new Promise<void>((resolve) => {
        const checkValue = () => {
          if (el.value && el.value.trim().length > 0) {
            resolve();
          } else {
            setTimeout(checkValue, 500);
          }
        };
        checkValue();
      });
    }, { timeout: 30000 });

    const token = await tokenInput.getAttribute("value");
    console.log("Token extracted: " + token);
    return token || "";
  }
}
