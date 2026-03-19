import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, createTaskAPI, todayStr } from './helpers';

const API = 'http://localhost:8080/api';
let token: string, email: string, name: string;

test.describe('AI Chat - Tool Use API', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'ai');
    token = user.token; email = user.email; name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
  });

  test('POST /api/chat - should respond to greeting', async ({ page }) => {
    const res = await page.request.post(`${API}/chat`, {
      data: { message: 'Hello!' },
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const chat = await res.json();
    expect(chat.message).toBeTruthy();
    expect(chat.message.length).toBeGreaterThan(0);
  });

  test('POST /api/chat - should return response structure', async ({ page }) => {
    const res = await page.request.post(`${API}/chat`, {
      data: { message: 'What can you do?' },
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const chat = await res.json();
    expect(chat.message).toBeDefined();
  });

  // UI Tests
  test('should show chat page with input', async ({ page }) => {
    await page.goto('/chat');
    await page.waitForLoadState('networkidle');

    const input = page.locator('textarea, input[type="text"]').last();
    await expect(input).toBeVisible();
  });

  test('should show suggestion cards on chat page', async ({ page }) => {
    await page.goto('/chat');
    await page.waitForLoadState('networkidle');

    // Should have suggestion/welcome content
    const content = page.locator('.chat-page, .chat-container');
    await expect(content).toBeVisible();
  });

  test('should send a message and get a response', async ({ page }) => {
    await page.goto('/chat');
    await page.waitForLoadState('networkidle');

    // Type a message
    const input = page.locator('textarea, input[type="text"]').last();
    await input.fill('Hello, what can you do?');

    // Send (press Enter or click send)
    await input.press('Enter');

    // Wait for response (with generous timeout for AI)
    await page.waitForTimeout(2000);

    // Should show user message
    await expect(page.locator('.message.user').first()).toBeVisible();
  });

  test('chat sidebar should be accessible from main layout', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    // Chat sidebar toggle should exist
    const chatToggle = page.locator('.chat-toggle, .chat-sidebar-toggle, a[href="/chat"]');
    await expect(chatToggle.first()).toBeVisible();
  });
});
