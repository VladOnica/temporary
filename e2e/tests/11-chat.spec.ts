import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish } from './helpers';

let token: string;
let email: string;
let name: string;

test.describe('Chat Page', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'chat');
    token = user.token;
    email = user.email;
    name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
  });

  test('should navigate to chat page', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.click('a[href="/chat"]');
    await page.waitForURL('**/chat');
  });

  test('should show chat input area', async ({ page }) => {
    await page.goto('/chat');
    await page.waitForLoadState('networkidle');

    // Should have a message input
    const input = page.locator('textarea, input[type="text"]').last();
    await expect(input).toBeVisible();
  });

  test('should show chat welcome/suggestions on fresh chat', async ({ page }) => {
    await page.goto('/chat');
    await page.waitForLoadState('networkidle');

    // Should show either welcome text or suggestion cards
    const chatContent = page.locator('.chat-page, .chat-container');
    await expect(chatContent).toBeVisible();
  });

  test('should have image upload button in chat', async ({ page }) => {
    await page.goto('/chat');
    await page.waitForLoadState('networkidle');

    // Should have an attach/upload button
    const attachBtn = page.locator('.attach-btn, button[title*="image"], button[title*="attach"], .upload-btn, label.attach-btn');
    await expect(attachBtn.first()).toBeVisible();
  });

  test('should have file input for image upload', async ({ page }) => {
    await page.goto('/chat');
    await page.waitForLoadState('networkidle');

    // Should have hidden file input
    const fileInput = page.locator('input[type="file"]');
    await expect(fileInput).toBeAttached();
  });
});
