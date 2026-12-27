import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';

/**
 * Server-only utilities. Never import `@alcamist/shared/server` in client components.
 */

export const publicSupabaseEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
});

export const storefrontServerEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  NEXT_PUBLIC_SITE_URL: z.string().url().default('http://localhost:3000'),
  ADMIN_APP_URL: z.string().url().optional(),
  PAYMENT_GATEWAY: z.enum(['razorpay', 'cashfree']).default('razorpay'),
  RAZORPAY_KEY_ID: z.string().min(10).optional(),
  RAZORPAY_KEY_SECRET: z.string().min(10).optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().min(10).optional(),
  CASHFREE_ENV: z.enum(['sandbox', 'production']).default('sandbox'),
  CASHFREE_APP_ID: z.string().min(6).optional(),
  CASHFREE_SECRET_KEY: z.string().min(10).optional(),
  CASHFREE_API_VERSION: z.string().min(8).default('2025-01-01'),
  NEXT_PUBLIC_CONTACT_EMAIL: z.string().email().optional(),
  MERCHANT_ALERT_EMAIL: z.string().email().default('contactalumist@gmail.com'),
  EMAIL_PROVIDER: z.enum(['resend']).default('resend'),
  RESEND_API_KEY: z.string().min(6).optional(),
  EMAIL_FROM: z.string().min(3).optional(),
  INTERNAL_ALERT_SECRET: z.string().min(32).optional(),
  COURIER_WEBHOOK_TOKEN: z.string().min(16).optional(),
});

export const adminServerEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  NEXT_PUBLIC_ADMIN_URL: z.string().url().default('http://localhost:3001'),
  STOREFRONT_PUBLIC_URL: z.string().url().optional(),
  INTERNAL_ALERT_SECRET: z.string().min(32).optional(),
  SHIPPING_MODE: z.enum(['manual', 'shiprocket']).default('manual'),
  SHIPROCKET_MODE: z.enum(['mock', 'live']).default('mock'),
  SHIPROCKET_EMAIL: z.string().email().optional(),
  SHIPROCKET_PASSWORD: z.string().min(6).optional(),
  SHIPROCKET_PICKUP_LOCATION: z.string().min(1).optional(),
});

export function sha256Hex(payload: string): string {
  return createHash('sha256').update(payload, 'utf8').digest('hex');
}

export function hmacSha256Hex(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
}

export function hmacSha256Base64(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload, 'utf8').digest('base64');
}

export function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function generateOrderNumber(date = new Date()): string {
  const yyyy = String(date.getUTCFullYear());
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `ALC-${yyyy}${mm}${dd}-${suffix}`;
}
