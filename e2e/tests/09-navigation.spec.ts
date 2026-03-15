import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish } from './helpers';

let token: string;
let email: string;
let name: string;

test.describe('Navigation & Layout', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'nav');
    token = user.token;
    email = user.email;
    name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
  });

  test('should display sidebar with all navigation items', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.sidebar')).toBeVisible();
    await expect(page.locator('.logo-text')).toContainText('Dome');

    // Check all nav items
    await expect(page.locator('a[href="/chat"]')).toBeVisible();
    await expect(page.locator('a[href="/inbox"]')).toBeVisible();
    await expect(page.locator('a[href="/today"]')).toBeVisible();
    await expect(page.locator('a[href="/calendar"]')).toBeVisible();
    await expect(page.locator('a[href="/activity"]')).toBeVisible();
    await expect(page.locator('a[href="/settings"]')).toBeVisible();
  });

  test('should highlight active nav item', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('a[href="/inbox"]')).toHaveClass(/active/);

    await page.click('a[href="/today"]');
    await page.waitForURL('**/today');
    await expect(page.locator('a[href="/today"]')).toHaveClass(/active/);
    await expect(page.locator('a[href="/inbox"]')).not.toHaveClass(/active/);

    await page.click('a[href="/calendar"]');
    await page.waitForURL('**/calendar');
    await expect(page.locator('a[href="/calendar"]')).toHaveClass(/active/);
  });

  test('should navigate to all main pages', async ({ page }) => {
    const routes = ['/inbox', '/today', '/calendar', '/activity', '/settings'];

    for (const link of routes) {
      await page.goto(link);
      await page.waitForLoadState('networkidle');
      await expect(page.locator('.page-title')).toBeVisible();
    }
  });

  test('should navigate to chat page', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.click('a[href="/chat"]');
    await page.waitForURL('**/chat');
    // Chat page should have its own layout
    await expect(page.locator('.chat-page, .chat-container')).toBeVisible();
  });

  test('should redirect unknown routes to inbox', async ({ page }) => {
    await page.goto('/nonexistent-page');
    await page.waitForURL('**/inbox');
    await expect(page.locator('.page-title')).toContainText('Inbox');
  });

  test('should show search button in sidebar', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.search-btn')).toBeVisible();
  });

  test('should show modules section in sidebar', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.nav-section-header')).toBeVisible();
  });

  test('should show user info and logout in sidebar footer', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.sidebar-footer')).toBeVisible();
    await expect(page.locator('.logout-btn')).toBeVisible();
  });
});
