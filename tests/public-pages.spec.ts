import { test, expect } from '@playwright/test';

const routes = ['/', '/talents', '/services', '/projects', '/businesses', '/login', '/register'];
const widths = [320, 375, 430, 768, 1024, 1280, 1440, 1920];

for (const width of widths) {
  for (const route of routes) {
    test(`${route} at ${width}px`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('main')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(response?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      // Assert computed utility styles, not just successful stylesheet requests.
      expect(await page.locator('body').evaluate(el => getComputedStyle(el).display)).toBe('flex');
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
      }));
      await page.screenshot({ path: testInfo.outputPath('page.png'), fullPage: true });
      expect(errors).toEqual([]);
      expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
    });
  }
}
