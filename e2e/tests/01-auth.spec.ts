import { test, expect } from '@playwright/test';

const API = 'http://localhost:8080/api';

test.describe('Authentication', () => {
  const ts = Date.now();
  const testEmail = `auth-test-${ts}@test.com`;
  const testName = `Auth User ${ts}`;
  const testPassword = 'password123';

  test('should show login page as default for unauthenticated users', async ({ page }) => {
    await page.goto('/');
    await page.waitForURL('**/login');
    await expect(page.locator('.auth-card')).toBeVisible();
    await expect(page.locator('.logo-text')).toHaveText('Dome');
  });

  test('should show register page with name, email, password fields', async ({ page }) => {
    await page.goto('/register');
    await expect(page.locator('#name')).toBeVisible();
    await expect(page.locator('#email')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
    await expect(page.locator('button.auth-submit')).toBeVisible();
  });

  test('should navigate between login and register pages', async ({ page }) => {
    await page.goto('/login');
    await page.click('.auth-link a');
    await page.waitForURL('**/register');
    await expect(page.locator('#name')).toBeVisible();

    await page.click('.auth-link a');
    await page.waitForURL('**/login');
    await expect(page.locator('#name')).not.toBeVisible();
  });

  test('should register a new user successfully', async ({ page }) => {
    await page.goto('/register');
    await page.fill('#name', testName);
    await page.fill('#email', testEmail);
    await page.fill('#password', testPassword);
    await page.click('button.auth-submit');
    await page.waitForURL('**/inbox', { timeout: 10000 });
    // Should be on inbox page with sidebar visible
    await expect(page.locator('.sidebar')).toBeVisible();
  });

  test('should login with registered credentials', async ({ page }) => {
    await page.goto('/login');
    await page.fill('#email', testEmail);
    await page.fill('#password', testPassword);
    await page.click('button.auth-submit');
    await page.waitForURL('**/inbox', { timeout: 10000 });
    await expect(page.locator('.sidebar')).toBeVisible();
  });

  test('should show error on invalid login', async ({ page }) => {
    await page.goto('/login');
    await page.fill('#email', 'wrong@test.com');
    await page.fill('#password', 'wrongpass');
    await page.click('button.auth-submit');
    await expect(page.locator('.auth-error')).toBeVisible({ timeout: 5000 });
  });

  test('should prevent duplicate registration', async ({ page }) => {
    await page.goto('/register');
    await page.fill('#name', 'Duplicate User');
    await page.fill('#email', testEmail);
    await page.fill('#password', testPassword);
    await page.click('button.auth-submit');
    await expect(page.locator('.auth-error')).toBeVisible({ timeout: 5000 });
  });

  test('should show user info in sidebar after login', async ({ page }) => {
    await page.goto('/login');
    await page.fill('#email', testEmail);
    await page.fill('#password', testPassword);
    await page.click('button.auth-submit');
    await page.waitForURL('**/inbox', { timeout: 10000 });
    await expect(page.locator('.user-name')).toContainText('Auth User');
    await expect(page.locator('.user-avatar')).toBeVisible();
  });

  test('should logout and redirect to login', async ({ page }) => {
    await page.goto('/login');
    await page.fill('#email', testEmail);
    await page.fill('#password', testPassword);
    await page.click('button.auth-submit');
    await page.waitForURL('**/inbox', { timeout: 10000 });

    await page.click('.logout-btn');
    await page.waitForURL('**/login', { timeout: 5000 });
    await expect(page.locator('.auth-card')).toBeVisible();
  });

  test('should block protected routes when not authenticated', async ({ page }) => {
    // Clear any stored auth
    await page.goto('/login');
    await page.evaluate(() => {
      localStorage.removeItem('dome_token');
      localStorage.removeItem('dome_user');
    });

    await page.goto('/inbox');
    await page.waitForURL('**/login');

    await page.goto('/settings');
    await page.waitForURL('**/login');

    await page.goto('/calendar');
    await page.waitForURL('**/login');
  });

  test('API should return 403 without token', async ({ request }) => {
    const res = await request.get(`${API}/tasks`);
    expect(res.status()).toBe(403);
  });

  test('API should return 200 with valid token', async ({ request }) => {
    // Login to get token
    const loginRes = await request.post(`${API}/auth/login`, {
      data: { email: testEmail, password: testPassword },
    });
    const { token } = await loginRes.json();

    const res = await request.get(`${API}/tasks`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.status()).toBe(200);
  });
});
