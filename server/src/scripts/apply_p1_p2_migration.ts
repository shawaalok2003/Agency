import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function run() {
    const sqlPath = path.join(__dirname, '..', '..', 'prisma', 'migrations', '20261222_p1_p2_growth', 'migration.sql');
    const raw = fs.readFileSync(sqlPath, 'utf8');
    const statements = raw
        .replace(/--.*$/gm, '')
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);

    for (const stmt of statements) {
        await prisma.$executeRawUnsafe(stmt);
    }
    console.log(`Applied ${statements.length} idempotent additive P1/P2 SQL statements & perf indexes successfully.`);
}

run()
    .catch((err) => {
        console.error('Migration error:', err);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
