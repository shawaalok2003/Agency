import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { prisma } from '../src/index';
import { signToken } from '../src/utils/auth';
import { invoiceRoutes } from '../src/routes/invoices';
import { deliverableRoutes } from '../src/routes/deliverables';

async function run() {
    const server = Fastify();
    server.register(invoiceRoutes);
    server.register(deliverableRoutes);
    const project = { id: 'p', companyName: 'studio', name: 'Website', clientEmail: 'client@example.test', clientAccessParam: 'test-project' };
    const settings = { invoicePrefix: 'INV', nextInvoiceSeq: 2, currency: 'USD' };
    let invoice: any;
    const messages: any[] = [];
    process.env.WEB_URL = 'https://portal.example.test';
    process.env.RESEND_API_KEY = 'test-only';
    process.env.RESEND_FROM = 'ScopeSync <billing@example.test>';
    process.env.RESEND_REPLY_TO = 'support@example.test';
    global.fetch = async (url, options) => {
        assert.equal(url, 'https://api.resend.com/emails');
        assert.equal(options?.method, 'POST');
        assert.equal(new Headers(options?.headers).get('Authorization'), 'Bearer test-only');
        messages.push(JSON.parse(String(options?.body)));
        return new Response(JSON.stringify({ id: 'test' }), { status: messages.length === 2 ? 500 : 200 });
    };

    // This test runs in its own process. Replace all database calls used by these handlers.
    const db = prisma as any;
    db.$transaction = (fn: any) => fn(db);
    db.workspaceSetting.upsert = db.workspaceSetting.findUnique = async () => settings;
    db.project.findFirst = async () => project;
    db.project.findUnique = async ({ select }: any) => {
        if (!select.invoices) return project;
        assert.equal(select.invoices.where.status.not, 'DRAFT');
        return { invoices: invoice.status === 'DRAFT' ? [] : [invoice] };
    };
    db.invoice.create = async ({ data }: any) => invoice = { ...data, id: 'inv1', project, payments: [] };
    db.invoice.findFirst = async ({ where }: any) => where.project.OR[0].companyName === project.companyName ? invoice : null;
    db.invoice.updateMany = async ({ data }: any) => {
        Object.assign(invoice, data);
        return { count: 1 };
    };
    const post = (url: string, payload: any, role = 'OWNER', companyName = 'studio') => server.inject({
        method: 'POST', url, payload,
        headers: { authorization: 'Bearer ' + signToken({ id: 'u', email: 'owner@example.test', role, companyName }) },
    });
    const portal = async () => (await server.inject('/client/access/test-project')).json().invoices;
    const input = { currency: 'INR', projectId: 'p', amount: 1000, dueDate: '2026-12-25' };
    const send = '/invoices/inv1/send';
    assert.equal((await post('/invoices', { ...input, currency: 'XYZ' })).statusCode, 400);
    assert.equal((await post('/invoices', input)).json().currency, 'INR');
    assert.deepEqual(await portal(), []);
    assert.equal((await post(send, {}, 'TEAM_MEMBER')).statusCode, 403);
    assert.equal((await post(send, {}, 'OWNER', 'other')).statusCode, 404);
    assert.equal(messages.length, 0);
    assert.equal((await post(send, {})).json().emailStatus, 'accepted');
    assert.equal((await portal())[0].status, 'SENT');
    assert.equal(messages[0].from, process.env.RESEND_FROM);
    assert.equal(messages[0].reply_to, process.env.RESEND_REPLY_TO);
    assert.deepEqual(messages[0].to, [project.clientEmail]);
    assert.match(messages[0].html, /https:\/\/portal.example.test\/client\/access\/test-project#invoice-inv1/);
    assert.match(messages[0].text, /25 Dec 2026/);
    assert.match(messages[0].text, /INR.*1,000/);
    assert.equal((await post('/invoices', { ...input, status: 'SENT' })).json().emailStatus, 'failed');
    assert.equal((await portal())[0].status, 'SENT');
    process.env.WEB_URL = 'http://localhost:3000';
    assert.equal((await post(send, {})).json().emailStatus, 'accepted_without_link');
    assert.ok(!messages[2].html.includes('localhost'));
    delete process.env.RESEND_API_KEY;
    assert.equal((await post(send, {})).json().emailStatus, 'failed');
    project.clientEmail = '';
    assert.equal((await post('/invoices', { ...input, status: 'SENT' })).statusCode, 400);
    assert.equal(messages.length, 3);
    await server.close();
    console.log('Invoice delivery and portal checks passed.');
}

run().catch(error => { console.error(error); process.exitCode = 1; });
