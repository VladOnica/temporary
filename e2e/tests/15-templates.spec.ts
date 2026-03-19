import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, createTemplateAPI } from './helpers';

const API = 'http://localhost:8080/api';
let token: string, email: string, name: string;

test.describe('Task Templates', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'template');
    token = user.token; email = user.email; name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
  });

  // API Tests
  test('POST /api/templates - should create template', async ({ page }) => {
    const res = await page.request.post(`${API}/templates`, {
      data: { name: 'Weekly Review', title: 'Weekly Review', description: 'Review all tasks', priority: 2, recurrenceType: 'WEEKLY', recurrenceInterval: 1 },
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const tmpl = await res.json();
    expect(tmpl.name).toBe('Weekly Review');
    expect(tmpl.priority).toBe(2);
  });

  test('GET /api/templates - should list templates', async ({ page }) => {
    await createTemplateAPI(page, { name: 'List Test', title: 'Test' });

    const res = await page.request.get(`${API}/templates`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const templates = await res.json();
    expect(Array.isArray(templates)).toBeTruthy();
    expect(templates.length).toBeGreaterThan(0);
  });

  test('POST /api/templates/:id/apply - should create task from template', async ({ page }) => {
    const tmpl = await createTemplateAPI(page, { name: 'Apply Test', title: 'Applied Task', description: 'From template', priority: 1 });

    const res = await page.request.post(`${API}/templates/${tmpl.id}/apply`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const task = await res.json();
    expect(task.title).toBe('Applied Task');
    expect(task.priority).toBe(1);
  });

  test('PUT /api/templates/:id - should update template', async ({ page }) => {
    const tmpl = await createTemplateAPI(page, { name: 'Update Me', title: 'Old Title' });

    const res = await page.request.put(`${API}/templates/${tmpl.id}`, {
      data: { name: 'Updated Template', title: 'New Title', description: '', priority: 3, recurrenceType: 'NONE', recurrenceInterval: 1 },
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const updated = await res.json();
    expect(updated.name).toBe('Updated Template');
  });

  test('DELETE /api/templates/:id - should delete template', async ({ page }) => {
    const tmpl = await createTemplateAPI(page, { name: 'Delete Me', title: 'Gone' });

    const res = await page.request.delete(`${API}/templates/${tmpl.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
  });

  // UI Tests
  test('should show template options in task form header', async ({ page }) => {
    await createTemplateAPI(page, { name: 'UI Template', title: 'Template Task' });
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.locator('.add-task-btn').first().click();
    await expect(page.locator('.modal-overlay')).toBeVisible();

    // Should have template-related button
    const headerBtn = page.locator('.header-action-btn, .template-btn').first();
    await expect(headerBtn).toBeVisible();
  });
});
