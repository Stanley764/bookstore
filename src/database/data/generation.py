#!/usr/bin/env python3
"""Generate synthetic seed data for the book lending database.

Writes a single SQL file into the schema's init directory:

    ../init/02-seed.sql

The whole init/ directory is copied into /docker-entrypoint-initdb.d/ (see
../docker/Dockerfile), so this file runs automatically -- after the schema in
01-schema.sql, thanks to its 02- prefix -- on the first start of an empty
database. No shell script or external loader is involved: the postgres
entrypoint executes the .sql file directly with psql.

The dataset is intentionally small but covers every table and respects the
schema's constraints (see ../init/01-schema.sql):

  * foreign keys between the tables,
  * the single open-loan-per-copy rule (``uq_loans_active_copy``),
  * the ``due_date > borrowed_at`` / ``returned_at >= borrowed_at`` checks,
  * enum values for statuses and roles,
  * a copy's ``status`` is kept consistent with its loans/reservations.

No administrator accounts are created -- every user has role ``user``.

Each row carries an explicit ``id``; the generated INSERTs use OVERRIDING SYSTEM
VALUE so those ids are preserved, and each identity sequence is advanced past
the inserted ids afterwards.

Run:  py generation.py   (or: python generation.py)
"""
from __future__ import annotations

import random
from datetime import datetime, timedelta, timezone
from pathlib import Path

# Deterministic output so re-running produces the same seed data.
SEED = 42
random.seed(SEED)

OUTPUT_FILE = Path(__file__).resolve().parent.parent / "init" / "02-seed.sql"

# Fixed "current time" reference so generated timestamps are reproducible.
NOW = datetime(2026, 6, 3, 12, 0, 0, tzinfo=timezone.utc)

# Synthetic bcrypt-shaped hash. NOT a real credential -- the plaintext password
# is unknown by design; replace it via the app if you need to actually log in.
PLACEHOLDER_PASSWORD_HASH = "$2b$12$abcdefghijklmnopqrstuuWn0Q8s3kQmJ7vR1bZ9xY2cN6pK4dLe."


def iso(dt: datetime) -> str:
    """Serialize a timezone-aware datetime as an ISO-8601 string."""
    return dt.isoformat()


# ---------------------------------------------------------------------------
# users
# ---------------------------------------------------------------------------
FIRST_NAMES = [
    "Anna", "Piotr", "Katarzyna", "Tomasz", "Magdalena", "Jakub",
    "Agnieszka", "Marcin", "Joanna", "Krzysztof", "Ewa", "Michal",
    "Natalia", "Pawel",
]
LAST_NAMES = [
    "Nowak", "Kowalski", "Wisniewski", "Wojcik", "Kowalczyk", "Kaminski",
    "Lewandowski", "Zielinski", "Szymanski", "Wozniak", "Dabrowski",
    "Kozlowski", "Mazur", "Krawczyk",
]


def build_users(count: int) -> list[dict]:
    """Build ``count`` regular users (no administrators)."""
    users: list[dict] = []
    used_emails: set[str] = set()
    for i in range(1, count + 1):
        first = FIRST_NAMES[(i - 1) % len(FIRST_NAMES)]
        last = LAST_NAMES[(i * 3) % len(LAST_NAMES)]
        email = f"{first}.{last}{i}".lower() + "@example.com"
        assert email not in used_emails
        used_emails.add(email)

        created = NOW - timedelta(days=random.randint(60, 730))
        users.append({
            "id": i,
            "email": email,
            "password_hash": PLACEHOLDER_PASSWORD_HASH,
            "full_name": f"{first} {last}",
            "role": "user",
            "is_active": random.random() > 0.1,  # ~10% deactivated
            "created_at": iso(created),
            "updated_at": iso(created),
        })
    return users


# ---------------------------------------------------------------------------
# books
# ---------------------------------------------------------------------------
# (title, author, category, publisher, publication_year)
BOOK_DEFS = [
    ("Lalka", "Boleslaw Prus", "Powiesc", "PIW", 1890),
    ("Pan Tadeusz", "Adam Mickiewicz", "Poezja", "Ossolineum", 1834),
    ("Quo Vadis", "Henryk Sienkiewicz", "Powiesc historyczna", "Gebethner i Wolff", 1896),
    ("Ferdydurke", "Witold Gombrowicz", "Powiesc", "Roj", 1937),
    ("Solaris", "Stanislaw Lem", "Science fiction", "MON", 1961),
    ("Wiedzmin: Ostatnie zyczenie", "Andrzej Sapkowski", "Fantasy", "superNOWA", 1993),
    ("Zbrodnia i kara", "Fiodor Dostojewski", "Powiesc", "Znak", 1866),
    ("Rok 1984", "George Orwell", "Dystopia", "Muza", 1949),
    ("Maly Ksiaze", "Antoine de Saint-Exupery", "Literatura dziecieca", "Muza", 1943),
    ("Hobbit", "J.R.R. Tolkien", "Fantasy", "Iskry", 1937),
    ("Duma i uprzedzenie", "Jane Austen", "Romans", "Proszynski", 1813),
    ("Mistrz i Malgorzata", "Michail Bulhakow", "Powiesc", "Czytelnik", 1967),
    ("Sto lat samotnosci", "Gabriel Garcia Marquez", "Realizm magiczny", "Muza", 1967),
    ("Cien wiatru", "Carlos Ruiz Zafon", "Powiesc", "Muza", 2001),
]


def _isbn13(book_id: int) -> str:
    """Deterministic, syntactically-plausible 13-digit ISBN string."""
    body = f"978{book_id:010d}"
    return body[:13]


def build_books() -> list[dict]:
    books: list[dict] = []
    for i, (title, author, category, publisher, year) in enumerate(BOOK_DEFS, start=1):
        created = NOW - timedelta(days=random.randint(100, 900))
        books.append({
            "id": i,
            "title": title,
            "author": author,
            "isbn": _isbn13(i),
            "publisher": publisher,
            "publication_year": year,
            "category": category,
            "description": f"{title} -- {author}. Klasyka gatunku: {category.lower()}.",
            "created_at": iso(created),
            "updated_at": iso(created),
        })
    return books


# ---------------------------------------------------------------------------
# book_copies
# ---------------------------------------------------------------------------
CONDITIONS = ["nowy", "bardzo dobry", "dobry", "widoczne slady uzytkowania"]


def build_copies(books: list[dict]) -> list[dict]:
    """1-3 physical copies per book. All start as 'available'; loans and
    reservations adjust statuses afterwards."""
    copies: list[dict] = []
    next_id = 1
    for book in books:
        for c in range(1, random.randint(1, 3) + 1):
            created = NOW - timedelta(days=random.randint(30, 600))
            copies.append({
                "id": next_id,
                "book_id": book["id"],
                "inventory_number": f"INV-{book['id']:03d}-{c:02d}",
                "status": "available",
                "condition": random.choice(CONDITIONS),
                "created_at": iso(created),
                "updated_at": iso(created),
            })
            next_id += 1
    return copies


# ---------------------------------------------------------------------------
# loans
# ---------------------------------------------------------------------------
def build_loans(users: list[dict], copies: list[dict]) -> list[dict]:
    """Past (returned) loans plus a handful of currently-open loans.

    Open loans mark their copy as 'borrowed'; at most one open loan per copy
    (the schema enforces this via a partial unique index)."""
    loans: list[dict] = []
    next_id = 1
    user_ids = [u["id"] for u in users if u["is_active"]]
    copy_by_id = {c["id"]: c for c in copies}

    # --- returned loans (history) ---
    for _ in range(10):
        copy = random.choice(copies)
        borrowed = NOW - timedelta(days=random.randint(60, 400))
        due = borrowed + timedelta(days=30)
        returned = borrowed + timedelta(days=random.randint(3, 40))
        loans.append({
            "id": next_id,
            "copy_id": copy["id"],
            "user_id": random.choice(user_ids),
            "borrowed_at": iso(borrowed),
            "due_date": iso(due),
            "returned_at": iso(returned),
            "status": "returned",
        })
        next_id += 1

    # --- currently open loans (distinct copies) ---
    open_copies = random.sample(copies, k=5)
    for copy in open_copies:
        borrowed = NOW - timedelta(days=random.randint(1, 35))
        due = borrowed + timedelta(days=30)
        overdue = due < NOW
        loans.append({
            "id": next_id,
            "copy_id": copy["id"],
            "user_id": random.choice(user_ids),
            "borrowed_at": iso(borrowed),
            "due_date": iso(due),
            "returned_at": None,
            "status": "overdue" if overdue else "active",
        })
        next_id += 1
        copy_by_id[copy["id"]]["status"] = "borrowed"

    return loans


# ---------------------------------------------------------------------------
# reservations
# ---------------------------------------------------------------------------
def build_reservations(users: list[dict], books: list[dict], copies: list[dict]) -> list[dict]:
    """A few pending reservations plus one that is 'ready' (a copy is held)."""
    reservations: list[dict] = []
    next_id = 1
    user_ids = [u["id"] for u in users if u["is_active"]]

    # Pending reservations -- waiting for any copy, no copy held yet.
    for _ in range(3):
        book = random.choice(books)
        reserved = NOW - timedelta(days=random.randint(1, 20))
        reservations.append({
            "id": next_id,
            "book_id": book["id"],
            "user_id": random.choice(user_ids),
            "copy_id": None,
            "reserved_at": iso(reserved),
            "expires_at": None,
            "status": "pending",
        })
        next_id += 1

    # One "ready" reservation: hold an available copy for pickup.
    available = [c for c in copies if c["status"] == "available"]
    if available:
        held = random.choice(available)
        reserved = NOW - timedelta(days=2)
        reservations.append({
            "id": next_id,
            "book_id": held["book_id"],
            "user_id": random.choice(user_ids),
            "copy_id": held["id"],
            "reserved_at": iso(reserved),
            "expires_at": iso(NOW + timedelta(days=3)),
            "status": "ready",
        })
        next_id += 1
        held["status"] = "reserved"

    return reservations


# ---------------------------------------------------------------------------
# SQL rendering
# ---------------------------------------------------------------------------
def sql_literal(value) -> str:
    """Render a Python value as a Postgres SQL literal.

    bool is checked before int because ``isinstance(True, int)`` is True.
    Timestamps arrive as ISO-8601 strings, which Postgres accepts directly as
    TIMESTAMPTZ literals.
    """
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, (int, float)):
        return str(value)
    # Strings: single-quote and escape embedded quotes by doubling them.
    return "'" + str(value).replace("'", "''") + "'"


def render_insert(table: str, rows: list[dict]) -> str:
    """Render a multi-row INSERT for ``table``.

    Columns are taken from the row dicts (their key order matches the schema).
    OVERRIDING SYSTEM VALUE lets us keep the explicit identity ids.
    """
    if not rows:
        return f"-- {table}: no rows\n"

    columns = list(rows[0].keys())
    col_list = ", ".join(columns)
    value_tuples = [
        "    (" + ", ".join(sql_literal(row[c]) for c in columns) + ")"
        for row in rows
    ]
    lines = [
        f"INSERT INTO {table} ({col_list}) OVERRIDING SYSTEM VALUE VALUES",
        ",\n".join(value_tuples) + ";",
    ]
    return "\n".join(lines) + "\n"


def render_setval(table: str) -> str:
    """Advance the table's identity sequence past the inserted ids."""
    return (
        f"SELECT setval(\n"
        f"    pg_get_serial_sequence('{table}', 'id'),\n"
        f"    (SELECT COALESCE(MAX(id), 1) FROM {table})\n"
        f");\n"
    )


def write_sql(tables: list[tuple[str, list[dict]]]) -> None:
    """Write all tables (in dependency order) to a single seed.sql file."""
    parts: list[str] = [
        "-- ============================================================================",
        "-- Synthetic seed data for the book lending database.",
        "--",
        "-- GENERATED FILE -- do not edit by hand. Regenerate with data/generation.py.",
        "--",
        "-- Runs automatically as /docker-entrypoint-initdb.d/02-seed.sql, after the",
        "-- schema (01-schema.sql), on the first start of an empty database.",
        "-- ============================================================================",
        "",
        "BEGIN;",
        "",
    ]

    for table, rows in tables:
        parts.append(f"-- {table} ({len(rows)} rows)")
        parts.append(render_insert(table, rows))

    parts.append("-- Advance identity sequences past the explicitly-inserted ids.")
    for table, _rows in tables:
        parts.append(render_setval(table))

    parts.append("COMMIT;")
    parts.append("")

    OUTPUT_FILE.write_text("\n".join(parts), encoding="utf-8")
    total = sum(len(rows) for _t, rows in tables)
    print(f"  wrote {total} rows across {len(tables)} tables -> {OUTPUT_FILE.name}")


def main() -> None:
    users = build_users(12)
    books = build_books()
    copies = build_copies(books)
    # loans/reservations mutate copy statuses in place, so build them before
    # emitting book_copies.
    loans = build_loans(users, copies)
    reservations = build_reservations(users, books, copies)

    print(f"Generating seed data into {OUTPUT_FILE} ...")
    # Dependency order: a table is inserted only after everything it references.
    write_sql([
        ("users", users),
        ("books", books),
        ("book_copies", copies),
        ("loans", loans),
        ("reservations", reservations),
    ])
    print("Done.")


if __name__ == "__main__":
    main()
