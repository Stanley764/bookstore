"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useRequireAuth } from "@/lib/guard";
import type { Book } from "@/lib/types";
import { Badge, Card, Spinner } from "@/components/ui";

export default function CatalogPage() {
  const { allowed, loading: authLoading } = useRequireAuth();
  const [books, setBooks] = useState<Book[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (term: string) => {
    setLoading(true);
    try {
      const query = term.trim() ? `?search=${encodeURIComponent(term.trim())}` : "";
      setBooks(await api<Book[]>(`/books${query}`));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (allowed) load("");
  }, [allowed, load]);

  if (authLoading || !allowed) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Catalog</h1>
          <p className="text-sm text-zinc-500">Browse the library and borrow a book.</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load(search);
          }}
          className="flex gap-2"
        >
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title or author…"
            className="w-64 rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
          />
          <button className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700">
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <Spinner />
      ) : books.length === 0 ? (
        <p className="py-10 text-center text-zinc-500">No books found.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book) => (
            <Link key={book.id} href={`/books/${book.id}`}>
              <Card className="flex h-full flex-col p-4 transition-shadow hover:shadow-md">
                <div className="flex-1">
                  <h2 className="font-semibold leading-snug">{book.title}</h2>
                  <p className="text-sm text-zinc-500">{book.author}</p>
                  {book.category && (
                    <p className="mt-1 text-xs text-zinc-400">{book.category}</p>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <Badge status={book.availableCopies > 0 ? "available" : "unavailable"} />
                  <span className="text-xs text-zinc-500">
                    {book.availableCopies}/{book.totalCopies} available
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
