import { test, expect } from '@playwright/test';

const publicRoutes = [
  '/',
  '/features',
  '/workflow',
  '/pricing',
  '/docs',
  '/privacy',
  '/terms',
  '/login?mode=signup',
];

for (const route of publicRoutes) {
  test(`public route ${route} renders without horizontal overflow`, async ({ page }) => {
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBeLessThan(400);

    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });
    expect(overflow, `Horizontal overflow detected on ${route}`).toBe(false);
  });
}

test('signup mode opens registration form directly', async ({ page }) => {
  await page.goto('/login?mode=signup');
  await expect(page.locator('#auth-name')).toBeVisible();
  await expect(page.locator('input[type="email"]')).toBeVisible();
  await expect(page.locator('input[type="password"]')).toBeVisible();
});
