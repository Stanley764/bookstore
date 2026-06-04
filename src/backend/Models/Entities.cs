namespace BookStore.Backend.Models;

// Entities map 1:1 to the database tables. Column/table names are derived from
// the property names by the snake_case naming convention configured in
// Program.cs (e.g. PasswordHash -> password_hash, BookCopies -> book_copies).

public class User
{
    public long Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public UserRole Role { get; set; } = UserRole.User;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class Book
{
    public long Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Author { get; set; } = string.Empty;
    public string? Isbn { get; set; }
    public string? Publisher { get; set; }
    public short? PublicationYear { get; set; }
    public string? Category { get; set; }
    public string? Description { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public List<BookCopy> Copies { get; set; } = [];
}

public class BookCopy
{
    public long Id { get; set; }
    public long BookId { get; set; }
    public string InventoryNumber { get; set; } = string.Empty;
    public CopyStatus Status { get; set; } = CopyStatus.Available;
    public string? Condition { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public Book? Book { get; set; }
}

public class Loan
{
    public long Id { get; set; }
    public long CopyId { get; set; }
    public long UserId { get; set; }
    public DateTime BorrowedAt { get; set; }
    public DateTime DueDate { get; set; }
    public DateTime? ReturnedAt { get; set; }
    public LoanStatus Status { get; set; } = LoanStatus.Active;

    public BookCopy? Copy { get; set; }
    public User? User { get; set; }
}

public class Reservation
{
    public long Id { get; set; }
    public long BookId { get; set; }
    public long UserId { get; set; }
    public long? CopyId { get; set; }
    public DateTime ReservedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public ReservationStatus Status { get; set; } = ReservationStatus.Pending;

    public Book? Book { get; set; }
    public User? User { get; set; }
    public BookCopy? Copy { get; set; }
}
