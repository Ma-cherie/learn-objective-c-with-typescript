const { test, expect } = require('@playwright/test');

test('opens with the product title and all eight sections', async ({ page }) => {
  await page.goto('/learn-objective-c-with-typescript.html');

  await expect(page.getByRole('heading', { name: 'Learn Objective-C with TypeScript' })).toBeVisible();
  await expect(page.getByRole('navigation').getByRole('button')).toHaveCount(8);
  await expect(page.getByText('用 TypeScript 学 Objective-C')).toBeVisible();
});

test('moves through lesson cards and restores the position after reload', async ({ page }) => {
  await page.goto('/learn-objective-c-with-typescript.html');
  await page.getByRole('button', { name: '下一张' }).click();
  const heading = await page.locator('#card-title').textContent();

  await page.reload();

  await expect(page.locator('#card-title')).toHaveText(heading);
});

test('keeps the course page within a 390px viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/learn-objective-c-with-typescript.html');

  const dimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);
});

test('keeps the course page within a 901px viewport', async ({ page }) => {
  await page.setViewportSize({ width: 901, height: 844 });
  await page.goto('/learn-objective-c-with-typescript.html');

  const dimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);
});
