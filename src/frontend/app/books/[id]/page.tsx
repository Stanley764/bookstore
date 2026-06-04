"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { useRequireAuth } from "@/lib/guard";
import type { BookDetail } from "@/lib/types";
import { Badge, Card, ErrorText, Spinner } from "@/components/ui";

export default function BookDetailPage() {
  const { allowed, loading: authLoading } = useRequireAuth();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [book, setBook] = useState<BookDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setBook(await api<BookDetail>(`/books/${id}`));
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (allowed) load();
  }, [allowed, load]);

  async function act(label: string, fn: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
      setMessage(label);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  if (authLoading || !allowed || loading) return <Spinner />;
  if (notFound || !book) return <p className="py-10 text-center text-zinc-500">Book not found.</p>;

  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm text-zinc-500 hover:underline">
        ← Back to catalog
      </Link>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">{book.title}</h1>
            <p className="text-zinc-600">{book.author}</p>
          </div>
          <Badge status={book.availableCopies > 0 ? "available" : "unavailable"} />
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-3">
          <Field label="Category" value={book.category} />
          <Field label="Publisher" value={book.publisher} />
          <Field label="Year" value={book.publicationYear?.toString() ?? null} />
          <Field label="ISBN" value={book.isbn} />
          <Field label="Copies" value={`${book.availableCopies}/${book.totalCopies} available`} />
        </dl>

        {book.description && <p className="mt-6 text-sm text-zinc-700">{book.description}</p>}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            disabled={busy || book.availableCopies === 0}
            onClick={() => act("Book borrowed.", () => api(`/loans`, { method: "POST", body: { bookId: book.id } }))}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
          >
            {book.availableCopies > 0 ? "Borrow" : "Unavailable"}
          </button>
          <button
            disabled={busy}
            onClick={() => act("Reservation placed.", () => api(`/reservations`, { method: "POST", body: { bookId: book.id } }))}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
          >
            Reserve
          </button>
          {message && <span className="text-sm text-green-600">{message}</span>}
          <ErrorText>{error}</ErrorText>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-3 font-semibold">Copies</h2>
        <ul className="divide-y divide-zinc-100 text-sm">
          {book.copies.map((c) => (
            <li key={c.id} className="flex items-center justify-between py-2">
              <span className="font-mono text-zinc-600">{c.inventoryNumber}</span>
              <span className="flex items-center gap-3">
                {c.condition && <span className="text-xs text-zinc-400">{c.condition}</span>}
                <Badge status={c.status} />
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-zinc-400">{label}</dt>
      <dd className="text-zinc-800">{value}</dd>
    </div>
  );
}
