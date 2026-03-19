import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, createTaskAPI, todayStr } from './helpers';

let token: string;
let email: string;
let name: string;

test.describe('Filters & Sorting', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'filter');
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

  test('should toggle filter panel visibility', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    // Filter panel should be hidden
    await expect(page.locator('.filter-panel')).not.toBeVisible();

    // Click filter button (second .filter-toggle-btn; first is "Select")
    await page.locator('.filter-toggle-btn').nth(1).click();
    await expect(page.locator('.filter-panel')).toBeVisible();

    // Click again to hide
    await page.locator('.filter-toggle-btn').nth(1).click();
    await expect(page.locator('.filter-panel')).not.toBeVisible();
  });

  test('should filter by completion status - active', async ({ page }) => {
    const task1 = await createTaskAPI(page, { title: 'Active Task' });
    const task2 = await createTaskAPI(page, { title: 'Completed Task' });

    // Toggle task2 to completed
    await page.request.patch(`http://localhost:8080/api/tasks/${task2.id}/toggle`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    // Open filters
    await page.locator('.filter-toggle-btn').nth(1).click();
    await page.waitForTimeout(500);

    // Click "Active" filter - 2nd chip in first filter-group (All, Active, Completed)
    const statusGroup = page.locator('.filter-group').first();
    await statusGroup.locator('.filter-chip').nth(1).click();
    await page.waitForTimeout(1000);

    // Only active task should be visible
    await expect(page.locator('.task-title', { hasText: 'Active Task' })).toBeVisible();
    await expect(page.locator('.task-title', { hasText: 'Completed Task' })).not.toBeVisible();
  });

  test('should filter by completion status - completed', async ({ page }) => {
    const task1 = await createTaskAPI(page, { title: 'Still Active' });
    const task2 = await createTaskAPI(page, { title: 'Done Task' });

    await page.request.patch(`http://localhost:8080/api/tasks/${task2.id}/toggle`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.locator('.filter-toggle-btn').nth(1).click();
    await page.waitForTimeout(500);

    // Click "Completed" filter - 3rd chip in first filter-group
    const statusGroup = page.locator('.filter-group').first();
    await statusGroup.locator('.filter-chip').nth(2).click();
    await page.waitForTimeout(1000);

    await expect(page.locator('.task-title', { hasText: 'Done Task' })).toBeVisible();
    await expect(page.locator('.task-title', { hasText: 'Still Active' })).not.toBeVisible();
  });

  test('should filter by priority', async ({ page }) => {
    await createTaskAPI(page, { title: 'Urgent Task', priority: 1 });
    await createTaskAPI(page, { title: 'High Task', priority: 2 });
    await createTaskAPI(page, { title: 'Low Task', priority: 4 });

    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.locator('.filter-toggle-btn').nth(1).click();
    await page.waitForTimeout(500);

    // Filter by Urgent
    await page.click('.filter-chip.priority-1');
    await page.waitForTimeout(1000);

    await expect(page.locator('.task-title', { hasText: 'Urgent Task' })).toBeVisible();
    await expect(page.locator('.task-title', { hasText: 'High Task' })).not.toBeVisible();
    await expect(page.locator('.task-title', { hasText: 'Low Task' })).not.toBeVisible();
  });

  test('should sort by title', async ({ page }) => {
    await createTaskAPI(page, { title: 'Charlie Task' });
    await createTaskAPI(page, { title: 'Alpha Task' });
    await createTaskAPI(page, { title: 'Bravo Task' });

    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.locator('.filter-toggle-btn').nth(1).click();
    await page.waitForTimeout(500);

    // Sort by title - 3rd chip in 3rd filter-group
    const sortGroup = page.locator('.filter-group').nth(2);

    // Click Title and wait for the API response
    const [titleResponse] = await Promise.all([
      page.waitForResponse(resp => resp.url().includes('/api/tasks/filtered') && resp.status() === 200),
      sortGroup.locator('.filter-chip').nth(2).click(),
    ]);
    await page.waitForTimeout(500);

    // Verify sorted response from API
    const apiTasks = await titleResponse.json();
    const apiTitles = apiTasks.map((t: any) => t.title);
    const sortedApiTitles = [...apiTitles].sort();
    expect(apiTitles).toEqual(sortedApiTitles);

    // Verify chip is active
    await expect(sortGroup.locator('.filter-chip').nth(2)).toHaveClass(/active/);
  });

  test('should toggle sort direction', async ({ page }) => {
    await createTaskAPI(page, { title: 'A Task' });
    await createTaskAPI(page, { title: 'Z Task' });

    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.locator('.filter-toggle-btn').nth(1).click();
    await page.waitForTimeout(500);

    // Sort by title
    const sortGroup = page.locator('.filter-group').nth(2);
    await Promise.all([
      page.waitForResponse(resp => resp.url().includes('/api/tasks/filtered') && resp.status() === 200),
      sortGroup.locator('.filter-chip').nth(2).click(),
    ]);
    await page.waitForTimeout(500);

    const dirGroup = page.locator('.filter-group').nth(3);

    // Ascending - 1st chip - verify via API response
    const [ascResponse] = await Promise.all([
      page.waitForResponse(resp => resp.url().includes('/api/tasks/filtered') && resp.status() === 200),
      dirGroup.locator('.filter-chip').nth(0).click(),
    ]);
    const ascTasks = await ascResponse.json();
    const ascTitles = ascTasks.map((t: any) => t.title);
    expect(ascTitles).toEqual([...ascTitles].sort());

    // Descending - 2nd chip - verify via API response
    const [descResponse] = await Promise.all([
      page.waitForResponse(resp => resp.url().includes('/api/tasks/filtered') && resp.status() === 200),
      dirGroup.locator('.filter-chip').nth(1).click(),
    ]);
    const descTasks = await descResponse.json();
    const descTitles = descTasks.map((t: any) => t.title);
    expect(descTitles).toEqual([...descTitles].sort().reverse());

    // Verify direction chip is active
    await expect(dirGroup.locator('.filter-chip').nth(1)).toHaveClass(/active/);
  });

  test('should clear all filters', async ({ page }) => {
    await createTaskAPI(page, { title: 'Filter Clear Task', priority: 1 });
    await createTaskAPI(page, { title: 'Other Task', priority: 4 });

    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.locator('.filter-toggle-btn').nth(1).click();
    await page.waitForTimeout(500);
    await page.click('.filter-chip.priority-1');
    await page.waitForTimeout(1000);

    // Only urgent visible
    await expect(page.locator('.task-title', { hasText: 'Other Task' })).not.toBeVisible();

    // Clear filters
    await page.click('.clear-filters-btn');
    await page.waitForTimeout(1000);

    // Both should be visible now
    await expect(page.locator('.task-title', { hasText: 'Filter Clear Task' })).toBeVisible();
    await expect(page.locator('.task-title', { hasText: 'Other Task' })).toBeVisible();
  });

  test('should show filter active badge when filters applied', async ({ page }) => {
    await createTaskAPI(page, { title: 'Badge Task', priority: 1 });

    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    // No badge initially
    await expect(page.locator('.filter-badge')).not.toBeVisible();

    await page.locator('.filter-toggle-btn').nth(1).click();
    await page.waitForTimeout(500);
    await page.click('.filter-chip.priority-1');
    await page.waitForTimeout(500);

    // Badge should appear
    await expect(page.locator('.filter-badge')).toBeVisible();
  });
});
