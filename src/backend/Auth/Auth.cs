using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using BookStore.Backend.Models;
using Microsoft.IdentityModel.Tokens;

namespace BookStore.Backend.Auth;

/// <summary>Default JWT settings; overridable via configuration (Jwt:Key / Jwt:Issuer).</summary>
public static class AuthDefaults
{
    public const string DevKey = "dev-only-insecure-signing-key-change-me-please-0123456789";
    public const string Issuer = "bookstore";
    public const string AdminPolicy = "Admin";
}

/// <summary>Hashes and verifies passwords with BCrypt.</summary>
public static class PasswordHasher
{
    public static string Hash(string password) => BCrypt.Net.BCrypt.HashPassword(password);

    public static bool Verify(string password, string hash)
    {
        try
        {
            return BCrypt.Net.BCrypt.Verify(password, hash);
        }
        catch
        {
            // Malformed/placeholder hash in the database -> treat as no match.
            return false;
        }
    }
}

/// <summary>Issues signed JWTs carrying the user's id, email, name and role.</summary>
public class TokenService(IConfiguration config)
{
    public string Create(User user)
    {
        var key = config["Jwt:Key"] ?? AuthDefaults.DevKey;
        var issuer = config["Jwt:Issuer"] ?? AuthDefaults.Issuer;

        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)),
            SecurityAlgorithms.HmacSha256);

        Claim[] claims =
        [
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.Role, user.Role.ToString().ToLowerInvariant()),
        ];

        var token = new JwtSecurityToken(
            issuer: issuer,
            claims: claims,
            expires: DateTime.UtcNow.AddHours(8),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}

public static class ClaimsPrincipalExtensions
{
    /// <summary>The authenticated user's id, or null when unauthenticated.</summary>
    public static long? GetUserId(this ClaimsPrincipal principal)
    {
        var value = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        return long.TryParse(value, out var id) ? id : null;
    }

    public static bool IsAdmin(this ClaimsPrincipal principal) => principal.IsInRole("admin");
}
