using BookStore.Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace BookStore.Backend.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Book> Books => Set<Book>();
    public DbSet<BookCopy> BookCopies => Set<BookCopy>();
    public DbSet<Loan> Loans => Set<Loan>();
    public DbSet<Reservation> Reservations => Set<Reservation>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Enum-to-PG-enum mapping is configured via npgsql.MapEnum<T>() in
        // Program.cs (UseNpgsql options), which maps the CLR enum properties to
        // the existing PostgreSQL enum types.
        base.OnModelCreating(modelBuilder);
    }
}
