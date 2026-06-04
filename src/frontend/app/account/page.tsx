"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useRequireAuth } from "@/lib/guard";
import type { Loan, Reservation } from "@/lib/types";
import { Badge, Card, ErrorText, Spinner } from "@/components/ui";

export default function AccountPage() {
  const { allowed, loading: authLoading, user } = useRequireAuth();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [l, r] = await Promise.all([
        api<Loan[]>("/loans/me"),
        api<Reservation[]>("/reservations/me"),
      ]);
      setLoans(l);
      setReservations(r);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (allowed) load();
  }, [allowed, load]);

  async function action(id: number, fn: () => Promise<unknown>) {
    setBusy(id);
    setError("");
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Action failed.");
    } finally {
      setBusy(null);
    }
  }

  if (authLoading || !allowed || loading) return <Spinner />;

  const fmt = (d: string) => new Date(d).toLocaleDateString();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">My account</h1>
        <p className="text-sm text-zinc-500">{user?.email}</p>
      </div>
      <ErrorText>{error}</ErrorText>

      <section className="space-y-3">
        <h2 className="font-semibold">My loans</h2>
        {loans.length === 0 ? (
          <p className="text-sm text-zinc-500">You have no loans.</p>
        ) : (
          <Card className="divide-y divide-zinc-100">
            {loans.map((loan) => (
              <div key={loan.id} className="flex items-center justify-between gap-4 p-4">
                <div>
                  <p className="font-medium">{loan.bookTitle}</p>
                  <p className="text-xs text-zinc-500">
                    Borrowed {fmt(loan.borrowedAt)} · due {fmt(loan.dueDate)}
                    {loan.returnedAt && ` · returned ${fmt(loan.returnedAt)}`}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge status={loan.status} />
                  {!loan.returnedAt && (
                    <button
                      disabled={busy === loan.id}
                      onClick={() => action(loan.id, () => api(`/loans/${loan.id}/return`, { method: "POST" }))}
                      className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
                    >
                      Return
                    </button>
                  )}
                </div>
              </div>
            ))}
          </Card>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">My reservations</h2>
        {reservations.length === 0 ? (
          <p className="text-sm text-zinc-500">You have no reservations.</p>
        ) : (
          <Card className="divide-y divide-zinc-100">
            {reservations.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-4 p-4">
                <div>
                  <p className="font-medium">Book #{r.bookId}</p>
                  <p className="text-xs text-zinc-500">
                    Reserved {fmt(r.reservedAt)}
                    {r.expiresAt && ` · pick up by ${fmt(r.expiresAt)}`}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge status={r.status} />
                  {(r.status === "pending" || r.status === "ready") && (
                    <button
                      disabled={busy === r.id}
                      onClick={() => action(r.id, () => api(`/reservations/${r.id}`, { method: "DELETE" }))}
                      className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
