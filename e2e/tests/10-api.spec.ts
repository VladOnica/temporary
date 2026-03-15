import { test, expect } from '@playwright/test';

const API = 'http://localhost:8080/api';
let token: string;

test.describe('API Endpoints', () => {
  const ts = Date.now();
  const testEmail = `api-${ts}@test.com`;
  const testPassword = 'password123';

  test.beforeAll(async ({ request }) => {
    // Register user
    const res = await request.post(`${API}/auth/register`, {
      data: { name: 'API Tester', email: testEmail, password: testPassword },
    });
    const body = await res.json();
    token = body.token;
  });

  // Auth endpoints
  test('POST /api/auth/register - should register user', async ({ request }) => {
    const res = await request.post(`${API}/auth/register`, {
      data: { name: 'New User', email: `new-${ts}@test.com`, password: 'pass123456' },
    });
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.token).toBeTruthy();
    expect(body.email).toContain('@test.com');
    expect(body.name).toBe('New User');
  });

  test('POST /api/auth/login - should login user', async ({ request }) => {
    const res = await request.post(`${API}/auth/login`, {
      data: { email: testEmail, password: testPassword },
    });
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.token).toBeTruthy();
  });

  test('POST /api/auth/login - should reject invalid credentials', async ({ request }) => {
    const res = await request.post(`${API}/auth/login`, {
      data: { email: testEmail, password: 'wrong' },
    });
    expect(res.ok()).toBeFalsy();
  });

  // Task CRUD
  test('GET /api/tasks - should return empty array initially', async ({ request }) => {
    const res = await request.get(`${API}/tasks`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const tasks = await res.json();
    expect(Array.isArray(tasks)).toBeTruthy();
  });

  test('POST /api/tasks - should create task', async ({ request }) => {
    const res = await request.post(`${API}/tasks`, {
      data: {
        title: 'API Task',
        description: 'Test description',
        priority: 2,
        dueDate: null,
        moduleId: null,
        sectionId: null,
        recurrenceType: 'NONE',
        recurrenceInterval: 1,
        labels: [],
      },
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const task = await res.json();
    expect(task.id).toBeTruthy();
    expect(task.title).toBe('API Task');
    expect(task.priority).toBe(2);
  });

  test('PUT /api/tasks/:id - should update task', async ({ request }) => {
    // Create first
    const createRes = await request.post(`${API}/tasks`, {
      data: { title: 'Update Me', description: '', priority: 4, dueDate: null, moduleId: null, sectionId: null, recurrenceType: 'NONE', recurrenceInterval: 1, labels: [] },
      headers: { Authorization: `Bearer ${token}` },
    });
    const task = await createRes.json();

    // Update
    const updateRes = await request.put(`${API}/tasks/${task.id}`, {
      data: { ...task, title: 'Updated Title', priority: 1 },
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(updateRes.ok()).toBeTruthy();
    const updated = await updateRes.json();
    expect(updated.title).toBe('Updated Title');
    expect(updated.priority).toBe(1);
  });

  test('PATCH /api/tasks/:id/toggle - should toggle completion', async ({ request }) => {
    const createRes = await request.post(`${API}/tasks`, {
      data: { title: 'Toggle Me', description: '', priority: 4, dueDate: null, moduleId: null, sectionId: null, recurrenceType: 'NONE', recurrenceInterval: 1, labels: [] },
      headers: { Authorization: `Bearer ${token}` },
    });
    const task = await createRes.json();
    expect(task.completed).toBe(false);

    const toggleRes = await request.patch(`${API}/tasks/${task.id}/toggle`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(toggleRes.ok()).toBeTruthy();
    const toggled = await toggleRes.json();
    expect(toggled.completed).toBe(true);
  });

  test('DELETE /api/tasks/:id - should delete task', async ({ request }) => {
    const createRes = await request.post(`${API}/tasks`, {
      data: { title: 'Delete Me', description: '', priority: 4, dueDate: null, moduleId: null, sectionId: null, recurrenceType: 'NONE', recurrenceInterval: 1, labels: [] },
      headers: { Authorization: `Bearer ${token}` },
    });
    const task = await createRes.json();

    const deleteRes = await request.delete(`${API}/tasks/${task.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(deleteRes.ok()).toBeTruthy();

    // Verify deleted
    const getRes = await request.get(`${API}/tasks/${task.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(getRes.ok()).toBeFalsy();
  });

  test('GET /api/tasks/search - should search tasks', async ({ request }) => {
    await request.post(`${API}/tasks`, {
      data: { title: 'Searchable Banana', description: '', priority: 4, dueDate: null, moduleId: null, sectionId: null, recurrenceType: 'NONE', recurrenceInterval: 1, labels: [] },
      headers: { Authorization: `Bearer ${token}` },
    });

    const res = await request.get(`${API}/tasks/search?q=Banana`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const results = await res.json();
    expect(results.some((t: any) => t.title.includes('Banana'))).toBeTruthy();
  });

  test('GET /api/tasks/today - should return today tasks', async ({ request }) => {
    const today = new Date().toISOString().split('T')[0];
    await request.post(`${API}/tasks`, {
      data: { title: 'Today API Task', description: '', priority: 4, dueDate: `${today}T12:00:00`, moduleId: null, sectionId: null, recurrenceType: 'NONE', recurrenceInterval: 1, labels: [] },
      headers: { Authorization: `Bearer ${token}` },
    });

    const res = await request.get(`${API}/tasks/today`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const tasks = await res.json();
    expect(tasks.some((t: any) => t.title === 'Today API Task')).toBeTruthy();
  });

  // Module CRUD
  test('POST /api/modules - should create module', async ({ request }) => {
    const res = await request.post(`${API}/modules`, {
      data: { name: 'API Module', color: '#E74C3C', icon: '' },
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const mod = await res.json();
    expect(mod.name).toBe('API Module');
    expect(mod.color).toBe('#E74C3C');
  });

  test('GET /api/modules - should list modules', async ({ request }) => {
    const res = await request.get(`${API}/modules`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const mods = await res.json();
    expect(Array.isArray(mods)).toBeTruthy();
  });

  test('DELETE /api/modules/:id - should delete module', async ({ request }) => {
    const createRes = await request.post(`${API}/modules`, {
      data: { name: 'Delete Module', color: '#333', icon: '' },
      headers: { Authorization: `Bearer ${token}` },
    });
    const mod = await createRes.json();

    const deleteRes = await request.delete(`${API}/modules/${mod.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(deleteRes.ok()).toBeTruthy();
  });

  // Section CRUD
  test('POST /api/sections - should create section', async ({ request }) => {
    const res = await request.post(`${API}/sections`, {
      data: { name: 'API Section', moduleId: null },
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const sec = await res.json();
    expect(sec.name).toBe('API Section');
  });

  test('GET /api/sections - should list sections', async ({ request }) => {
    const res = await request.get(`${API}/sections`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const secs = await res.json();
    expect(Array.isArray(secs)).toBeTruthy();
  });

  // Inbox endpoints
  test('GET /api/inbox/tasks - should return inbox tasks', async ({ request }) => {
    const res = await request.get(`${API}/inbox/tasks`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
  });

  test('GET /api/inbox/sections - should return inbox sections', async ({ request }) => {
    const res = await request.get(`${API}/inbox/sections`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
  });

  // Activity log
  test('GET /api/activity - should return activity logs', async ({ request }) => {
    const res = await request.get(`${API}/activity`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const activities = await res.json();
    expect(Array.isArray(activities)).toBeTruthy();
  });

  // Data export/import
  test('GET /api/data/export/json - should export tasks as JSON', async ({ request }) => {
    const res = await request.get(`${API}/data/export/json`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(Array.isArray(data)).toBeTruthy();
  });

  test('GET /api/data/export/csv - should export tasks as CSV', async ({ request }) => {
    const res = await request.get(`${API}/data/export/csv`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const text = await res.text();
    expect(text).toBeTruthy();
  });

  test('POST /api/data/import/json - should import tasks', async ({ request }) => {
    const res = await request.post(`${API}/data/import/json`, {
      data: [{ title: 'Imported via API', description: 'test', priority: 3 }],
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
  });

  // Filtered tasks
  test('GET /api/tasks/filtered - should return filtered tasks', async ({ request }) => {
    const res = await request.get(`${API}/tasks/filtered?sortBy=priority&sortDir=asc`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const tasks = await res.json();
    expect(Array.isArray(tasks)).toBeTruthy();
  });

  test('GET /api/tasks/filtered - should filter by completed', async ({ request }) => {
    const res = await request.get(`${API}/tasks/filtered?completed=false`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const tasks = await res.json();
    for (const task of tasks) {
      expect(task.completed).toBe(false);
    }
  });

  // Calendar tasks
  test('GET /api/tasks/calendar - should return tasks by date range', async ({ request }) => {
    const today = new Date().toISOString().split('T')[0];
    const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
    const res = await request.get(`${API}/tasks/calendar?start=${today}&end=${nextWeek}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
  });

  // Security
  test('should reject unauthenticated requests', async ({ request }) => {
    const endpoints = [
      { method: 'GET', url: `${API}/tasks` },
      { method: 'GET', url: `${API}/modules` },
      { method: 'GET', url: `${API}/sections` },
      { method: 'GET', url: `${API}/activity` },
      { method: 'GET', url: `${API}/data/export/json` },
    ];

    for (const ep of endpoints) {
      const res = await request.get(ep.url);
      expect(res.status()).toBe(403);
    }
  });

  test('should allow unauthenticated access to auth endpoints', async ({ request }) => {
    const res = await request.post(`${API}/auth/login`, {
      data: { email: 'notexist@test.com', password: 'wrongpass' },
    });
    // Should get an error response but NOT 403 (auth endpoints are public)
    expect([400, 401, 404, 500]).toContain(res.status());
  });
});
