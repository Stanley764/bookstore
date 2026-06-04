"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { Reservation, ReservationStatus } from "@/lib/types";
import { Badge, Card, ErrorText, Spinner } from "@/components/ui";

const input = "rounded-md border border-zinc-300 px-2.5 py-1.5 text-sm outline-none focus:border-zinc-900";
const FILTERS: (ReservationStatus | "all")[] = ["all", "pending", "ready", "fulfilled", "cancelled", "expired"];
const NEXT_STATUSES: ReservationStatus[] = ["pending", "ready", "fulfilled", "cancelled", "expired"];

export default function ReservationsAdmin() {
  const [items, setItems] = useState<Reservation[]>([]);
  const [filter, setFilter] = useState<ReservationStatus | "all">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (status: ReservationStatus | "all") => {
    setLoading(true);
    try {
      const q = status === "all" ? "" : `?status=${status}`;
      setItems(await api<Reservation[]>(`/reservations${q}`));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(filter);
  }, [load, filter]);

  async function setStatus(id: number, status: string) {
    setError("");
    try {
      await api(`/reservations/${id}/status`, { method: "PUT", body: { status } });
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
        <select className={input} value={filter} onChange={(e) => setFilter(e.target.value as ReservationStatus | "all")}>
          {FILTERS.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </div>
      <ErrorText>{error}</ErrorText>

      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <p className="text-sm text-zinc-500">No reservations.</p>
      ) : (
        <Card className="divide-y divide-zinc-100">
          {items.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="font-medium">Book #{r.bookId}</p>
                <p className="text-xs text-zinc-500">
                  User #{r.userId} · reserved {fmt(r.reservedAt)}
                  {r.copyId && ` · copy #${r.copyId}`}
                  {r.expiresAt && ` · expires ${fmt(r.expiresAt)}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge status={r.status} />
                <select className={input} value={r.status} onChange={(e) => setStatus(r.id, e.target.value)}>
                  {NEXT_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
