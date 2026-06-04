using System.Text;
using BookStore.Backend.Auth;
using BookStore.Backend.Data;
using BookStore.Backend.Endpoints;
using BookStore.Backend.Models;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Npgsql;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// --- database ---------------------------------------------------------------
var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? "Host=localhost;Port=5432;Database=bookstore;Username=bookstore;Password=bookstore";

// Map the CLR enums to the PostgreSQL enum types at the ADO layer.
var dataSourceBuilder = new NpgsqlDataSourceBuilder(connectionString);
dataSourceBuilder.MapEnum<UserRole>();
dataSourceBuilder.MapEnum<CopyStatus>();
dataSourceBuilder.MapEnum<LoanStatus>();
dataSourceBuilder.MapEnum<ReservationStatus>();
var dataSource = dataSourceBuilder.Build();

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(dataSource, npgsql =>
    {
        // EF-level enum mapping: maps the CLR enum *properties* in the model to
        // the PG enum types (the data-source MapEnum above handles ADO I/O).
        npgsql.MapEnum<UserRole>("user_role");
        npgsql.MapEnum<CopyStatus>("copy_status");
        npgsql.MapEnum<LoanStatus>("loan_status");
        npgsql.MapEnum<ReservationStatus>("reservation_status");
    }).UseSnakeCaseNamingConvention());

// --- auth -------------------------------------------------------------------
var jwtKey = builder.Configuration["Jwt:Key"] ?? AuthDefaults.DevKey;
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? AuthDefaults.Issuer;

builder.Services.AddSingleton<TokenService>();
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,
            ValidateAudience = false,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateLifetime = true,
        };
    });
builder.Services.AddAuthorization(options =>
    options.AddPolicy(AuthDefaults.AdminPolicy, policy => policy.RequireRole("admin")));

// --- misc -------------------------------------------------------------------
builder.Services.AddHealthChecks();

// DEV toggles development-only features (see envs/.backend.env -> DEV=true/false).
var dev = builder.Configuration.GetValue<bool>("DEV");
if (dev)
{
    builder.Services.AddOpenApi();
}

var app = builder.Build();

app.UseAuthentication();
app.UseAuthorization();

// Liveness probe.
app.MapHealthChecks("/health");

// Feature endpoints.
app.MapAuthEndpoints();
app.MapUserEndpoints();
app.MapBookEndpoints();
app.MapCopyEndpoints();
app.MapLoanEndpoints();
app.MapReservationEndpoints();

if (dev)
{
    app.MapOpenApi();                    // OpenAPI document at /openapi/v1.json
    app.MapScalarApiReference("/docs");  // interactive API docs UI at /docs
}

app.Run();
