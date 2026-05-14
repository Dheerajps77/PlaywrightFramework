import { Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * DSARQueuePage - Handles DSAR queue operations
 */
export class DSARQueuePage extends BasePage {
  constructor(page: Page) {
    super(page, "resources/locators/AccessRequestLocators.json", "resources/testdata/AccessRequestData.json");
  }

  /**
   * Wait for DSAR queue page to load
   */
  async waitForQueuePageLoad(): Promise<void> {
    const expectedUrl = this.testData.environment.queueUrl;
    await this.waitForURL(expectedUrl);
    await this.sleep(2000);
  }

  /**
   * Click create request button
   */
  async clickCreateRequestButton(): Promise<void> {
    const buttonSelector = this.locators.dsarQueue.createRequestButton;
    await this.waitForElement(buttonSelector);
    await this.click(buttonSelector);
    await this.sleep(2000);
  }

  /**
   * Verify create request modal is displayed
   */
  async verifyCreateRequestModal(): Promise<void> {
    const headerSelector = this.locators.createRequestModal.modalHeader;
    await this.waitForElement(headerSelector);
    const headerText = await this.getText(headerSelector);
    const expectedTitle = this.testData.expectations.formTitle;
    if (headerText !== expectedTitle) {
      throw new Error(`Expected title: ${expectedTitle}, but got: ${headerText}`);
    }
  }

  /**
   * Select consumer option from dropdown
   */
  async selectConsumerOption(): Promise<void> {
    const selectTriggerSelector = this.locators.createRequestModal.selectTrigger;
    const consumerOptionSelector = this.locators.createRequestModal.consumerOptionText;
    const listboxSelector = this.locators.createRequestModal.listbox;

    await this.click(selectTriggerSelector);
    await this.waitForElement(listboxSelector);
    await this.sleep(3000);

    await this.scrollToElement(consumerOptionSelector);
    await this.waitForElement(consumerOptionSelector);
    await this.sleep(2000);
    await this.click(consumerOptionSelector);
    await this.sleep(2000);
  }

  /**
   * Click create button in modal
   */
  async clickCreateButton(): Promise<void> {
    const createButtonSelector = this.locators.createRequestModal.createButton;
    await this.waitForElement(createButtonSelector);
    await this.click(createButtonSelector);
    await this.sleep(3000);
  }

  /**
   * Get current page URL (for tracking parent window)
   */
  async getParentWindowURL(): Promise<string> {
    return await this.getCurrentURL();
  }
}
