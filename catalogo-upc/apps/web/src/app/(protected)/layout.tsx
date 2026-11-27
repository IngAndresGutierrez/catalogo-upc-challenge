import { AppShell } from "@/components/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { SessionGate } from "@/features/auth/components/session-gate";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionGate fallback={<ShellSkeleton />}>
      <AppShell>{children}</AppShell>
    </SessionGate>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex flex-col" aria-busy="true" aria-label="Cargando sesión">
      <Skeleton className="h-16 w-full rounded-none" />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    </div>
  );
}
