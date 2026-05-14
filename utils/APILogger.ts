export interface APIRequestDetails {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: any;
  timestamp: string;
}

export interface APIResponseDetails {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body?: any;
  responseTime: number;
  timestamp: string;
}

export interface APICallDetails {
  request: APIRequestDetails;
  response: APIResponseDetails;
  totalDuration: number;
}

export class APILogger {
  private static apiCalls: APICallDetails[] = [];

  /**
   * Log API request
   */
  static logAPIRequest(method: string, url: string, headers: Record<string, string>, body?: any): void {
    const timestamp = this.getTimestamp();

    console.log(`\n${"*".repeat(80)}`);
    console.log(`[${timestamp}] [API-REQUEST] ${method.toUpperCase()} ${url}`);
    console.log(`${"*".repeat(80)}`);
    console.log(`Headers:`, JSON.stringify(headers, null, 2));
    if (body) {
      console.log(`Body:`, JSON.stringify(body, null, 2));
    }
    console.log(`${"*".repeat(80)}\n`);
  }

  /**
   * Log API response
   */
  static logAPIResponse(
    status: number,
    statusText: string,
    headers: Record<string, string>,
    body?: any,
    responseTime: number = 0
  ): void {
    const timestamp = this.getTimestamp();

    const statusColor = status >= 200 && status < 300 ? "✓" : "✗";
    console.log(`\n${"*".repeat(80)}`);
    console.log(`[${timestamp}] [API-RESPONSE] ${statusColor} ${status} ${statusText} (${responseTime}ms)`);
    console.log(`${"*".repeat(80)}`);
    console.log(`Status: ${status} ${statusText}`);
    console.log(`Response Time: ${responseTime}ms`);
    console.log(`Headers:`, JSON.stringify(headers, null, 2));
    if (body) {
      console.log(`Body:`, JSON.stringify(body, null, 2));
    }
    console.log(`${"*".repeat(80)}\n`);
  }

  /**
   * Log complete API call with request and response
   */
  static logAPICall(
    method: string,
    url: string,
    requestHeaders: Record<string, string>,
    requestBody?: any,
    responseStatus?: number,
    responseStatusText?: string,
    responseHeaders?: Record<string, string>,
    responseBody?: any,
    responseTime?: number
  ): void {
    const requestTimestamp = this.getTimestamp();
    const totalDuration = responseTime || 0;

    const apiCall: APICallDetails = {
      request: {
        method,
        url,
        headers: requestHeaders,
        body: requestBody,
        timestamp: requestTimestamp,
      },
      response: {
        status: responseStatus || 0,
        statusText: responseStatusText || "",
        headers: responseHeaders || {},
        body: responseBody,
        responseTime: totalDuration,
        timestamp: this.getTimestamp(),
      },
      totalDuration,
    };

    this.apiCalls.push(apiCall);

    console.log(`\n${"#".repeat(100)}`);
    console.log(`[${requestTimestamp}] [API-CALL-LOG] ${method.toUpperCase()} ${url}`);
    console.log(`${"#".repeat(100)}`);

    // Request Details
    console.log(`\n➤ REQUEST:`);
    console.log(`  Method: ${method.toUpperCase()}`);
    console.log(`  URL: ${url}`);
    console.log(`  Timestamp: ${requestTimestamp}`);
    console.log(`  Headers:`);
    Object.entries(requestHeaders).forEach(([key, value]) => {
      console.log(`    - ${key}: ${value}`);
    });
    if (requestBody) {
      console.log(`  Body:`, JSON.stringify(requestBody, null, 4));
    }

    // Response Details
    if (responseStatus !== undefined && responseStatusText !== undefined) {
      const statusEmoji = responseStatus >= 200 && responseStatus < 300 ? "✓" : "✗";
      console.log(`\n➤ RESPONSE:`);
      console.log(`  ${statusEmoji} Status: ${responseStatus} ${responseStatusText}`);
      console.log(`  Response Time: ${totalDuration}ms`);
      console.log(`  Timestamp: ${this.getTimestamp()}`);
      if (responseHeaders) {
        console.log(`  Headers:`);
        Object.entries(responseHeaders).forEach(([key, value]) => {
          console.log(`    - ${key}: ${value}`);
        });
      }
      if (responseBody) {
        console.log(`  Body:`, JSON.stringify(responseBody, null, 4));
      }
    }

    console.log(`\n${"#".repeat(100)}\n`);
  }

  /**
   * Log all API calls summary
   */
  static logAPICallsSummary(): void {
    if (this.apiCalls.length === 0) {
      console.log("\n[API-SUMMARY] No API calls captured");
      return;
    }

    console.log(`\n${"=".repeat(100)}`);
    console.log(`API CALLS SUMMARY - Total Calls: ${this.apiCalls.length}`);
    console.log(`${"=".repeat(100)}\n`);

    this.apiCalls.forEach((call, index) => {
      const statusEmoji =
        call.response.status >= 200 && call.response.status < 300 ? "✓" : "✗";
      console.log(`${index + 1}. ${statusEmoji} ${call.request.method.toUpperCase()} ${call.request.url}`);
      console.log(`   Status: ${call.response.status} ${call.response.statusText}`);
      console.log(`   Response Time: ${call.response.responseTime}ms`);
      console.log(`   Request Timestamp: ${call.request.timestamp}`);
      console.log(`   Response Timestamp: ${call.response.timestamp}`);
      console.log();
    });

    // Calculate statistics
    const totalTime = this.apiCalls.reduce((sum, call) => sum + call.totalDuration, 0);
    const avgTime = totalTime / this.apiCalls.length;
    const successCalls = this.apiCalls.filter((c) => c.response.status >= 200 && c.response.status < 300).length;
    const failedCalls = this.apiCalls.length - successCalls;

    console.log(`${"=".repeat(100)}`);
    console.log(`STATISTICS:`);
    console.log(`  Total API Calls: ${this.apiCalls.length}`);
    console.log(`  Successful: ${successCalls}`);
    console.log(`  Failed: ${failedCalls}`);
    console.log(`  Total Response Time: ${totalTime}ms`);
    console.log(`  Average Response Time: ${avgTime.toFixed(2)}ms`);
    console.log(`${"=".repeat(100)}\n`);
  }

  /**
   * Get all captured API calls
   */
  static getAPICallDetails(): APICallDetails[] {
    return this.apiCalls;
  }

  /**
   * Clear API calls history
   */
  static clearAPICallHistory(): void {
    this.apiCalls = [];
    console.log("[API-LOGGER] API call history cleared");
  }

  /**
   * Get formatted timestamp
   */
  private static getTimestamp(): string {
    const now = new Date();
    const time = now.toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const ms = now.getMilliseconds().toString().padStart(3, "0");
    return `${time}.${ms}`;
  }

  /**
   * Export API logs to JSON file
   */
  static exportAPILogsToJSON(filePath: string): void {
    const fs = require("fs");
    const path = require("path");
    const dir = path.dirname(filePath);

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const logsData = {
      timestamp: new Date().toISOString(),
      totalCalls: this.apiCalls.length,
      apiCalls: this.apiCalls,
    };

    fs.writeFileSync(filePath, JSON.stringify(logsData, null, 2));
    console.log(`[API-LOGGER] API logs exported to: ${filePath}`);
  }
}