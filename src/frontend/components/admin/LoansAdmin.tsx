"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { Loan, LoanStatus } from "@/lib/types";
import { Badge, Card, ErrorText, Spinner } from "@/components/ui";

const input = "rounded-md border border-zinc-300 px-2.5 py-1.5 text-sm outline-none focus:border-zinc-900";
const ghostBtn = "rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50";
const FILTERS: (LoanStatus | "all")[] = ["all", "active", "overdue", "returned"];

export default function LoansAdmin() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [filter, setFilter] = useState<LoanStatus | "all">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (status: LoanStatus | "all") => {
    setLoading(true);
    try {
      const q = status === "all" ? "" : `?status=${status}`;
      setLoans(await api<Loan[]>(`/loans${q}`));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(filter);
  }, [load, filter]);

  async function returnLoan(id: number) {
    setError("");
    try {
      await api(`/loans/${id}/return`, { method: "POST" });
      await load(filter);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Action failed.");
    }
  }

  const fmt = (d: string) => new Date(d).toLocaleDateString();

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="text-sm text-zinc-500">Filter:</span>
        <select className={input} value={filter} onChange={(e) => setFilter(e.target.value as LoanStatus | "all")}>
          {FILTERS.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </div>
      <ErrorText>{error}</ErrorText>

      {loading ? (
        <Spinner />
      ) : loans.length === 0 ? (
        <p className="text-sm text-zinc-500">No loans.</p>
      ) : (
        <Card className="divide-y divide-zinc-100">
          {loans.map((loan) => (
            <div key={loan.id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="font-medium">{loan.bookTitle}</p>
                <p className="text-xs text-zinc-500">
                  User #{loan.userId} · copy #{loan.copyId} · borrowed {fmt(loan.borrowedAt)} · due {fmt(loan.dueDate)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge status={loan.status} />
                {!loan.returnedAt && (
                  <button className={ghostBtn} onClick={() => returnLoan(loan.id)}>
                    Mark returned
                  </button>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
