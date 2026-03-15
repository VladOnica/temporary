import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, createTaskAPI } from './helpers';

let token: string;
let email: string;
let name: string;

test.describe('Settings', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'settings');
    token = user.token;
    email = user.email;
    name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
  });

  test('should navigate to settings from sidebar', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');
    await page.locator('a[href="/settings"]').click();
    await page.waitForURL('**/settings');
    await expect(page.locator('.page-title')).toBeVisible();
  });

  test('should show all settings sections', async ({ page }) => {
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // All sections should be present
    await expect(page.locator('.settings-section')).toHaveCount(4);
  });

  test('should switch language to Romanian', async ({ page }) => {
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // Romanian is the first language button (Română)
    await page.locator('.language-btn').first().click();
    await page.waitForTimeout(500);
    await expect(page.locator('.language-btn').first()).toHaveClass(/active/);
  });

  test('should switch language to Russian', async ({ page }) => {
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // Russian is the 3rd language button
    await page.locator('.language-btn').nth(2).click();
    await page.waitForTimeout(500);
    await expect(page.locator('.language-btn').nth(2)).toHaveClass(/active/);

    // Switch back to English (2nd)
    await page.locator('.language-btn').nth(1).click();
    await page.waitForTimeout(500);
  });

  test('should switch theme to dark', async ({ page }) => {
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // Dark theme is the 2nd theme button
    await page.locator('.theme-btn').nth(1).click();
    await page.waitForTimeout(500);
    await expect(page.locator('.theme-btn').nth(1)).toHaveClass(/active/);

    // Switch back to light (1st)
    await page.locator('.theme-btn').nth(0).click();
    await page.waitForTimeout(500);
  });

  test('should switch default view to board', async ({ page }) => {
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // Board is the 2nd view option button
    await page.locator('.view-option-btn').nth(1).click();
    await page.waitForTimeout(500);
    await expect(page.locator('.view-option-btn').nth(1)).toHaveClass(/active/);

    // Switch back to list (1st)
    await page.locator('.view-option-btn').nth(0).click();
    await page.waitForTimeout(500);
  });

  test('should have export buttons', async ({ page }) => {
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // Data section has export and import buttons
    const dataButtons = page.locator('.data-btn');
    await expect(dataButtons.first()).toBeVisible();
    expect(await dataButtons.count()).toBeGreaterThanOrEqual(2);
  });

  test('should have import button', async ({ page }) => {
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    const importBtn = page.locator('.import-btn');
    await expect(importBtn).toBeVisible();
  });
});

test.describe('Import/Export', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'impexp');
    token = user.token;
    email = user.email;
    name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
    await clearTasks(page);
  });

  test('should export tasks as JSON via API', async ({ page }) => {
    await createTaskAPI(page, { title: 'Export Test Task' });

    const res = await page.request.get('http://localhost:8080/api/data/export/json', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(Array.isArray(data)).toBeTruthy();
    expect(data.length).toBeGreaterThan(0);
    expect(data.some((t: any) => t.title === 'Export Test Task')).toBeTruthy();
  });

  test('should export tasks as CSV via API', async ({ page }) => {
    await createTaskAPI(page, { title: 'CSV Export Task' });

    const res = await page.request.get('http://localhost:8080/api/data/export/csv', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const text = await res.text();
    expect(text).toContain('CSV Export Task');
  });

  test('should import tasks from JSON via API', async ({ page }) => {
    const tasks = [
      { title: 'Imported Task 1', description: 'desc1', priority: 2 },
      { title: 'Imported Task 2', description: 'desc2', priority: 3 },
    ];

    const res = await page.request.post('http://localhost:8080/api/data/import/json', {
      data: tasks,
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();

    // Verify tasks exist
    const getRes = await page.request.get('http://localhost:8080/api/tasks', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const allTasks = await getRes.json();
    expect(allTasks.some((t: any) => t.title === 'Imported Task 1')).toBeTruthy();
    expect(allTasks.some((t: any) => t.title === 'Imported Task 2')).toBeTruthy();
  });
});
