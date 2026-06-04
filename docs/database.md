# Database documentation — book lending system

PostgreSQL database for the *System zarządzania wypożyczalnią książek*
(book lending management system). The schema is created automatically when the
container first starts, from [01-schema.sql](../src/database/init/01-schema.sql).

## Running the database

The image is defined in [src/database/docker/Dockerfile](../src/database/docker/Dockerfile)
and based on `postgres:16-alpine`. Any `.sql` file copied into
`/docker-entrypoint-initdb.d/` is executed **once**, the first time the container
starts against an empty data directory.

```bash
# Build from src/database so the build context includes the init/ folder:
cd src/database
docker build -f docker/Dockerfile -t bookstore-db .

# Run:
docker run --name bookstore-db -p 5432:5432 \
  -e POSTGRES_PASSWORD=secret \
  bookstore-db
```

Default connection settings (override via environment variables):

| Variable            | Default     |
| ------------------- | ----------- |
| `POSTGRES_DB`       | `bookstore` |
| `POSTGRES_USER`     | `bookstore` |
| `POSTGRES_PASSWORD` | `bookstore` |

> Note: init scripts only run on a **fresh** data directory. If you change the
> schema, recreate the container (and its volume) for the changes to apply.

## Data model overview

```
users ──< loans >── book_copies >── books
  │                                   │
  └──< reservations >─────────────────┘
              │
              └── (optional) book_copies
```

- **users** — accounts that can log in; regular users and administrators.
- **books** — the catalog, one row per title/edition.
- **book_copies** — physical copies (*egzemplarze*) of a catalog book.
- **loans** — borrow/return records.
- **reservations** — holds placed by users on a book.

### Enumerated types

| Type                 | Values                                                  | Used by                |
| -------------------- | ------------------------------------------------------- | ---------------------- |
| `user_role`          | `user`, `admin`                                         | `users.role`           |
| `copy_status`        | `available`, `borrowed`, `reserved`, `unavailable`      | `book_copies.status`   |
| `loan_status`        | `active`, `returned`, `overdue`                         | `loans.status`         |
| `reservation_status` | `pending`, `ready`, `fulfilled`, `cancelled`, `expired` | `reservations.status`  |

---

## Tables

### `users`

Accounts that can authenticate. Covers the *user login (including administrators)*
and *system user management* requirements. The `role` column separates regular
users from administrators.

| Column          | Type           | Constraints                          | Description                                          |
| --------------- | -------------- | ------------------------------------ | ---------------------------------------------------- |
| `id`            | `BIGINT`       | PK, identity                         | Surrogate primary key.                               |
| `email`         | `VARCHAR(255)` | NOT NULL, UNIQUE                     | Login identifier; unique across all users.           |
| `password_hash` | `VARCHAR(255)` | NOT NULL                             | Hash of the password — never store plain text.       |
| `full_name`     | `VARCHAR(255)` | NOT NULL                             | Display name of the user.                            |
| `role`          | `user_role`    | NOT NULL, default `user`             | `user` or `admin`.                                   |
| `is_active`     | `BOOLEAN`      | NOT NULL, default `TRUE`             | Lets admins disable an account without deleting it.  |
| `created_at`    | `TIMESTAMPTZ`  | NOT NULL, default `now()`            | Row creation time.                                   |
| `updated_at`    | `TIMESTAMPTZ`  | NOT NULL, default `now()`            | Last update time (maintained by trigger).            |

Indexes: `idx_users_role` on `role`.

### `books`

The catalog — one row per distinct title/edition. Covers *viewing the book
catalog*, *viewing book details*, and *book database management*.

| Column             | Type           | Constraints                       | Description                                       |
| ------------------ | -------------- | --------------------------------- | ------------------------------------------------- |
| `id`               | `BIGINT`       | PK, identity                      | Surrogate primary key.                            |
| `title`            | `VARCHAR(500)` | NOT NULL                          | Book title.                                       |
| `author`           | `VARCHAR(500)` | NOT NULL                          | Author(s).                                        |
| `isbn`             | `VARCHAR(20)`  | UNIQUE (nullable)                 | ISBN; unique when present.                        |
| `publisher`        | `VARCHAR(255)` |                                   | Publisher name.                                   |
| `publication_year` | `SMALLINT`     | CHECK 1450–2100 (when present)    | Year of publication.                              |
| `category`         | `VARCHAR(120)` |                                   | Genre/category for filtering.                     |
| `description`      | `TEXT`         |                                   | Long description / synopsis.                      |
| `created_at`       | `TIMESTAMPTZ`  | NOT NULL, default `now()`         | Row creation time.                                |
| `updated_at`       | `TIMESTAMPTZ`  | NOT NULL, default `now()`         | Last update time (maintained by trigger).         |

Indexes: `idx_books_title`, `idx_books_author`, `idx_books_category`.

### `book_copies`

Physical copies (*egzemplarze*) of a catalog book. Covers *item management
(whether a book is currently available for borrowing)*. Availability is read
from `status`. Deleting a book cascades to its copies.

| Column             | Type           | Constraints                                | Description                                          |
| ------------------ | -------------- | ------------------------------------------ | ---------------------------------------------------- |
| `id`               | `BIGINT`       | PK, identity                               | Surrogate primary key.                               |
| `book_id`          | `BIGINT`       | NOT NULL, FK → `books(id)` ON DELETE CASCADE | The catalog book this copy belongs to.             |
| `inventory_number` | `VARCHAR(64)`  | NOT NULL, UNIQUE                           | Physical identifier (barcode/signature).             |
| `status`           | `copy_status`  | NOT NULL, default `available`              | `available` / `borrowed` / `reserved` / `unavailable`. |
| `condition`        | `VARCHAR(255)` |                                            | Free-text note on physical condition.               |
| `created_at`       | `TIMESTAMPTZ`  | NOT NULL, default `now()`                  | Row creation time.                                   |
| `updated_at`       | `TIMESTAMPTZ`  | NOT NULL, default `now()`                  | Last update time (maintained by trigger).            |

Indexes: `idx_book_copies_book_id` on `book_id`, `idx_book_copies_status` on `status`.

### `loans`

Borrow/return records. Covers *borrowing a book*, *returning a book*, and the
admin *managing loans/returns*. A loan is open while `returned_at IS NULL`.

| Column        | Type          | Constraints                                       | Description                                    |
| ------------- | ------------- | ------------------------------------------------- | ---------------------------------------------- |
| `id`          | `BIGINT`      | PK, identity                                      | Surrogate primary key.                         |
| `copy_id`     | `BIGINT`      | NOT NULL, FK → `book_copies(id)` ON DELETE RESTRICT | The physical copy that was borrowed.         |
| `user_id`     | `BIGINT`      | NOT NULL, FK → `users(id)` ON DELETE RESTRICT     | The borrower.                                  |
| `borrowed_at` | `TIMESTAMPTZ` | NOT NULL, default `now()`                         | When the loan started.                         |
| `due_date`    | `TIMESTAMPTZ` | NOT NULL, CHECK `due_date > borrowed_at`          | When the book is due back.                     |
| `returned_at` | `TIMESTAMPTZ` | CHECK `>= borrowed_at` (when present)             | When returned; `NULL` while still out.         |
| `status`      | `loan_status` | NOT NULL, default `active`                        | `active` / `returned` / `overdue`.             |

Constraints & indexes:
- `chk_loans_due_after_borrow`, `chk_loans_return_after_borrow` — temporal sanity checks.
- `uq_loans_active_copy` — **partial unique** index on `copy_id` where
  `returned_at IS NULL`, so a copy can have at most one open loan at a time.
- `idx_loans_user_id`, `idx_loans_copy_id`, `idx_loans_status`.

### `reservations`

Holds placed by users on a book. Covers the admin *managing reservations*. A
reservation targets a `book` (title); once a specific copy is held for pickup,
`copy_id` is set and `status` moves to `ready`.

| Column        | Type                 | Constraints                                       | Description                                     |
| ------------- | -------------------- | ------------------------------------------------- | ----------------------------------------------- |
| `id`          | `BIGINT`             | PK, identity                                      | Surrogate primary key.                          |
| `book_id`     | `BIGINT`             | NOT NULL, FK → `books(id)` ON DELETE CASCADE      | The reserved title.                             |
| `user_id`     | `BIGINT`             | NOT NULL, FK → `users(id)` ON DELETE CASCADE      | Who placed the reservation.                     |
| `copy_id`     | `BIGINT`             | FK → `book_copies(id)` ON DELETE SET NULL         | The held copy (set once `ready`).               |
| `reserved_at` | `TIMESTAMPTZ`        | NOT NULL, default `now()`                         | When the reservation was placed.                |
| `expires_at`  | `TIMESTAMPTZ`        |                                                   | Pickup deadline; `NULL` while still `pending`.  |
| `status`      | `reservation_status` | NOT NULL, default `pending`                       | `pending` / `ready` / `fulfilled` / `cancelled` / `expired`. |

Indexes: `idx_reservations_user_id`, `idx_reservations_book_id`, `idx_reservations_status`.

---

## Triggers

`set_updated_at()` is a trigger function that sets `updated_at = now()` on every
row update. It is attached to `users`, `books`, and `book_copies` via
`BEFORE UPDATE` triggers (`trg_*_updated_at`).

## Requirements coverage

| Requirement                                              | Where it lives                          |
| -------------------------------------------------------- | --------------------------------------- |
| User login (including administrators)                    | `users` (+ `role`)                      |
| Viewing the book catalog                                 | `books`                                 |
| Viewing book details                                     | `books`                                 |
| Borrowing a book                                         | `loans`, `book_copies.status`           |
| Returning a book                                         | `loans.returned_at`                     |
| Book database management                                 | `books`                                 |
| Item management (availability)                           | `book_copies` (+ `status`)              |
| System user management                                   | `users` (+ `is_active`, `role`)         |
| Managing loans, returns, and reservations                | `loans`, `reservations`                 |