import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, createTaskAPI } from './helpers';

let token: string;
let email: string;
let name: string;

test.describe('Activity Log', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'activity');
    token = user.token;
    email = user.email;
    name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
  });

  test('should navigate to activity page from sidebar', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.click('a[href="/activity"]');
    await page.waitForURL('**/activity');
    await expect(page.locator('.page-title')).toBeVisible();
  });

  test('should show activity log entries after task creation', async ({ page }) => {
    await createTaskAPI(page, { title: 'Activity Log Task' });

    await page.goto('/activity');
    await page.waitForLoadState('networkidle');

    // Should show the create activity
    await expect(page.locator('.activity-timeline')).toBeVisible();
    await expect(page.locator('.activity-entity-title').first()).toBeVisible();
  });

  test('should show activity for task completion toggle', async ({ page }) => {
    const task = await createTaskAPI(page, { title: 'Toggle Log Task' });

    // Toggle completion
    await page.request.patch(`http://localhost:8080/api/tasks/${task.id}/toggle`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    await page.goto('/activity');
    await page.waitForLoadState('networkidle');

    // Should have multiple activity entries
    const items = page.locator('.activity-item');
    await expect(items.first()).toBeVisible();
    expect(await items.count()).toBeGreaterThanOrEqual(2);
  });

  test('should show activity for task deletion', async ({ page }) => {
    const task = await createTaskAPI(page, { title: 'Delete Log Task' });

    await page.request.delete(`http://localhost:8080/api/tasks/${task.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    await page.goto('/activity');
    await page.waitForLoadState('networkidle');

    // Should show delete activity (may have multiple entries for same title)
    await expect(page.locator('.activity-entity-title', { hasText: 'Delete Log Task' }).first()).toBeVisible();
  });

  test('should show relative timestamps', async ({ page }) => {
    await createTaskAPI(page, { title: 'Timestamp Task' });

    await page.goto('/activity');
    await page.waitForLoadState('networkidle');

    // Should show time info
    const timeEl = page.locator('.activity-time').first();
    await expect(timeEl).toBeVisible();
  });

  test('should display correct action icons', async ({ page }) => {
    await createTaskAPI(page, { title: 'Icon Test Task' });

    await page.goto('/activity');
    await page.waitForLoadState('networkidle');

    // Should have icon wrappers
    await expect(page.locator('.activity-icon-wrapper').first()).toBeVisible();
    await expect(page.locator('.activity-icon').first()).toBeVisible();
  });
});
