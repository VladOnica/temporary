import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, createTaskAPI } from './helpers';

const API = 'http://localhost:8080/api';
let token: string, email: string, name: string;

test.describe('Email Integration', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'email');
    token = user.token; email = user.email; name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
  });

  // API Tests
  test('GET /api/email/status - should return email config status', async ({ page }) => {
    const res = await page.request.get(`${API}/email/status`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const status = await res.json();
    expect(typeof status.configured).toBe('boolean');
  });

  test('POST /api/email/create-from-email - should create task from email', async ({ page }) => {
    const res = await page.request.post(`${API}/email/create-from-email`, {
      data: { subject: 'Email Task', body: 'Created from email integration' },
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const task = await res.json();
    expect(task.title).toBe('Email Task');
  });

  // UI Tests
  test('should show email section in settings', async ({ page }) => {
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // Should have an email-related section
    await expect(page.locator('.email-config, .email-input, input[type="email"]').first()).toBeVisible();
  });
});

test.describe('PWA', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'pwa');
    token = user.token; email = user.email; name = user.name;
    await page.close();
  });

  test('should have manifest link in HTML', async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    const manifest = await page.locator('link[rel="manifest"]');
    await expect(manifest).toBeAttached();
  });

  test('should have theme-color meta tag', async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    const themeColor = await page.locator('meta[name="theme-color"]');
    await expect(themeColor).toBeAttached();
  });

  test('should have apple-mobile-web-app meta tags', async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toBeAttached();
  });

  test('should have valid manifest.webmanifest', async ({ page }) => {
    // Angular dev server may not serve the manifest file; verify it exists and is valid on disk
    const fs = await import('fs');
    const path = await import('path');
    const manifestPath = path.join(process.cwd(), 'frontend', 'src', 'manifest.webmanifest');
    const raw = fs.readFileSync(manifestPath, 'utf-8');
    const manifest = JSON.parse(raw);
    expect(manifest.name).toContain('Dome');
    expect(manifest.display).toBe('standalone');
    expect(manifest.theme_color).toBeTruthy();
  });

  test('should serve PWA icon', async ({ page }) => {
    const res = await page.request.get('http://localhost:4200/assets/icons/icon.svg');
    expect(res.ok()).toBeTruthy();
  });
});
