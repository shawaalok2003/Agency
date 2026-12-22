import { prisma } from '../index';

export const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export const getOrCreateWorkspaceSetting = async (companyName: string, fallbackName?: string | null) => {
    const existing = await prisma.workspaceSetting.findUnique({ where: { companyName } });
    if (existing) return existing;
    return prisma.workspaceSetting.create({
        data: {
            companyName,
            displayName: fallbackName || companyName,
            brandColor: '#2563EB',
            currency: 'USD',
            taxLabel: 'Tax',
            taxRate: 0,
            invoicePrefix: 'INV',
            nextInvoiceSeq: 1,
        },
    });
};

export const formatInvoiceNumber = (prefix: string, seq: number): string => {
    const year = new Date().getFullYear();
    const safePrefix = (prefix || 'INV').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 10) || 'INV';
    return `${safePrefix}-${year}-${String(seq).padStart(3, '0')}`;
};

export const allocateNextInvoiceNumber = async (tx: any, companyName: string) => {
    const setting = await tx.workspaceSetting.upsert({
        where: { companyName },
        create: {
            companyName,
            displayName: companyName,
            currency: 'USD',
            taxLabel: 'Tax',
            taxRate: 0,
            invoicePrefix: 'INV',
            nextInvoiceSeq: 2,
        },
        update: {
            nextInvoiceSeq: { increment: 1 },
        },
    });
    const issuedSeq = Math.max(1, (setting.nextInvoiceSeq || 2) - 1);
    return {
        invoiceNumber: formatInvoiceNumber(setting.invoicePrefix, issuedSeq),
        currency: setting.currency || 'USD',
        taxLabel: setting.taxLabel || 'Tax',
        taxRate: Number(setting.taxRate || 0),
    };
};
