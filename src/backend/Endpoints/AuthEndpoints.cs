using BookStore.Backend.Auth;
using BookStore.Backend.Data;
using BookStore.Backend.Dtos;
using BookStore.Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace BookStore.Backend.Endpoints;

// User Login (including administrators). Registration is provided so regular
// user accounts can be created without an admin (admins are created via the
// admin-only user-management endpoints).
public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/auth").WithTags("Auth");

        group.MapPost("/register", async (RegisterRequest req, AppDbContext db, TokenService tokens) =>
        {
            if (string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Password))
                return Results.BadRequest("Email and password are required.");

            var email = req.Email.Trim().ToLowerInvariant();
            if (await db.Users.AnyAsync(u => u.Email == email))
                return Results.Conflict("A user with this email already exists.");

            var user = new User
            {
                Email = email,
                PasswordHash = PasswordHasher.Hash(req.Password),
                FullName = req.FullName,
                Role = UserRole.User,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
            };
            db.Users.Add(user);
            await db.SaveChangesAsync();

            return Results.Ok(new AuthResponse(tokens.Create(user), user.ToDto()));
        });

        group.MapPost("/login", async (LoginRequest req, AppDbContext db, TokenService tokens) =>
        {
            var email = (req.Email ?? string.Empty).Trim().ToLowerInvariant();
            var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email);

            if (user is null || !PasswordHasher.Verify(req.Password, user.PasswordHash))
                return Results.Unauthorized();

            if (!user.IsActive)
                return Results.Problem("Account is deactivated.", statusCode: StatusCodes.Status403Forbidden);

            return Results.Ok(new AuthResponse(tokens.Create(user), user.ToDto()));
        });
    }
}
