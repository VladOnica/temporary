import { test, expect } from '@playwright/test';
import { registerUser, loginViaToken, setLanguageEnglish, clearTasks, clearSections, clearModules, createTaskAPI, createModuleAPI, createSectionAPI } from './helpers';

let token: string;
let email: string;
let name: string;

test.describe('Sections & Modules', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const user = await registerUser(page, 'secmod');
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

  test('should create a section in inbox', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await page.click('.add-section-btn');
    await expect(page.locator('.modal-overlay')).toBeVisible();

    await page.fill('.form-input', 'Test Section');
    await page.click('.btn-primary');
    await page.waitForTimeout(1000);

    // Section should appear
    await expect(page.locator('.section-title', { hasText: 'Test Section' })).toBeVisible();
  });

  test('should create a module via sidebar', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    // Click add module button in sidebar
    await page.click('.add-btn');
    await expect(page.locator('.modal-overlay')).toBeVisible();

    await page.fill('input[name="name"]', 'Work Module');
    // Select a color
    await page.click('.color-option:nth-child(3)');
    await page.click('.btn-primary');
    await page.waitForTimeout(1000);

    // Module should appear in sidebar
    await expect(page.locator('.sub-list .nav-item', { hasText: 'Work Module' })).toBeVisible();
  });

  test('should navigate to module view', async ({ page }) => {
    const mod = await createModuleAPI(page, 'Nav Test Module');
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    // Click on the module in sidebar
    await page.click(`.sub-list .nav-item:has-text("Nav Test Module")`);
    await page.waitForURL(`**/module/${mod.id}`);
    await expect(page.locator('.page-title')).toContainText('Nav Test Module');
  });

  test('should create tasks inside a module', async ({ page }) => {
    const mod = await createModuleAPI(page, 'Task Module');
    await page.goto(`/module/${mod.id}`);
    await page.waitForLoadState('networkidle');

    await page.click('.add-task-btn');
    await page.fill('.title-input', 'Module Task');
    await page.click('.btn-primary');
    await page.waitForTimeout(1000);

    await expect(page.locator('.task-title', { hasText: 'Module Task' })).toBeVisible();
  });

  test('should create section inside a module', async ({ page }) => {
    const mod = await createModuleAPI(page, 'Section Module');
    await page.goto(`/module/${mod.id}`);
    await page.waitForLoadState('networkidle');

    await page.click('.add-section-btn');
    await page.fill('.form-input', 'Module Section');
    await page.click('.btn-primary');
    await page.waitForTimeout(1000);

    await expect(page.locator('.section-title', { hasText: 'Module Section' })).toBeVisible();
  });

  test('should display tasks grouped by section', async ({ page }) => {
    // Create section in inbox and task in that section
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    // Create section via UI
    await page.click('.add-section-btn');
    await page.fill('.form-input', 'Grouped Section');
    await page.click('.btn-primary');
    await page.waitForTimeout(1000);

    // Section header should be visible
    await expect(page.locator('.section-title', { hasText: 'Grouped Section' })).toBeVisible();

    // Create a task in that section via the section's add button
    const sectionGroup = page.locator('.section-group', { hasText: 'Grouped Section' });
    await sectionGroup.locator('.add-task-btn').click();
    await page.fill('.title-input', 'Sectioned Task');
    await page.click('.btn-primary');
    await page.waitForTimeout(1000);

    // Task should appear within the section
    await expect(page.locator('.task-title', { hasText: 'Sectioned Task' })).toBeVisible();
  });

  test('should toggle section collapse/expand', async ({ page }) => {
    const section = await createSectionAPI(page, 'Collapsible Section');
    await createTaskAPI(page, { title: 'Collapse Test Task', sectionId: section.id });

    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    const sectionHeader = page.locator('.section-header', { hasText: 'Collapsible Section' });
    await expect(page.locator('.task-title', { hasText: 'Collapse Test Task' })).toBeVisible();

    // Collapse
    await sectionHeader.click();
    await page.waitForTimeout(300);
    await expect(page.locator('.task-title', { hasText: 'Collapse Test Task' })).not.toBeVisible();

    // Expand
    await sectionHeader.click();
    await page.waitForTimeout(300);
    await expect(page.locator('.task-title', { hasText: 'Collapse Test Task' })).toBeVisible();
  });

  test('should show module color dot in sidebar', async ({ page }) => {
    await createModuleAPI(page, 'Colored Module', '#E74C3C');
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    const moduleDot = page.locator('.sub-list .module-dot');
    await expect(moduleDot).toBeVisible();
  });

  test('should expand/collapse modules list in sidebar', async ({ page }) => {
    await createModuleAPI(page, 'Expandable Module');
    await page.goto('/inbox');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.sub-list')).toBeVisible();

    // Click section header to collapse
    await page.click('.nav-section-header');
    await page.waitForTimeout(300);
    await expect(page.locator('.sub-list')).not.toBeVisible();

    // Click again to expand
    await page.click('.nav-section-header');
    await page.waitForTimeout(300);
    await expect(page.locator('.sub-list')).toBeVisible();
  });
});
