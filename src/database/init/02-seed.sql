-- ============================================================================
-- Synthetic seed data for the book lending database.
--
-- GENERATED FILE -- do not edit by hand. Regenerate with data/generation.py.
--
-- Runs automatically as /docker-entrypoint-initdb.d/02-seed.sql, after the
-- schema (01-schema.sql), on the first start of an empty database.
-- ============================================================================

BEGIN;

-- users (12 rows)
INSERT INTO users (id, email, password_hash, full_name, role, is_active, created_at, updated_at) OVERRIDING SYSTEM VALUE VALUES
    (1, 'anna.wojcik1@example.com', '$2b$12$abcdefghijklmnopqrstuuWn0Q8s3kQmJ7vR1bZ9xY2cN6pK4dLe.', 'Anna Wojcik', 'user', TRUE, '2024-06-19T12:00:00+00:00', '2024-06-19T12:00:00+00:00'),
    (2, 'piotr.lewandowski2@example.com', '$2b$12$abcdefghijklmnopqrstuuWn0Q8s3kQmJ7vR1bZ9xY2cN6pK4dLe.', 'Piotr Lewandowski', 'user', TRUE, '2025-06-27T12:00:00+00:00', '2025-06-27T12:00:00+00:00'),
    (3, 'katarzyna.wozniak3@example.com', '$2b$12$abcdefghijklmnopqrstuuWn0Q8s3kQmJ7vR1bZ9xY2cN6pK4dLe.', 'Katarzyna Wozniak', 'user', TRUE, '2025-11-13T12:00:00+00:00', '2025-11-13T12:00:00+00:00'),
    (4, 'tomasz.mazur4@example.com', '$2b$12$abcdefghijklmnopqrstuuWn0Q8s3kQmJ7vR1bZ9xY2cN6pK4dLe.', 'Tomasz Mazur', 'user', FALSE, '2024-09-23T12:00:00+00:00', '2024-09-23T12:00:00+00:00'),
    (5, 'magdalena.kowalski5@example.com', '$2b$12$abcdefghijklmnopqrstuuWn0Q8s3kQmJ7vR1bZ9xY2cN6pK4dLe.', 'Magdalena Kowalski', 'user', FALSE, '2025-01-27T12:00:00+00:00', '2025-01-27T12:00:00+00:00'),
    (6, 'jakub.kowalczyk6@example.com', '$2b$12$abcdefghijklmnopqrstuuWn0Q8s3kQmJ7vR1bZ9xY2cN6pK4dLe.', 'Jakub Kowalczyk', 'user', TRUE, '2025-12-30T12:00:00+00:00', '2025-12-30T12:00:00+00:00'),
    (7, 'agnieszka.zielinski7@example.com', '$2b$12$abcdefghijklmnopqrstuuWn0Q8s3kQmJ7vR1bZ9xY2cN6pK4dLe.', 'Agnieszka Zielinski', 'user', TRUE, '2024-11-03T12:00:00+00:00', '2024-11-03T12:00:00+00:00'),
    (8, 'marcin.dabrowski8@example.com', '$2b$12$abcdefghijklmnopqrstuuWn0Q8s3kQmJ7vR1bZ9xY2cN6pK4dLe.', 'Marcin Dabrowski', 'user', TRUE, '2024-09-07T12:00:00+00:00', '2024-09-07T12:00:00+00:00'),
    (9, 'joanna.krawczyk9@example.com', '$2b$12$abcdefghijklmnopqrstuuWn0Q8s3kQmJ7vR1bZ9xY2cN6pK4dLe.', 'Joanna Krawczyk', 'user', TRUE, '2024-06-08T12:00:00+00:00', '2024-06-08T12:00:00+00:00'),
    (10, 'krzysztof.wisniewski10@example.com', '$2b$12$abcdefghijklmnopqrstuuWn0Q8s3kQmJ7vR1bZ9xY2cN6pK4dLe.', 'Krzysztof Wisniewski', 'user', TRUE, '2025-01-30T12:00:00+00:00', '2025-01-30T12:00:00+00:00'),
    (11, 'ewa.kaminski11@example.com', '$2b$12$abcdefghijklmnopqrstuuWn0Q8s3kQmJ7vR1bZ9xY2cN6pK4dLe.', 'Ewa Kaminski', 'user', TRUE, '2024-08-09T12:00:00+00:00', '2024-08-09T12:00:00+00:00'),
    (12, 'michal.szymanski12@example.com', '$2b$12$abcdefghijklmnopqrstuuWn0Q8s3kQmJ7vR1bZ9xY2cN6pK4dLe.', 'Michal Szymanski', 'user', TRUE, '2026-03-29T12:00:00+00:00', '2026-03-29T12:00:00+00:00');

-- books (14 rows)
INSERT INTO books (id, title, author, isbn, publisher, publication_year, category, description, created_at, updated_at) OVERRIDING SYSTEM VALUE VALUES
    (1, 'Lalka', 'Boleslaw Prus', '9780000000001', 'PIW', 1890, 'Powiesc', 'Lalka -- Boleslaw Prus. Klasyka gatunku: powiesc.', '2025-09-13T12:00:00+00:00', '2025-09-13T12:00:00+00:00'),
    (2, 'Pan Tadeusz', 'Adam Mickiewicz', '9780000000002', 'Ossolineum', 1834, 'Poezja', 'Pan Tadeusz -- Adam Mickiewicz. Klasyka gatunku: poezja.', '2024-03-11T12:00:00+00:00', '2024-03-11T12:00:00+00:00'),
    (3, 'Quo Vadis', 'Henryk Sienkiewicz', '9780000000003', 'Gebethner i Wolff', 1896, 'Powiesc historyczna', 'Quo Vadis -- Henryk Sienkiewicz. Klasyka gatunku: powiesc historyczna.', '2024-12-18T12:00:00+00:00', '2024-12-18T12:00:00+00:00'),
    (4, 'Ferdydurke', 'Witold Gombrowicz', '9780000000004', 'Roj', 1937, 'Powiesc', 'Ferdydurke -- Witold Gombrowicz. Klasyka gatunku: powiesc.', '2025-03-12T12:00:00+00:00', '2025-03-12T12:00:00+00:00'),
    (5, 'Solaris', 'Stanislaw Lem', '9780000000005', 'MON', 1961, 'Science fiction', 'Solaris -- Stanislaw Lem. Klasyka gatunku: science fiction.', '2025-05-15T12:00:00+00:00', '2025-05-15T12:00:00+00:00'),
    (6, 'Wiedzmin: Ostatnie zyczenie', 'Andrzej Sapkowski', '9780000000006', 'superNOWA', 1993, 'Fantasy', 'Wiedzmin: Ostatnie zyczenie -- Andrzej Sapkowski. Klasyka gatunku: fantasy.', '2025-09-17T12:00:00+00:00', '2025-09-17T12:00:00+00:00'),
    (7, 'Zbrodnia i kara', 'Fiodor Dostojewski', '9780000000007', 'Znak', 1866, 'Powiesc', 'Zbrodnia i kara -- Fiodor Dostojewski. Klasyka gatunku: powiesc.', '2025-07-18T12:00:00+00:00', '2025-07-18T12:00:00+00:00'),
    (8, 'Rok 1984', 'George Orwell', '9780000000008', 'Muza', 1949, 'Dystopia', 'Rok 1984 -- George Orwell. Klasyka gatunku: dystopia.', '2024-01-04T12:00:00+00:00', '2024-01-04T12:00:00+00:00'),
    (9, 'Maly Ksiaze', 'Antoine de Saint-Exupery', '9780000000009', 'Muza', 1943, 'Literatura dziecieca', 'Maly Ksiaze -- Antoine de Saint-Exupery. Klasyka gatunku: literatura dziecieca.', '2025-03-16T12:00:00+00:00', '2025-03-16T12:00:00+00:00'),
    (10, 'Hobbit', 'J.R.R. Tolkien', '9780000000010', 'Iskry', 1937, 'Fantasy', 'Hobbit -- J.R.R. Tolkien. Klasyka gatunku: fantasy.', '2025-11-11T12:00:00+00:00', '2025-11-11T12:00:00+00:00'),
    (11, 'Duma i uprzedzenie', 'Jane Austen', '9780000000011', 'Proszynski', 1813, 'Romans', 'Duma i uprzedzenie -- Jane Austen. Klasyka gatunku: romans.', '2025-11-21T12:00:00+00:00', '2025-11-21T12:00:00+00:00'),
    (12, 'Mistrz i Malgorzata', 'Michail Bulhakow', '9780000000012', 'Czytelnik', 1967, 'Powiesc', 'Mistrz i Malgorzata -- Michail Bulhakow. Klasyka gatunku: powiesc.', '2025-01-30T12:00:00+00:00', '2025-01-30T12:00:00+00:00'),
    (13, 'Sto lat samotnosci', 'Gabriel Garcia Marquez', '9780000000013', 'Muza', 1967, 'Realizm magiczny', 'Sto lat samotnosci -- Gabriel Garcia Marquez. Klasyka gatunku: realizm magiczny.', '2025-11-16T12:00:00+00:00', '2025-11-16T12:00:00+00:00'),
    (14, 'Cien wiatru', 'Carlos Ruiz Zafon', '9780000000014', 'Muza', 2001, 'Powiesc', 'Cien wiatru -- Carlos Ruiz Zafon. Klasyka gatunku: powiesc.', '2025-02-21T12:00:00+00:00', '2025-02-21T12:00:00+00:00');

-- book_copies (29 rows)
INSERT INTO book_copies (id, book_id, inventory_number, status, condition, created_at, updated_at) OVERRIDING SYSTEM VALUE VALUES
    (1, 1, 'INV-001-01', 'borrowed', 'nowy', '2025-08-07T12:00:00+00:00', '2025-08-07T12:00:00+00:00'),
    (2, 1, 'INV-001-02', 'available', 'nowy', '2025-01-19T12:00:00+00:00', '2025-01-19T12:00:00+00:00'),
    (3, 2, 'INV-002-01', 'available', 'dobry', '2026-02-13T12:00:00+00:00', '2026-02-13T12:00:00+00:00'),
    (4, 2, 'INV-002-02', 'borrowed', 'bardzo dobry', '2025-04-29T12:00:00+00:00', '2025-04-29T12:00:00+00:00'),
    (5, 3, 'INV-003-01', 'available', 'nowy', '2026-02-22T12:00:00+00:00', '2026-02-22T12:00:00+00:00'),
    (6, 3, 'INV-003-02', 'available', 'dobry', '2025-09-13T12:00:00+00:00', '2025-09-13T12:00:00+00:00'),
    (7, 3, 'INV-003-03', 'available', 'bardzo dobry', '2026-02-12T12:00:00+00:00', '2026-02-12T12:00:00+00:00'),
    (8, 4, 'INV-004-01', 'available', 'dobry', '2025-04-10T12:00:00+00:00', '2025-04-10T12:00:00+00:00'),
    (9, 5, 'INV-005-01', 'reserved', 'bardzo dobry', '2025-04-26T12:00:00+00:00', '2025-04-26T12:00:00+00:00'),
    (10, 5, 'INV-005-02', 'available', 'dobry', '2025-04-20T12:00:00+00:00', '2025-04-20T12:00:00+00:00'),
    (11, 6, 'INV-006-01', 'available', 'nowy', '2025-08-04T12:00:00+00:00', '2025-08-04T12:00:00+00:00'),
    (12, 7, 'INV-007-01', 'borrowed', 'bardzo dobry', '2025-11-10T12:00:00+00:00', '2025-11-10T12:00:00+00:00'),
    (13, 7, 'INV-007-02', 'available', 'widoczne slady uzytkowania', '2025-11-18T12:00:00+00:00', '2025-11-18T12:00:00+00:00'),
    (14, 7, 'INV-007-03', 'available', 'dobry', '2025-04-11T12:00:00+00:00', '2025-04-11T12:00:00+00:00'),
    (15, 8, 'INV-008-01', 'available', 'bardzo dobry', '2024-10-11T12:00:00+00:00', '2024-10-11T12:00:00+00:00'),
    (16, 8, 'INV-008-02', 'available', 'nowy', '2025-06-06T12:00:00+00:00', '2025-06-06T12:00:00+00:00'),
    (17, 8, 'INV-008-03', 'available', 'nowy', '2025-09-12T12:00:00+00:00', '2025-09-12T12:00:00+00:00'),
    (18, 9, 'INV-009-01', 'available', 'dobry', '2025-03-20T12:00:00+00:00', '2025-03-20T12:00:00+00:00'),
    (19, 9, 'INV-009-02', 'available', 'bardzo dobry', '2026-02-26T12:00:00+00:00', '2026-02-26T12:00:00+00:00'),
    (20, 10, 'INV-010-01', 'available', 'bardzo dobry', '2025-06-16T12:00:00+00:00', '2025-06-16T12:00:00+00:00'),
    (21, 10, 'INV-010-02', 'available', 'widoczne slady uzytkowania', '2024-12-09T12:00:00+00:00', '2024-12-09T12:00:00+00:00'),
    (22, 10, 'INV-010-03', 'available', 'bardzo dobry', '2025-01-20T12:00:00+00:00', '2025-01-20T12:00:00+00:00'),
    (23, 11, 'INV-011-01', 'available', 'bardzo dobry', '2025-12-13T12:00:00+00:00', '2025-12-13T12:00:00+00:00'),
    (24, 11, 'INV-011-02', 'available', 'dobry', '2024-10-30T12:00:00+00:00', '2024-10-30T12:00:00+00:00'),
    (25, 12, 'INV-012-01', 'available', 'widoczne slady uzytkowania', '2025-02-20T12:00:00+00:00', '2025-02-20T12:00:00+00:00'),
    (26, 12, 'INV-012-02', 'available', 'bardzo dobry', '2025-04-29T12:00:00+00:00', '2025-04-29T12:00:00+00:00'),
    (27, 12, 'INV-012-03', 'borrowed', 'widoczne slady uzytkowania', '2025-12-14T12:00:00+00:00', '2025-12-14T12:00:00+00:00'),
    (28, 13, 'INV-013-01', 'available', 'nowy', '2026-03-17T12:00:00+00:00', '2026-03-17T12:00:00+00:00'),
    (29, 14, 'INV-014-01', 'borrowed', 'widoczne slady uzytkowania', '2025-11-22T12:00:00+00:00', '2025-11-22T12:00:00+00:00');

-- loans (15 rows)
INSERT INTO loans (id, copy_id, user_id, borrowed_at, due_date, returned_at, status) OVERRIDING SYSTEM VALUE VALUES
    (1, 20, 9, '2026-03-03T12:00:00+00:00', '2026-04-02T12:00:00+00:00', '2026-03-30T12:00:00+00:00', 'returned'),
    (2, 20, 7, '2025-08-08T12:00:00+00:00', '2025-09-07T12:00:00+00:00', '2025-09-13T12:00:00+00:00', 'returned'),
    (3, 18, 11, '2026-03-30T12:00:00+00:00', '2026-04-29T12:00:00+00:00', '2026-04-09T12:00:00+00:00', 'returned'),
    (4, 25, 2, '2025-11-19T12:00:00+00:00', '2025-12-19T12:00:00+00:00', '2025-12-13T12:00:00+00:00', 'returned'),
    (5, 10, 10, '2025-08-25T12:00:00+00:00', '2025-09-24T12:00:00+00:00', '2025-09-07T12:00:00+00:00', 'returned'),
    (6, 1, 3, '2025-11-21T12:00:00+00:00', '2025-12-21T12:00:00+00:00', '2025-12-26T12:00:00+00:00', 'returned'),
    (7, 17, 11, '2026-02-09T12:00:00+00:00', '2026-03-11T12:00:00+00:00', '2026-03-03T12:00:00+00:00', 'returned'),
    (8, 20, 8, '2025-12-24T12:00:00+00:00', '2026-01-23T12:00:00+00:00', '2026-01-05T12:00:00+00:00', 'returned'),
    (9, 25, 11, '2026-01-12T12:00:00+00:00', '2026-02-11T12:00:00+00:00', '2026-02-18T12:00:00+00:00', 'returned'),
    (10, 1, 10, '2025-06-02T12:00:00+00:00', '2025-07-02T12:00:00+00:00', '2025-06-25T12:00:00+00:00', 'returned'),
    (11, 1, 6, '2026-05-14T12:00:00+00:00', '2026-06-13T12:00:00+00:00', NULL, 'active'),
    (12, 4, 6, '2026-05-30T12:00:00+00:00', '2026-06-29T12:00:00+00:00', NULL, 'active'),
    (13, 12, 2, '2026-05-28T12:00:00+00:00', '2026-06-27T12:00:00+00:00', NULL, 'active'),
    (14, 29, 2, '2026-05-02T12:00:00+00:00', '2026-06-01T12:00:00+00:00', NULL, 'overdue'),
    (15, 27, 3, '2026-04-29T12:00:00+00:00', '2026-05-29T12:00:00+00:00', NULL, 'overdue');

-- reservations (4 rows)
INSERT INTO reservations (id, book_id, user_id, copy_id, reserved_at, expires_at, status) OVERRIDING SYSTEM VALUE VALUES
    (1, 3, 11, NULL, '2026-05-18T12:00:00+00:00', NULL, 'pending'),
    (2, 3, 11, NULL, '2026-05-25T12:00:00+00:00', NULL, 'pending'),
    (3, 14, 9, NULL, '2026-05-14T12:00:00+00:00', NULL, 'pending'),
    (4, 5, 11, 9, '2026-06-01T12:00:00+00:00', '2026-06-06T12:00:00+00:00', 'ready');

-- Advance identity sequences past the explicitly-inserted ids.
SELECT setval(
    pg_get_serial_sequence('users', 'id'),
    (SELECT COALESCE(MAX(id), 1) FROM users)
);

SELECT setval(
    pg_get_serial_sequence('books', 'id'),
    (SELECT COALESCE(MAX(id), 1) FROM books)
);

SELECT setval(
    pg_get_serial_sequence('book_copies', 'id'),
    (SELECT COALESCE(MAX(id), 1) FROM book_copies)
);

SELECT setval(
    pg_get_serial_sequence('loans', 'id'),
    (SELECT COALESCE(MAX(id), 1) FROM loans)
);

SELECT setval(
    pg_get_serial_sequence('reservations', 'id'),
    (SELECT COALESCE(MAX(id), 1) FROM reservations)
);

COMMIT;
