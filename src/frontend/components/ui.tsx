// Small presentational helpers shared across pages.
import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-zinc-200 bg-white shadow-sm ${className}`}>
      {children}
    </div>
  );
}

const STATUS_STYLES: Record<string, string> = {
  available: "bg-green-100 text-green-800",
  borrowed: "bg-amber-100 text-amber-800",
  reserved: "bg-blue-100 text-blue-800",
  unavailable: "bg-zinc-200 text-zinc-700",
  active: "bg-amber-100 text-amber-800",
  returned: "bg-green-100 text-green-800",
  overdue: "bg-red-100 text-red-800",
  pending: "bg-zinc-100 text-zinc-700",
  ready: "bg-blue-100 text-blue-800",
  fulfilled: "bg-green-100 text-green-800",
  cancelled: "bg-zinc-200 text-zinc-600",
  expired: "bg-red-100 text-red-700",
};

export function Badge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
        STATUS_STYLES[status] ?? "bg-zinc-100 text-zinc-700"
      }`}
    >
      {status}
    </span>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <p className="text-sm text-red-600">{children}</p>;
}

export function Spinner({ label = "Loading…" }: { label?: string }) {
  return <p className="py-10 text-center text-zinc-500">{label}</p>;
}
