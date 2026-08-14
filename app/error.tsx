"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-5">
      <div className="max-w-md rounded-[2rem] border border-line bg-surface p-10 text-center shadow-[var(--shadow-card)]">
        <p className="eyebrow">Algo salió mal</p>
        <h1 className="mt-3 font-serif text-3xl text-ink">No pudimos cargar esta página.</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Intenta nuevamente. Si el problema continúa, comparte la referencia con soporte.
        </p>
        {error.digest && <p className="mt-3 text-xs text-muted">Referencia: {error.digest}</p>}
        <Button className="mt-6" onClick={reset}>Intentar de nuevo</Button>
      </div>
    </main>
  );
}
