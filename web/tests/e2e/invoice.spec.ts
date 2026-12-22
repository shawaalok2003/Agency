import { test, expect } from '@playwright/test';

test('billing can publish or save a private draft', async ({ page, isMobile }) => {
  const openMenu = async () => {
    if (isMobile) await page.getByRole('button', { name: 'Open navigation menu' }).click();
  };
  const project = { id: 'p', name: 'Website', clientEmail: 'client@example.test', status: 'ACTIVE', clientAccessParam: 'test-project' };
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
      '/api/workspace/settings': { currency: 'USD' },
      '/api/client/access/test-project': { ...project, invoices: [{ ...invoice, currency: 'INR', amount: 123456.78, status: 'SENT' }] },
      '/api/invoices': route.request().method() === 'POST' ? { project, emailStatus: 'accepted' } : [invoice],
      '/api/invoices/i/send': { emailStatus: 'accepted' },
    };
    await route.fulfill({ json: data[path] || [] });
  });
  page.on('dialog', dialog => dialog.accept());
  await page.goto('/');
  const dashboard = page.url();
  await openMenu();
  await page.getByText('Client portal', { exact: true }).first().click();
  await page.getByRole('button', { name: 'Open client portal for Website' }).click();
  await expect(page.locator('#invoice-i')).toContainText('\u20b91,23,456.78');
  if (!isMobile) await expect(page.getByText('Clients', { exact: true }).first()).toBeVisible();
  await expect(page).toHaveURL(dashboard);
  await page.getByRole('button', { name: 'All client portals' }).click();
  await expect(page.getByRole('button', { name: 'Open client portal for Website' })).toBeVisible();
  await openMenu();
  await page.getByText('Invoices', { exact: true }).first().click();
  const sent = page.waitForRequest('**/api/invoices/i/send');
  await page.getByRole('button', { name: 'Send to client' }).click();
  await sent;
  await page.getByRole('button', { name: 'Create Invoice', exact: true }).first().click();
  await page.locator('form select').first().selectOption('p');
  const currency = page.getByLabel('Invoice currency', { exact: true });
  await expect(currency).toHaveValue('USD');
  await currency.selectOption('INR');
  await expect(page.getByText('Invoice total (INR) *')).toBeVisible();
  const option = page.getByRole('checkbox', { name: /client@example.test/ });
  await expect(option).toBeChecked();
  await option.uncheck();
  await expect(page.getByRole('button', { name: 'Save draft' })).toBeVisible();
  await option.check();
  await page.getByPlaceholder('50000', { exact: true }).fill('1000');
  const created = page.waitForRequest(req => req.url().endsWith('/api/invoices') && req.method() === 'POST');
  await page.getByRole('button', { name: 'Create & email' }).click();
  expect((await created).postDataJSON()).toMatchObject({ projectId: 'p', amount: 1000, status: 'SENT', currency: 'INR' });
  await page.goto('/client/access/test-project');
  await expect(page.locator('#invoice-i')).toContainText('\u20b91,23,456.78');
  await expect(page.getByText('All client portals')).toHaveCount(0);
});
