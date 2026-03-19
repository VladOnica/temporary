import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, createTaskAPI } from './helpers';

const API = 'http://localhost:8080/api';
let token: string, email: string, name: string;

test.describe('Bulk Actions', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'bulk');
    token = user.token; email = user.email; name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
    await clearTasks(page);
  });

  // API Tests
  test('POST /api/tasks/bulk/complete - should complete multiple tasks', async ({ page }) => {
    const t1 = await createTaskAPI(page, { title: 'Bulk Complete 1' });
    const t2 = await createTaskAPI(page, { title: 'Bulk Complete 2' });

    const res = await page.request.post(`${API}/tasks/bulk/complete`, {
      data: { taskIds: [t1.id, t2.id] },
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const result = await res.json();
    expect(result.length).toBe(2);
    expect(result.every((t: any) => t.completed === true)).toBeTruthy();
  });

  test('POST /api/tasks/bulk/delete - should delete multiple tasks', async ({ page }) => {
    const t1 = await createTaskAPI(page, { title: 'Bulk Delete 1' });
    const t2 = await createTaskAPI(page, { title: 'Bulk Delete 2' });

    const res = await page.request.post(`${API}/tasks/bulk/delete`, {
      data: { taskIds: [t1.id, t2.id] },
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();

    // Verify deleted
    const getRes = await page.request.get(`${API}/tasks`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const remaining = await getRes.json();
    expect(remaining.find((t: any) => t.id === t1.id)).toBeUndefined();
    expect(remaining.find((t: any) => t.id === t2.id)).toBeUndefined();
  });

  test('POST /api/tasks/bulk/move - should move tasks to module', async ({ page }) => {
    const t1 = await createTaskAPI(page, { title: 'Move Task 1' });
    const mod = await page.request.post(`${API}/modules`, {
      data: { name: 'Target Module', color: '#333', icon: '' },
      headers: { Authorization: `Bearer ${token}` },
    });
    const module = await mod.json();

    const res = await page.request.post(`${API}/tasks/bulk/move`, {
      data: { taskIds: [t1.id], moduleId: module.id, sectionId: null },
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
  });

  // UI Tests
  test('should show select button in inbox header', async ({ page }) => {
    await createTaskAPI(page, { title: 'Select Test' });
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.select-mode-btn, button:has-text("Select")')).toBeVisible();
  });

  test('should enter selection mode and show bulk bar', async ({ page }) => {
    await createTaskAPI(page, { title: 'Bulk UI Task' });
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    // Enter selection mode
    await page.locator('.select-mode-btn, button:has-text("Select")').click();
    await page.waitForTimeout(500);

    // Bulk bar should appear
    await expect(page.locator('.bulk-bar')).toBeVisible();
    await expect(page.locator('.select-checkbox').first()).toBeVisible();
  });

  test('should select tasks and show count', async ({ page }) => {
    await createTaskAPI(page, { title: 'Selectable 1' });
    await createTaskAPI(page, { title: 'Selectable 2' });
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.locator('.select-mode-btn, button:has-text("Select")').click();
    await page.waitForTimeout(500);

    // Select first task
    await page.locator('.select-checkbox').first().click();
    await page.waitForTimeout(300);

    await expect(page.locator('.bulk-count')).toContainText('1');
  });

  test('should cancel selection mode', async ({ page }) => {
    await createTaskAPI(page, { title: 'Cancel Test' });
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.locator('.select-mode-btn, button:has-text("Select")').click();
    await expect(page.locator('.bulk-bar')).toBeVisible();

    // Cancel
    await page.locator('.bulk-bar button:last-child').click();
    await expect(page.locator('.bulk-bar')).not.toBeVisible();
  });
});
