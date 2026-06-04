"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { Role, User } from "@/lib/types";
import { Badge, Card, ErrorText, Spinner } from "@/components/ui";

const input = "rounded-md border border-zinc-300 px-2.5 py-1.5 text-sm outline-none focus:border-zinc-900";
const primaryBtn = "rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50";
const ghostBtn = "rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50";

export default function UsersAdmin() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ email: "", password: "", fullName: "", role: "user" as Role });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await api<User[]>("/users"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function run(fn: () => Promise<unknown>) {
    setError("");
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Action failed.");
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    await run(() => api("/users", { method: "POST", body: form }));
    setForm({ email: "", password: "", fullName: "", role: "user" });
  }

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <Card className="p-4">
        <h2 className="mb-3 font-semibold">Add a user</h2>
        <form onSubmit={create} className="flex flex-wrap gap-2">
          <input className={input} placeholder="Email *" type="email" value={form.email} required
            onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className={input} placeholder="Full name" value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          <input className={input} placeholder="Password *" type="password" value={form.password} required
            onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <select className={input} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
            <option value="user">user</option>
            <option value="admin">admin</option>
          </select>
          <button className={primaryBtn}>Add user</button>
        </form>
        <ErrorText>{error}</ErrorText>
      </Card>

      <Card className="divide-y divide-zinc-100">
        {users.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-medium">
                {u.fullName || "—"} {!u.isActive && <Badge status="cancelled" />}
              </p>
              <p className="text-xs text-zinc-500">{u.email}</p>
            </div>
            <div className="flex items-center gap-2">
              <select
                className={input}
                value={u.role}
                onChange={(e) => run(() => api(`/users/${u.id}`, { method: "PUT", body: { role: e.target.value } }))}
              >
                <option value="user">user</option>
                <option value="admin">admin</option>
              </select>
              <button
                className={ghostBtn}
                onClick={() => run(() => api(`/users/${u.id}`, { method: "PUT", body: { isActive: !u.isActive } }))}
              >
                {u.isActive ? "Deactivate" : "Activate"}
              </button>
              <button className={ghostBtn} onClick={() => run(() => api(`/users/${u.id}`, { method: "DELETE" }))}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}
