import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, clearLabels, createTaskAPI, createLabelAPI } from './helpers';

const API = 'http://localhost:8080/api';
let token: string, email: string, name: string;
let labelSuffix: number;

test.describe('Labels/Tags', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'label');
    token = user.token; email = user.email; name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
    await clearLabels(page);
    labelSuffix = Date.now();
  });

  // API Tests - use page.request with explicit Authorization header
  test('POST /api/labels - should create label', async ({ page }) => {
    const res = await page.request.post(`${API}/labels`, {
      data: { name: `Bug-${labelSuffix}`, color: '#E74C3C' },
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const label = await res.json();
    expect(label.name).toBe(`Bug-${labelSuffix}`);
    expect(label.color).toBe('#E74C3C');
  });

  test('GET /api/labels - should list labels', async ({ page }) => {
    const res = await page.request.get(`${API}/labels`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const labels = await res.json();
    expect(Array.isArray(labels)).toBeTruthy();
  });

  test('should create task with labels via API', async ({ page }) => {
    const label = await createLabelAPI(page, `Feature-${labelSuffix}`, '#27AE60');

    const res = await page.request.post(`${API}/tasks`, {
      data: { title: 'Labeled Task', description: '', priority: 4, labelIds: [label.id], recurrenceType: 'NONE', recurrenceInterval: 1 },
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const task = await res.json();
    expect(task.labels.length).toBe(1);
    expect(task.labels[0].name).toBe(`Feature-${labelSuffix}`);
  });

  // UI Tests
  test('should show label picker in task form', async ({ page }) => {
    await createLabelAPI(page, `UI Label-${labelSuffix}`, '#3498DB');
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.locator('.add-task-btn').first().click();
    await expect(page.locator('.label-picker')).toBeVisible();
    await expect(page.locator('.label-chip')).toBeVisible();
  });

  test('should toggle label selection in task form', async ({ page }) => {
    await createLabelAPI(page, `Toggle Label-${labelSuffix}`, '#9B59B6');
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.locator('.add-task-btn').first().click();
    const chip = page.locator('.label-chip').first();
    await chip.click();
    await expect(chip).toHaveClass(/selected/);

    await chip.click();
    await expect(chip).not.toHaveClass(/selected/);
  });

  test('should display labels on task items', async ({ page }) => {
    const label = await createLabelAPI(page, `Visible Label-${labelSuffix}`, '#E67E22');

    await page.request.post(`${API}/tasks`, {
      data: { title: 'Task With Label', description: '', priority: 4, labelIds: [label.id], recurrenceType: 'NONE', recurrenceInterval: 1 },
      headers: { Authorization: `Bearer ${token}` },
    });

    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    const taskItem = page.locator('.task-item', { hasText: 'Task With Label' });
    await expect(taskItem.locator('.task-label')).toBeVisible();
    await expect(taskItem.locator('.task-label')).toContainText(`Visible Label-${labelSuffix}`);
  });
});
