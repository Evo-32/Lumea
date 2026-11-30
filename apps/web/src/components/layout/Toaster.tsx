'use client';

import { CheckCircle2 } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

export function Toaster() {
  const { toast } = useStore();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 lg:bottom-8">
      {toast && (
        <div className="flex items-center gap-2.5 rounded-full bg-ink px-5 py-3 text-sm text-bg shadow-lg">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-lilac-soft dark:text-primary" /> {toast}
        </div>
      )}
    </div>
  );
}
