'use client';

import { Printer } from 'lucide-react';

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-espresso px-5 text-xs font-semibold text-cream hover:bg-terracotta print:hidden"
    >
      <Printer className="h-4 w-4" />
      Print Slip
    </button>
  );
}
