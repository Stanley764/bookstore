namespace BookStore.Backend.Models;

// These mirror the PostgreSQL enum types defined in
// src/database/init/01-schema.sql. Member names map to the lowercase PG labels
// via Npgsql's default snake-case name translator (e.g. Available -> 'available').

public enum UserRole
{
    User,
    Admin,
}

public enum CopyStatus
{
    Available,
    Borrowed,
    Reserved,
    Unavailable,
}

public enum LoanStatus
{
    Active,
    Returned,
    Overdue,
}

public enum ReservationStatus
{
    Pending,
    Ready,
    Fulfilled,
    Cancelled,
    Expired,
}
