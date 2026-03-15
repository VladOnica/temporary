import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, createTaskAPI } from './helpers';

let token: string;
let email: string;
let name: string;

test.describe('Search', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'search');
    token = user.token;
    email = user.email;
    name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
    await clearTasks(page);
  });

  test('should open search overlay from sidebar', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.click('.search-btn');
    await expect(page.locator('.search-overlay')).toBeVisible();
    await expect(page.locator('.search-input')).toBeFocused();
  });

  test('should close search with close button', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.click('.search-btn');
    await expect(page.locator('.search-overlay')).toBeVisible();

    await page.click('.search-overlay .close-btn');
    await expect(page.locator('.search-overlay')).not.toBeVisible();
  });

  test('should close search with Escape key', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.click('.search-btn');
    await expect(page.locator('.search-overlay')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.locator('.search-overlay')).not.toBeVisible();
  });

  test('should find tasks by title', async ({ page }) => {
    await createTaskAPI(page, { title: 'Unique Searchable Task' });
    await createTaskAPI(page, { title: 'Another Task' });

    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.click('.search-btn');
    await page.fill('.search-input', 'Unique Searchable');
    await page.waitForTimeout(1000); // Wait for debounce

    await expect(page.locator('.results-list .task-title', { hasText: 'Unique Searchable Task' })).toBeVisible();
    await expect(page.locator('.results-list .task-title', { hasText: 'Another Task' })).not.toBeVisible();
  });

  test('should show results count', async ({ page }) => {
    await createTaskAPI(page, { title: 'Search Match 1' });
    await createTaskAPI(page, { title: 'Search Match 2' });
    await createTaskAPI(page, { title: 'No Match' });

    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.click('.search-btn');
    await page.fill('.search-input', 'Search Match');
    await page.waitForTimeout(1000);

    await expect(page.locator('.results-count')).toContainText('2');
  });

  test('should show no results message for unmatched query', async ({ page }) => {
    await createTaskAPI(page, { title: 'Existing Task' });

    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.click('.search-btn');
    await page.fill('.search-input', 'xyznonexistent999');
    await page.waitForTimeout(1000);

    await expect(page.locator('.status-text')).toBeVisible();
  });

  test('should search by description', async ({ page }) => {
    await createTaskAPI(page, { title: 'Generic Title', description: 'Special keyword in description' });

    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.click('.search-btn');
    await page.fill('.search-input', 'Special keyword');
    await page.waitForTimeout(1000);

    await expect(page.locator('.results-list .task-title', { hasText: 'Generic Title' })).toBeVisible();
  });
});
