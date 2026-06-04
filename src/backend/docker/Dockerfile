# Production image for the ASP.NET Core backend.
#
# Multi-stage build:
#   build   -- restore + publish the app with the .NET SDK
#   runtime -- minimal ASP.NET runtime that serves the published output
#
# NOTE: build with src/backend as the context so the COPY paths resolve, e.g.:
#   docker build -f docker/Dockerfile -t bookstore-backend .
# (docker-compose in the repo root already sets this context.)

# --- build ------------------------------------------------------------------
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Restore first (cached unless the project file changes).
COPY *.csproj ./
RUN dotnet restore

# Then build/publish the rest of the sources.
COPY . .
RUN dotnet publish -c Release -o /app/publish --no-restore

# --- runtime ----------------------------------------------------------------
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

# The aspnet base image already listens on 8080 (ASPNETCORE_HTTP_PORTS=8080).
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080

COPY --from=build /app/publish ./
ENTRYPOINT ["dotnet", "Backend.dll"]