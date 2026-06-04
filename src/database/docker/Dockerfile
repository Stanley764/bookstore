# PostgreSQL database for the book lending (wypożyczalnia książek) system.
#
# Scripts placed in /docker-entrypoint-initdb.d/ are executed automatically by
# the official postgres image the first time the container starts with an empty
# data directory (i.e. when the database is first created).
FROM postgres:16-alpine

# Default connection settings. Override these at runtime
# (e.g. via docker-compose `environment:` or `-e` flags).
ENV POSTGRES_DB=bookstore
ENV POSTGRES_USER=bookstore
ENV POSTGRES_PASSWORD=bookstore

# Copy init scripts. Files run in alphabetical order, hence the numeric prefix:
# 01-schema.sql builds the schema, then 02-seed.sql loads the synthetic seed
# data (a plain SQL script the entrypoint runs with psql -- no shell/loader).
# Regenerate 02-seed.sql with data/generation.py before building.
#
# NOTE: build with src/database as the context so this path resolves, e.g.:
#   docker build -f docker/Dockerfile -t bookstore-db .
COPY init/ /docker-entrypoint-initdb.d/

EXPOSE 5432