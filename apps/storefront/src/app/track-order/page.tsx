import type { Metadata } from 'next';
import { TrackOrderClient } from '@/components/TrackOrderClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Track Order',
  description: 'Track your Alumist order status and delivery updates using your order number and mobile number.',
  robots: { index: false, follow: false },
};

export default async function TrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order } = await searchParams;
  return <TrackOrderClient initialOrderNumber={(order ?? '').toUpperCase()} />;
}
