import { Page, expect } from '@playwright/test';

const API_BASE = 'http://localhost:8080/api';

let authToken = '';

/** Register a unique test user via API and return token */
export async function registerUser(page: Page, suffix = ''): Promise<{ token: string; email: string; name: string }> {
  const ts = Date.now();
  const email = `e2e${suffix}${ts}@test.com`;
  const name = `E2E User ${ts}`;
  const password = 'testpass123';

  const res = await page.request.post(`${API_BASE}/auth/register`, {
    data: { name, email, password },
  });
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  authToken = body.token;
  return { token: body.token, email, name };
}

/** Login via the UI */
export async function loginViaUI(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.fill('#email', email);
  await page.fill('#password', password);
  await page.click('button.auth-submit');
  await page.waitForURL('**/inbox', { timeout: 10000 });
}

/** Set auth token in localStorage and navigate to a page (bypass login UI) */
export async function loginViaToken(page: Page, token: string, name: string, email: string) {
  await page.goto('/login');
  await page.evaluate(
    ({ token, name, email }) => {
      localStorage.setItem('dome_token', token);
      localStorage.setItem('dome_user', JSON.stringify({ name, email }));
      localStorage.setItem('dome_lang', 'en');
    },
    { token, name, email }
  );
  authToken = token;
}

/** Set language to English (must be called after loginViaToken, before page.goto) */
export async function setLanguageEnglish(page: Page) {
  await page.evaluate(() => {
    localStorage.setItem('dome_lang', 'en');
  });
}

/** Create a task via API and return it */
export async function createTaskAPI(page: Page, data: { title: string; description?: string; priority?: number; dueDate?: string; moduleId?: number | null; sectionId?: number | null }) {
  const res = await page.request.post(`${API_BASE}/tasks`, {
    data: {
      title: data.title,
      description: data.description || '',
      priority: data.priority || 4,
      dueDate: data.dueDate || null,
      moduleId: data.moduleId ?? null,
      sectionId: data.sectionId ?? null,
      recurrenceType: 'NONE',
      recurrenceInterval: 1,
      labels: [],
    },
    headers: { Authorization: `Bearer ${authToken}` },
  });
  expect(res.ok()).toBeTruthy();
  return res.json();
}

/** Create a module via API and return it */
export async function createModuleAPI(page: Page, name: string, color = '#6C5CE7') {
  const res = await page.request.post(`${API_BASE}/modules`, {
    data: { name, color, icon: '' },
    headers: { Authorization: `Bearer ${authToken}` },
  });
  expect(res.ok()).toBeTruthy();
  return res.json();
}

/** Create a section via API and return it */
export async function createSectionAPI(page: Page, name: string, moduleId: number | null = null) {
  const res = await page.request.post(`${API_BASE}/sections`, {
    data: { name, moduleId },
    headers: { Authorization: `Bearer ${authToken}` },
  });
  expect(res.ok()).toBeTruthy();
  return res.json();
}

/** Delete all tasks via API */
export async function clearTasks(page: Page) {
  const res = await page.request.get(`${API_BASE}/tasks`, {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  if (res.ok()) {
    const tasks = await res.json();
    for (const task of tasks) {
      await page.request.delete(`${API_BASE}/tasks/${task.id}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
    }
  }
}

/** Delete all modules via API */
export async function clearModules(page: Page) {
  const res = await page.request.get(`${API_BASE}/modules`, {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  if (res.ok()) {
    const modules = await res.json();
    for (const mod of modules) {
      await page.request.delete(`${API_BASE}/modules/${mod.id}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
    }
  }
}

/** Delete all sections via API */
export async function clearSections(page: Page) {
  const res = await page.request.get(`${API_BASE}/sections`, {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  if (res.ok()) {
    const sections = await res.json();
    for (const sec of sections) {
      await page.request.delete(`${API_BASE}/sections/${sec.id}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
    }
  }
}

/** Get today's date as YYYY-MM-DD */
export function todayStr(): string {
  const d = new Date();
  return d.toISOString().split('T')[0];
}

/** Get yesterday's date as YYYY-MM-DD */
export function yesterdayStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

/** Get tomorrow's date as YYYY-MM-DD */
export function tomorrowStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

/** Create a label via API */
export async function createLabelAPI(page: Page, name: string, color = '#E74C3C') {
  const res = await page.request.post(`${API_BASE}/labels`, {
    data: { name, color },
    headers: { Authorization: `Bearer ${authToken}` },
  });
  expect(res.ok()).toBeTruthy();
  return res.json();
}

/** Create a subtask via API */
export async function createSubtaskAPI(page: Page, taskId: number, title: string) {
  const res = await page.request.post(`${API_BASE}/tasks/${taskId}/subtasks`, {
    data: { title, completed: false },
    headers: { Authorization: `Bearer ${authToken}` },
  });
  expect(res.ok()).toBeTruthy();
  return res.json();
}

/** Create a template via API */
export async function createTemplateAPI(page: Page, data: { name: string; title: string; description?: string; priority?: number }) {
  const res = await page.request.post(`${API_BASE}/templates`, {
    data: { name: data.name, title: data.title, description: data.description || '', priority: data.priority || 4, recurrenceType: 'NONE', recurrenceInterval: 1 },
    headers: { Authorization: `Bearer ${authToken}` },
  });
  expect(res.ok()).toBeTruthy();
  return res.json();
}

/** Delete all labels via API */
export async function clearLabels(page: Page) {
  const res = await page.request.get(`${API_BASE}/labels`, {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  if (res.ok()) {
    const labels = await res.json();
    for (const label of labels) {
      await page.request.delete(`${API_BASE}/labels/${label.id}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
    }
  }
}

/** Get auth token for direct API calls */
export function getAuthToken(): string {
  return authToken;
}
