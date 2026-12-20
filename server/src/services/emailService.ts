import nodemailer from 'nodemailer';

const escapeHtml = (input: string): string =>
    String(input || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const getSmtpConfig = () => {
    const host = (process.env.SMTP_HOST || process.env.EMAIL_HOST || 'smtp.gmail.com').trim();
    const port = parseInt(process.env.SMTP_PORT || process.env.EMAIL_PORT || '587', 10);
    const user = (process.env.SMTP_USER || process.env.EMAIL_USER || '').trim();
    const pass = (process.env.SMTP_PASS || process.env.EMAIL_PASS || '').trim();
    const from = process.env.EMAIL_FROM?.trim() || (user ? `ScopeSync by Buildstead Studio <${user}>` : '');
    const isConfigured = Boolean(user && pass && pass !== 'your-16-character-app-password' && pass !== 'your_16_character_app_password');

    return { host, port, user, pass, from, isConfigured };
};

const getResendConfig = () => {
    const apiKey = process.env.RESEND_API_KEY?.trim() || '';
    const from = process.env.RESEND_FROM?.trim() || 'ScopeSync by Buildstead Studio <onboarding@resend.dev>';
    const replyTo = process.env.RESEND_REPLY_TO?.trim() || undefined;
    return { apiKey, from, replyTo, isConfigured: Boolean(apiKey) };
};

function createTransporter(portNumber: number) {
    const config = getSmtpConfig();
    return nodemailer.createTransport({
        host: config.host,
        port: portNumber,
        secure: portNumber === 465,
        requireTLS: portNumber === 587,
        auth: {
            user: config.user,
            pass: config.pass,
        },
        family: 4,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
    } as any);
}

interface OutboundEmail {
    to: string;
    subject: string;
    text: string;
    html: string;
    replyTo?: string;
}

async function sendViaResend(payload: OutboundEmail) {
    const resend = getResendConfig();
    if (!resend.isConfigured) {
        return null;
    }

    try {
        const body: Record<string, any> = {
            from: resend.from,
            to: [payload.to],
            subject: payload.subject,
            text: payload.text,
            html: payload.html,
        };
        const resolvedReplyTo = payload.replyTo || resend.replyTo;
        if (resolvedReplyTo) {
            body.reply_to = resolvedReplyTo;
        }

        const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${resend.apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(body),
        });
        const data: any = await res.json();
        if (res.ok) {
            console.log(`[Resend] Email delivered to ${payload.to}. MessageId: ${data.id}`);
            return { success: true, messageId: data.id, provider: 'resend' as const };
        }
        console.warn(`[Resend] Request failed:`, data?.name || data?.message || res.status);
        return { success: false, error: data?.message || 'Resend API request failed', provider: 'resend' as const };
    } catch (resendErr: any) {
        console.warn(`[Resend] Network error:`, resendErr.message);
        return { success: false, error: resendErr.message, provider: 'resend' as const };
    }
}

async function deliverEmail(payload: OutboundEmail) {
    // 1. Primary: Resend HTTPS API (Port 443)
    const resendResult = await sendViaResend(payload);
    if (resendResult?.success) {
        return resendResult;
    }

    // 2. Optional Fallback: SMTP via environment variables (no hardcoded credentials)
    const config = getSmtpConfig();
    if (config.isConfigured) {
        const mailOptions = {
            from: config.from,
            replyTo: payload.replyTo || config.user,
            to: payload.to,
            subject: payload.subject,
            text: payload.text,
            html: payload.html,
        };

        try {
            const info = await createTransporter(587).sendMail(mailOptions);
            console.log(`[SMTP 587] Email delivered to ${payload.to}. MessageId: ${info.messageId}`);
            return { success: true, messageId: info.messageId, provider: 'smtp' as const };
        } catch (err587: any) {
            try {
                const info = await createTransporter(465).sendMail(mailOptions);
                console.log(`[SMTP 465] Email delivered to ${payload.to}. MessageId: ${info.messageId}`);
                return { success: true, messageId: info.messageId, provider: 'smtp' as const };
            } catch (err465: any) {
                console.error(`[SMTP] Delivery failed on ports 587 and 465:`, err465.message);
                return { success: false, error: `Email delivery failed: ${err465.message}` };
            }
        }
    }

    // 3. Development simulation when no email provider is configured
    console.log(`[ScopeSync Email Simulation] To: ${payload.to} | Subject: ${payload.subject}`);
    return { success: true, simulated: true, provider: 'simulated' as const };
}

function emailTemplateWrapper(contentHtml: string, previewText: string = ''): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ScopeSync Notification</title>
  <style>
    body { margin: 0; padding: 0; background-color: #030712; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #f3f4f6; }
    .container { max-width: 580px; margin: 30px auto; background-color: #111827; border-radius: 12px; border: 1px solid rgba(255,255,255,0.08); overflow: hidden; }
    .header { padding: 28px 32px 20px; text-align: center; border-bottom: 1px solid rgba(255,255,255,0.06); }
    .content { padding: 32px; }
    .code-box { margin: 24px 0; background: rgba(99,102,241,0.08); border: 1px solid rgba(99,102,241,0.3); border-radius: 10px; padding: 20px; text-align: center; }
    .code { font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #818cf8; font-family: 'Courier New', monospace; }
    .button { display: inline-block; background-color: #6366f1; color: #ffffff !important; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-size: 14px; margin-top: 16px; }
    .footer { padding: 20px 32px 24px; text-align: center; font-size: 12px; color: #9ca3af; border-top: 1px solid rgba(255,255,255,0.06); }
    .badge { display: inline-block; padding: 4px 10px; font-size: 11px; font-weight: 700; text-transform: uppercase; border-radius: 6px; letter-spacing: 0.5px; background: rgba(99,102,241,0.15); color: #818cf8; border: 1px solid rgba(99,102,241,0.3); }
    .meta-box { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; padding: 12px 16px; margin: 18px 0; }
  </style>
</head>
<body>
  <div style="display:none;font-size:1px;color:#030712;max-height:0;opacity:0;overflow:hidden;">${escapeHtml(previewText)}</div>
  <div class="container">
    <div class="header">
      <div style="font-size: 20px; font-weight: 800; color: #ffffff; letter-spacing: -0.4px;">Scope<span style="color: #6366f1;">Sync</span></div>
      <div style="font-size: 11px; color: #9ca3af; margin-top: 4px; text-transform: uppercase; letter-spacing: 1px;">A Product of Buildstead Studio</div>
    </div>
    <div class="content">${contentHtml}</div>
    <div class="footer">
      <p style="margin: 0 0 6px;">ScopeSync &mdash; a product of <a href="https://buildsteadstudio.com" style="color: #818cf8; text-decoration: none;">Buildstead Studio</a>.</p>
      <p style="margin: 0;">If you did not expect this message, you can safely ignore it.</p>
    </div>
  </div>
</body>
</html>`;
}

export async function sendOtpEmail(to: string, otp: string, heading = 'Confirm your email address') {
    const safeOtp = escapeHtml(otp);
    const subject = `Your ScopeSync Verification Code: ${otp}`;
    const contentHtml = `
      <div style="text-align: center;">
        <span class="badge">Verification Code</span>
        <h2 style="font-size: 20px; font-weight: 700; color: #ffffff; margin: 14px 0 6px;">${escapeHtml(heading)}</h2>
        <p style="color: #9ca3af; font-size: 14px; margin: 0;">Enter this single-use code in ScopeSync. It expires in 10 minutes.</p>
      </div>
      <div class="code-box">
        <div class="code">${safeOtp}</div>
      </div>
      <p style="color: #9ca3af; font-size: 13px; line-height: 1.5; margin: 0;">Never share this code with anyone. If you did not request it, you can ignore this email.</p>
    `;
    const html = emailTemplateWrapper(contentHtml, `Your verification code is ${otp}. Valid for 10 minutes.`);
    const text = `Your ScopeSync verification code is: ${otp}\n\nThis code expires in 10 minutes.\nIf you did not request this, please ignore this email.`;
    return deliverEmail({ to, subject, text, html });
}

export async function sendPasswordResetEmail(to: string, otp: string, resetUrl?: string) {
    const safeOtp = escapeHtml(otp);
    const subject = `Reset your ScopeSync password`;
    const contentHtml = `
      <div style="text-align: center;">
        <span class="badge">Password Reset</span>
        <h2 style="font-size: 20px; font-weight: 700; color: #ffffff; margin: 14px 0 6px;">Reset your password</h2>
        <p style="color: #9ca3af; font-size: 14px; margin: 0;">Use the 6-digit recovery code below to choose a new password. It expires in 15 minutes.</p>
      </div>
      <div class="code-box">
        <div class="code">${safeOtp}</div>
      </div>
      ${resetUrl ? `<div style="text-align: center;"><a href="${escapeHtml(resetUrl)}" class="button">Open Password Reset</a></div>` : ''}
      <p style="color: #9ca3af; font-size: 13px; line-height: 1.5; margin: 18px 0 0;">If you did not request a password reset, you can safely ignore this email.</p>
    `;
    const html = emailTemplateWrapper(contentHtml, `Your password reset code is ${otp}.`);
    const text = `Your ScopeSync password reset code is: ${otp}\n${resetUrl ? `Reset link: ${resetUrl}\n` : ''}\nThis code expires in 15 minutes.`;
    return deliverEmail({ to, subject, text, html });
}

export interface ProcessUpdatePayload {
    to: string;
    category: 'TASK' | 'LEAD' | 'INVOICE' | 'APPROVAL' | 'PROJECT' | 'SCOPE';
    title: string;
    description: string;
    projectName?: string;
    metaDetails?: Array<{ label: string; value: string }>;
    actionUrl?: string;
    actionText?: string;
}

export async function sendProcessUpdateEmail(payload: ProcessUpdatePayload) {
    const detailsRowsHtml = payload.metaDetails?.length
        ? `<div class="meta-box">${payload.metaDetails
            .map(
                (item) => `<div style="padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.04); display: flex; justify-content: space-between; font-size: 13px;">
                    <span style="color: #9ca3af;">${escapeHtml(item.label)}</span>
                    <span style="color: #f3f4f6; font-weight: 600;">${escapeHtml(item.value)}</span>
                </div>`
            )
            .join('')}</div>`
        : '';

    const safeActionUrl = payload.actionUrl && /^https?:\/\//i.test(payload.actionUrl) ? payload.actionUrl : '';
    const actionButtonHtml = safeActionUrl
        ? `<div style="text-align: center; margin-top: 22px;"><a href="${escapeHtml(safeActionUrl)}" class="button" target="_blank" rel="noopener noreferrer">${escapeHtml(payload.actionText || 'View in ScopeSync')} &rarr;</a></div>`
        : '';

    const contentHtml = `
      <div>
        <span class="badge">${escapeHtml(payload.category)} UPDATE</span>
        ${payload.projectName ? `<span style="font-size: 12px; color: #818cf8; margin-left: 8px; font-weight: 600;">${escapeHtml(payload.projectName)}</span>` : ''}
        <h2 style="font-size: 19px; font-weight: 700; color: #ffffff; margin: 14px 0 8px;">${escapeHtml(payload.title)}</h2>
        <p style="color: #d1d5db; font-size: 14px; line-height: 1.6; margin: 0;">${escapeHtml(payload.description)}</p>
      </div>
      ${detailsRowsHtml}
      ${actionButtonHtml}
    `;

    const subject = `[ScopeSync] ${payload.title}`;
    const text = `${payload.title}\n\n${payload.description}${safeActionUrl ? `\n\n${safeActionUrl}` : ''}`;
    const html = emailTemplateWrapper(contentHtml, payload.description);
    return deliverEmail({ to: payload.to, subject, text, html });
}
