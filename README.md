# Playwright TypeScript Automation Framework

A comprehensive Playwright automation framework with TypeScript, featuring Page Object Model architecture, extensive logging, API testing capabilities, and reporting.

## Project Structure

```
.
├── pages/                          # Page Objects
│   ├── BasePage.ts                # Base class for all page objects
│   ├── OnetrustLoginPage.ts       # Login page
│   ├── DSARQueuePage.ts           # DSAR queue page
│   ├── AccessRequestWebFormPage.ts # Web form page
│   └── TokenGenerationPage.ts     # Token generation page
├── utils/                          # Utility classes
│   ├── Logger.ts                  # Logging utility
│   ├── APILogger.ts               # API request/response logging
│   ├── BrowserConfig.ts           # Browser configuration
│   ├── AuthHelper.ts              # Authentication helper
│   ├── NetworkInterceptor.ts      # Network request interception
│   ├── TokenUtility.ts            # Token generation utility
│   ├── ExtentReportHelper.ts      # HTML reporting
│   ├── AllureReportHelper.ts      # Allure reporting
│   └── DatabaseHelper.ts          # Database utilities
├── tests/                          # Test files
│   ├── AccessRequestUI.spec.ts    # UI tests
│   ├── OneTrust.spec.ts           # API tests
│   ├── TokenGeneration.spec.ts    # Token tests
│   └── APILoggingExamples.spec.ts # API logging examples
├── resources/                      # Test resources
│   ├── locators/                  # Element locators (JSON)
│   └── testdata/                  # Test data (JSON)
├── scripts/                        # Helper scripts
├── playwright.config.ts            # Playwright configuration
├── tsconfig.json                  # TypeScript configuration
├── package.json                   # Dependencies
└── README.md                      # Documentation
```

## Installation

```bash
npm install
```

## Running Tests

### All Tests
```bash
npm test
```

### With UI
```bash
npm run test:ui
```

### In Headed Mode
```bash
npm run test:headed
```

### Debug Mode
```bash
npm run test:debug
```

## Key Features

### 🎯 Test Execution (Sequential)
- **Sequential Execution**: Tests run one at a time (`workers: 1`) to prevent race conditions
- All browsers tested sequentially (Chromium, Firefox, WebKit, Edge)
- No parallel test conflicts or data corruption
- Stable reports and consistent results

### 📊 Comprehensive Logging (Enterprise-Grade)
- **Log Level Enforcement**: DEBUG, INFO, WARN, ERROR, PASS, FAIL levels
- **Automatic Log Level Management**: INFO for CI/CD, DEBUG for local development
- **Sensitive Data Redaction**: Automatically masks passwords, tokens, API keys
- **Context Tracking**: Test name and timestamp on every log entry
- **Log Rotation**: Automatic cleanup of old logs (configurable max 5 files, 10MB each)
- **Dual Output**: Console + file logging simultaneously
- **Log Summary**: Statistics on test pass rates and errors

### 📋 Advanced Reporting
- **HTML Reports**: Beautiful, interactive test execution reports with Extent Reports
- **Allure Reports**: Comprehensive test result aggregation
- **Report Data**: All test metadata, steps, logs, and screenshots included
- **No Data Corruption**: Fixed race conditions from parallel execution
- **Timestamped Results**: Each test run has unique report files

### 🔒 Security Features
- **Credential Masking**: Passwords, tokens, and API keys automatically redacted
- **No PII Exposure**: Sensitive patterns detected and masked
- **GDPR Compliant**: No unfiltered personal data in logs
- **Bearer Token Protection**: Authorization headers masked automatically

### 🔌 API Testing
- Network interception
- API call logging
- Statistics and summaries
- JSON export

### 📄 Page Object Model
- BasePage with common methods
- Page-specific classes
- Centralized locator management
- Reusable test data

## Configuration

### Playwright Configuration (`playwright.config.ts`)
- **Sequential Execution**: `workers: 1` (prevents race conditions)
- **Parallel Files**: `fullyParallel: false` (tests run one at a time)
- **Browsers**: Chromium, Firefox, WebKit, Edge, Mobile variants
- **Screenshots**: Captured on failure only
- **Video**: Recorded on failure only
- **Traces**: Recorded on first retry
- **Timeouts**: 60s per test, 30s navigation, 10s expect

### Logger Configuration
Initialize the Logger with appropriate levels in test files:

```typescript
// At module level in each test file
import { Logger, LogLevel } from "../utils/Logger";

Logger.initialize({
  logLevel: process.env.CI ? LogLevel.INFO : LogLevel.DEBUG,
  logToConsole: true,
  logToFile: true,
  maxLogFileSize: 10 * 1024 * 1024,  // 10MB
  maxLogFiles: 5,
});
```

**Log Levels:**
- `LogLevel.DEBUG` (0): Verbose, development only
- `LogLevel.INFO` (1): General information (recommended for CI)
- `LogLevel.WARN` (2): Warnings only
- `LogLevel.ERROR` (3): Errors only
- `LogLevel.PASS` (4): Test passes only
- `LogLevel.FAIL` (5): Test failures only

### Environment Variables (.env)
```env
BYPASS_LOGIN=false
NODE_ENV=development
BASE_URL=http://localhost
DB_TYPE=mysql
CI=false  # Set to true in CI/CD pipelines for INFO log level
```

### Browser Options
- Multiple browsers (Chromium, Firefox, WebKit, Edge)
- Sequential execution (no race conditions)
- Screenshot/video capture on failure
- Trace recording for debugging

## Test Examples

See `/tests` directory for detailed examples:
- AccessRequestUI.spec.ts - UI automation
- OneTrust.spec.ts - API testing
- TokenGeneration.spec.ts - Token handling
- APILoggingExamples.spec.ts - API logging

## Logging Usage

### Basic Logging
```typescript
import { Logger } from "../utils/Logger";

Logger.info("Test started");
Logger.pass("Assertion passed");
Logger.fail("Assertion failed");
Logger.error("Error occurred", error);
Logger.debug("Debug information");
Logger.warning("Warning message");
```

### Structured Logging
```typescript
// With metadata for structured logging
Logger.info("User login attempt", {
  username: "user@example.com",
  timestamp: new Date(),
  environment: "production"
});

// Sensitive data is AUTOMATICALLY redacted
Logger.logRequest("POST", "/api/auth", {
  headers: {
    Authorization: "Bearer eyJhbGc..."  // Auto-masked to "Bearer ***"
  }
});
```

### Test Sections and Steps
```typescript
Logger.startSection("Login Test Suite");
Logger.info("Starting login flow");
Logger.step(1, "Navigate to login page");
Logger.step(2, "Enter credentials");
Logger.pass("Login successful");
Logger.endSection();
```

### Log Output
- **Console**: Color-coded, real-time output with emoji icons
- **Files**: `test-results/logs/test-log-{timestamp}.log`
- **Log Levels**: Respected based on configuration
- **Performance**: DEBUG logs skipped in production for speed

## Report Files and Outputs

### Report Locations
```
test-results/
├── logs/
│   └── test-log-{timestamp}.log          # Detailed log file
├── reports/
│   ├── extent-report-{timestamp}.html    # Interactive HTML report
│   └── extent-report-{timestamp}.json    # JSON report data
├── junit-results.xml                     # Jenkins integration
└── test-results.json                     # Raw test results

allure-results/
├── {test-id}-result.json                 # Allure test results
├── environment.properties                # Environment info
└── categories.json                       # Allure categories

playwright-report/
├── index.html                            # Playwright HTML report
└── data/                                 # Report data
```

### Accessing Reports
```bash
# View Playwright report
npx playwright show-report

# Generate and view Allure report
allure generate allure-results --clean -o allure-report
allure open allure-report
```

## Best Practices

1. **Logger Initialization**: Initialize Logger at module level in each test file
2. **Log Levels**: Use INFO for CI/CD, DEBUG for local development
3. **Sensitive Data**: Never log passwords/tokens (auto-redacted)
4. **Test Data**: Keep test data in JSON files
5. **Page Objects**: Extend BasePage for new page objects
6. **Sequential Tests**: Tests run sequentially, no parallelization conflicts
7. **Report Interpretation**: Check both HTML and JSON reports for complete test data

## Troubleshooting

### Common Issues and Solutions

| Issue | Solution |
|-------|----------|
| **Reports showing empty/template variables** | Fixed in v2.1 - ensure ExtentReportHelper uses unescaped template variables |
| **Parallel execution conflicts** | Tests now run sequentially (workers: 1) - no more race conditions |
| **Credentials in logs** | Automatically redacted - passwords, tokens, API keys masked as *** |
| **Too many DEBUG logs slowing tests** | Set `logLevel: LogLevel.INFO` in Logger.initialize() for production |
| **Log files growing too large** | Automatic rotation after 10MB, max 5 files retained |
| **Timeouts** | Increase in playwright.config.ts (timeout: 60000 = 60s default) |
| **Login Issues** | Use BYPASS_LOGIN=true or check LOGGING_AUDIT.md |
| **API Failures** | Enable DEBUG logging and check test-results/logs/ |
| **Missing reports** | Check test-results/reports/ and allure-results/ directories |

### Debug Mode
```bash
npm run test:debug
```

### Check Logs
```bash
# View latest test log
cat test-results/logs/test-log-*.log | tail -100

# View logs by level
grep "\[ERROR\]" test-results/logs/test-log-*.log
grep "\[PASS\]" test-results/logs/test-log-*.log
```

## Commands

```bash
npm test                    # Run all tests (sequential, single worker)
npm run test:smoke          # Run smoke tests
npm run test:regression     # Run regression tests
npm run test:api            # Run API tests
npm run test:ui             # Run UI tests (Headed with UI)
npm run test:headed         # Run in headed mode
npm run test:debug          # Debug mode
npm run lint                # Run ESLint
npm run lint:fix            # Fix linting issues
npm run format              # Format code with Prettier
npm run format:check        # Check formatting
npm run clean               # Clean test results and reports
```

## Recent Updates (v2.1)

### ✅ Fixed
- **Parallel Test Execution**: Changed from parallel to sequential (workers: 1) to prevent race conditions
- **Report Data Corruption**: Fixed ExtentReport HTML template variables not rendering
- **Sensitive Data Exposure**: Implemented automatic credential/token redaction
- **Log Level Enforcement**: Log levels now properly respected (was ignored)

### ✨ Added
- **Enterprise Logging**: Log level threshold enforcement (DEBUG/INFO/WARN/ERROR/PASS/FAIL)
- **Data Redaction**: Automatic masking of passwords, tokens, API keys
- **Logger Initialization**: Explicit initialization in all test files
- **Logging Audit**: Comprehensive LOGGING_AUDIT.md with enterprise recommendations

### 📚 Documentation
- Complete logging usage examples
- Report file locations and access instructions
- Troubleshooting table with common issues
- Environment variable documentation
- Log level configuration guide

## Known Limitations and Future Improvements

### Coming Soon (P1 Priority)
- Structured JSON logging format for log aggregation
- Correlation IDs for distributed tracing
- Async log flushing for performance optimization
- Remote logging integration (ELK, Splunk, Datadog)
- Performance metrics in reports

See [LOGGING_AUDIT.md](LOGGING_AUDIT.md) for detailed enterprise logging assessment and recommendations.

## License

ISC

