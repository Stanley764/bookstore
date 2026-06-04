"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { Book, Copy, CopyStatus } from "@/lib/types";
import { Badge, Card, ErrorText, Spinner } from "@/components/ui";

const input = "rounded-md border border-zinc-300 px-2.5 py-1.5 text-sm outline-none focus:border-zinc-900";
const primaryBtn = "rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50";
const ghostBtn = "rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50";
const COPY_STATUSES: CopyStatus[] = ["available", "borrowed", "reserved", "unavailable"];

const emptyForm = {
  title: "",
  author: "",
  isbn: "",
  publisher: "",
  publicationYear: "",
  category: "",
  description: "",
};
type Form = typeof emptyForm;

export default function BooksAdmin() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Form>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setBooks(await api<Book[]>("/books"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function bodyFromForm(f: Form) {
    return {
      title: f.title,
      author: f.author,
      isbn: f.isbn || null,
      publisher: f.publisher || null,
      publicationYear: f.publicationYear ? Number(f.publicationYear) : null,
      category: f.category || null,
      description: f.description || null,
    };
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      if (editingId) await api(`/books/${editingId}`, { method: "PUT", body: bodyFromForm(form) });
      else await api("/books", { method: "POST", body: bodyFromForm(form) });
      setForm(emptyForm);
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Save failed.");
    }
  }

  function startEdit(b: Book) {
    setEditingId(b.id);
    setForm({
      title: b.title,
      author: b.author,
      isbn: b.isbn ?? "",
      publisher: b.publisher ?? "",
      publicationYear: b.publicationYear?.toString() ?? "",
      category: b.category ?? "",
      description: b.description ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(id: number) {
    setError("");
    try {
      await api(`/books/${id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Delete failed.");
    }
  }

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <Card className="p-4">
        <h2 className="mb-3 font-semibold">{editingId ? "Edit book" : "Add a book"}</h2>
        <form onSubmit={save} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input className={input} placeholder="Title *" value={form.title} required
            onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input className={input} placeholder="Author *" value={form.author} required
            onChange={(e) => setForm({ ...form, author: e.target.value })} />
          <input className={input} placeholder="ISBN" value={form.isbn}
            onChange={(e) => setForm({ ...form, isbn: e.target.value })} />
          <input className={input} placeholder="Publisher" value={form.publisher}
            onChange={(e) => setForm({ ...form, publisher: e.target.value })} />
          <input className={input} placeholder="Year" type="number" value={form.publicationYear}
            onChange={(e) => setForm({ ...form, publicationYear: e.target.value })} />
          <input className={input} placeholder="Category" value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <textarea className={`${input} sm:col-span-2`} placeholder="Description" rows={2} value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" className={primaryBtn}>{editingId ? "Save changes" : "Add book"}</button>
            {editingId && (
              <button type="button" className={ghostBtn} onClick={() => { setEditingId(null); setForm(emptyForm); }}>
                Cancel
              </button>
            )}
          </div>
        </form>
        <ErrorText>{error}</ErrorText>
      </Card>

      <Card className="divide-y divide-zinc-100">
        {books.map((b) => (
          <div key={b.id} className="p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-medium">{b.title}</p>
                <p className="text-xs text-zinc-500">
                  {b.author} · {b.availableCopies}/{b.totalCopies} available
                </p>
              </div>
              <div className="flex gap-2">
                <button className={ghostBtn} onClick={() => setExpanded(expanded === b.id ? null : b.id)}>
                  {expanded === b.id ? "Hide copies" : "Copies"}
                </button>
                <button className={ghostBtn} onClick={() => startEdit(b)}>Edit</button>
                <button className={ghostBtn} onClick={() => remove(b.id)}>Delete</button>
              </div>
            </div>
            {expanded === b.id && <CopiesManager bookId={b.id} onChange={load} />}
          </div>
        ))}
      </Card>
    </div>
  );

  function CopiesManager({ bookId, onChange }: { bookId: number; onChange: () => void }) {
    const [copies, setCopies] = useState<Copy[]>([]);
    const [inv, setInv] = useState("");
    const [condition, setCondition] = useState("");
    const [err, setErr] = useState("");

    const reload = useCallback(async () => {
      setCopies(await api<Copy[]>(`/books/${bookId}/copies`));
    }, [bookId]);

    useEffect(() => {
      reload();
    }, [reload]);

    async function run(fn: () => Promise<unknown>) {
      setErr("");
      try {
        await fn();
        await reload();
        onChange();
      } catch (e) {
        setErr(e instanceof ApiError ? e.message : "Action failed.");
      }
    }

    return (
      <div className="mt-4 rounded-lg bg-zinc-50 p-3">
        <ul className="divide-y divide-zinc-200 text-sm">
          {copies.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-2 py-2">
              <span className="font-mono text-zinc-600">{c.inventoryNumber}</span>
              <span className="flex items-center gap-2">
                <Badge status={c.status} />
                <select
                  className={input}
                  value={c.status}
                  onChange={(e) => run(() => api(`/copies/${c.id}`, { method: "PUT", body: { status: e.target.value } }))}
                >
                  {COPY_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <button className={ghostBtn} onClick={() => run(() => api(`/copies/${c.id}`, { method: "DELETE" }))}>
                  ✕
                </button>
              </span>
            </li>
          ))}
          {copies.length === 0 && <li className="py-2 text-zinc-400">No copies yet.</li>}
        </ul>
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => api(`/books/${bookId}/copies`, { method: "POST", body: { inventoryNumber: inv, condition: condition || null } }));
            setInv("");
            setCondition("");
          }}
        >
          <input className={input} placeholder="Inventory no. *" value={inv} required
            onChange={(e) => setInv(e.target.value)} />
          <input className={input} placeholder="Condition" value={condition}
            onChange={(e) => setCondition(e.target.value)} />
          <button className={primaryBtn}>Add copy</button>
        </form>
        <ErrorText>{err}</ErrorText>
      </div>
    );
  }
}
