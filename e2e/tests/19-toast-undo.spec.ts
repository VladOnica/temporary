import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, createTaskAPI } from './helpers';

let token: string, email: string, name: string;

test.describe('Toast & Undo', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'toast');
    token = user.token; email = user.email; name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
    await clearTasks(page);
  });

  test('should show toast after deleting a task', async ({ page }) => {
    await createTaskAPI(page, { title: 'Delete Toast Task' });
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    const taskItem = page.locator('.task-item', { hasText: 'Delete Toast Task' });
    await taskItem.locator('.delete-btn').click();
    await page.waitForTimeout(500);

    // Toast should appear
    await expect(page.locator('.toast')).toBeVisible();
    await expect(page.locator('.toast-message')).toContainText('deleted');
  });

  test('should show undo button in toast', async ({ page }) => {
    await createTaskAPI(page, { title: 'Undo Test Task' });
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    const taskItem = page.locator('.task-item', { hasText: 'Undo Test Task' });
    await taskItem.locator('.delete-btn').click();
    await page.waitForTimeout(500);

    await expect(page.locator('.toast-undo')).toBeVisible();
  });

  test('should show toast after completing a task', async ({ page }) => {
    await createTaskAPI(page, { title: 'Complete Toast Task' });
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    const taskItem = page.locator('.task-item', { hasText: 'Complete Toast Task' });
    await taskItem.locator('.checkbox').click();
    await page.waitForTimeout(500);

    await expect(page.locator('.toast')).toBeVisible();
  });

  test('should dismiss toast with close button', async ({ page }) => {
    await createTaskAPI(page, { title: 'Dismiss Toast' });
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    const taskItem = page.locator('.task-item', { hasText: 'Dismiss Toast' });
    await taskItem.locator('.delete-btn').click();
    await page.waitForTimeout(500);

    await expect(page.locator('.toast')).toBeVisible();
    await page.locator('.toast-close').click();
    await expect(page.locator('.toast')).not.toBeVisible();
  });

  test('toast should auto-dismiss after timeout', async ({ page }) => {
    await createTaskAPI(page, { title: 'Auto Dismiss' });
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    const taskItem = page.locator('.task-item', { hasText: 'Auto Dismiss' });
    await taskItem.locator('.checkbox').click();
    await page.waitForTimeout(500);

    await expect(page.locator('.toast')).toBeVisible();

    // Wait for auto-dismiss (5s default)
    await page.waitForTimeout(6000);
    await expect(page.locator('.toast')).not.toBeVisible();
  });

  test('should have toast component in main layout', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    // Toast component should be in the DOM (even if not visible)
    await expect(page.locator('app-toast')).toBeAttached();
  });
});
