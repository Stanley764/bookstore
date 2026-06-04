"use client";

import { useState } from "react";
import { useRequireAuth } from "@/lib/guard";
import { Spinner } from "@/components/ui";
import BooksAdmin from "@/components/admin/BooksAdmin";
import UsersAdmin from "@/components/admin/UsersAdmin";
import LoansAdmin from "@/components/admin/LoansAdmin";
import ReservationsAdmin from "@/components/admin/ReservationsAdmin";

const TABS = ["Books & items", "Users", "Loans", "Reservations"] as const;
type Tab = (typeof TABS)[number];

export default function AdminPage() {
  const { allowed, loading } = useRequireAuth({ admin: true });
  const [tab, setTab] = useState<Tab>("Books & items");

  if (loading || !allowed) return <Spinner />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Administration</h1>

      <div className="flex flex-wrap gap-1 border-b border-zinc-200">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${
              tab === t
                ? "border-zinc-900 text-zinc-900"
                : "border-transparent text-zinc-500 hover:text-zinc-800"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Books & items" && <BooksAdmin />}
      {tab === "Users" && <UsersAdmin />}
      {tab === "Loans" && <LoansAdmin />}
      {tab === "Reservations" && <ReservationsAdmin />}
    </div>
  );
}
