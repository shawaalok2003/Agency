import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { prisma } from '../src/index';
import { signToken } from '../src/utils/auth';
import { projectRoutes } from '../src/routes/projects';

async function run() {
    const server = Fastify();
    server.register(projectRoutes);
    const writes: unknown[] = [];
    // Process-local stub checks the nested write without touching a real workspace.
    (prisma.project as any).create = async ({ data }: { data: unknown }) => {
        writes.push(data);
        return { id: 'demo' };
    };
    const headers = { authorization: 'Bearer ' + signToken({ id: 'owner', role: 'OWNER', companyName: 'studio', email: 'user@example.test' }) };
    const post = (payload: object) => server.inject({ method: 'POST', url: '/projects', headers, payload });
    assert.equal((await server.inject({ method: 'POST', url: '/projects', payload: { name: 'test' } })).statusCode, 401);
    for (const tasks of [[' '], ['a'.repeat(201)], Array(101).fill('Task')]) {
        assert.equal((await post({ name: 'Test', tasks })).statusCode, 400);
    }
    assert.equal(writes.length, 0);
    assert.equal((await post({ name: ' Website ', clientEmail: 'user@example.test', tasks: [' Design ', 'Launch'], companyName: 'other', userId: 'other' })).statusCode, 200);
    assert.deepEqual(writes, [{
        name: 'Website', clientEmail: 'user@example.test', companyName: 'studio', userId: 'owner',
        tasks: { create: [{ title: 'Design' }, { title: 'Launch' }] },
    }]);
    assert.equal((await post({ name: 'Simple' })).statusCode, 200);
    assert.deepEqual(writes[1], { name: 'Simple', clientEmail: null, companyName: 'studio', userId: 'owner' });
    await server.close();
    console.log('Project creation and initial task checks passed.');
}
run().catch(error => { console.error(error); process.exitCode = 1; });

