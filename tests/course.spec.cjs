const { test, expect } = require('@playwright/test');

async function openQuestion(page, cardId) {
  await page.goto('/learn-objective-c-with-typescript.html#card=' + cardId);
  await expect(page.locator('.question-card')).toHaveAttribute('data-card-id', cardId);
}

async function submitAndRetry(page, selectWrong, selectCorrect, expectedFeedback) {
  await selectWrong();
  await expect(page.getByRole('button', { name: '提交答案' })).toBeEnabled();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.locator('.question-card').getByText('回答不正确')).toBeVisible();
  await expect(page.locator('.question-card').getByText(expectedFeedback)).toBeVisible();

  await page.getByRole('button', { name: '重新作答' }).click();
  await selectCorrect();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.locator('.question-card').getByText('回答正确')).toBeVisible();
}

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

test('question interaction — single records wrong feedback then a correct retry', async ({ page }) => {
  await openQuestion(page, 'q-object-1');

  await submitAndRetry(
    page,
    () => page.getByRole('radio', { name: '+ (NSString *)displayName;' }).check(),
    () => page.getByRole('radio', { name: '- (NSString *)displayName;' }).check(),
    '+ 开头的是类方法，接收者应是类对象。',
  );
});

test('question interaction — multiple keeps literal checked selections and explains a wrong option', async ({ page }) => {
  await openQuestion(page, 'q-file-3');

  await submitAndRetry(
    page,
    async () => {
      await page.getByRole('checkbox', { name: '#import <Foundation/Foundation.h>' }).check();
      await page.getByRole('checkbox', { name: '#import "User.m"' }).check();
      await expect(page.getByRole('checkbox', { name: '#import <Foundation/Foundation.h>' })).toBeChecked();
      await expect(page.getByRole('checkbox', { name: '#import "User.m"' })).toBeChecked();
    },
    async () => {
      await page.getByRole('checkbox', { name: '#import <Foundation/Foundation.h>' }).check();
      await page.getByRole('checkbox', { name: '#import "User.h"' }).check();
    },
    '不要导入实现文件，这会破坏编译单元边界。',
  );
});

test('question interaction — spot uses a radio choice and explains the selected wrong line', async ({ page }) => {
  await openQuestion(page, 'q-object-4');

  await submitAndRetry(
    page,
    () => page.getByRole('radio', { name: 'NSString *name = @"Ada";' }).check(),
    () => page.getByRole('radio', { name: 'user.name = @"Ada";' }).check(),
    '这里只创建局部变量，没有修改 user。',
  );
});

test('question interaction — completion uses a radio choice and explains an incorrect completion', async ({ page }) => {
  await openQuestion(page, 'q-object-2');

  await submitAndRetry(
    page,
    () => page.getByRole('radio', { name: '[displayName user]' }).check(),
    () => page.getByRole('radio', { name: '[user displayName]', exact: true }).check(),
    '顺序反了；第一个位置必须是消息接收者。',
  );
});

test('question interaction — match uses labeled native selects with literal pairings', async ({ page }) => {
  await openQuestion(page, 'q-file-2');

  await submitAndRetry(
    page,
    async () => {
      await page.getByLabel('@interface User').selectOption('m');
      await page.getByLabel('@implementation User').selectOption('h');
      await expect(page.getByLabel('@interface User')).toHaveValue('m');
      await expect(page.getByLabel('@implementation User')).toHaveValue('h');
    },
    async () => {
      await page.getByLabel('@interface User').selectOption('h');
      await page.getByLabel('@implementation User').selectOption('m');
    },
    '实现文件通常包含 @implementation。',
  );
});

test('question interaction — sequence moves focused items with controls before retrying the ordered answer', async ({ page }) => {
  await openQuestion(page, 'q-file-4');

  const down = page.getByRole('button', { name: '将“导入 Foundation”下移' });
  await down.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.sequence-options').getByRole('listitem').first()).toContainText('写 @interface');
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.locator('.question-card').getByText('回答不正确')).toBeVisible();
  await expect(page.locator('.question-card').getByText('先让基础类型可见。')).toBeVisible();

  await page.getByRole('button', { name: '重新作答' }).click();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.locator('.question-card').getByText('回答正确')).toBeVisible();
});

test('keyboard completion announces feedback and preserves a wrong first attempt', async ({ page }) => {
  await openQuestion(page, 'q-object-1');

  for (let index = 0; index < 20; index += 1) {
    await page.keyboard.press('Tab');
    if (await page.locator(':focus').getAttribute('type') === 'radio') break;
  }
  await expect(page.locator(':focus')).toHaveAttribute('type', 'radio');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('.question-card').getByText('回答不正确')).toBeVisible();
  await expect(page.locator('#live-region')).toContainText('回答不正确');
  await expect(page.locator(':focus')).toBeVisible();

  await page.getByRole('button', { name: '重新作答' }).click();
  await page.getByRole('radio', { name: '- (NSString *)displayName;' }).check();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.locator('.question-card').getByText('回答正确')).toBeVisible();
  await expect(page.getByText('首次答对 0 / 1')).toBeVisible();
});

test('fix round 1 freezes every submitted control and only re-enables it after Retry', async ({ page }) => {
  await openQuestion(page, 'q-object-1');
  await page.getByRole('radio', { name: '+ (NSString *)displayName;' }).check();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByRole('radio', { name: '+ (NSString *)displayName;' })).toBeDisabled();
  await expect(page.getByRole('button', { name: '重新作答' })).toBeEnabled();
  await page.getByRole('button', { name: '重新作答' }).click();
  await expect(page.getByRole('radio', { name: '+ (NSString *)displayName;' })).toBeEnabled();

  await openQuestion(page, 'q-file-2');
  await page.getByLabel('@interface User').selectOption('h');
  await page.getByLabel('@implementation User').selectOption('m');
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByLabel('@interface User')).toBeDisabled();
  await expect(page.getByLabel('@implementation User')).toBeDisabled();
  await expect(page.getByRole('button', { name: '重新作答' })).toBeEnabled();

  await openQuestion(page, 'q-file-4');
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByRole('button', { name: '将“导入 Foundation”下移' })).toBeDisabled();
  await expect(page.getByRole('button', { name: '重新作答' })).toBeEnabled();
});

test('fix round 1 persists a non-alphabetic sequence order across reload and revisit', async ({ page }) => {
  await openQuestion(page, 'q-file-4');
  await page.getByRole('button', { name: '将“导入 Foundation”下移' }).click();
  await page.getByRole('button', { name: '提交答案' }).click();

  await page.reload();
  expect(await page.locator('.sequence-options [data-sequence-id]').evaluateAll((items) => items.map((item) => item.getAttribute('data-sequence-id')))).toEqual(['interface', 'import', 'implementation']);
  await page.goto('/learn-objective-c-with-typescript.html#card=q-object-1');
  await page.goto('/learn-objective-c-with-typescript.html#card=q-file-4');
  expect(await page.locator('.sequence-options [data-sequence-id]').evaluateAll((items) => items.map((item) => item.getAttribute('data-sequence-id')))).toEqual(['interface', 'import', 'implementation']);
});

test('fix round 1 keeps keyboard focus on an enabled sequence control at top and bottom boundaries', async ({ page }) => {
  await openQuestion(page, 'q-file-4');

  await page.getByRole('button', { name: '将“写 @interface”上移' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator(':focus')).toHaveAttribute('aria-label', '将“写 @interface”下移');
  await expect(page.locator(':focus')).toBeEnabled();
  await page.getByRole('button', { name: '将“写 @interface”下移' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: '将“写 @interface”下移' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator(':focus')).toHaveAttribute('aria-label', '将“写 @interface”上移');
  await expect(page.locator(':focus')).toBeEnabled();
});
