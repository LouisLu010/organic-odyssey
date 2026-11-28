import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function react(page: Page, name: string) {
  await page.getByRole('button', { name: new RegExp(`^${name}，`) }).click();
  await page.getByRole('button', { name: '启动反应', exact: true }).click();
  await page.getByRole('button', { name: '开启稳定辅助', exact: true }).click();
  await expect(page.getByTestId('energy-meter')).toHaveAttribute('data-energy', '0.610');
  await page.getByRole('button', { name: '锁定能量', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
}

test('a new explorer can complete all four chapters and reload their discoveries', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./');
  await expect(page).toHaveTitle('SYNTHESIS · 合成纪元');
  await expect(page.getByTestId('current-molecule')).toHaveText('乙醇');
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15000 });
  await expect
    .poll(() =>
      page.locator('.memory-preview img').evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  for (const reaction of ['温和氧化', '继续氧化']) {
    await react(page, reaction);
    await expect(page.getByRole('heading', { name: '完美成键。' })).toBeVisible();
    await page.getByRole('button', { name: '继续探索', exact: true }).click();
  }
  await expect(page.getByTestId('current-molecule')).toHaveText('乙酸');
  await react(page, '酯化反应');
  await expect(page.getByRole('heading', { name: '夏日果园', exact: true })).toBeVisible();
  await page.screenshot({ path: '/tmp/synthesis-reveal.png' });
  await page.getByRole('button', { name: '下一段旅程' }).click();
  await react(page, '催化加氢');
  await page.getByRole('button', { name: '继续探索', exact: true }).click();
  await react(page, '酯化反应');
  await expect(page.getByRole('heading', { name: '甜梦温室', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '下一段旅程' }).click();
  await react(page, '继续氧化');
  await page.getByRole('button', { name: '继续探索', exact: true }).click();
  await react(page, '酯化反应');
  await expect(page.getByRole('heading', { name: '冬青花园', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '下一段旅程' }).click();
  await react(page, 'Diels–Alder');
  await page.getByRole('button', { name: '继续探索', exact: true }).click();
  await react(page, '催化加氢');
  await expect(page.getByRole('heading', { name: '成环的宇宙', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '重访世界记忆' }).click();
  await expect(page.locator('.memory-card.unlocked')).toHaveCount(4);
  await page.reload();
  await page.getByRole('button', { name: '世界记忆', exact: true }).click();
  await expect(page.locator('.memory-card.unlocked')).toHaveCount(4);
  await page.screenshot({ path: '/tmp/synthesis-memories.png', fullPage: true });
  expect(errors).toEqual([]);
});

test('wrong chemistry, keyboard controls, undo, and alternate routes behave correctly', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: /^催化加氢，/ }).click();
  await page.keyboard.press('Space');
  await expect(page.getByRole('heading', { name: '换个思路，也是一种发现。' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /^脱水反应，/ }).click();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('energy-meter')).toBeVisible();
  await page.getByRole('button', { name: '开启稳定辅助' }).click();
  await expect(page.getByTestId('energy-meter')).toHaveAttribute('data-energy', '0.610');
  await page.keyboard.press('Space');
  await expect(page.getByRole('heading', { name: '完美成键。' })).toBeVisible();
  await page.getByRole('button', { name: '继续探索', exact: true }).click();
  await expect(page.getByTestId('current-molecule')).toHaveText('乙烯');
  const savedBeforeReplay = await page.evaluate(() => localStorage.getItem('synthesis-zero:v1'));
  await page.getByRole('button', { name: '回放路径', exact: true }).click();
  await expect(page.locator('.replay-label')).toContainText('乙醇');
  await expect(page.locator('.replay-label')).toContainText('乙烯', { timeout: 4000 });
  await expect(page.locator('.replay-label')).toHaveCount(0, { timeout: 4000 });
  expect(await page.evaluate(() => localStorage.getItem('synthesis-zero:v1'))).toBe(
    savedBeforeReplay,
  );
  await page.getByRole('button', { name: '回放路径', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.replay-label')).toHaveCount(0);
  await page.getByRole('button', { name: '回退一步', exact: true }).click();
  await expect(page.getByTestId('current-molecule')).toHaveText('乙醇');
  await page.getByRole('button', { name: '分子图鉴', exact: true }).click();
  await page.getByRole('button', { name: '已经发现', exact: true }).click();
  await expect(page.locator('.molecule-entry')).toHaveCount(2);
  await page.getByPlaceholder('搜索名称、分子式或官能团').fill('乙烯');
  await expect(page.locator('.molecule-entry')).toHaveCount(1);
  await page.locator('.molecule-entry').click();
  await page.getByRole('button', { name: '在自由实验中探索' }).click();
  await expect(page.getByTestId('current-molecule')).toHaveText('乙烯');
  await react(page, '水合反应');
  await page.getByRole('button', { name: '继续探索', exact: true }).click();
  await expect(page.getByTestId('current-molecule')).toHaveText('乙醇');
  await page.getByRole('button', { name: '返回冒险', exact: true }).click();
  await expect(page.getByTestId('current-molecule')).toHaveText('乙醇');
});

test('a missed timing attempt is recoverable and pointer energy control works', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: '启动反应', exact: true }).click();
  await page.waitForFunction(
    () =>
      Number(document.querySelector('[data-testid="energy-meter"]')?.getAttribute('data-energy')) >
      0.94,
  );
  await page.getByRole('button', { name: '锁定能量', exact: true }).click();
  await expect(page.getByRole('heading', { name: '差一点，就成键了。' })).toBeVisible();
  await expect(page.getByTestId('current-molecule')).toHaveText('乙醇');
  await page.getByRole('button', { name: '再试一次', exact: true }).click();
  const lock = page.getByRole('button', { name: '锁定能量', exact: true });
  await lock.hover();
  await page.waitForFunction(() => {
    const energy = Number(
      document.querySelector('[data-testid="energy-meter"]')?.getAttribute('data-energy'),
    );
    return energy > 0.53 && energy < 0.6;
  });
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByTestId('current-molecule')).toHaveText('乙醛');
});

test('mobile controls, search, help and memories fit without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await expect(page.getByTestId('current-molecule')).toHaveText('乙醇');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button', { name: '查看O原子说明' }).click();
  await expect(page.locator('.atom-detail')).toContainText('氧');
  await page.getByRole('button', { name: '关闭原子说明' }).click();
  await page.getByRole('button', { name: '玩法说明' }).click();
  await expect(page.getByRole('dialog')).toContainText('抓住成键的瞬间');
  await page.getByRole('button', { name: '开始我的探索' }).click();
  await react(page, '温和氧化');
  await page.getByRole('button', { name: '继续探索', exact: true }).click();
  await page.getByRole('button', { name: '世界记忆', exact: true }).click();
  await expect(page.getByRole('button', { name: '开启旅程' }).nth(1)).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button', { name: '分子图鉴', exact: true }).click();
  await page.getByPlaceholder('搜索名称、分子式或官能团').fill('不存在');
  await expect(page.locator('.empty-state')).toBeVisible();
  await page.getByRole('button', { name: '显示全部分子' }).click();
  await expect(page.locator('.molecule-entry')).toHaveCount(16);
});

test('corrupt storage recovers and unavailable WebGL has a playable structure view', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('synthesis-zero:v1', '{broken');
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...args: Parameters<typeof original>) {
      if (String(args[0]).includes('webgl')) return null;
      return original.apply(this, args);
    } as typeof original;
  });
  await page.goto('./');
  await expect(page.getByTestId('current-molecule')).toHaveText('乙醇');
  await expect(page.locator('.scene-fallback')).toBeVisible();
  await react(page, '温和氧化');
  await expect(page.getByTestId('current-molecule')).toHaveText('乙醛');
});
