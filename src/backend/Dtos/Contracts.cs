namespace BookStore.Backend.Dtos;

// Request/response shapes. Enum-typed fields are exchanged as their lowercase
// string names (e.g. "available", "admin") to match the database labels.

// --- auth -------------------------------------------------------------------
public record RegisterRequest(string Email, string Password, string FullName);
public record LoginRequest(string Email, string Password);
public record AuthResponse(string Token, UserDto User);

// --- users ------------------------------------------------------------------
public record UserDto(long Id, string Email, string FullName, string Role, bool IsActive, DateTime CreatedAt);
public record CreateUserRequest(string Email, string Password, string FullName, string? Role);
public record UpdateUserRequest(string? FullName, string? Role, bool? IsActive, string? Password);

// --- books ------------------------------------------------------------------
public record BookDto(
    long Id,
    string Title,
    string Author,
    string? Isbn,
    string? Publisher,
    short? PublicationYear,
    string? Category,
    string? Description,
    int TotalCopies,
    int AvailableCopies);

public record BookDetailDto(
    long Id,
    string Title,
    string Author,
    string? Isbn,
    string? Publisher,
    short? PublicationYear,
    string? Category,
    string? Description,
    int TotalCopies,
    int AvailableCopies,
    IReadOnlyList<CopyDto> Copies);

public record CreateBookRequest(
    string Title,
    string Author,
    string? Isbn,
    string? Publisher,
    short? PublicationYear,
    string? Category,
    string? Description);

public record UpdateBookRequest(
    string Title,
    string Author,
    string? Isbn,
    string? Publisher,
    short? PublicationYear,
    string? Category,
    string? Description);

// --- copies (egzemplarze) ---------------------------------------------------
public record CopyDto(long Id, long BookId, string InventoryNumber, string Status, string? Condition);
public record CreateCopyRequest(string InventoryNumber, string? Condition, string? Status);
public record UpdateCopyRequest(string? InventoryNumber, string? Condition, string? Status);

// --- loans ------------------------------------------------------------------
public record BorrowRequest(long BookId);
public record LoanDto(
    long Id,
    long CopyId,
    long UserId,
    long BookId,
    string BookTitle,
    DateTime BorrowedAt,
    DateTime DueDate,
    DateTime? ReturnedAt,
    string Status);

// --- reservations -----------------------------------------------------------
public record ReserveRequest(long BookId);
public record ReservationDto(
    long Id,
    long BookId,
    long UserId,
    long? CopyId,
    DateTime ReservedAt,
    DateTime? ExpiresAt,
    string Status);
public record UpdateReservationStatusRequest(string Status);
