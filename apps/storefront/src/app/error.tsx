'use client';

import Link from 'next/link';
import { useEffect } from 'react';

function isChunkLoadError(error: Error): boolean {
  const text = `${error.name} ${error.message}`.toLowerCase();
  return (
    text.includes('chunkloaderror') ||
    text.includes('loading chunk') ||
    text.includes('failed to fetch dynamically imported module') ||
    text.includes('importing a module script failed')
  );
}

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Automatically recover once if the browser tab held stale JS chunk hashes after a rebuild/deploy
    if (isChunkLoadError(error)) {
      try {
        const key = 'alumist_chunk_reload_once';
        if (!window.sessionStorage.getItem(key)) {
          window.sessionStorage.setItem(key, '1');
          window.location.reload();
        }
      } catch {
        // ignore storage errors
      }
    }
  }, [error]);

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <p className="inline-flex rounded-full bg-[#B6F000] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
        Loading Error
      </p>
      <h1 className="mt-4 font-display text-3xl font-extrabold text-[#0B0B0F] sm:text-4xl">
        Could not load this view
      </h1>
      <p className="mt-2 text-sm text-[#0B0B0F]/70">
        Please retry once. If you just updated the site, reloading refreshes the latest files.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="min-h-[44px] rounded-full bg-[#0B0B0F] px-6 text-xs font-extrabold uppercase tracking-[0.08em] text-white"
        >
          Try Again
        </button>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-[44px] rounded-full border-2 border-[#0B0B0F] px-6 text-xs font-extrabold uppercase tracking-[0.08em] text-[#0B0B0F]"
        >
          Reload Page
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-full px-4 text-xs font-extrabold uppercase tracking-[0.08em] text-[#0B0B0F] underline underline-offset-2"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
