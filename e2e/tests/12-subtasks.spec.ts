import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, createTaskAPI, createSubtaskAPI, getAuthToken } from './helpers';

const API = 'http://localhost:8080/api';
let token: string, email: string, name: string;

test.describe('Subtasks', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'subtask');
    token = user.token; email = user.email; name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
    await clearTasks(page);
  });

  // API Tests
  test('POST /api/tasks/:id/subtasks - should create subtask', async ({ page }) => {
    const task = await createTaskAPI(page, { title: 'Parent Task' });
    const res = await page.request.post(`${API}/tasks/${task.id}/subtasks`, {
      data: { title: 'Subtask 1', completed: false },
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const sub = await res.json();
    expect(sub.title).toBe('Subtask 1');
    expect(sub.completed).toBe(false);
  });

  test('GET /api/tasks/:id/subtasks - should list subtasks', async ({ page }) => {
    const task = await createTaskAPI(page, { title: 'Parent' });
    await createSubtaskAPI(page, task.id, 'Sub A');
    await createSubtaskAPI(page, task.id, 'Sub B');

    const res = await page.request.get(`${API}/tasks/${task.id}/subtasks`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const subs = await res.json();
    expect(subs.length).toBe(2);
  });

  test('PATCH /api/tasks/:id/subtasks/:subId/toggle - should toggle subtask', async ({ page }) => {
    const task = await createTaskAPI(page, { title: 'Parent' });
    const sub = await createSubtaskAPI(page, task.id, 'Toggle Sub');

    const res = await page.request.patch(`${API}/tasks/${task.id}/subtasks/${sub.id}/toggle`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const toggled = await res.json();
    expect(toggled.completed).toBe(true);
  });

  test('DELETE /api/tasks/:id/subtasks/:subId - should delete subtask', async ({ page }) => {
    const task = await createTaskAPI(page, { title: 'Parent' });
    const sub = await createSubtaskAPI(page, task.id, 'Delete Sub');

    const res = await page.request.delete(`${API}/tasks/${task.id}/subtasks/${sub.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
  });

  test('subtasks should be included in task response', async ({ page }) => {
    const task = await createTaskAPI(page, { title: 'With Subs' });
    await createSubtaskAPI(page, task.id, 'Sub 1');
    await createSubtaskAPI(page, task.id, 'Sub 2');

    const res = await page.request.get(`${API}/tasks/${task.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const full = await res.json();
    expect(full.subtasks).toBeDefined();
    expect(full.subtasks.length).toBe(2);
  });

  // UI Tests
  test('should show subtask section in task form', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.locator('.add-task-btn').first().click();
    await expect(page.locator('.modal-overlay')).toBeVisible();
    await expect(page.locator('.add-subtask-btn')).toBeVisible();
  });

  test('should add subtask in task form', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.locator('.add-task-btn').first().click();
    await page.fill('.title-input', 'Task With Subtasks');

    await page.click('.add-subtask-btn');
    await expect(page.locator('.subtask-item')).toBeVisible();

    await page.locator('.subtask-input').first().fill('My Subtask');
    await page.click('.btn-primary');
    await page.waitForTimeout(1500);

    await expect(page.locator('.task-title', { hasText: 'Task With Subtasks' })).toBeVisible();
  });

  test('should show subtask count on task item', async ({ page }) => {
    const task = await createTaskAPI(page, { title: 'Counted Task' });
    await createSubtaskAPI(page, task.id, 'Sub 1');
    await createSubtaskAPI(page, task.id, 'Sub 2');

    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    const taskItem = page.locator('.task-item', { hasText: 'Counted Task' });
    await expect(taskItem.locator('.subtask-count')).toBeVisible();
    await expect(taskItem.locator('.subtask-count')).toContainText('/2');
  });
});
