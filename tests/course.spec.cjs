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

async function courseCards(page) {
  return page.evaluate(() => globalThis.ObjCCourse.course.chapters.flatMap((chapter) => chapter.cards).map((card) => ({
    id: card.id,
    kind: card.kind,
    topic: card.topic,
    questionType: card.questionType,
    answer: card.answer,
    optionIds: (card.options || []).map((option) => option.id),
  })));
}

async function arrangeSequence(page, orderedIds) {
  for (let targetIndex = 0; targetIndex < orderedIds.length; targetIndex += 1) {
    const itemId = orderedIds[targetIndex];
    while (await page.locator('[data-sequence-id]').evaluateAll((items, id) => items.findIndex((item) => item.getAttribute('data-sequence-id') === id), itemId) > targetIndex) {
      await page.locator('[data-sequence-id="' + itemId + '"] [data-action="move-sequence"][data-direction="up"]').click();
    }
  }
}

async function selectAnswer(page, card, answer) {
  const values = Array.isArray(answer) ? answer : [answer];
  if (card.questionType === 'match') {
    for (const pair of values) {
      const [left, right] = pair.split(':');
      await page.locator('[data-match-left="' + left + '"]').selectOption(right);
    }
    return;
  }
  if (card.questionType === 'sequence') {
    await arrangeSequence(page, values);
    return;
  }
  for (const value of values) {
    await page.locator('input[name="answer-' + card.id + '"][value="' + value + '"]').check();
  }
}

function incorrectAnswer(card) {
  const answer = Array.isArray(card.answer) ? card.answer : [card.answer];
  if (card.questionType === 'match') {
    const rights = answer.map((pair) => pair.split(':')[1]);
    return answer.map((pair, index) => pair.split(':')[0] + ':' + rights[(index + 1) % rights.length]);
  }
  if (card.questionType === 'sequence') return answer.slice().reverse();
  const unselected = card.optionIds.find((id) => !answer.includes(id));
  return unselected ? [unselected] : [answer[0]];
}

async function answerCourse(page, wrongFirstAttemptsPerTopic = 0, weakTopicLimit = Infinity) {
  await page.goto('/learn-objective-c-with-typescript.html');
  const cards = await courseCards(page);
  const wrongCounts = new Map();
  const weakTopics = new Set();
  const firstIncorrect = {};

  for (const card of cards) {
    await page.goto('/learn-objective-c-with-typescript.html#card=' + card.id);
    await expect(page.locator('[data-card-id="' + card.id + '"]')).toHaveAttribute('data-card-id', card.id);
    if (card.kind !== 'question') continue;
    if (!weakTopics.has(card.topic) && weakTopics.size < weakTopicLimit) weakTopics.add(card.topic);
    const wrongCount = wrongCounts.get(card.topic) || 0;
    if (weakTopics.has(card.topic) && wrongCount < wrongFirstAttemptsPerTopic) {
      firstIncorrect[card.topic] ||= card.id;
      await selectAnswer(page, card, incorrectAnswer(card));
      await page.getByRole('button', { name: '提交答案' }).click();
      await expect(page.locator('.question-card').getByText('回答不正确')).toBeVisible();
      await page.getByRole('button', { name: '重新作答' }).click();
      wrongCounts.set(card.topic, wrongCount + 1);
    }
    await selectAnswer(page, card, card.answer);
    await page.getByRole('button', { name: '提交答案' }).click();
    await expect(page.locator('.question-card').getByText('回答正确')).toBeVisible();
  }

  return firstIncorrect;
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

test('previous and next cross chapter boundaries using literal card expectations', async ({ page }) => {
  await openQuestion(page, 'q-file-4');

  await page.getByRole('button', { name: '下一张' }).click();
  await expect(page.locator('[data-card-id="lesson-object-methods"]')).toHaveAttribute('data-card-id', 'lesson-object-methods');
  await expect(page.locator('#card-title')).toHaveText('实例方法与类方法');

  await page.getByRole('button', { name: '上一张' }).click();
  await expect(page.locator('[data-card-id="q-file-4"]')).toHaveAttribute('data-card-id', 'q-file-4');
  await expect(page.locator('#card-title')).toHaveText('按编译器认识并实现一个类的顺序排列。');
});

test('course endpoints expose literal first-card and report navigation boundaries', async ({ page }) => {
  await page.goto('/learn-objective-c-with-typescript.html');

  await expect(page.locator('[data-card-id="lesson-file-header"]')).toHaveAttribute('data-card-id', 'lesson-file-header');
  await expect(page.locator('#card-title')).toHaveText('.h 声明公开形状');
  await expect(page.getByRole('button', { name: '上一张' })).toBeDisabled();
  await expect(page.getByRole('button', { name: '下一张' })).toBeEnabled();

  await openQuestion(page, 'q-capstone-6');
  await expect(page.locator('#card-title')).toHaveText('从创建目录到界面收到筛选结果，排列完整流程。');
  await page.getByRole('button', { name: '下一张' }).click();
  await expect(page.locator('#card-title')).toHaveText('学习报告');
  await expect(page.getByRole('button', { name: '上一张' })).toBeEnabled();
  await expect(page.getByRole('button', { name: '下一张' })).toBeDisabled();
});

test('stale saved position falls back to the literal first card and persists the repair', async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('objccourse-state', JSON.stringify({
      version: 1,
      position: { chapterId: 'removed-chapter', cardId: 'removed-card' },
      viewed: [],
      answers: {},
      completedChapters: ['removed-chapter'],
      startedAt: '2026-08-14T00:00:00.000Z',
    }));
  });

  await page.goto('/learn-objective-c-with-typescript.html');

  await expect(page.locator('[data-card-id="lesson-file-header"]')).toHaveAttribute('data-card-id', 'lesson-file-header');
  await expect(page.locator('#card-title')).toHaveText('.h 声明公开形状');
  expect(await page.evaluate(() => JSON.parse(window.localStorage.getItem('objccourse-state')).position)).toEqual({
    chapterId: 'files-and-class-shape',
    cardId: 'lesson-file-header',
  });
});

test('top learning status shows remaining time and Continue restores and focuses the current card', async ({ page }) => {
  await openQuestion(page, 'q-object-1');

  await expect(page.getByText('总体进度 2%')).toBeVisible();
  await expect(page.getByText('预计剩余 172 分钟')).toBeVisible();
  await expect(page.getByRole('button', { name: '继续学习' })).toBeVisible();
  await page.getByRole('radio', { name: '- (NSString *)displayName;' }).check();
  await page.getByRole('button', { name: '提交答案' }).click();
  await page.getByRole('button', { name: '学习报告' }).click();
  await expect(page.locator('#card-title')).toHaveText('学习报告');

  await page.getByRole('button', { name: '继续学习' }).click();
  await expect(page.locator('[data-card-id="q-object-1"]')).toHaveAttribute('data-card-id', 'q-object-1');
  await expect(page.locator('#card-title')).toHaveText('哪个声明表示 User 实例的方法？');
  await expect(page.locator('#card-title')).toBeFocused();

  await page.getByRole('button', { name: '继续学习' }).click();
  await expect(page.locator('[data-card-id="q-object-1"]')).toHaveAttribute('data-card-id', 'q-object-1');
  await expect(page.locator('#card-title')).toBeFocused();
});

test('chapter navigation updates viewed progress and persists complete state', async ({ page }) => {
  await page.goto('/learn-objective-c-with-typescript.html');

  await expect(page.locator('[data-chapter-progress="files-and-class-shape"]')).toHaveText('已浏览 1 / 7');
  for (let index = 0; index < 6; index += 1) await page.getByRole('button', { name: '下一张' }).click();
  await expect(page.locator('[data-chapter-progress="files-and-class-shape"]')).toHaveText('已完成');

  await page.reload();
  await expect(page.locator('[data-chapter-progress="files-and-class-shape"]')).toHaveText('已完成');
  expect(await page.evaluate(() => JSON.parse(window.localStorage.getItem('objccourse-state')).completedChapters)).toContain('files-and-class-shape');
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

test('question interaction — sequence starts wrong, moves to a literal answer, resets, and preserves submitted order', async ({ page }) => {
  await openQuestion(page, 'q-file-4');

  expect(await page.locator('.sequence-options [data-sequence-id]').evaluateAll((items) => items.map((item) => item.getAttribute('data-sequence-id')))).toEqual([
    'interface',
    'import',
    'implementation',
  ]);
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.locator('.question-card').getByText('回答不正确')).toBeVisible();

  await page.getByRole('button', { name: '重新作答' }).click();
  expect(await page.locator('.sequence-options [data-sequence-id]').evaluateAll((items) => items.map((item) => item.getAttribute('data-sequence-id')))).toEqual([
    'interface',
    'import',
    'implementation',
  ]);
  await arrangeSequence(page, ['import', 'interface', 'implementation']);
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.locator('.question-card').getByText('回答正确')).toBeVisible();

  await page.getByRole('button', { name: '重新作答' }).click();
  expect(await page.locator('.sequence-options [data-sequence-id]').evaluateAll((items) => items.map((item) => item.getAttribute('data-sequence-id')))).toEqual([
    'interface',
    'import',
    'implementation',
  ]);
  await arrangeSequence(page, ['import', 'interface', 'implementation']);
  await page.getByRole('button', { name: '提交答案' }).click();
  await page.getByRole('button', { name: '下一张' }).click();
  await expect(page.locator('[data-card-id="lesson-object-methods"]')).toHaveAttribute('data-card-id', 'lesson-object-methods');
  await page.getByRole('button', { name: '上一张' }).click();
  expect(await page.locator('.sequence-options [data-sequence-id]').evaluateAll((items) => items.map((item) => item.getAttribute('data-sequence-id')))).toEqual([
    'import',
    'interface',
    'implementation',
  ]);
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
  expect(await page.locator('.sequence-options [data-sequence-id]').evaluateAll((items) => items.map((item) => item.getAttribute('data-sequence-id')))).toEqual(['interface', 'implementation', 'import']);
  await page.goto('/learn-objective-c-with-typescript.html#card=q-object-1');
  await page.goto('/learn-objective-c-with-typescript.html#card=q-file-4');
  expect(await page.locator('.sequence-options [data-sequence-id]').evaluateAll((items) => items.map((item) => item.getAttribute('data-sequence-id')))).toEqual(['interface', 'implementation', 'import']);
});

test('fix round 1 keeps keyboard focus on an enabled sequence control at top and bottom boundaries', async ({ page }) => {
  await openQuestion(page, 'q-file-4');

  await page.getByRole('button', { name: '将“导入 Foundation”上移' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator(':focus')).toHaveAttribute('aria-label', '将“导入 Foundation”下移');
  await expect(page.locator(':focus')).toBeEnabled();
  await page.getByRole('button', { name: '将“导入 Foundation”下移' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: '将“导入 Foundation”下移' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator(':focus')).toHaveAttribute('aria-label', '将“导入 Foundation”上移');
  await expect(page.locator(':focus')).toBeEnabled();
});

test('results show completion, first-attempt accuracy, seven topics, review links, and UIKit next steps', async ({ page }) => {
  test.setTimeout(120000);
  const firstIncorrect = await answerCourse(page, 2, 1);

  await expect(page.getByRole('button', { name: '学习报告' })).toBeVisible();
  await page.getByRole('button', { name: '下一张' }).click();

  await expect(page.getByRole('heading', { name: '学习报告' })).toBeVisible();
  await expect(page.getByText('完成度 100%')).toBeVisible();
  await expect(page.getByText('首次作答正确率 94%（32 / 34）')).toBeVisible();
  await expect(page.locator('[data-mastery-topic]')).toHaveCount(7);
  await expect(page.locator('[data-mastery-topic]').getByText('建议复习')).toHaveCount(1);
  await expect(page.locator('[data-mastery-topic]').getByText('已掌握')).toHaveCount(6);
  await expect(page.locator('[data-action="review-topic"]')).toHaveCount(1);
  await expect(page.getByText('下一步建议：继续学习 UIKit 页面、生命周期、列表和导航。')).toBeVisible();
  await expect(page.getByText('本报告只统计确定答案的卡片练习，不代表 Objective-C 编译或真实工程验证。')).toBeVisible();

  const topic = Object.keys(firstIncorrect)[0];
  await page.locator('[data-action="review-topic"][data-topic="' + topic + '"]').click();
  await expect(page.locator('.question-card')).toHaveAttribute('data-card-id', firstIncorrect[topic]);
});

test('reset cancel preserves progress and confirm reconstructs a blank persisted course', async ({ page }) => {
  await openQuestion(page, 'q-object-1');
  await page.getByRole('radio', { name: '- (NSString *)displayName;' }).check();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByText('首次答对 1 / 1')).toBeVisible();

  await page.getByRole('button', { name: '重置进度' }).click();
  await expect(page.getByRole('dialog', { name: '重置学习进度' })).toBeVisible();
  await page.getByRole('button', { name: '取消' }).click();
  await expect(page.getByRole('dialog', { name: '重置学习进度' })).toBeHidden();
  await expect(page.getByText('首次答对 1 / 1')).toBeVisible();

  await page.getByRole('button', { name: '重置进度' }).click();
  await page.getByRole('button', { name: '确认重置' }).click();
  await expect(page.getByText('首次答对 0 / 0')).toBeVisible();
  await expect(page.getByRole('button', { name: '学习报告' })).toHaveCount(0);
  await expect(page.locator('#live-region')).toHaveText('学习进度已重置。');

  await page.reload();
  await expect(page.getByText('首次答对 0 / 0')).toBeVisible();
  await expect(page.getByRole('button', { name: '学习报告' })).toHaveCount(0);
});

test('reset rebuilds the store after temporary storage failure and persists new progress', async ({ page }) => {
  await page.addInitScript(() => {
    const nativeSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function setItem(key, value) {
      if (this === window.localStorage && window.sessionStorage.getItem('course-storage-ready') !== '1') {
        throw new Error('temporary storage failure');
      }
      return nativeSetItem.call(this, key, value);
    };
  });
  await openQuestion(page, 'q-object-1');
  await page.evaluate(() => window.sessionStorage.setItem('course-storage-ready', '1'));

  await page.getByRole('button', { name: '重置进度' }).click();
  await page.getByRole('button', { name: '确认重置' }).click();
  await page.goto('/learn-objective-c-with-typescript.html#card=q-object-1');
  await page.getByRole('radio', { name: '- (NSString *)displayName;' }).check();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByText('首次答对 1 / 1')).toBeVisible();

  await page.reload();
  await expect(page.getByText('首次答对 1 / 1')).toBeVisible();
});

test('reset keeps the current session fresh and warns when persisted progress cannot be cleared', async ({ page }) => {
  await openQuestion(page, 'q-object-1');
  await page.getByRole('radio', { name: '- (NSString *)displayName;' }).check();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByText('首次答对 1 / 1')).toBeVisible();

  await page.evaluate(() => {
    const nativeRemoveItem = Storage.prototype.removeItem;
    const nativeSetItem = Storage.prototype.setItem;
    Storage.prototype.removeItem = function removeItem(key) {
      if (this === window.localStorage && key === 'objccourse-state') throw new Error('remove blocked');
      return nativeRemoveItem.call(this, key);
    };
    Storage.prototype.setItem = function setItem(key, value) {
      if (this === window.localStorage && key === 'objccourse-state') throw new Error('overwrite blocked');
      return nativeSetItem.call(this, key, value);
    };
  });

  await page.getByRole('button', { name: '重置进度' }).click();
  await page.getByRole('button', { name: '确认重置' }).click();

  const warning = '当前进度已重置，但无法清除浏览器中保存的旧进度；刷新后旧进度可能恢复。';
  await expect(page.getByText('首次答对 0 / 0')).toBeVisible();
  await expect(page.locator('[data-storage-warning]')).toHaveText(warning);
  await expect(page.locator('[data-storage-warning]')).toBeVisible();
  await expect(page.locator('#live-region')).toHaveText(warning);
});

test('accessibility safeguards keep semantics, focus, progress, print, and sequence targets usable', async ({ page }) => {
  await openQuestion(page, 'q-file-4');

  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.locator('#course-main h2')).toHaveCount(1);
  expect(await page.locator('input').evaluateAll((inputs) => inputs.every((input) => input.labels && input.labels.length > 0))).toBe(true);
  await expect(page.getByRole('dialog', { name: '重置学习进度', includeHidden: true })).toHaveCount(1);
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', /\d+/);

  const moveButton = page.getByRole('button', { name: '将“导入 Foundation”下移' });
  for (let index = 0; index < 30; index += 1) {
    await page.keyboard.press('Tab');
    if (await page.locator(':focus').getAttribute('aria-label') === '将“导入 Foundation”下移') break;
  }
  await expect(page.locator(':focus')).toHaveAttribute('aria-label', '将“导入 Foundation”下移');
  const controlStyle = await moveButton.evaluate((button) => ({
    height: button.getBoundingClientRect().height,
    outlineStyle: getComputedStyle(button).outlineStyle,
    outlineWidth: getComputedStyle(button).outlineWidth,
  }));
  expect(controlStyle.height).toBeGreaterThanOrEqual(44);
  expect(controlStyle.outlineStyle).not.toBe('none');
  expect(controlStyle.outlineWidth).not.toBe('0px');

  await page.emulateMedia({ media: 'print', reducedMotion: 'reduce' });
  await expect(page.getByRole('navigation')).toBeHidden();
  expect(Number.parseFloat(await page.locator('.progress-track span').evaluate((bar) => getComputedStyle(bar).transitionDuration))).toBeLessThanOrEqual(0.00001);
});
