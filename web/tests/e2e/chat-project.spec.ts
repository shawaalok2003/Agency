import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

test('team chat previews a private brief and creates only the reviewed project', async ({ page }) => {
  const owner = { id: 'owner', role: 'OWNER', name: 'Owner', email: 'owner@example.test' };
  const existing = { id: 'm', content: 'New website\nClient email: person@example.test\n- Test checkout',
    senderEmail: owner.email, createdAt: new Date().toISOString() };
  const projects: object[] = [], messages: string[] = [];
  await page.addInitScript(user => {
    localStorage.setItem('token', 'test-only');
    localStorage.setItem('user', JSON.stringify(user));
  }, owner);
  await page.route('**/api/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === 'POST') {
      if (path === '/api/projects') {
        projects.push(request.postDataJSON());
        if (projects.length === 1) return route.fulfill({ status: 400, json: { error: 'Please check the brief' } });
        return route.fulfill({ json: { id: 'demo', name: request.postDataJSON().name } });
      }
      if (path === '/api/messages') messages.push(request.postDataJSON().content);
    }
    const data: Record<string, unknown> = { '/api/auth/me': owner, '/api/messages': [existing], '/api/messages/team-directory': { members: [] } };
    await route.fulfill({ json: data[path] || [] });
  });
  await page.goto('/?view=team_chat');
  const composer = page.getByLabel('Chat message or project command');
  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await expect(dialog.getByText('person@example.test', { exact: true })).toBeVisible();
  await expect(dialog.getByText('Test checkout', { exact: true })).toBeVisible();
  await dialog.getByText('Cancel').click();
  expect(projects).toHaveLength(0);
  await composer.fill('Hello team');
  await composer.press('Enter');
  await expect.poll(() => messages).toEqual(['Hello team']);
  await expect(composer).toHaveValue('');
  const brief = readFileSync(resolve(__dirname, '../../../ScopeSync-roadmap.txt'), 'utf8').trim();
  await composer.fill(brief);
  await composer.press('Enter');
  await expect(dialog.getByRole('listitem')).toHaveCount(30);
  await expect(dialog.getByText('ScopeSync product improvements', { exact: true })).toBeVisible();
  const submit = dialog.getByRole('button', { name: 'Create project', exact: true });
  await submit.click();
  await expect(dialog.getByText('Please check the brief')).toBeVisible();
  const source = dialog.getByLabel('Project brief');
  await source.fill('/project');
  await expect(submit).toBeDisabled();
  await source.fill(brief.replace('product improvements', 'roadmap'));
  await submit.click();
  await expect(page.getByRole('link', { name: 'Open project' })).toHaveAttribute('href', '/projects/demo');
  await expect(composer).toHaveValue('');
  expect(messages).toEqual(['Hello team']);
  expect(projects).toHaveLength(2);
  expect(projects[1]).toEqual({ name: 'ScopeSync roadmap', clientEmail: '', tasks: brief.split(/\r?\n/).slice(1).map(t => t.slice(2)) });
});

