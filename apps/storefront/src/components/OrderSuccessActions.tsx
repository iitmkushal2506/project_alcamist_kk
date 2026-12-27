'use client';

import { useState } from 'react';
import { Check, Copy, Link2, MessageCircle } from 'lucide-react';
import { buildOrderShareWhatsAppUrl } from '@alcamist/shared/order-status';

export function OrderSuccessActions({
  orderNumber,
  trackingUrl,
}: {
  orderNumber: string;
  trackingUrl: string;
}) {
  const [copiedOrder, setCopiedOrder] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopy = async (value: string, target: 'order' | 'link') => {
    try {
      await navigator.clipboard.writeText(value);
      if (target === 'order') {
        setCopiedOrder(true);
        setTimeout(() => setCopiedOrder(false), 2000);
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      }
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      if (target === 'order') {
        setCopiedOrder(true);
        setTimeout(() => setCopiedOrder(false), 2000);
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      }
    }
  };

  const whatsappUrl = buildOrderShareWhatsAppUrl({
    orderNumber,
    trackingUrl,
  });

  return (
    <div className="mt-5 flex flex-wrap justify-center gap-2.5">
      <button
        type="button"
        onClick={() => void handleCopy(orderNumber, 'order')}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border-2 border-[#0B0B0F] bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-[0.06em] text-[#0B0B0F] hover:bg-[#F4F5F7]"
      >
        {copiedOrder ? <Check className="h-4 w-4 text-[#00875A]" /> : <Copy className="h-4 w-4" />}
        {copiedOrder ? 'Copied Number' : 'Copy Order Number'}
      </button>

      <button
        type="button"
        onClick={() => void handleCopy(trackingUrl, 'link')}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border-2 border-[#0B0B0F] bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-[0.06em] text-[#0B0B0F] hover:bg-[#F4F5F7]"
      >
        {copiedLink ? <Check className="h-4 w-4 text-[#00875A]" /> : <Link2 className="h-4 w-4" />}
        {copiedLink ? 'Copied Link' : 'Copy Tracking Link'}
      </button>

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#00875A] px-4 py-2 text-xs font-extrabold uppercase tracking-[0.06em] text-white hover:opacity-90"
      >
        <MessageCircle className="h-4 w-4" />
        Share on WhatsApp
      </a>
    </div>
  );
}
