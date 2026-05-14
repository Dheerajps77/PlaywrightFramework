#!/bin/bash
# run-tests.sh - Run Playwright tests

echo "================================"
echo "Running Playwright Tests"
echo "================================"

# Color codes
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Display options
echo -e "${BLUE}Available test commands:${NC}"
echo "  1. npm test              - Run all tests"
echo "  2. npm run test:ui       - Run tests with UI"
echo "  3. npm run test:headed   - Run tests in headed mode"
echo "  4. npm run test:debug    - Run tests in debug mode"
echo ""

# Parse command line arguments
if [ "$1" == "ui" ]; then
  echo -e "${GREEN}Running tests with UI...${NC}"
  npm run test:ui
elif [ "$1" == "headed" ]; then
  echo -e "${GREEN}Running tests in headed mode...${NC}"
  npm run test:headed
elif [ "$1" == "debug" ]; then
  echo -e "${GREEN}Running tests in debug mode...${NC}"
  npm run test:debug
else
  echo -e "${GREEN}Running all tests...${NC}"
  npm test
fi

echo -e "${GREEN}Tests completed!${NC}"
echo -e "${BLUE}View reports in: playwright-report/${NC}"
