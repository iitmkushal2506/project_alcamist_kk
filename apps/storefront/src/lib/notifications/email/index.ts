import type { EmailProvider } from '@alcamist/shared';
import { ResendEmailProvider } from './resend';

/**
 * Provider-neutral factory selecting the active email adapter via EMAIL_PROVIDER.
 * Resend is implemented first; add additional providers here without changing callers.
 */
export function createEmailProvider(): EmailProvider {
  const provider = (process.env.EMAIL_PROVIDER ?? 'resend').trim().toLowerCase();
  switch (provider) {
    case 'resend':
    default:
      return new ResendEmailProvider(process.env.RESEND_API_KEY?.trim());
  }
}
