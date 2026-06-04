# Frontend documentation

Next.js 16 (App Router) + React 19 + Tailwind CSS 4 web client for the book
lending system. Source lives in [src/frontend/](../src/frontend/). It is a thin
UI over the REST API documented in [backend.md](backend.md) — it holds no
business logic of its own; every action maps to a backend call.

- **URL (compose):** <http://localhost:3000>
- **Dev server:** `cd src/frontend && npm install && npm run dev`

## How it talks to the backend

The browser never calls the backend directly. It calls **same-origin `/api/*`**,
and Next.js rewrites those requests server-side to the backend
(see [next.config.ts](../src/frontend/next.config.ts)):

```
browser ──/api/books──▶ Next.js ──/books──▶ backend (http://backend:8080)
```

This avoids CORS and keeps the backend URL off the client. The proxy target is
`BACKEND_INTERNAL_URL` (the compose service) or `http://localhost:8000` for
local `next dev`.

### API client — [lib/api.ts](../src/frontend/lib/api.ts)

A single `api<T>(path, { method, body })` helper wraps `fetch`:

- Prefixes every path with `/api`.
- Attaches the JWT as `Authorization: Bearer <token>` when present.
- Sets `Content-Type: application/json` and JSON-encodes the body when one is given.
- Parses the JSON response, or throws an `ApiError(status, message)` on a non-2xx
  response (message taken from the API's `detail`/`title`, falling back to the status).

So a path like `/books` in this document means a call to `api("/books")`, which
reaches the backend's `GET /books`.

### Auth & session — [lib/auth.tsx](../src/frontend/lib/auth.tsx)

`AuthProvider` exposes `useAuth()` with `{ user, loading, login, register, logout }`:

- The JWT is stored in `localStorage` under `bookstore_token`.
- On first load, if a token exists, the session is restored via `GET /users/me`
  (a failure clears the token).
- `login` / `register` POST to `/auth/*`, then store the returned token and user.
- `logout` clears the token and user.

### Route guard — [lib/guard.ts](../src/frontend/lib/guard.ts)

`useRequireAuth({ admin? })` is a client-side guard used by every protected page:

- Redirects to `/login` when signed out.
- Redirects to `/` when an `admin`-only page is opened by a non-admin.
- Returns `{ user, loading, allowed }`; pages render a `Spinner` until `allowed`.

### Types — [lib/types.ts](../src/frontend/lib/types.ts)

TypeScript mirrors of the backend DTOs (`User`, `Book`, `Copy`, `BookDetail`,
`Loan`, `Reservation`, and the status enums). See the
[backend schemas](backend.md#schemas) for field-level detail.

---

## Pages & the endpoints they call

The app router lives under [app/](../src/frontend/app/). All pages are client
components. The layout ([app/layout.tsx](../src/frontend/app/layout.tsx)) wraps
everything in `AuthProvider` and renders the
[Header](../src/frontend/components/Header.tsx), which links to Catalog, My
account, and (for admins) Admin.

| Route | File | Access | Purpose |
| ----- | ---- | ------ | ------- |
| `/login` | [app/login/page.tsx](../src/frontend/app/login/page.tsx) | Public | Log in / register. |
| `/` | [app/page.tsx](../src/frontend/app/page.tsx) | User | Catalog with search. |
| `/books/[id]` | [app/books/[id]/page.tsx](../src/frontend/app/books/[id]/page.tsx) | User | Book details; borrow / reserve. |
| `/account` | [app/account/page.tsx](../src/frontend/app/account/page.tsx) | User | The caller's loans & reservations. |
| `/admin` | [app/admin/page.tsx](../src/frontend/app/admin/page.tsx) | Admin | Management console (4 tabs). |

### `/login` — Log in / register

Toggles between two modes against the same form.

| Action | Endpoint | Via |
| ------ | -------- | --- |
| Log in | `POST /auth/login` | `useAuth().login` |
| Register | `POST /auth/register` | `useAuth().register` |
| Restore session (on load, app-wide) | `GET /users/me` | `AuthProvider` |

On success the token is stored and the user is redirected to `/`. A `401` on
login is shown as “Invalid email or password.”

### `/` — Catalog

Lists books as cards (title, author, category, availability badge).

| Action | Endpoint |
| ------ | -------- |
| Load catalog | `GET /books` |
| Search by title/author | `GET /books?search=<term>` |

The search box submits the term as the `search` query parameter
(URL-encoded). Each card links to `/books/{id}`.

### `/books/[id]` — Book details

Shows the book's fields, description, and the list of physical copies with their
status. Offers **Borrow** and **Reserve** actions.

| Action | Endpoint |
| ------ | -------- |
| Load details (incl. copies) | `GET /books/{id}` |
| Borrow | `POST /loans` with `{ bookId }` |
| Reserve | `POST /reservations` with `{ bookId }` |

Borrow is disabled when `availableCopies === 0`. A `404` renders “Book not
found.”; other errors surface the API message.

### `/account` — My account

The signed-in user's own loans and reservations, loaded together.

| Action | Endpoint |
| ------ | -------- |
| Load loans | `GET /loans/me` |
| Load reservations | `GET /reservations/me` |
| Return a loan | `POST /loans/{id}/return` |
| Cancel a reservation | `DELETE /reservations/{id}` |

“Return” shows only on loans not yet returned; “Cancel” shows only on
`pending`/`ready` reservations.

### `/admin` — Administration

Admin-only (`useRequireAuth({ admin: true })`). A tab bar switches between four
panels, each its own component under
[components/admin/](../src/frontend/components/admin/).

#### Tab: Books & items — [BooksAdmin.tsx](../src/frontend/components/admin/BooksAdmin.tsx)

Manage the catalog and, per book, its physical copies (the inline
`CopiesManager`).

| Action | Endpoint |
| ------ | -------- |
| List books | `GET /books` |
| Add book | `POST /books` |
| Edit book | `PUT /books/{id}` |
| Delete book | `DELETE /books/{id}` |
| List a book's copies | `GET /books/{bookId}/copies` |
| Add a copy | `POST /books/{bookId}/copies` with `{ inventoryNumber, condition }` |
| Change a copy's status | `PUT /copies/{id}` with `{ status }` |
| Delete a copy | `DELETE /copies/{id}` |

#### Tab: Users — [UsersAdmin.tsx](../src/frontend/components/admin/UsersAdmin.tsx)

System user management.

| Action | Endpoint |
| ------ | -------- |
| List users | `GET /users` |
| Add user | `POST /users` with `{ email, password, fullName, role }` |
| Change role | `PUT /users/{id}` with `{ role }` |
| Activate / deactivate | `PUT /users/{id}` with `{ isActive }` |
| Delete user | `DELETE /users/{id}` |

#### Tab: Loans — [LoansAdmin.tsx](../src/frontend/components/admin/LoansAdmin.tsx)

All loans, filterable by status.

| Action | Endpoint |
| ------ | -------- |
| List all loans | `GET /loans` |
| Filter by status | `GET /loans?status=<active\|overdue\|returned>` |
| Mark returned | `POST /loans/{id}/return` |

#### Tab: Reservations — [ReservationsAdmin.tsx](../src/frontend/components/admin/ReservationsAdmin.tsx)

All reservations, filterable by status, with status transitions.

| Action | Endpoint |
| ------ | -------- |
| List all reservations | `GET /reservations` |
| Filter by status | `GET /reservations?status=<status>` |
| Change status | `PUT /reservations/{id}/status` with `{ status }` |

Setting a reservation to `ready` holds an available copy (backend logic); see
[backend.md](backend.md#reservations--reservations).

---

## Endpoint coverage

Every API endpoint, and where the UI exercises it:

| Endpoint | Used by |
| -------- | ------- |
| `POST /auth/register` | `/login` |
| `POST /auth/login` | `/login` |
| `GET /users/me` | Session restore (app-wide) |
| `GET /users` | Admin → Users |
| `POST /users` | Admin → Users |
| `PUT /users/{id}` | Admin → Users (role / active toggle) |
| `DELETE /users/{id}` | Admin → Users |
| `GET /books` | `/` (catalog), Admin → Books |
| `GET /books/{id}` | `/books/[id]` |
| `POST /books` | Admin → Books |
| `PUT /books/{id}` | Admin → Books |
| `DELETE /books/{id}` | Admin → Books |
| `GET /books/{bookId}/copies` | Admin → Books (copies) |
| `POST /books/{bookId}/copies` | Admin → Books (copies) |
| `PUT /copies/{id}` | Admin → Books (copies) |
| `DELETE /copies/{id}` | Admin → Books (copies) |
| `POST /loans` | `/books/[id]` (borrow) |
| `POST /loans/{id}/return` | `/account`, Admin → Loans |
| `GET /loans/me` | `/account` |
| `GET /loans` | Admin → Loans |
| `POST /reservations` | `/books/[id]` (reserve) |
| `GET /reservations/me` | `/account` |
| `DELETE /reservations/{id}` | `/account` |
| `GET /reservations` | Admin → Reservations |
| `PUT /reservations/{id}/status` | Admin → Reservations |

> `GET /users/{id}` exists on the backend but the UI does not call it (the user
> list already carries every field the admin panel needs).

## Shared UI — [components/ui.tsx](../src/frontend/components/ui.tsx)

Small presentational helpers used across pages: `Card`, `Badge` (colour-codes
every copy/loan/reservation status), `ErrorText`, and `Spinner`.
