import { Suspense } from 'react';
import { CreatePassportClient } from '@/components/create-passport-client';

export default function CreatePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 text-sm text-ink-muted">
          Loading attestation studio...
        </div>
      }
    >
      <CreatePassportClient />
    </Suspense>
  );
}
