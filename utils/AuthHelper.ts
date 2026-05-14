import { BrowserContext, Page, Browser } from "@playwright/test";
import fs from "fs";
import path from "path";

/**
 * AuthHelper - Handles authentication for protected applications
 */
export class AuthHelper {
  private static authStateFile = "auth-state.json";

  /**
   * Perform Microsoft login
   */
  static async loginWithMicrosoft(
    page: Page,
    email: string,
    password: string
  ): Promise<void> {
    // Wait for login form
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');
    const submitButton = page.locator('button[type="submit"]');

    // Enter email
    if (await emailInput.isVisible({ timeout: 5000 }).catch(() => false)) {
      await emailInput.fill(email);
      await submitButton.click();
      await page.waitForTimeout(1000);
    }

    // Enter password
    if (
      await passwordInput.isVisible({ timeout: 5000 }).catch(() => false)
    ) {
      await passwordInput.fill(password);
      await submitButton.click();
      await page.waitForTimeout(1000);
    }

    // Wait for potential MFA or redirect
    await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
  }

  /**
   * Save authentication state to file
   */
  static async saveAuthState(context: BrowserContext, filePath?: string): Promise<void> {
    const file = filePath || this.authStateFile;
    await context.storageState({ path: file });
    console.log(`✓ Authentication state saved to: ${file}`);
  }

  /**
   * Load authentication state from file
   */
  static async loadAuthState(context: BrowserContext, filePath?: string): Promise<boolean> {
    const file = filePath || this.authStateFile;
    
    if (!fs.existsSync(file)) {
      console.log(`⚠ Auth state file not found: ${file}`);
      return false;
    }

    try {
      const storageState = JSON.parse(fs.readFileSync(file, "utf-8"));
      await context.addCookies(storageState.cookies || []);
      
      for (const origin of storageState.origins || []) {
        await context.addInitScript(() => {
          for (const item of origin.localStorage || []) {
            localStorage.setItem(item.name, item.value);
          }
        });
      }

      console.log(`✓ Authentication state loaded from: ${file}`);
      return true;
    } catch (error) {
      console.error(`✗ Failed to load auth state: ${error}`);
      return false;
    }
  }

  /**
   * Check if user is authenticated
   */
  static async isAuthenticated(page: Page, timeoutMs = 5000): Promise<boolean> {
    try {
      // Check if we're on a login page
      const isLoginPage = await page
        .locator('input[type="email"], input[type="password"]')
        .isVisible({ timeout: timeoutMs })
        .catch(() => false);

      return !isLoginPage;
    } catch {
      return false;
    }
  }

  /**
   * Setup authentication for context (use saved state or fresh login)
   */
  static async setupAuthentication(
    context: BrowserContext,
    page: Page,
    email?: string,
    password?: string
  ): Promise<boolean> {
    // Try to load saved auth state
    const stateLoaded = await this.loadAuthState(context);
    
    if (stateLoaded) {
      await page.reload();
      return await this.isAuthenticated(page);
    }

    // If no saved state and credentials provided, perform login
    if (email && password) {
      console.log("Attempting fresh authentication...");
      await this.loginWithMicrosoft(page, email, password);
      const isAuth = await this.isAuthenticated(page);
      
      if (isAuth) {
        await this.saveAuthState(context);
      }
      
      return isAuth;
    }

    return false;
  }

  /**
   * Clear authentication state
   */
  static clearAuthState(filePath?: string): void {
    const file = filePath || this.authStateFile;
    if (fs.existsSync(file)) {
      fs.unlinkSync(file);
      console.log(`✓ Authentication state cleared: ${file}`);
    }
  }
}