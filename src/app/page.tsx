import { Suspense } from 'react';
import Explorer from '@/components/Explorer';

function ExplorerFallback() {
  return (
    <div className="grid gap-4 p-4 lg:h-[calc(100dvh-4rem)] lg:grid-cols-[380px_minmax(0,1fr)]">
      <div className="h-64 animate-pulse rounded-3xl bg-foam/80" />
      <div className="h-[48vh] animate-pulse rounded-3xl bg-foam/80 lg:h-auto" />
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<ExplorerFallback />}>
      <Explorer />
    </Suspense>
  );
}
