import type { Metadata } from 'next';
import { TrackOrderClient } from '@/components/TrackOrderClient';

export const metadata: Metadata = {
  title: 'Track Order',
  description: 'Track your Alcamist order status and courier checkpoints using your order number and mobile number.',
};

export default async function TrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order } = await searchParams;
  return <TrackOrderClient initialOrderNumber={(order ?? '').toUpperCase()} />;
}
