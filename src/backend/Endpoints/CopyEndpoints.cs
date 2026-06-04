using BookStore.Backend.Auth;
using BookStore.Backend.Data;
using BookStore.Backend.Dtos;
using BookStore.Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace BookStore.Backend.Endpoints;

// Item Management (egzemplarze): whether a book is currently available for
// borrowing. Listing is open to any logged-in user; mutations are admin-only.
public static class CopyEndpoints
{
    public static void MapCopyEndpoints(this IEndpointRouteBuilder app)
    {
        var books = app.MapGroup("/books").WithTags("Copies").RequireAuthorization();

        // List the copies of a book.
        books.MapGet("/{bookId:long}/copies", async (long bookId, AppDbContext db) =>
        {
            if (!await db.Books.AnyAsync(b => b.Id == bookId))
                return Results.NotFound();

            var copies = await db.BookCopies
                .Where(c => c.BookId == bookId)
                .OrderBy(c => c.Id)
                .ToListAsync();
            return Results.Ok(copies.Select(c => c.ToDto()));
        });

        // Add a copy to a book.
        books.MapPost("/{bookId:long}/copies", async (long bookId, CreateCopyRequest req, AppDbContext db) =>
        {
            if (!await db.Books.AnyAsync(b => b.Id == bookId))
                return Results.NotFound();

            var status = CopyStatus.Available;
            if (!string.IsNullOrWhiteSpace(req.Status) && !Mapping.TryParse(req.Status, out status))
                return Results.BadRequest($"Invalid status '{req.Status}'.");

            var copy = new BookCopy
            {
                BookId = bookId,
                InventoryNumber = req.InventoryNumber,
                Status = status,
                Condition = req.Condition,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
            };
            db.BookCopies.Add(copy);
            try
            {
                await db.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                return Results.Conflict("Inventory number must be unique.");
            }
            return Results.Created($"/books/{bookId}/copies/{copy.Id}", copy.ToDto());
        }).RequireAuthorization(AuthDefaults.AdminPolicy);

        var copies = app.MapGroup("/copies").WithTags("Copies")
            .RequireAuthorization(AuthDefaults.AdminPolicy);

        // Update a copy -- including its availability status.
        copies.MapPut("/{id:long}", async (long id, UpdateCopyRequest req, AppDbContext db) =>
        {
            var copy = await db.BookCopies.FindAsync(id);
            if (copy is null) return Results.NotFound();

            if (req.InventoryNumber is not null) copy.InventoryNumber = req.InventoryNumber;
            if (req.Condition is not null) copy.Condition = req.Condition;
            if (!string.IsNullOrWhiteSpace(req.Status))
            {
                if (!Mapping.TryParse<CopyStatus>(req.Status, out var status))
                    return Results.BadRequest($"Invalid status '{req.Status}'.");
                copy.Status = status;
            }
            copy.UpdatedAt = DateTime.UtcNow;

            await db.SaveChangesAsync();
            return Results.Ok(copy.ToDto());
        });

        copies.MapDelete("/{id:long}", async (long id, AppDbContext db) =>
        {
            var copy = await db.BookCopies.FindAsync(id);
            if (copy is null) return Results.NotFound();

            db.BookCopies.Remove(copy);
            try
            {
                await db.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                return Results.Conflict("Cannot delete a copy that has loans.");
            }
            return Results.NoContent();
        });
    }
}
