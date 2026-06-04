using BookStore.Backend.Auth;
using BookStore.Backend.Data;
using BookStore.Backend.Dtos;
using BookStore.Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace BookStore.Backend.Endpoints;

// Viewing the book catalog + viewing book details (any logged-in user),
// and Book Database Management (admin CRUD).
public static class BookEndpoints
{
    public static void MapBookEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/books").WithTags("Books").RequireAuthorization();

        // --- catalog (authenticated users) ---
        group.MapGet("/", async (AppDbContext db, string? search, string? category) =>
        {
            var query = db.Books.Include(b => b.Copies).AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = $"%{search.Trim()}%";
                query = query.Where(b =>
                    EF.Functions.ILike(b.Title, term) || EF.Functions.ILike(b.Author, term));
            }
            if (!string.IsNullOrWhiteSpace(category))
                query = query.Where(b => b.Category == category);

            var books = await query.OrderBy(b => b.Title).ToListAsync();
            return Results.Ok(books.Select(b => b.ToDto()));
        });

        group.MapGet("/{id:long}", async (long id, AppDbContext db) =>
        {
            var book = await db.Books.Include(b => b.Copies)
                .FirstOrDefaultAsync(b => b.Id == id);
            return book is null ? Results.NotFound() : Results.Ok(book.ToDetailDto());
        });

        // --- management (admin only) ---
        group.MapPost("/", async (CreateBookRequest req, AppDbContext db) =>
        {
            var book = new Book
            {
                Title = req.Title,
                Author = req.Author,
                Isbn = req.Isbn,
                Publisher = req.Publisher,
                PublicationYear = req.PublicationYear,
                Category = req.Category,
                Description = req.Description,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
            };
            db.Books.Add(book);
            await db.SaveChangesAsync();
            return Results.Created($"/books/{book.Id}", book.ToDetailDto());
        }).RequireAuthorization(AuthDefaults.AdminPolicy);

        group.MapPut("/{id:long}", async (long id, UpdateBookRequest req, AppDbContext db) =>
        {
            var book = await db.Books.Include(b => b.Copies).FirstOrDefaultAsync(b => b.Id == id);
            if (book is null) return Results.NotFound();

            book.Title = req.Title;
            book.Author = req.Author;
            book.Isbn = req.Isbn;
            book.Publisher = req.Publisher;
            book.PublicationYear = req.PublicationYear;
            book.Category = req.Category;
            book.Description = req.Description;
            book.UpdatedAt = DateTime.UtcNow;

            await db.SaveChangesAsync();
            return Results.Ok(book.ToDetailDto());
        }).RequireAuthorization(AuthDefaults.AdminPolicy);

        group.MapDelete("/{id:long}", async (long id, AppDbContext db) =>
        {
            var book = await db.Books.FindAsync(id);
            if (book is null) return Results.NotFound();

            // Copies cascade-delete in the database; an active loan references a
            // copy with ON DELETE RESTRICT, so deletion fails while a copy is out.
            db.Books.Remove(book);
            try
            {
                await db.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                return Results.Conflict("Cannot delete a book that has active loans.");
            }
            return Results.NoContent();
        }).RequireAuthorization(AuthDefaults.AdminPolicy);
    }
}
