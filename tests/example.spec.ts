import { test, expect } from '@playwright/test';

test.describe('Example Tests', () => {
  test('should navigate to example.com', async ({ page }) => {
    await page.goto('https://example.com');
    const title = await page.title();
    expect(title).toBeTruthy();
  });

  test('should have a heading', async ({ page }) => {
    await page.goto('https://example.com');
    const heading = await page.locator('h1');
    await expect(heading).toBeVisible();
  });
});
