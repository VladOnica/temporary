import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, clearSections, clearModules, createTaskAPI, todayStr, yesterdayStr, tomorrowStr } from './helpers';

let token: string;
let email: string;
let name: string;

test.describe('Views - List & Board Toggle', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'views');
    token = user.token;
    email = user.email;
    name = user.name;
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await loginViaToken(page, token, name, email);
    await setLanguageEnglish(page);
    await clearTasks(page);
    await clearSections(page);
    await clearModules(page);
  });

  test('should toggle between list and board view', async ({ page }) => {
    await createTaskAPI(page, { title: 'View Toggle Task' });
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    // Default is list view
    await expect(page.locator('app-task-list')).toBeVisible();

    // Switch to board
    await page.click('.view-btn:nth-child(2)');
    await page.waitForTimeout(500);
    await expect(page.locator('app-task-board')).toBeVisible();

    // Switch back to list
    await page.click('.view-btn:nth-child(1)');
    await page.waitForTimeout(500);
    await expect(page.locator('app-task-list')).toBeVisible();
  });

  test('should show tasks in board view', async ({ page }) => {
    await createTaskAPI(page, { title: 'Board View Task' });
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.click('.view-btn:nth-child(2)');
    await page.waitForTimeout(500);
    await expect(page.locator('.task-title', { hasText: 'Board View Task' })).toBeVisible();
  });
});

test.describe('Today View', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'today');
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

  test('should show empty state when no tasks', async ({ page }) => {
    await page.goto('/today');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.empty-state')).toBeVisible();
  });

  test('should show today tasks', async ({ page }) => {
    await createTaskAPI(page, { title: 'Today Task', dueDate: todayStr() + 'T12:00:00' });
    await page.goto('/today');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.task-title', { hasText: 'Today Task' })).toBeVisible();
  });

  test('should show overdue tasks separately', async ({ page }) => {
    await createTaskAPI(page, { title: 'Overdue Task', dueDate: yesterdayStr() + 'T12:00:00' });
    await createTaskAPI(page, { title: 'Today Regular', dueDate: todayStr() + 'T12:00:00' });
    await page.goto('/today');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.overdue-section')).toBeVisible();
    await expect(page.locator('.task-title', { hasText: 'Overdue Task' })).toBeVisible();
  });

  test('should navigate to today from sidebar', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');
    await page.locator('a[href="/today"]').click();
    await page.waitForURL('**/today');
    await expect(page.locator('.page-title')).toBeVisible();
  });

  test('should add task from today view with today date', async ({ page }) => {
    await page.goto('/today');
    await page.waitForLoadState('networkidle');

    await page.click('.add-task-btn');
    await expect(page.locator('.modal-overlay')).toBeVisible();
    // Due date should be pre-filled with today
    await page.fill('.title-input', 'Today Added Task');
    await page.click('.btn-primary');
    await page.waitForTimeout(1000);

    await expect(page.locator('.task-title', { hasText: 'Today Added Task' })).toBeVisible();
  });
});

test.describe('Calendar View', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'calendar');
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

  test('should show calendar page with month view by default', async ({ page }) => {
    await page.goto('/calendar');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.calendar-page')).toBeVisible();
    await expect(page.locator('.month-grid')).toBeVisible();
  });

  test('should switch between month, week, and day views', async ({ page }) => {
    await page.goto('/calendar');
    await page.waitForLoadState('networkidle');

    // Switch to week
    await page.click('.view-btn:has-text("Week")');
    await page.waitForTimeout(500);
    await expect(page.locator('.week-grid')).toBeVisible();

    // Switch to day
    await page.click('.view-btn:has-text("Day")');
    await page.waitForTimeout(500);
    await expect(page.locator('.day-view')).toBeVisible();

    // Switch back to month
    await page.click('.view-btn:has-text("Month")');
    await page.waitForTimeout(500);
    await expect(page.locator('.month-grid')).toBeVisible();
  });

  test('should navigate to previous/next month', async ({ page }) => {
    await page.goto('/calendar');
    await page.waitForLoadState('networkidle');

    const headerTitle = page.locator('.header-title');
    const initialTitle = await headerTitle.textContent();

    // Navigate forward
    await page.click('.nav-btn:nth-child(3)');
    await page.waitForTimeout(500);
    const nextTitle = await headerTitle.textContent();
    expect(nextTitle).not.toBe(initialTitle);

    // Navigate back
    await page.click('.nav-btn:first-child');
    await page.waitForTimeout(500);
    const backTitle = await headerTitle.textContent();
    expect(backTitle).toBe(initialTitle);
  });

  test('should go to today on Today button click', async ({ page }) => {
    await page.goto('/calendar');
    await page.waitForLoadState('networkidle');

    // Navigate away
    await page.click('.nav-btn:nth-child(3)');
    await page.click('.nav-btn:nth-child(3)');
    await page.waitForTimeout(300);

    // Click Today button
    await page.click('.today-btn');
    await page.waitForTimeout(500);

    // Today's cell should be highlighted
    await expect(page.locator('.day-cell.today')).toBeVisible();
  });

  test('should display tasks on calendar dates', async ({ page }) => {
    await createTaskAPI(page, { title: 'Calendar Task', dueDate: todayStr() + 'T10:00:00' });
    await page.goto('/calendar');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.task-pill', { hasText: 'Calendar Task' })).toBeVisible();
  });

  test('should show task in week view', async ({ page }) => {
    await createTaskAPI(page, { title: 'Week View Task', dueDate: todayStr() + 'T14:00:00' });
    await page.goto('/calendar');
    await page.waitForLoadState('networkidle');

    await page.click('.view-btn:has-text("Week")');
    await page.waitForTimeout(500);

    await expect(page.locator('.week-task-title', { hasText: 'Week View Task' })).toBeVisible();
  });

  test('should show task in day view', async ({ page }) => {
    await createTaskAPI(page, { title: 'Day View Task', dueDate: todayStr() + 'T09:00:00' });
    await page.goto('/calendar');
    await page.waitForLoadState('networkidle');

    await page.click('.view-btn:has-text("Day")');
    await page.waitForTimeout(500);

    await expect(page.locator('.day-task-title', { hasText: 'Day View Task' })).toBeVisible();
  });

  test('should create task from calendar new task button', async ({ page }) => {
    await page.goto('/calendar');
    await page.waitForLoadState('networkidle');

    await page.click('.header-right .add-task-btn');
    await expect(page.locator('.modal-overlay')).toBeVisible();
    await page.fill('.title-input', 'New Calendar Task');
    await page.click('.btn-primary');
    await page.waitForTimeout(1000);

    await expect(page.locator('.modal-overlay')).not.toBeVisible();
  });
});
