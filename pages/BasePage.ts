import { Page, expect } from "@playwright/test";
import fs from "fs";
import path from "path";

/**
 * Base Page Class - Contains common utilities and helper methods
 * All page objects should extend this class
 */
export class BasePage {
  protected page: Page;
  protected locators: any;
  protected testData: any;

  constructor(page: Page, locatorsPath: string, testDataPath: string) {
    this.page = page;
    this.locators = this.loadJSON(locatorsPath);
    this.testData = this.loadJSON(testDataPath);
  }

  /**
   * Load JSON file from resources
   */
  private loadJSON(filePath: string): any {
    const absolutePath = path.join(process.cwd(), filePath);
    if (fs.existsSync(absolutePath)) {
      return JSON.parse(fs.readFileSync(absolutePath, "utf-8"));
    }
    throw new Error(`File not found: ${absolutePath}`);
  }

  /**
   * Wait for element to be visible
   */
  async waitForElement(selector: string, timeout: number = 5000): Promise<void> {
    await this.page.waitForSelector(selector, { timeout });
  }

  /**
   * Click on element
   */
  async click(selector: string): Promise<void> {
    await this.page.click(selector);
  }

  /**
   * Fill input field
   */
  async fillInput(selector: string, text: string): Promise<void> {
    await this.page.click(selector);
    await this.page.fill(selector, text);
  }

  /**
   * Clear input field
   */
  async clearInput(selector: string): Promise<void> {
    await this.page.click(selector);
    await this.page.press(selector, "Control+A");
    await this.page.press(selector, "Delete");
  }

  /**
   * Get text content of element
   */
  async getText(selector: string): Promise<string | null> {
    return await this.page.textContent(selector);
  }

  /**
   * Sleep/pause execution
   */
  async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Scroll element into view
   */
  async scrollToElement(selector: string): Promise<void> {
    await this.page.locator(selector).scrollIntoViewIfNeeded();
  }

  /**
   * Wait for URL to match
   */
  async waitForURL(url: string, timeout: number = 30000): Promise<void> {
    await this.page.waitForURL(url, { timeout });
  }

  /**
   * Get current URL
   */
  async getCurrentURL(): Promise<string> {
    return this.page.url();
  }

  /**
   * Maximize browser window
   */
  async maximizeWindow(): Promise<void> {
    await this.page.evaluate(() => {
      window.resizeTo(screen.width, screen.height);
    });
  }

  /**
   * Switch to popup/child window
   */
  async switchToNewPage(): Promise<Page> {
    const pagePromise = this.page.context().waitForEvent("page");
    const newPage = await pagePromise;
    await newPage.waitForLoadState("networkidle");
    return newPage;
  }

  /**
   * Close current page
   */
  async closePage(): Promise<void> {
    await this.page.close();
  }

  /**
   * Wait for condition
   */
  async waitForCondition(
    condition: () => Promise<boolean>,
    timeout: number = 30000
  ): Promise<void> {
    const startTime = Date.now();
    while (Date.now() - startTime < timeout) {
      if (await condition()) {
        return;
      }
      await this.sleep(500);
    }
    throw new Error("Condition timeout");
  }
}
