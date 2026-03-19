import { test, expect, Page } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, clearSections, clearModules, createTaskAPI, todayStr, yesterdayStr, tomorrowStr } from './helpers';

let token: string;
let email: string;
let name: string;

test.describe('Task Management', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'tasks');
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
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');
  });

  test('should display inbox page with correct title', async ({ page }) => {
    await expect(page.locator('.page-title')).toContainText('Inbox');
  });

  test('should create a new task via form', async ({ page }) => {
    // Click first add task button
    await page.locator('.add-task-btn').first().click();
    await expect(page.locator('.modal-overlay')).toBeVisible();

    // Fill in the form
    await page.fill('.title-input', 'E2E Test Task');
    await page.fill('.description-input', 'This is a test description');

    // Set priority to High (select the 2nd option: index 1)
    await page.locator('select[name="priority"]').selectOption({ index: 1 });

    // Submit
    await page.click('.btn-primary');
    await page.waitForTimeout(1000);

    // Should show in the task list
    await expect(page.locator('.task-title', { hasText: 'E2E Test Task' })).toBeVisible();
  });

  test('should toggle task completion', async ({ page }) => {
    await createTaskAPI(page, { title: 'Toggle Task' });
    await page.reload();
    await page.waitForLoadState('networkidle');

    const taskItem = page.locator('.task-item', { hasText: 'Toggle Task' });
    await expect(taskItem).toBeVisible();

    // Toggle complete
    await taskItem.locator('.checkbox').click();
    await page.waitForTimeout(500);

    // Should show as completed
    await expect(taskItem).toHaveClass(/completed/);

    // Toggle back
    await taskItem.locator('.checkbox').click();
    await page.waitForTimeout(500);
    await expect(taskItem).not.toHaveClass(/completed/);
  });

  test('should edit an existing task', async ({ page }) => {
    await createTaskAPI(page, { title: 'Task To Edit' });
    await page.reload();
    await page.waitForLoadState('networkidle');

    // Click edit button (2nd action-btn; 1st is email reminder)
    const taskItem = page.locator('.task-item', { hasText: 'Task To Edit' });
    await taskItem.locator('.action-btn').nth(1).click();

    // Edit modal should appear
    await expect(page.locator('.modal-overlay')).toBeVisible();
    await expect(page.locator('.title-input')).toHaveValue('Task To Edit');

    // Update title
    await page.fill('.title-input', 'Updated Task Title');
    await page.click('.btn-primary');
    await page.waitForTimeout(1000);

    // Should show updated title
    await expect(page.locator('.task-title', { hasText: 'Updated Task Title' })).toBeVisible();
  });

  test('should delete a task', async ({ page }) => {
    await createTaskAPI(page, { title: 'Task To Delete' });
    await page.reload();
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.task-title', { hasText: 'Task To Delete' })).toBeVisible();

    // Click delete button
    const taskItem = page.locator('.task-item', { hasText: 'Task To Delete' });
    await taskItem.locator('.delete-btn').click();
    await page.waitForTimeout(1000);

    // Task should be gone
    await expect(page.locator('.task-title', { hasText: 'Task To Delete' })).not.toBeVisible();
  });

  test('should create task with due date', async ({ page }) => {
    await page.click('.add-task-btn');
    await page.fill('.title-input', 'Task With Date');
    await page.fill('input[name="dueDate"]', todayStr());
    await page.click('.btn-primary');
    await page.waitForTimeout(1000);

    const taskItem = page.locator('.task-item', { hasText: 'Task With Date' });
    await expect(taskItem).toBeVisible();
    // Should show due date badge
    await expect(taskItem.locator('.due-date')).toBeVisible();
  });

  test('should create task with recurrence', async ({ page }) => {
    await page.click('.add-task-btn');
    await page.fill('.title-input', 'Recurring Task');
    await page.selectOption('select[name="recurrenceType"]', 'WEEKLY');
    await page.click('.btn-primary');
    await page.waitForTimeout(1000);

    const taskItem = page.locator('.task-item', { hasText: 'Recurring Task' });
    await expect(taskItem).toBeVisible();
    await expect(taskItem.locator('.recurrence-badge')).toBeVisible();
  });

  test('should create task with priority levels', async ({ page }) => {
    // Create task for each priority via API
    await createTaskAPI(page, { title: 'Urgent Task', priority: 1 });
    await createTaskAPI(page, { title: 'High Task', priority: 2 });
    await createTaskAPI(page, { title: 'Medium Task', priority: 3 });
    await page.reload();
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.task-title', { hasText: 'Urgent Task' })).toBeVisible();
    await expect(page.locator('.task-title', { hasText: 'High Task' })).toBeVisible();
    await expect(page.locator('.task-title', { hasText: 'Medium Task' })).toBeVisible();
  });

  test('should close task form on cancel', async ({ page }) => {
    await page.click('.add-task-btn');
    await expect(page.locator('.modal-overlay')).toBeVisible();
    await page.click('.btn-secondary');
    await expect(page.locator('.modal-overlay')).not.toBeVisible();
  });

  test('should close task form on overlay click', async ({ page }) => {
    await page.click('.add-task-btn');
    await expect(page.locator('.modal-overlay')).toBeVisible();
    await page.click('.modal-overlay', { position: { x: 10, y: 10 } });
    await expect(page.locator('.modal-overlay')).not.toBeVisible();
  });

  test('should not submit task form with empty title', async ({ page }) => {
    await page.click('.add-task-btn');
    // Submit button should be disabled
    await expect(page.locator('.btn-primary')).toBeDisabled();
  });
});
