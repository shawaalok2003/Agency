import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const sqlPath = path.join(__dirname, '../../prisma/migrations/20261223_p3_agency_ai/migration.sql');
    const raw = fs.readFileSync(sqlPath, 'utf8');
    const statements = raw
        .split(';')
        .map((s) => s.replace(/--.*$/gm, '').trim())
        .filter(Boolean);

    for (const stmt of statements) {
        await prisma.$executeRawUnsafe(stmt);
    }
    console.log(`Applied ${statements.length} P3 additive migration statements cleanly.`);
}

main()
    .catch((err) => {
        console.error('P3 migration failed:', err);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
