-- ============================================================================
-- Schema for the book lending system (System zarządzania wypożyczalnią książek)
--
-- This script is executed automatically by the postgres Docker image on the
-- first start of an empty database (it lives in /docker-entrypoint-initdb.d/).
--
-- Conceptual model:
--   users        -- people who log in (regular users and administrators)
--   books        -- the catalog: one row per distinct title/edition
--   book_copies  -- physical copies (egzemplarze) of a book that can be lent
--   loans        -- borrow/return records (wypożyczenia i zwroty)
--   reservations -- holds placed by users on a book (rezerwacje)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Enumerated types
-- ----------------------------------------------------------------------------

-- Distinguishes regular users from administrators.
CREATE TYPE user_role AS ENUM ('user', 'admin');

-- Lifecycle of a single physical copy.
--   available   -- on the shelf, can be borrowed
--   borrowed    -- currently lent out to a user
--   reserved    -- held for a user who reserved it
--   unavailable -- withdrawn (lost, damaged, in repair, etc.)
CREATE TYPE copy_status AS ENUM ('available', 'borrowed', 'reserved', 'unavailable');

-- Lifecycle of a loan.
--   active   -- book is out, not yet returned
--   returned -- book has been returned
--   overdue  -- past the due date and not yet returned
CREATE TYPE loan_status AS ENUM ('active', 'returned', 'overdue');

-- Lifecycle of a reservation.
--   pending   -- waiting for a copy to become available
--   ready     -- a copy is held and ready for pickup
--   fulfilled -- turned into a loan
--   cancelled -- cancelled by user or admin
--   expired   -- pickup window passed without collection
CREATE TYPE reservation_status AS ENUM ('pending', 'ready', 'fulfilled', 'cancelled', 'expired');

-- ----------------------------------------------------------------------------
-- users -- accounts that can log in (both regular users and administrators)
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email         VARCHAR(255) NOT NULL UNIQUE,
    -- Store only a hash of the password, never the plain text.
    password_hash VARCHAR(255) NOT NULL,
    full_name     VARCHAR(255) NOT NULL,
    role          user_role    NOT NULL DEFAULT 'user',
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_users_role ON users (role);

-- ----------------------------------------------------------------------------
-- books -- the catalog (one row per title/edition), managed by administrators
-- ----------------------------------------------------------------------------
CREATE TABLE books (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title            VARCHAR(500) NOT NULL,
    author           VARCHAR(500) NOT NULL,
    -- ISBN is optional but unique when present.
    isbn             VARCHAR(20)  UNIQUE,
    publisher        VARCHAR(255),
    publication_year SMALLINT,
    category         VARCHAR(120),
    description      TEXT,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT chk_books_year
        CHECK (publication_year IS NULL OR publication_year BETWEEN 1450 AND 2100)
);

CREATE INDEX idx_books_title    ON books (title);
CREATE INDEX idx_books_author   ON books (author);
CREATE INDEX idx_books_category ON books (category);

-- ----------------------------------------------------------------------------
-- book_copies -- physical copies (egzemplarze) of a catalog book
-- ----------------------------------------------------------------------------
CREATE TABLE book_copies (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    book_id          BIGINT       NOT NULL REFERENCES books (id) ON DELETE CASCADE,
    -- Physical/inventory identifier printed on the copy (barcode, signature...).
    inventory_number VARCHAR(64)  NOT NULL UNIQUE,
    status           copy_status  NOT NULL DEFAULT 'available',
    -- Free-text note about the copy's physical condition.
    condition        VARCHAR(255),
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_book_copies_book_id ON book_copies (book_id);
CREATE INDEX idx_book_copies_status  ON book_copies (status);

-- ----------------------------------------------------------------------------
-- loans -- borrow/return records (wypożyczenia i zwroty)
-- ----------------------------------------------------------------------------
CREATE TABLE loans (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    copy_id     BIGINT      NOT NULL REFERENCES book_copies (id) ON DELETE RESTRICT,
    user_id     BIGINT      NOT NULL REFERENCES users (id)       ON DELETE RESTRICT,
    borrowed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    due_date    TIMESTAMPTZ NOT NULL,
    returned_at TIMESTAMPTZ,
    status      loan_status NOT NULL DEFAULT 'active',

    CONSTRAINT chk_loans_due_after_borrow CHECK (due_date > borrowed_at),
    CONSTRAINT chk_loans_return_after_borrow
        CHECK (returned_at IS NULL OR returned_at >= borrowed_at)
);

CREATE INDEX idx_loans_user_id ON loans (user_id);
CREATE INDEX idx_loans_copy_id ON loans (copy_id);
CREATE INDEX idx_loans_status  ON loans (status);
-- A physical copy can have at most one open (not-yet-returned) loan at a time.
CREATE UNIQUE INDEX uq_loans_active_copy
    ON loans (copy_id)
    WHERE returned_at IS NULL;

-- ----------------------------------------------------------------------------
-- reservations -- holds placed by users on a book (rezerwacje)
-- ----------------------------------------------------------------------------
CREATE TABLE reservations (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    book_id      BIGINT             NOT NULL REFERENCES books (id)  ON DELETE CASCADE,
    user_id      BIGINT             NOT NULL REFERENCES users (id)  ON DELETE CASCADE,
    -- Set once a specific copy is held for the user (status 'ready').
    copy_id      BIGINT             REFERENCES book_copies (id)     ON DELETE SET NULL,
    reserved_at  TIMESTAMPTZ        NOT NULL DEFAULT now(),
    -- When the held copy must be collected by (NULL while still pending).
    expires_at   TIMESTAMPTZ,
    status       reservation_status NOT NULL DEFAULT 'pending'
);

CREATE INDEX idx_reservations_user_id ON reservations (user_id);
CREATE INDEX idx_reservations_book_id ON reservations (book_id);
CREATE INDEX idx_reservations_status  ON reservations (status);

-- ----------------------------------------------------------------------------
-- updated_at maintenance: bump the column on every row update.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_books_updated_at
    BEFORE UPDATE ON books
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_book_copies_updated_at
    BEFORE UPDATE ON book_copies
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();