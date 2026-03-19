import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, createTaskAPI, todayStr, tomorrowStr } from './helpers';

let token: string, email: string, name: string;

test.describe('Gantt Chart', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'gantt');
    token = user.token; email = user.email; name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
    await clearTasks(page);
  });

  test('should navigate to gantt page', async ({ page }) => {
    await page.goto('/gantt');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.gantt-page')).toBeVisible();
  });

  test('should show gantt chart with tasks', async ({ page }) => {
    await createTaskAPI(page, { title: 'Gantt Task 1', dueDate: todayStr() + 'T10:00:00' });
    await createTaskAPI(page, { title: 'Gantt Task 2', dueDate: tomorrowStr() + 'T15:00:00' });

    await page.goto('/gantt');
    await page.waitForLoadState('networkidle');

    // Should show task names
    await expect(page.locator('.gantt-task-name', { hasText: 'Gantt Task 1' })).toBeVisible();
    await expect(page.locator('.gantt-task-name', { hasText: 'Gantt Task 2' })).toBeVisible();
  });

  test('should show timeline header with dates', async ({ page }) => {
    await createTaskAPI(page, { title: 'Timeline Task', dueDate: todayStr() + 'T10:00:00' });

    await page.goto('/gantt');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.gantt-timeline').first()).toBeVisible();
    await expect(page.locator('.day-header').first()).toBeVisible();
  });

  test('should show task bars', async ({ page }) => {
    await createTaskAPI(page, { title: 'Bar Task', dueDate: todayStr() + 'T10:00:00' });

    await page.goto('/gantt');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.gantt-bar').first()).toBeVisible();
  });

  test('should switch between day and week scale', async ({ page }) => {
    await createTaskAPI(page, { title: 'Scale Task', dueDate: todayStr() + 'T10:00:00' });

    await page.goto('/gantt');
    await page.waitForLoadState('networkidle');

    // Default day scale
    const dayBtn = page.locator('.scale-toggle button').first();
    const weekBtn = page.locator('.scale-toggle button').nth(1);

    await weekBtn.click();
    await page.waitForTimeout(500);
    await expect(weekBtn).toHaveClass(/active/);

    await dayBtn.click();
    await page.waitForTimeout(500);
    await expect(dayBtn).toHaveClass(/active/);
  });

  test('should show today button', async ({ page }) => {
    await page.goto('/gantt');
    await page.waitForLoadState('networkidle');

    const todayBtn = page.locator('.control-btn, button:has-text("Today")').first();
    await expect(todayBtn).toBeVisible();
  });

  test('should show empty state when no tasks', async ({ page }) => {
    // Don't create any tasks - clearTasks in beforeEach already removed them
    await page.goto('/gantt');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.gantt-empty')).toBeVisible();
  });

  test('should have gantt link in sidebar', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('a[href="/gantt"]')).toBeVisible();
  });

  test('should show today line marker', async ({ page }) => {
    await createTaskAPI(page, { title: 'Today Line Task', dueDate: todayStr() + 'T10:00:00' });

    await page.goto('/gantt');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.today-line').first()).toBeAttached();
  });
});
