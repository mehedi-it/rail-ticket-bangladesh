import { test, expect } from '@playwright/test';

const WEB_URL = 'http://localhost:5173';
const API_URL = 'http://localhost:8787';

test.describe('Part 1.4 — Search Bug & CORS Regression Tests', () => {
  test('(a) Search API returns 200 with trains for seeded Dhaka -> Chattogram route', async ({ request }) => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const res = await request.get(`${API_URL}/api/trains/search?from=dhaka-kamalapur&to=chattogram&date=${tomorrow}`);
    expect(res.status()).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThanOrEqual(40);
  });

  test('(b) 404 and 500 error responses include CORS headers and JSON { code, message_bn, message_en }', async ({ request }) => {
    const res404 = await request.get(`${API_URL}/api/nonexistent-route-check`, {
      headers: { Origin: 'http://127.0.0.1:5173' },
    });
    expect(res404.status()).toBe(404);
    expect(res404.headers()['access-control-allow-origin']).toBe('*');
    const json404 = await res404.json();
    expect(json404.code).toBe('NOT_FOUND');
    expect(json404.message_bn).toBeTruthy();
    expect(json404.message_en).toBeTruthy();

    const res500 = await request.get(`${API_URL}/api/test-error`, {
      headers: { Origin: 'http://127.0.0.1:5173' },
    });
    expect(res500.status()).toBe(500);
    expect(res500.headers()['access-control-allow-origin']).toBe('*');
    const json500 = await res500.json();
    expect(json500.code).toBe('INTERNAL_ERROR');
    expect(json500.message_bn).toBeTruthy();
    expect(json500.message_en).toBeTruthy();
  });

  test('(c) Offline / unreachable API shows friendly Bangla/English message + Retry button, never raw "Failed to fetch"', async ({ page }) => {
    await page.route('**/api/trains/search**', (route) => route.abort('connectionrefused'));
    await page.goto(`${WEB_URL}/search?from=dhaka-kamalapur&to=chattogram&date=${new Date(Date.now() + 86400000).toISOString().split('T')[0]}`);

    await expect(page.getByRole('heading', { name: /সার্ভারে সংযোগ করা যাচ্ছে না/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /পুনরায় চেষ্টা করুন/i })).toBeVisible();

    const bodyText = await page.innerText('body');
    expect(bodyText).not.toContain('Failed to fetch');
  });

  test('(d) Dev-only connection status indicator is visible in dev mode', async ({ page }) => {
    await page.goto(WEB_URL, { waitUntil: 'networkidle' });
    await expect(page.getByTestId('dev-connection-status')).toBeVisible();
    await expect(page.getByTestId('dev-connection-status')).toContainText('DEV: API OK');
  });
});
