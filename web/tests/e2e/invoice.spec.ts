import { test, expect } from '@playwright/test';

test('billing can publish or save a private draft', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Desktop sidebar workflow');
  const project = { id: 'p', name: 'Website', clientEmail: 'client@example.test', status: 'ACTIVE' };
  const owner = { id: 'u', email: 'owner@example.test', name: 'Owner', role: 'OWNER', plan: 'PRO' };
  const invoice = { id: 'i', project, projectId: 'p', amount: 1000, status: 'DRAFT', payments: [] };
  await page.addInitScript(user => {
    localStorage.setItem('token', 'test-only');
    localStorage.setItem('user', JSON.stringify(user));
  }, owner);
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    const data: Record<string, unknown> = {
      '/api/auth/me': owner,
      '/api/projects': [project],
      '/api/workspace/settings': { currency: 'INR' },
      '/api/invoices': route.request().method() === 'POST' ? { project, emailStatus: 'accepted' } : [invoice],
      '/api/invoices/i/send': { emailStatus: 'accepted' },
    };
    await route.fulfill({ json: data[path] || [] });
  });
  page.on('dialog', dialog => dialog.accept());
  await page.goto('/');
  await page.getByText('Invoices', { exact: true }).first().click();
  const sent = page.waitForRequest('**/api/invoices/i/send');
  await page.getByRole('button', { name: 'Send to client' }).click();
  await sent;
  await page.getByRole('button', { name: 'Create Invoice', exact: true }).first().click();
  await page.locator('form select').first().selectOption('p');
  const option = page.getByRole('checkbox', { name: /client@example.test/ });
  await expect(option).toBeChecked();
  await option.uncheck();
  await expect(page.getByRole('button', { name: 'Save draft' })).toBeVisible();
  await option.check();
  await page.getByPlaceholder('50000', { exact: true }).fill('1000');
  const created = page.waitForRequest(req => req.url().endsWith('/api/invoices') && req.method() === 'POST');
  await page.getByRole('button', { name: 'Create & email' }).click();
  expect((await created).postDataJSON()).toMatchObject({ projectId: 'p', amount: 1000, status: 'SENT' });
});
