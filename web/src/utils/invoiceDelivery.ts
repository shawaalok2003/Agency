export function invoiceDeliveryMessage(status: string, email: string) {
  if (status === 'accepted') return 'Invoice published. Email sent to ' + email + '.';
  if (status === 'accepted_without_link') {
    return 'Invoice published. Email sent to ' + email + ' without a portal link. Configure a public HTTPS WEB_URL to include the link.';
  }
  return 'Invoice published, but email delivery was not confirmed. Check your email settings and use Resend email in Invoices.';
}
