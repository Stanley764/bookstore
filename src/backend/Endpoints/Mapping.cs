using BookStore.Backend.Dtos;
using BookStore.Backend.Models;

namespace BookStore.Backend.Endpoints;

/// <summary>Entity -> DTO projections and enum string helpers.</summary>
public static class Mapping
{
    public static string Str<T>(this T value) where T : struct, Enum
        => value.ToString().ToLowerInvariant();

    public static bool TryParse<T>(string? value, out T result) where T : struct, Enum
        => Enum.TryParse(value, ignoreCase: true, out result)
           && Enum.IsDefined(result);

    public static UserDto ToDto(this User u) =>
        new(u.Id, u.Email, u.FullName, u.Role.Str(), u.IsActive, u.CreatedAt);

    public static CopyDto ToDto(this BookCopy c) =>
        new(c.Id, c.BookId, c.InventoryNumber, c.Status.Str(), c.Condition);

    public static BookDto ToDto(this Book b) =>
        new(b.Id, b.Title, b.Author, b.Isbn, b.Publisher, b.PublicationYear,
            b.Category, b.Description,
            b.Copies.Count,
            b.Copies.Count(c => c.Status == CopyStatus.Available));

    public static BookDetailDto ToDetailDto(this Book b) =>
        new(b.Id, b.Title, b.Author, b.Isbn, b.Publisher, b.PublicationYear,
            b.Category, b.Description,
            b.Copies.Count,
            b.Copies.Count(c => c.Status == CopyStatus.Available),
            b.Copies.OrderBy(c => c.Id).Select(c => c.ToDto()).ToList());

    public static LoanDto ToDto(this Loan l) =>
        new(l.Id, l.CopyId, l.UserId,
            l.Copy?.BookId ?? 0,
            l.Copy?.Book?.Title ?? string.Empty,
            l.BorrowedAt, l.DueDate, l.ReturnedAt, l.Status.Str());

    public static ReservationDto ToDto(this Reservation r) =>
        new(r.Id, r.BookId, r.UserId, r.CopyId, r.ReservedAt, r.ExpiresAt, r.Status.Str());
}
