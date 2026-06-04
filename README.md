# BookStore — library lending system

A small full-stack **book lending management system** (*System zarządzania
wypożyczalnią książek*). Users browse a catalog, borrow and return books, and
place reservations; administrators manage the catalog, physical copies, users,
loans, and reservations.

The stack is three containers wired together with Docker Compose:

| Service | Tech | Port | Purpose |
| ------- | ---- | ---- | ------- |
| **frontend** | Next.js 16 + React 19 + Tailwind | `3000` | Web UI; proxies `/api/*` to the backend. |
| **backend** | ASP.NET Core (net10.0) minimal API | `8000` → `8080` | REST API + JWT auth. |
| **database** | PostgreSQL 16 | `5432` | Schema + synthetic seed data. |

## Setup & run

```bash
make build      # build all images
make up         # build and start the stack detached
make up-logs    # build and start in the foreground, streaming logs
```
