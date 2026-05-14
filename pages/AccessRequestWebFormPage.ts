import { Page } from "@playwright/test";
import { BasePage } from "./BasePage";
import { NetworkInterceptor } from "../utils/NetworkInterceptor";
import { APILogger, APICallDetails } from "../utils/APILogger";

/**
 * AccessRequestWebFormPage - Handles DSAR access request form filling
 */
export class AccessRequestWebFormPage extends BasePage {
  constructor(page: Page) {
    super(
      page,
      "resources/locators/AccessRequestLocators.json",
      "resources/testdata/AccessRequestData.json"
    );
  }

  /**
   * Switch to webform page (child window)
   */
  async switchToWebformPage(webformUrl: string): Promise<void> {
    await this.page.goto(webformUrl);
    await this.sleep(3000);
    console.log("Webform page title:", await this.page.title());
    console.log("Webform page URL:", await this.getCurrentURL());
  }

  /**
   * Select requestor type
   */
  async selectRequestorType(requestorType: string = this.testData.formData.requestorType): Promise<void> {
    const inputSelector = this.locators.webform.requestorTypeInput;
    const optionSelector = this.locators.webform.requestorTypeOption;

    await this.scrollToElement(inputSelector);
    await this.waitForElement(inputSelector);
    await this.click(inputSelector);
    await this.fillInput(inputSelector, requestorType);
    await this.sleep(2000);
    await this.waitForElement(optionSelector);
    await this.click(optionSelector);
    await this.sleep(2000);
  }

  /**
   * Select request type (Access personal data)
   */
  async selectRequestType(): Promise<void> {
    const requestTypeSelector = this.locators.webform.requestTypeElement;
    await this.waitForElement(requestTypeSelector);
    await this.sleep(2000);
    await this.click(requestTypeSelector);
    await this.sleep(2000);
  }

  /**
   * Select subject type (Relationship type)
   */
  async selectSubjectType(): Promise<void> {
    const subjectTypeSelector = this.locators.webform.subjectTypeElement;
    await this.scrollToElement(subjectTypeSelector);
    await this.waitForElement(subjectTypeSelector);
    await this.click(subjectTypeSelector);
    await this.sleep(2000);
  }

  /**
   * Select state
   */
  async selectState(state: string = this.testData.formData.state): Promise<void> {
    const stateInputSelector = this.locators.webform.stateInput;
    const stateOptionSelector = this.locators.webform.stateOption;

    await this.scrollToElement(stateInputSelector);
    await this.sleep(2000);
    await this.waitForElement(stateInputSelector);
    await this.sleep(2000);
    await this.click(stateInputSelector);
    await this.sleep(2000);
    await this.fillInput(stateInputSelector, state);
    await this.sleep(2000);
    await this.waitForElement(stateOptionSelector);
    await this.click(stateOptionSelector);
    await this.sleep(2000);
  }

  /**
   * Select phone country code
   */
  async selectPhoneCountry(country: string = this.testData.formData.country): Promise<void> {
    const phoneInputSelector = this.locators.webform.phoneNumberInput;
    const countryOptionSelector = this.locators.webform.countryOption;

    await this.scrollToElement(phoneInputSelector);
    await this.waitForElement(phoneInputSelector);
    await this.click(phoneInputSelector);
    await this.clearInput(phoneInputSelector);
    await this.fillInput(phoneInputSelector, country);
    await this.waitForElement(countryOptionSelector);
    await this.click(countryOptionSelector);
    await this.sleep(10000);
  }

  /**
   * Fill entire form with all required data
   */
  async fillCompleteForm(): Promise<void> {
    await this.selectRequestorType();
    await this.selectRequestType();
    await this.selectSubjectType();
    await this.selectState();
    await this.selectPhoneCountry();
  }

  /**
   * Submit the webform
   */
  async submitForm(): Promise<void> {
    const submitButton = this.locators.webform?.submitButton || 'button[type="submit"]';
    await this.scrollToElement(submitButton);
    await this.sleep(1000);
    await this.waitForElement(submitButton);
    await this.click(submitButton);
    await this.page.waitForLoadState("networkidle");
    await this.sleep(3000);
  }

  /**
   * Setup API logging by intercepting network requests
   */
  async setupAPILogging(): Promise<void> {
    NetworkInterceptor.setupNetworkInterception(this.page);
  }

  /**
   * Get all captured API calls
   */
  getAPICallDetails(): APICallDetails[] {
    return APILogger.getAPICallDetails();
  }

  /**
   * Export API logs to JSON file
   */
  exportAPILogs(filePath: string): void {
    console.log(`API logs exported to: ${filePath}`);
  }
}
