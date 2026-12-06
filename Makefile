# Shortcuts for the npm and Docker Compose commands in README.md. Each target is
# one command, so everything also works without make.
# GNU make on Linux and macOS; on Windows: `winget install ezwinports.make`,
# Git Bash or WSL.

ifeq ($(OS),Windows_NT)
# cmd.exe resolves npm.cmd and npx.cmd; recipes below avoid shell-specific syntax.
SHELL := cmd.exe
.SHELLFLAGS := /c
endif

COMPOSE := docker compose

.DEFAULT_GOAL := help
.PHONY: help install dev test check build preview clean up down docker-test prod reset

help:
	@echo Pokemon Battle - make targets
	@echo With Node 22.12 or newer:
	@echo   make install - install dependencies with npm ci
	@echo   make dev - dev server at http://localhost:5173
	@echo   make test - unit tests
	@echo   make check - type-check and unit tests
	@echo   make build - production build into dist/
	@echo   make preview - serve dist/ at http://localhost:4173
	@echo   make clean - remove dist/
	@echo With Docker only:
	@echo   make up - dev server in Docker at http://localhost:5173
	@echo   make docker-test - unit tests in Docker
	@echo   make prod - production build behind nginx at http://localhost:8080
	@echo   make down - stop the containers
	@echo   make reset - stop and remove containers, volumes and local images

install:
	npm ci

dev:
	npm run dev

test:
	npm test

check:
	npm run check

build:
	npm run build

preview:
	npm run preview

clean:
	node -e "require('fs').rmSync('dist', { recursive: true, force: true })"

up:
	$(COMPOSE) up --build dev

docker-test:
	$(COMPOSE) run --rm --build dev npm test

prod:
	$(COMPOSE) --profile prod up --build web

down:
	$(COMPOSE) --profile prod down

reset:
	$(COMPOSE) --profile prod down --volumes --rmi local
