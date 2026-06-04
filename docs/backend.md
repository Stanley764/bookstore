# Backend API documentation

ASP.NET Core (net10.0) REST API for the book lending system. Source lives in
[src/backend/](../src/backend/); it talks to the PostgreSQL database documented
in [database.md](database.md).

- **Base URL (compose):** `http://localhost:8000`
- **Health probe:** `GET /health` → `200 Healthy`
- **Interactive docs (when `DEV=true`):** `http://localhost:8000/docs` (Scalar UI),
  OpenAPI document at `/openapi/v1.json`. Toggled via `envs/.backend.env`.

## Authentication

Login/registration return a **JWT**. Send it as a bearer token on every
protected request:

```
Authorization: Bearer <token>
```

The token carries the user id, email, name and role. Tokens expire after 8 hours.

### Access levels

| Level | Meaning |
| ----- | ------- |
| **Public** | No token required. |
| **User** | Any authenticated user (regular or admin). |
| **Admin** | Authenticated user whose role is `admin`. Returns `403` otherwise. |

> The seed data contains no admin and uses placeholder password hashes, so
> seeded users cannot log in. Create a usable account via `POST /auth/register`,
> then (for admin features) promote it:
> ```bash
> docker exec book-store-database psql -U bookstore -d bookstore \
>   -c "UPDATE users SET role='admin' WHERE email='you@example.com';"
> ```

### Common status codes

| Code | When |
| ---- | ---- |
| `200` / `201` / `204` | Success (ok / created / no content). |
| `400` | Invalid body or query value (e.g. unknown enum). |
| `401` | Missing/invalid token, or bad login credentials. |
| `403` | Authenticated but not allowed (e.g. non-admin, deactivated account). |
| `404` | Resource not found. |
| `409` | Conflict (duplicate, no available copy, already returned, FK in use). |

### Enums

Enum fields are exchanged as lowercase strings (matching the database labels):

- **role:** `user`, `admin`
- **copy status:** `available`, `borrowed`, `reserved`, `unavailable`
- **loan status:** `active`, `returned`, `overdue`
- **reservation status:** `pending`, `ready`, `fulfilled`, `cancelled`, `expired`

---

## Auth — `/auth`

### `POST /auth/register` — Public
Create a regular user account and return a token.

Request:
```json
{ "email": "alice@example.com", "password": "secret123", "fullName": "Alice" }
```
Response `200`: [`AuthResponse`](#authresponse). `400` if email/password missing,
`409` if the email already exists.

### `POST /auth/login` — Public
Authenticate and return a token.

Request:
```json
{ "email": "alice@example.com", "password": "secret123" }
```
Response `200`: [`AuthResponse`](#authresponse). `401` on bad credentials,
`403` if the account is deactivated.

---

## Books — `/books`

Catalog browsing + details are **User**; create/update/delete are **Admin**.

| Method & path | Access | Description |
| ------------- | ------ | ----------- |
| `GET /books` | User | List the catalog. Optional query: `search` (matches title/author, case-insensitive) and `category`. Returns [`BookDto[]`](#bookdto). |
| `GET /books/{id}` | User | Book details including its copies. Returns [`BookDetailDto`](#bookdetaildto), or `404`. |
| `POST /books` | Admin | Create a book. Body [`CreateBookRequest`](#createbookrequest). Returns `201` + [`BookDetailDto`](#bookdetaildto). |
| `PUT /books/{id}` | Admin | Replace a book's fields. Body [`UpdateBookRequest`](#updatebookrequest). Returns `200` + [`BookDetailDto`](#bookdetaildto), or `404`. |
| `DELETE /books/{id}` | Admin | Delete a book (its copies cascade). `204`; `409` if a copy is on an active loan; `404` if missing. |

`search` example: `GET /books?search=lem&category=Science%20fiction`.

---

## Copies / items — `/books/{bookId}/copies` and `/copies`

Manage physical copies (*egzemplarze*) and their availability. Listing is
**User**; mutations are **Admin**.

| Method & path | Access | Description |
| ------------- | ------ | ----------- |
| `GET /books/{bookId}/copies` | User | List copies of a book. Returns [`CopyDto[]`](#copydto), or `404` if the book is missing. |
| `POST /books/{bookId}/copies` | Admin | Add a copy. Body [`CreateCopyRequest`](#createcopyrequest). `201` + [`CopyDto`](#copydto); `409` if `inventoryNumber` is not unique; `400` for invalid status. |
| `PUT /copies/{id}` | Admin | Update a copy (inventory number, condition, and/or **availability status**). Body [`UpdateCopyRequest`](#updatecopyrequest). `200` + [`CopyDto`](#copydto); `404`/`400`. |
| `DELETE /copies/{id}` | Admin | Delete a copy. `204`; `409` if it has loans; `404` if missing. |

---

## Users — `/users`

Self profile is **User**; the rest is **Admin** (System User Management).

| Method & path | Access | Description |
| ------------- | ------ | ----------- |
| `GET /users/me` | User | The caller's own profile. Returns [`UserDto`](#userdto). |
| `GET /users` | Admin | List all users. Returns [`UserDto[]`](#userdto). |
| `GET /users/{id}` | Admin | One user, or `404`. |
| `POST /users` | Admin | Create a user with any role. Body [`CreateUserRequest`](#createuserrequest). `201` + [`UserDto`](#userdto); `400` (missing fields / bad role); `409` (email exists). |
| `PUT /users/{id}` | Admin | Update name, role, active flag and/or password (all optional). Body [`UpdateUserRequest`](#updateuserrequest). `200` + [`UserDto`](#userdto); `400`/`404`. |
| `DELETE /users/{id}` | Admin | Delete a user. `204`; `409` if the user has loans; `404` if missing. |

---

## Loans — `/loans`

Borrowing, returning, and loan management. All require authentication; listing
all loans is **Admin**.

| Method & path | Access | Description |
| ------------- | ------ | ----------- |
| `POST /loans` | User | Borrow a book: holds the first available copy for the caller (due in 30 days). Body [`BorrowRequest`](#borrowrequest). `201` + [`LoanDto`](#loandto); `409` if no copy is available. |
| `POST /loans/{id}/return` | User | Return a loan. The borrower or an admin may do this; frees the copy. `200` + [`LoanDto`](#loandto); `403` if not owner/admin; `409` if already returned; `404`. |
| `GET /loans/me` | User | The caller's loans, newest first. Returns [`LoanDto[]`](#loandto). |
| `GET /loans` | Admin | All loans, newest first. Optional query: `status` (loan status) and `userId`. Returns [`LoanDto[]`](#loandto); `400` for invalid status. |

---

## Reservations — `/reservations`

Users place/cancel their own holds; admins see all and drive the lifecycle.

| Method & path | Access | Description |
| ------------- | ------ | ----------- |
| `POST /reservations` | User | Reserve a book (status `pending`). Body [`ReserveRequest`](#reserverequest). `201` + [`ReservationDto`](#reservationdto); `404` if the book is missing. |
| `GET /reservations/me` | User | The caller's reservations, newest first. Returns [`ReservationDto[]`](#reservationdto). |
| `DELETE /reservations/{id}` | User | Cancel a reservation (owner or admin); releases any held copy. `204`; `403`/`404`. |
| `GET /reservations` | Admin | All reservations, newest first. Optional query: `status`. Returns [`ReservationDto[]`](#reservationdto); `400` for invalid status. |
| `PUT /reservations/{id}/status` | Admin | Set the status. Body [`UpdateReservationStatusRequest`](#updatereservationstatusrequest). Moving to `ready` holds an available copy (pickup in 3 days); `cancelled`/`expired` releases a held copy. `200` + [`ReservationDto`](#reservationdto); `409` if no copy to hold; `400`/`404`. |

---

## Schemas

### AuthResponse
```json
{ "token": "<jwt>", "user": { /* UserDto */ } }
```

### UserDto
```json
{ "id": 1, "email": "alice@example.com", "fullName": "Alice",
  "role": "user", "isActive": true, "createdAt": "2026-06-04T10:00:00Z" }
```

### CreateUserRequest
```json
{ "email": "x@example.com", "password": "secret123",
  "fullName": "Name", "role": "user" }
```
`role` is optional (defaults to `user`).

### UpdateUserRequest
All fields optional; only the provided ones change.
```json
{ "fullName": "New Name", "role": "admin", "isActive": false, "password": "newpass" }
```

### BookDto
```json
{ "id": 1, "title": "Solaris", "author": "Stanislaw Lem", "isbn": "978...",
  "publisher": "MON", "publicationYear": 1961, "category": "Science fiction",
  "description": "...", "totalCopies": 2, "availableCopies": 1 }
```

### BookDetailDto
`BookDto` plus a `copies` array of [`CopyDto`](#copydto).

### CreateBookRequest / UpdateBookRequest
```json
{ "title": "Solaris", "author": "Stanislaw Lem", "isbn": "978...",
  "publisher": "MON", "publicationYear": 1961,
  "category": "Science fiction", "description": "..." }
```
`title` and `author` are required; the rest are optional/nullable.

### CopyDto
```json
{ "id": 10, "bookId": 1, "inventoryNumber": "INV-001-01",
  "status": "available", "condition": "dobry" }
```

### CreateCopyRequest
```json
{ "inventoryNumber": "INV-001-03", "condition": "nowy", "status": "available" }
```
`status` optional (defaults to `available`).

### UpdateCopyRequest
All fields optional.
```json
{ "inventoryNumber": "INV-001-03", "condition": "dobry", "status": "unavailable" }
```

### BorrowRequest
```json
{ "bookId": 1 }
```

### LoanDto
```json
{ "id": 5, "copyId": 10, "userId": 1, "bookId": 1, "bookTitle": "Solaris",
  "borrowedAt": "2026-06-04T10:00:00Z", "dueDate": "2026-07-04T10:00:00Z",
  "returnedAt": null, "status": "active" }
```

### ReserveRequest
```json
{ "bookId": 1 }
```

### ReservationDto
```json
{ "id": 3, "bookId": 1, "userId": 1, "copyId": null,
  "reservedAt": "2026-06-04T10:00:00Z", "expiresAt": null, "status": "pending" }
```

### UpdateReservationStatusRequest
```json
{ "status": "ready" }
```

---

## Example flow

```bash
B=http://localhost:8000

# 1. Register and capture the token
TOKEN=$(curl -s -X POST $B/auth/register -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"secret123","fullName":"Alice"}' \
  | python -c "import sys,json;print(json.load(sys.stdin)['token'])")

# 2. Browse the catalog and a book's details
curl -s $B/books            -H "Authorization: Bearer $TOKEN"
curl -s $B/books/1          -H "Authorization: Bearer $TOKEN"

# 3. Borrow, view, and return
LOAN=$(curl -s -X POST $B/loans -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"bookId":1}')
curl -s $B/loans/me -H "Authorization: Bearer $TOKEN"
ID=$(echo "$LOAN" | python -c "import sys,json;print(json.load(sys.stdin)['id'])")
curl -s -X POST $B/loans/$ID/return -H "Authorization: Bearer $TOKEN"
```
