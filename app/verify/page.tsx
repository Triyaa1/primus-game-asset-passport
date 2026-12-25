import { Suspense } from 'react';
import { VerifyPassportClient } from '@/components/verify-passport-client';

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 text-sm text-ink-muted">
          Loading verifier...
        </div>
      }
    >
      <VerifyPassportClient />
    </Suspense>
  );
}
