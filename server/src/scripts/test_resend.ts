import 'dotenv/config';
import { sendProcessUpdateEmail } from '../services/emailService';

async function run() {
    const result = await sendProcessUpdateEmail({
        to: 'delivered@resend.dev',
        category: 'INVOICE',
        title: 'ScopeSync delivery test',
        description: 'Test message only. No invoice was created.',
    });
    if (!result.success) process.exitCode = 1;
}

run().catch(() => { process.exitCode = 1; });
