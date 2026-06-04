using BookStore.Backend.Auth;
using BookStore.Backend.Data;
using BookStore.Backend.Dtos;
using BookStore.Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace BookStore.Backend.Endpoints;

// System User Management (admin only): list/create/update/delete users,
// including granting the admin role. Also exposes /users/me for the caller.
public static class UserEndpoints
{
    public static void MapUserEndpoints(this IEndpointRouteBuilder app)
    {
        var me = app.MapGroup("/users").WithTags("Users").RequireAuthorization();

        // The current user's own profile.
        me.MapGet("/me", async (System.Security.Claims.ClaimsPrincipal principal, AppDbContext db) =>
        {
            var id = principal.GetUserId();
            if (id is null) return Results.Unauthorized();
            var user = await db.Users.FindAsync(id.Value);
            return user is null ? Results.NotFound() : Results.Ok(user.ToDto());
        });

        var admin = app.MapGroup("/users").WithTags("Users")
            .RequireAuthorization(AuthDefaults.AdminPolicy);

        admin.MapGet("/", async (AppDbContext db) =>
        {
            var users = await db.Users.OrderBy(u => u.Id).ToListAsync();
            return Results.Ok(users.Select(u => u.ToDto()));
        });

        admin.MapGet("/{id:long}", async (long id, AppDbContext db) =>
        {
            var user = await db.Users.FindAsync(id);
            return user is null ? Results.NotFound() : Results.Ok(user.ToDto());
        });

        admin.MapPost("/", async (CreateUserRequest req, AppDbContext db) =>
        {
            if (string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Password))
                return Results.BadRequest("Email and password are required.");

            var role = UserRole.User;
            if (!string.IsNullOrWhiteSpace(req.Role) && !Mapping.TryParse(req.Role, out role))
                return Results.BadRequest($"Invalid role '{req.Role}'.");

            var email = req.Email.Trim().ToLowerInvariant();
            if (await db.Users.AnyAsync(u => u.Email == email))
                return Results.Conflict("A user with this email already exists.");

            var user = new User
            {
                Email = email,
                PasswordHash = PasswordHasher.Hash(req.Password),
                FullName = req.FullName,
                Role = role,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
            };
            db.Users.Add(user);
            await db.SaveChangesAsync();
            return Results.Created($"/users/{user.Id}", user.ToDto());
        });

        admin.MapPut("/{id:long}", async (long id, UpdateUserRequest req, AppDbContext db) =>
        {
            var user = await db.Users.FindAsync(id);
            if (user is null) return Results.NotFound();

            if (req.FullName is not null) user.FullName = req.FullName;
            if (req.IsActive is not null) user.IsActive = req.IsActive.Value;
            if (!string.IsNullOrEmpty(req.Password)) user.PasswordHash = PasswordHasher.Hash(req.Password);
            if (!string.IsNullOrWhiteSpace(req.Role))
            {
                if (!Mapping.TryParse<UserRole>(req.Role, out var role))
                    return Results.BadRequest($"Invalid role '{req.Role}'.");
                user.Role = role;
            }
            user.UpdatedAt = DateTime.UtcNow;

            await db.SaveChangesAsync();
            return Results.Ok(user.ToDto());
        });

        admin.MapDelete("/{id:long}", async (long id, AppDbContext db) =>
        {
            var user = await db.Users.FindAsync(id);
            if (user is null) return Results.NotFound();

            db.Users.Remove(user);
            try
            {
                await db.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                return Results.Conflict("Cannot delete a user that has loans.");
            }
            return Results.NoContent();
        });
    }
}
