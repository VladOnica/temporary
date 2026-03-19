import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, createTaskAPI } from './helpers';
import * as path from 'path';
import * as fs from 'fs';

const API = 'http://localhost:8080/api';
let token: string, email: string, name: string;

test.describe('File Attachments', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'attach');
    token = user.token; email = user.email; name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
    await clearTasks(page);
  });

  // API Tests
  test('POST /api/tasks/:id/attachments - should upload file', async ({ page }) => {
    const task = await createTaskAPI(page, { title: 'Attach Task' });

    // Create a temp file
    const tmpFile = path.join(process.cwd(), 'e2e', 'test-upload.txt');
    fs.writeFileSync(tmpFile, 'Hello this is a test file for attachment upload');

    const res = await page.request.post(`${API}/tasks/${task.id}/attachments`, {
      multipart: {
        file: { name: 'test-upload.txt', mimeType: 'text/plain', buffer: Buffer.from('Hello test file') },
      },
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const attachment = await res.json();
    expect(attachment.fileName).toBe('test-upload.txt');

    // Cleanup
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  });

  test('GET /api/tasks/:id/attachments - should list attachments', async ({ page }) => {
    const task = await createTaskAPI(page, { title: 'List Attach' });

    // Upload a file
    await page.request.post(`${API}/tasks/${task.id}/attachments`, {
      multipart: {
        file: { name: 'list-test.txt', mimeType: 'text/plain', buffer: Buffer.from('test content') },
      },
      headers: { Authorization: `Bearer ${token}` },
    });

    const res = await page.request.get(`${API}/tasks/${task.id}/attachments`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const attachments = await res.json();
    expect(Array.isArray(attachments)).toBeTruthy();
    expect(attachments.length).toBe(1);
  });

  test('DELETE /api/tasks/:id/attachments/:attachId - should delete attachment', async ({ page }) => {
    const task = await createTaskAPI(page, { title: 'Delete Attach' });

    const uploadRes = await page.request.post(`${API}/tasks/${task.id}/attachments`, {
      multipart: {
        file: { name: 'delete-me.txt', mimeType: 'text/plain', buffer: Buffer.from('delete this') },
      },
      headers: { Authorization: `Bearer ${token}` },
    });
    const attachment = await uploadRes.json();

    const res = await page.request.delete(`${API}/tasks/${task.id}/attachments/${attachment.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
  });

  test('attachments should be included in task response', async ({ page }) => {
    const task = await createTaskAPI(page, { title: 'Full Attach' });

    await page.request.post(`${API}/tasks/${task.id}/attachments`, {
      multipart: {
        file: { name: 'included.txt', mimeType: 'text/plain', buffer: Buffer.from('included') },
      },
      headers: { Authorization: `Bearer ${token}` },
    });

    const res = await page.request.get(`${API}/tasks/${task.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const full = await res.json();
    expect(full.attachments).toBeDefined();
    expect(full.attachments.length).toBe(1);
  });

  // UI Tests
  test('should show attachment drop zone in task form when editing', async ({ page }) => {
    const task = await createTaskAPI(page, { title: 'Drop Zone Task' });
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    // Click edit on the task (2nd action-btn; 1st is email reminder)
    const taskItem = page.locator('.task-item', { hasText: 'Drop Zone Task' });
    await taskItem.locator('.action-btn').nth(1).click();
    await expect(page.locator('.modal-overlay')).toBeVisible();

    // Drop zone should be visible
    await expect(page.locator('.drop-zone')).toBeVisible();
  });

  test('should show attachment count on task item', async ({ page }) => {
    const task = await createTaskAPI(page, { title: 'Count Attach' });
    await page.request.post(`${API}/tasks/${task.id}/attachments`, {
      multipart: {
        file: { name: 'count.txt', mimeType: 'text/plain', buffer: Buffer.from('count me') },
      },
      headers: { Authorization: `Bearer ${token}` },
    });

    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    const taskItem = page.locator('.task-item', { hasText: 'Count Attach' });
    await expect(taskItem.locator('.attachment-count')).toBeVisible();
  });
});
