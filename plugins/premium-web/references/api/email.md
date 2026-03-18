# Transactional Email

Sending triggered emails reliably: welcome, password reset, receipts, alerts.

---

## Provider Comparison

| Provider | Free tier | DX | Deliverability | Best for |
|----------|-----------|-----|----------------|---------|
| **Resend** | 3k emails/month, 100/day | Excellent — React Email native | Good | New apps — modern API, great DX |
| **SendGrid** | 100 emails/day | Good | Excellent | Enterprise, complex templates |
| **Amazon SES** | 62k/month (if sending from EC2), else $0.10/1k | More setup | Excellent | Scale with cost control |
| **Postmark** | No free tier | Good | Best-in-class | When deliverability is critical |

**Recommendation**: Start with Resend. Migrate to SES at scale if cost matters.

---

## Resend + React Email Setup

### Install
```bash
npm install resend @react-email/components @react-email/render
```

### Client
```typescript
// lib/email.ts
import { Resend } from 'resend';

export const resend = new Resend(process.env.RESEND_API_KEY!);

export const FROM_ADDRESS = 'YourApp <hello@yourapp.com>';
export const REPLY_TO = 'support@yourapp.com';
```

### Email templates with React Email
```tsx
// emails/welcome.tsx
import {
  Html, Head, Body, Container, Heading, Text, Button, Hr, Link
} from '@react-email/components';

interface WelcomeEmailProps {
  userName: string;
  loginUrl: string;
}

export function WelcomeEmail({ userName, loginUrl }: WelcomeEmailProps) {
  return (
    <Html>
      <Head />
      <Body style={{ fontFamily: 'sans-serif', backgroundColor: '#f6f9fc' }}>
        <Container style={{ maxWidth: '600px', margin: '0 auto', padding: '20px' }}>
          <Heading>Welcome, {userName}!</Heading>
          <Text>Thanks for signing up. We're excited to have you.</Text>
          <Button href={loginUrl} style={{ backgroundColor: '#000', color: '#fff', padding: '12px 24px' }}>
            Get Started
          </Button>
          <Hr />
          <Text style={{ fontSize: '12px', color: '#666' }}>
            You received this email because you signed up for YourApp.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
```

### Send function
```typescript
// lib/email.ts (continued)
import { render } from '@react-email/render';
import { WelcomeEmail } from '@/emails/welcome';
import { PasswordResetEmail } from '@/emails/password-reset';

export async function sendWelcomeEmail(to: string, userName: string) {
  const html = render(<WelcomeEmail userName={userName} loginUrl={`https://yourapp.com/login`} />);

  return resend.emails.send({
    from: FROM_ADDRESS,
    to,
    subject: `Welcome to YourApp, ${userName}!`,
    html,
    replyTo: REPLY_TO,
  });
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  const html = render(<PasswordResetEmail resetUrl={resetUrl} />);

  return resend.emails.send({
    from: FROM_ADDRESS,
    to,
    subject: 'Reset your password',
    html,
    replyTo: REPLY_TO,
    tags: [{ name: 'type', value: 'password_reset' }],
  });
}
```

### Always send from a job (don't block API responses)
```typescript
// inngest/functions/send-email.ts
export const sendEmailJob = inngest.createFunction(
  { id: 'send-email', retries: 3 },
  { event: 'email/send' },
  async ({ event }) => {
    const { type, to, data } = event.data;

    switch (type) {
      case 'welcome':
        await sendWelcomeEmail(to, data.userName);
        break;
      case 'password_reset':
        await sendPasswordResetEmail(to, data.resetUrl);
        break;
      default:
        throw new Error(`Unknown email type: ${type}`);
    }
  }
);

// Trigger from anywhere
await inngest.send({ name: 'email/send', data: { type: 'welcome', to: user.email, data: { userName: user.name } } });
```

---

## Preview and Development

React Email includes a dev server for previewing emails in the browser.

```bash
# Add to package.json scripts
"email": "email dev --dir emails --port 3001"

# Run
npm run email
# Opens http://localhost:3001 with live preview of all email templates
```

---

## Transactional vs Marketing Separation

**Never send marketing emails from the same domain/IP as transactional emails.**

If your marketing emails get marked as spam, it will damage deliverability for password resets and receipts — critical transactional emails.

| Type | Domain | Provider |
|------|--------|---------|
| Transactional | `mail.yourapp.com` | Resend / Postmark |
| Marketing | `news.yourapp.com` | Mailchimp / Loops / Beehiiv |

---

## Deliverability Checklist

Work through these for every new sending domain:

### DNS Records

**SPF** (authorizes sending servers)
```
TXT @ "v=spf1 include:_spf.resend.com ~all"
```

**DKIM** (cryptographic signature)
```
CNAME resend._domainkey   → resend._domainkey.resend.com
```
Resend and other providers give you the exact records to add.

**DMARC** (policy for failed SPF/DKIM)
```
TXT _dmarc "v=DMARC1; p=quarantine; rua=mailto:dmarc@yourapp.com; pct=100"
```
Start with `p=none` (monitoring only), then move to `p=quarantine`, then `p=reject`.

### Sending Practices
- Use a custom domain — never send from provider subdomains (`@mail.resend.dev`)
- Warm up new domains: start with < 200 emails/day, double weekly
- Include an unsubscribe link even in transactional emails (required by Gmail/Yahoo rules as of 2024)
- Keep bounce rate < 2% and spam complaint rate < 0.1%
- Verify email addresses before sending (use an email validation API for signups)

### Testing Deliverability
- https://mail-tester.com — send a test email, get a score
- https://mxtoolbox.com/emailhealth — check DNS records
- Resend dashboard — view bounces, complaints, click rates

---

## Common Email Types and Templates

| Email | Trigger | Notes |
|-------|---------|-------|
| Welcome | User signs up | Send immediately, not in a job delay |
| Email verification | Signup | Include verification link with JWT token, expires in 24h |
| Password reset | Forgot password request | Link expires in 1h, one-time use |
| Payment receipt | Successful charge | Include itemized list, amount, last 4 digits |
| Payment failed | Failed charge | Include retry link, support contact |
| Trial ending | 3 days before trial expires | Include upgrade CTA |
| Subscription cancelled | Cancellation event | Confirm date access ends, offer to resubscribe |
| Security alert | New device login, password change | Always send synchronously |
