const escapeHtml = (input: string): string =>
    String(input || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

interface OutboundEmail {
    to: string;
    subject: string;
    text: string;
    html: string;
    replyTo?: string;
}

async function deliverEmail(payload: OutboundEmail) {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const from = process.env.RESEND_FROM?.trim();
    const replyTo = payload.replyTo || process.env.RESEND_REPLY_TO?.trim();
    const fail = (error: string) => {
        console.warn('[Resend]', error);
        return { success: false, provider: 'resend', error } as const;
    };
    if (!apiKey || apiKey === 're_your_resend_api_key_here') return fail('RESEND_API_KEY is missing.');
    if (!from) return fail('RESEND_FROM is missing.');

    try {
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            signal: AbortSignal.timeout(15000),
            headers: {
                Authorization: 'Bearer ' + apiKey,
                'Content-Type': 'application/json',
                'User-Agent': 'ScopeSync/1.0',
            },
            body: JSON.stringify({
                from,
                to: [payload.to],
                subject: payload.subject,
                text: payload.text,
                html: payload.html,
                reply_to: replyTo || undefined,
            }),
        });
        if (!response.ok) return fail('Resend rejected the request (HTTP ' + response.status + ').');
        const data = await response.json() as { id?: string };
        if (!data || typeof data.id !== 'string' || !data.id.trim()) return fail('Missing Resend message ID.');
        console.info('[Resend] Accepted message', data.id);
        return { success: true, provider: 'resend', messageId: data.id } as const;
    } catch {
        return fail('Could not confirm acceptance by Resend.');
    }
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
      ${resetUrl && /^https?:\/\//i.test(resetUrl) ? `<div style="text-align: center;"><a href="${escapeHtml(resetUrl)}" class="button" rel="noopener noreferrer">Open Password Reset</a></div>` : ''}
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

    const subject = `[ScopeSync] ${String(payload.title || '').replace(/[\r\n]+/g, ' ').trim()}`;
    const text = `${payload.title}\n\n${payload.description}${safeActionUrl ? `\n\n${safeActionUrl}` : ''}`;
    const html = emailTemplateWrapper(contentHtml, payload.description);
    return deliverEmail({ to: payload.to, subject, text, html });
}
