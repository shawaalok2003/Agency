import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate } from '../utils/auth';
import { sendProcessUpdateEmail } from '../services/emailService';
import { getWebUrl } from '../utils/config';

const createDeliverableSchema = z.object({
    projectId: z.string().uuid(),
    fileUrl: z.string().url(), // S3 URL
    notes: z.string().optional(),
});

const approvalSchema = z.object({
    action: z.enum(['APPROVE', 'REQUEST_CHANGES']),
    comments: z.string().optional(),
});

export async function deliverableRoutes(server: FastifyInstance) {
    // Freelancer / agency uploads deliverable
    server.post('/deliverables', { preHandler: [authenticate] }, async (request, reply) => {
        const result = createDeliverableSchema.safeParse(request.body);
        if (!result.success) return reply.code(400).send({ error: result.error });

        const { projectId, fileUrl, notes } = result.data;
        const user = (request as any).user;
        const userId = user.id;
        const companyName = user.companyName;

        // Verify ownership (either userId or companyName)
        const project = await prisma.project.findFirst({
            where: {
                id: projectId,
                OR: [
                    { companyName },
                    { userId }
                ]
            }
        });
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        // Get next version number
        const lastDeliverable = await prisma.deliverable.findFirst({
            where: { projectId },
            orderBy: { version: 'desc' },
        });
        const version = (lastDeliverable?.version || 0) + 1;

        const deliverable = await prisma.deliverable.create({
            data: {
                projectId,
                version,
                fileUrl,
                notes,
            },
            include: {
                approvals: true,
                project: true,
            }
        });

        return deliverable;
    });

    // POST /projects/:projectId/deliverables alias
    server.post('/projects/:projectId/deliverables', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId } = request.params as { projectId: string };
        const body = request.body as any;
        const fileUrl = body.fileUrl;
        const notes = body.notes;
        const user = (request as any).user;
        const userId = user.id;
        const companyName = user.companyName;

        if (!fileUrl) return reply.code(400).send({ error: 'fileUrl is required' });

        const project = await prisma.project.findFirst({
            where: {
                id: projectId,
                OR: [
                    { companyName },
                    { userId }
                ]
            }
        });
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        const lastDeliverable = await prisma.deliverable.findFirst({
            where: { projectId },
            orderBy: { version: 'desc' },
        });
        const version = (lastDeliverable?.version || 0) + 1;

        const deliverable = await prisma.deliverable.create({
            data: {
                projectId,
                version,
                fileUrl,
                notes,
            },
            include: {
                approvals: true,
                project: true,
            }
        });

        return deliverable;
    });

    // GET all deliverables with approvals for the agency
    server.get('/deliverables', { preHandler: [authenticate] }, async (request, reply) => {
        const user = (request as any).user;
        const companyName = user.companyName;

        const deliverables = await prisma.deliverable.findMany({
            where: {
                project: {
                    OR: [
                        { companyName },
                        { userId: user.id }
                    ]
                }
            },
            orderBy: { createdAt: 'desc' },
            include: {
                approvals: {
                    orderBy: { createdAt: 'desc' }
                },
                project: {
                    select: {
                        id: true,
                        name: true,
                        clientEmail: true,
                        clientAccessParam: true,
                        status: true
                    }
                }
            }
        });

        return deliverables;
    });

    // DELETE deliverable
    server.delete('/deliverables/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const { id } = request.params as { id: string };
        const user = (request as any).user;

        const deliverable = await prisma.deliverable.findUnique({
            where: { id },
            include: { project: true }
        });

        if (!deliverable) return reply.code(404).send({ error: 'Deliverable not found' });
        if (deliverable.project.companyName !== user.companyName && deliverable.project.userId !== user.id) {
            return reply.code(403).send({ error: 'Unauthorized' });
        }

        // Delete audit logs first
        await prisma.approvalAuditLog.deleteMany({
            where: { deliverableId: id }
        });

        await prisma.deliverable.delete({
            where: { id }
        });

        return { success: true };
    });

    // Client view (public access via token?) 
    // For simplicity, we assume client accesses via a special route using 'clientAccessParam' of the project?
    // Or just a project-level token logic. 
    // Let's implement a route that resolves project by clientAccessParam.

    server.get('/client/access/:token', async (request, reply) => {
        const { token } = request.params as { token: string };
        const project = await prisma.project.findUnique({
            where: { clientAccessParam: token },
            include: {
                scopes: true,
                invoices: true,
                deliverables: {
                    include: { approvals: true },
                    orderBy: { version: 'desc' }
                }
            }
        });

        if (!project) return reply.code(404).send({ error: 'Invalid access link' });
        return project;
    });

    // Client Approval Action
    server.post('/client/deliverables/:id/approve', async (request, reply) => {
        const { id } = request.params as { id: string };
        // In real app, we should validate the client token in header or body as well for security
        // Here simplified: check if deliverable exists

        // We expect the client access token in headers or query?
        // Let's assume passed in body for simplicity or header 'X-Client-Token'
        const clientToken = request.headers['x-client-token'] as string;
        if (!clientToken) return reply.code(401).send({ error: 'Missing client token' });

        const deliverable = await prisma.deliverable.findUnique({
            where: { id },
            include: { project: { include: { user: true } } }
        });
        if (!deliverable || deliverable.project.clientAccessParam !== clientToken) {
            return reply.code(403).send({ error: 'Unauthorized' });
        }

        const result = approvalSchema.safeParse(request.body);
        if (!result.success) return reply.code(400).send({ error: result.error });
        const { action, comments } = result.data;

        // Create Audit Log
        const approval = await prisma.approvalAuditLog.create({
            data: {
                deliverableId: id,
                action,
                comments,
                performedBy: 'CLIENT',
                ipAddress: request.ip,
                userAgent: request.headers['user-agent'] || 'Unknown'
            }
        });

        // If approved, trigger invoice logic
        if (action === 'APPROVE') {
            // Fetch the active scope amount
            const latestScope = await prisma.scope.findFirst({
                where: { projectId: deliverable.projectId },
                orderBy: { version: 'desc' }
            });

            await prisma.invoice.create({
                data: {
                    projectId: deliverable.projectId,
                    amount: latestScope ? latestScope.price : 0,
                    status: 'DRAFT',
                }
            });
        }

        // Notify agency owner of client's approval or revision request
        if (deliverable.project?.user?.email) {
            sendProcessUpdateEmail({
                to: deliverable.project.user.email,
                category: 'APPROVAL',
                title: action === 'APPROVE'
                    ? `✅ Client Approved Deliverable v${deliverable.version}`
                    : `🔄 Revision Requested: Deliverable v${deliverable.version}`,
                description: action === 'APPROVE'
                    ? `Client approved deliverable v${deliverable.version} for project "${deliverable.project.name}".`
                    : `Client requested changes on deliverable v${deliverable.version} for project "${deliverable.project.name}".`,
                projectName: deliverable.project.name,
                metaDetails: [
                    { label: 'Decision', value: action },
                    { label: 'Deliverable', value: `Version ${deliverable.version}` },
                    { label: 'Client Feedback', value: comments || 'None provided' },
                    { label: 'Date', value: new Date().toLocaleString() }
                ],
                actionText: 'View Deliverables in Project',
                actionUrl: `${getWebUrl()}/projects/${deliverable.projectId}`
            }).catch(err => console.error('[Approval Notification Error]', err));
        }

        return approval;
    });

    // Client - Pay Invoice (Mock Payment)
    server.post('/client/invoices/:id/pay', async (request, reply) => {
        const { id } = request.params as { id: string };
        const clientToken = request.headers['x-client-token'] as string;

        if (!clientToken) return reply.code(401).send({ error: 'Missing client token' });

        const invoice = await prisma.invoice.findUnique({
            where: { id },
            include: { project: true }
        });

        if (!invoice || invoice.project.clientAccessParam !== clientToken) {
            return reply.code(403).send({ error: 'Unauthorized' });
        }

        if (invoice.status === 'PAID') {
            return invoice;
        }

        // Simulating Payment Success
        const updatedInvoice = await prisma.invoice.update({
            where: { id },
            data: {
                status: 'PAID',
                paidAt: new Date(),
                // In a real app we'd save Stripe transaction ID here
            }
        });

        return updatedInvoice;
    });
}
