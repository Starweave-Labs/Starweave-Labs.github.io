import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

interface AxeResults {
  violations: Array<{
    id: string;
    impact: string | null;
    nodes: Array<{ target: string[] }>;
  }>;
}

async function expectNoAxeViolations(page: Page) {
  await page.addScriptTag({ content: axeSource });
  const results = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: () => Promise<AxeResults> } }).axe;
    return axe.run();
  });
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
}

async function expectHealthyConsole(page: Page) {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#hero-title')).toBeVisible();
  expect(errors).toEqual([]);
}

test('完整文本模式保留全部内容并通过无障碍扫描', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('starweave-mode', 'text'));
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-experience', 'text');
  await expect(page.locator('#project-worknote')).toBeVisible();
  await expect(page.locator('#project-zuvi')).toBeVisible();
  await expect(page.locator('[data-mode-label]')).toHaveText('进入 3D');
  await expectNoAxeViolations(page);
});

test('3D 星图可初始化并切换项目与文本模式', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-experience', '3d', { timeout: 20_000 });
  await expect(page.locator('[data-canvas]')).toBeVisible();
  await expect(page.locator('[data-scene-loader]')).not.toHaveClass(/is-loading/, { timeout: 10_000 });

  await page.getByRole('tab', { name: /ZUVI/ }).click();
  await expect(page.locator('#project-zuvi')).toBeVisible();
  await expect(page.locator('#project-worknote')).toBeHidden();
  await page.getByRole('tab', { name: /ZUVI/ }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: /Worknote/ })).toHaveAttribute('aria-selected', 'true');

  await page.getByRole('button', { name: /暂停动效/ }).click();
  await expect(page.getByRole('button', { name: /恢复动效/ })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: /文本视图/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-experience', 'text');
  await expect(page.locator('#project-worknote')).toBeVisible();
  await expect(page.locator('#project-zuvi')).toBeVisible();
  expect(errors).toEqual([]);
});

test('无 JavaScript 时主要内容、导航和项目链接仍可用', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL: 'http://127.0.0.1:4178' });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('#hero-title')).toBeVisible();
  await expect(page.locator('#project-worknote')).toBeVisible();
  await expect(page.locator('#project-zuvi')).toBeVisible();
  await expect(page.locator('.primary-nav a[href="#projects"]')).toBeVisible();
  await expect(page.locator('a[href="https://github.com/Starweave-Labs/worknote"]').first()).toBeVisible();
  await context.close();
});

test('WebGL 不可用时自动保留完整文本模式', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
      if (type === 'webgl' || type === 'webgl2') return null;
      return original.call(this, type, ...args);
    } as typeof original;
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-experience', 'text');
  await expect(page.locator('#project-zuvi')).toBeVisible();
});

test('减少动效偏好会同步到 3D 场景', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-experience', '3d', { timeout: 20_000 });
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
});

test('移动端 3D 视图没有横向溢出且项目切换可用', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-experience', '3d', { timeout: 20_000 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.getByRole('tab', { name: /ZUVI/ }).click();
  await expect(page.locator('#project-zuvi')).toBeVisible();
});

test('404 页面保持品牌样式、返回入口和无障碍结构', async ({ page }) => {
  await page.goto('/404.html');
  await expect(page.getByRole('heading', { name: /还不在星图里/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /回到首页/ })).toBeVisible();
  await expectNoAxeViolations(page);
});

test('首页正常加载时控制台没有错误', async ({ page }) => {
  await expectHealthyConsole(page);
});
