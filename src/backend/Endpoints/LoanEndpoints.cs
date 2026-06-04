using System.Security.Claims;
using BookStore.Backend.Auth;
using BookStore.Backend.Data;
using BookStore.Backend.Dtos;
using BookStore.Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace BookStore.Backend.Endpoints;

// Borrowing a book, Returning a book, and (admin) Managing Loans/Returns.
public static class LoanEndpoints
{
    private const int LoanDays = 30;

    public static void MapLoanEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/loans").WithTags("Loans").RequireAuthorization();

        // Borrow a book: reserve the first available copy for the caller.
        group.MapPost("/", async (BorrowRequest req, ClaimsPrincipal principal, AppDbContext db) =>
        {
            var userId = principal.GetUserId();
            if (userId is null) return Results.Unauthorized();

            var copy = await db.BookCopies
                .Where(c => c.BookId == req.BookId && c.Status == CopyStatus.Available)
                .OrderBy(c => c.Id)
                .FirstOrDefaultAsync();

            if (copy is null)
                return Results.Conflict("No available copy for this book.");

            var now = DateTime.UtcNow;
            var loan = new Loan
            {
                CopyId = copy.Id,
                UserId = userId.Value,
                BorrowedAt = now,
                DueDate = now.AddDays(LoanDays),
                Status = LoanStatus.Active,
            };
            copy.Status = CopyStatus.Borrowed;
            copy.UpdatedAt = now;
            db.Loans.Add(loan);

            try
            {
                await db.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                // Lost the race for this copy (its single open-loan slot is taken).
                return Results.Conflict("No available copy for this book.");
            }

            await db.Entry(loan).Reference(l => l.Copy).LoadAsync();
            await db.Entry(copy).Reference(c => c.Book).LoadAsync();
            return Results.Created($"/loans/{loan.Id}", loan.ToDto());
        });

        // Return a borrowed book. The borrower or an admin may return it.
        group.MapPost("/{id:long}/return", async (long id, ClaimsPrincipal principal, AppDbContext db) =>
        {
            var userId = principal.GetUserId();
            if (userId is null) return Results.Unauthorized();

            var loan = await db.Loans
                .Include(l => l.Copy)!.ThenInclude(c => c!.Book)
                .FirstOrDefaultAsync(l => l.Id == id);
            if (loan is null) return Results.NotFound();

            if (loan.UserId != userId.Value && !principal.IsAdmin())
                return Results.Forbid();

            if (loan.ReturnedAt is not null)
                return Results.Conflict("Loan is already returned.");

            var now = DateTime.UtcNow;
            loan.ReturnedAt = now;
            loan.Status = LoanStatus.Returned;
            if (loan.Copy is not null)
            {
                loan.Copy.Status = CopyStatus.Available;
                loan.Copy.UpdatedAt = now;
            }

            await db.SaveChangesAsync();
            return Results.Ok(loan.ToDto());
        });

        // The caller's own loans.
        group.MapGet("/me", async (ClaimsPrincipal principal, AppDbContext db) =>
        {
            var userId = principal.GetUserId();
            if (userId is null) return Results.Unauthorized();

            var loans = await db.Loans
                .Include(l => l.Copy)!.ThenInclude(c => c!.Book)
                .Where(l => l.UserId == userId.Value)
                .OrderByDescending(l => l.BorrowedAt)
                .ToListAsync();
            return Results.Ok(loans.Select(l => l.ToDto()));
        });

        // All loans (admin), optionally filtered by status and/or user.
        group.MapGet("/", async (AppDbContext db, string? status, long? userId) =>
        {
            var query = db.Loans
                .Include(l => l.Copy)!.ThenInclude(c => c!.Book)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(status))
            {
                if (!Mapping.TryParse<LoanStatus>(status, out var parsed))
                    return Results.BadRequest($"Invalid status '{status}'.");
                query = query.Where(l => l.Status == parsed);
            }
            if (userId is not null)
                query = query.Where(l => l.UserId == userId.Value);

            var loans = await query.OrderByDescending(l => l.BorrowedAt).ToListAsync();
            return Results.Ok(loans.Select(l => l.ToDto()));
        }).RequireAuthorization(AuthDefaults.AdminPolicy);
    }
}
