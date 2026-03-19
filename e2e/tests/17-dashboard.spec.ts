import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, createTaskAPI, todayStr } from './helpers';

const API = 'http://localhost:8080/api';
let token: string, email: string, name: string;

test.describe('Dashboard & Analytics', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'dash');
    token = user.token; email = user.email; name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
  });

  // API Tests
  test('GET /api/dashboard - should return dashboard stats', async ({ page }) => {
    await clearTasks(page);
    await createTaskAPI(page, { title: 'Dash Task 1', priority: 1 });
    await createTaskAPI(page, { title: 'Dash Task 2', priority: 2, dueDate: todayStr() + 'T10:00:00' });

    const res = await page.request.get(`${API}/dashboard`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const data = await res.json();

    expect(data.totalTasks).toBeGreaterThanOrEqual(2);
    expect(typeof data.completedTasks).toBe('number');
    expect(typeof data.activeTasks).toBe('number');
    expect(typeof data.completionRate).toBe('number');
    expect(typeof data.currentStreak).toBe('number');
    expect(typeof data.bestStreak).toBe('number');
    expect(data.tasksByPriority).toBeDefined();
    expect(Array.isArray(data.tasksByModule)).toBeTruthy();
    expect(Array.isArray(data.completionHistory)).toBeTruthy();
  });

  test('dashboard stats should update after task completion', async ({ page }) => {
    await clearTasks(page);
    const task = await createTaskAPI(page, { title: 'Complete Me' });

    // Check before
    let res = await page.request.get(`${API}/dashboard`, { headers: { Authorization: `Bearer ${token}` } });
    let data = await res.json();
    const completedBefore = data.completedTasks;

    // Complete task
    await page.request.patch(`${API}/tasks/${task.id}/toggle`, { headers: { Authorization: `Bearer ${token}` } });

    // Check after
    res = await page.request.get(`${API}/dashboard`, { headers: { Authorization: `Bearer ${token}` } });
    data = await res.json();
    expect(data.completedTasks).toBe(completedBefore + 1);
  });

  // UI Tests
  test('should navigate to dashboard page', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.dashboard-page')).toBeVisible();
  });

  test('should show stat cards', async ({ page }) => {
    await createTaskAPI(page, { title: 'Stat Card Task' });
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.stats-grid')).toBeVisible();
    await expect(page.locator('.stat-card').first()).toBeVisible();
  });

  test('should show completion rate ring', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.metric-card').first()).toBeVisible();
    await expect(page.locator('.progress-ring')).toBeVisible();
  });

  test('should show completion history chart', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.chart-card')).toBeVisible();
    await expect(page.locator('.bar-chart')).toBeVisible();
  });

  test('should have dashboard link in sidebar', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('a[href="/dashboard"]')).toBeVisible();
  });

  test('should navigate to dashboard from sidebar', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.click('a[href="/dashboard"]');
    await page.waitForURL('**/dashboard');
  });
});
