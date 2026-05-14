/**
 * NetworkInterceptor - Intercepts and logs network requests/responses in Playwright
 * Automatically captures all API calls made during the test session
 */

import { Page, Response } from "@playwright/test";
import { APILogger } from "./APILogger";

export class NetworkInterceptor {
  /**
   * Setup network request interception on a page
   * Logs all API requests and responses automatically
   */
  static setupNetworkInterception(page: Page): void {
    // Intercept route to capture all requests
    page.on("request", (request) => {
      const method = request.method();
      const url = request.url();
      const headers = request.headers();
      const postData = request.postDataJSON().catch(() => request.postData());

      // Log API requests only (not static assets)
      if (this.isAPIRequest(url)) {
        APILogger.logAPIRequest(method, url, headers, postData);
      }
    });

    // Intercept responses to capture status and body
    page.on("response", async (response) => {
      const url = response.url();
      const status = response.status();
      const statusText = response.statusText();
      const headers = response.headers();
      const request = response.request();
      const method = request.method();

      // Log API responses only (not static assets)
      if (this.isAPIRequest(url)) {
        try {
          const responseBody = await response.json().catch(() => response.text());
          APILogger.logAPICall(
            method,
            url,
            request.headers(),
            request.postDataJSON().catch(() => request.postData()),
            status,
            statusText,
            headers,
            responseBody,
            0 // Response time calculation if needed
          );
        } catch (error) {
          APILogger.logAPICall(
            method,
            url,
            request.headers(),
            request.postDataJSON().catch(() => request.postData()),
            status,
            statusText,
            headers,
            null,
            0
          );
        }
      }
    });

    console.log("[NETWORK-INTERCEPTOR] Network interception setup complete. All API calls will be logged.");
  }

  /**
   * Check if URL is an API request (not static assets)
   */
  private static isAPIRequest(url: string): boolean {
    // Filter out common static assets
    const staticAssetPatterns = [
      /\.(js|css|png|jpg|jpeg|gif|svg|woff|woff2|ttf|eot|ico|webp)(\?.*)?$/i,
      /\/fonts\//i,
      /\/static\//i,
      /\/assets\//i,
      /\.map$/i,
    ];

    return !staticAssetPatterns.some((pattern) => pattern.test(url));
  }

  /**
   * Clear all interceptors
   */
  static clearInterceptors(page: Page): void {
    page.removeAllListeners("request");
    page.removeAllListeners("response");
    console.log("[NETWORK-INTERCEPTOR] Network interceptors cleared");
  }

  /**
   * Get API call details for specific endpoint
   */
  static getAPICallsByEndpoint(endpoint: string): any[] {
    const calls = APILogger.getAPICallDetails();
    return calls.filter((call) => call.request.url.includes(endpoint));
  }

  /**
   * Get API call details by status code
   */
  static getAPICallsByStatus(status: number): any[] {
    const calls = APILogger.getAPICallDetails();
    return calls.filter((call) => call.response.status === status);
  }
}