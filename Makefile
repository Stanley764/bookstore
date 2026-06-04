.PHONY: build up up-logs

# Build the database and frontend images.
build:
	docker compose build

# Start the stack in the background (detached).
up:
	docker compose build
	docker compose up -d

# Start the stack in the foreground, streaming logs until Ctrl+C.
up-logs:
	docker compose build
	docker compose up