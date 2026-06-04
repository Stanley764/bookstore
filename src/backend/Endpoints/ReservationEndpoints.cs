using System.Security.Claims;
using BookStore.Backend.Auth;
using BookStore.Backend.Data;
using BookStore.Backend.Dtos;
using BookStore.Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace BookStore.Backend.Endpoints;

// Managing Reservations. Users place/cancel their own holds; admins see all
// and drive the reservation lifecycle (pending -> ready -> fulfilled/etc.).
public static class ReservationEndpoints
{
    private const int PickupDays = 3;

    public static void MapReservationEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/reservations").WithTags("Reservations").RequireAuthorization();

        // Place a reservation on a book.
        group.MapPost("/", async (ReserveRequest req, ClaimsPrincipal principal, AppDbContext db) =>
        {
            var userId = principal.GetUserId();
            if (userId is null) return Results.Unauthorized();

            if (!await db.Books.AnyAsync(b => b.Id == req.BookId))
                return Results.NotFound("Book not found.");

            var reservation = new Reservation
            {
                BookId = req.BookId,
                UserId = userId.Value,
                ReservedAt = DateTime.UtcNow,
                Status = ReservationStatus.Pending,
            };
            db.Reservations.Add(reservation);
            await db.SaveChangesAsync();
            return Results.Created($"/reservations/{reservation.Id}", reservation.ToDto());
        });

        // The caller's own reservations.
        group.MapGet("/me", async (ClaimsPrincipal principal, AppDbContext db) =>
        {
            var userId = principal.GetUserId();
            if (userId is null) return Results.Unauthorized();

            var items = await db.Reservations
                .Where(r => r.UserId == userId.Value)
                .OrderByDescending(r => r.ReservedAt)
                .ToListAsync();
            return Results.Ok(items.Select(r => r.ToDto()));
        });

        // Cancel a reservation (owner or admin). Releases any held copy.
        group.MapDelete("/{id:long}", async (long id, ClaimsPrincipal principal, AppDbContext db) =>
        {
            var userId = principal.GetUserId();
            if (userId is null) return Results.Unauthorized();

            var reservation = await db.Reservations.Include(r => r.Copy)
                .FirstOrDefaultAsync(r => r.Id == id);
            if (reservation is null) return Results.NotFound();

            if (reservation.UserId != userId.Value && !principal.IsAdmin())
                return Results.Forbid();

            ReleaseHeldCopy(reservation);
            reservation.Status = ReservationStatus.Cancelled;
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        var admin = app.MapGroup("/reservations").WithTags("Reservations")
            .RequireAuthorization(AuthDefaults.AdminPolicy);

        // All reservations (admin), optionally filtered by status.
        admin.MapGet("/", async (AppDbContext db, string? status) =>
        {
            var query = db.Reservations.AsQueryable();
            if (!string.IsNullOrWhiteSpace(status))
            {
                if (!Mapping.TryParse<ReservationStatus>(status, out var parsed))
                    return Results.BadRequest($"Invalid status '{status}'.");
                query = query.Where(r => r.Status == parsed);
            }
            var items = await query.OrderByDescending(r => r.ReservedAt).ToListAsync();
            return Results.Ok(items.Select(r => r.ToDto()));
        });

        // Drive the reservation status (admin). Moving to 'ready' holds an
        // available copy; cancelling/expiring releases a held copy.
        admin.MapPut("/{id:long}/status", async (long id, UpdateReservationStatusRequest req, AppDbContext db) =>
        {
            if (!Mapping.TryParse<ReservationStatus>(req.Status, out var status))
                return Results.BadRequest($"Invalid status '{req.Status}'.");

            var reservation = await db.Reservations.Include(r => r.Copy)
                .FirstOrDefaultAsync(r => r.Id == id);
            if (reservation is null) return Results.NotFound();

            var now = DateTime.UtcNow;
            switch (status)
            {
                case ReservationStatus.Ready when reservation.CopyId is null:
                    var copy = await db.BookCopies
                        .Where(c => c.BookId == reservation.BookId && c.Status == CopyStatus.Available)
                        .OrderBy(c => c.Id)
                        .FirstOrDefaultAsync();
                    if (copy is null)
                        return Results.Conflict("No available copy to hold for this reservation.");
                    copy.Status = CopyStatus.Reserved;
                    copy.UpdatedAt = now;
                    reservation.CopyId = copy.Id;
                    reservation.ExpiresAt = now.AddDays(PickupDays);
                    break;

                case ReservationStatus.Cancelled:
                case ReservationStatus.Expired:
                    ReleaseHeldCopy(reservation);
                    break;
            }

            reservation.Status = status;
            await db.SaveChangesAsync();
            return Results.Ok(reservation.ToDto());
        });
    }

    // Return a copy that was being held for this reservation back to circulation.
    private static void ReleaseHeldCopy(Reservation reservation)
    {
        if (reservation.Copy is { Status: CopyStatus.Reserved })
        {
            reservation.Copy.Status = CopyStatus.Available;
            reservation.Copy.UpdatedAt = DateTime.UtcNow;
        }
        reservation.CopyId = null;
        reservation.ExpiresAt = null;
    }
}
