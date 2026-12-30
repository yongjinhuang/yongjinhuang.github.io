# ==============================================================================
# Personal Portfolio & 3D Cyber-Studio Makefile
# Frontend: Next.js 16 + pnpm | Python: uv | 3D Assets: Blender CLI
# ==============================================================================

.DEFAULT_GOAL := help
SHELL := /usr/bin/env bash
.SHELLFLAGS := -eu -o pipefail -c

# Tool binaries (override via CLI, e.g. `make blender-build BLENDER=/path/to/blender`)
PNPM ?= pnpm
UV ?= uv
UVX ?= uvx
DOCKER ?= docker
BLENDER ?= $(shell command -v blender 2>/dev/null || echo /Applications/Blender.app/Contents/MacOS/blender)

# Python & Blender configuration
PYTHON_VERSION ?= 3.13
PY_SCRIPTS_DIR := scripts
BLENDER_SCRIPT := scripts/blender/build_cyber_studio.py
OG_SCRIPT := scripts/generate-og-image.py

# 3D Studio build parameters (override via CLI, e.g. `make blender-build AO_RES=2048 AO_SAMPLES=64`)
GLB_OUT ?= public/models/cyber-studio.glb
BLEND_OUT ?= /tmp/cyber-studio.blend
AO_RES ?= 1024
AO_SAMPLES ?= 32

# Docker configuration
DOCKER_IMAGE ?= portfolio:local
DOCKER_PORT ?= 8080

.PHONY: help \
	install py-venv setup \
	dev build preview deploy \
	lint lint-fix typecheck format format-check test verify-glossaries check \
	py-syntax py-lint py-lint-fix py-format py-format-check py-check check-all \
	blender-build blender-fast blender-blend blender-open blender-info \
	og-image fonts \
	docker-build docker-run \
	clean clean-all \
	_check-uv _check-blender

##@ General

help: ## Show this help message
	@awk 'BEGIN {FS = ":.*##"; printf "\nUsage:\n  make \033[36m<target>\033[0m [VAR=value]\n"} \
		/^[a-zA-Z0-9_-]+:.*?##/ { printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2 } \
		/^##@/ { printf "\n\033[1m%s\033[0m\n", substr($$0, 5) } ' $(MAKEFILE_LIST)
	@printf "\nKey Variables:\n"
	@printf "  %-20s %s\n" "BLENDER" "$(BLENDER)"
	@printf "  %-20s %s\n" "GLB_OUT" "$(GLB_OUT)"
	@printf "  %-20s %s\n" "BLEND_OUT" "$(BLEND_OUT)"
	@printf "  %-20s %s (samples: %s)\n" "AO_RES" "$(AO_RES)" "$(AO_SAMPLES)"
	@printf "  %-20s %s\n\n" "PYTHON_VERSION" "$(PYTHON_VERSION)"

# ------------------------------------------------------------------------------
# Internal prerequisite checks
# ------------------------------------------------------------------------------

_check-uv:
	@command -v "$(UV)" >/dev/null 2>&1 || { \
		echo "Error: 'uv' not found in PATH. Install via https://docs.astral.sh/uv/" >&2; \
		exit 1; \
	}

_check-blender:
	@command -v "$(BLENDER)" >/dev/null 2>&1 || [ -x "$(BLENDER)" ] || { \
		echo "Error: Blender executable not found ($(BLENDER))." >&2; \
		echo "Install Blender or pass BLENDER=/path/to/blender." >&2; \
		exit 1; \
	}

##@ Setup

install: ## Install Node.js dependencies from pnpm-lock.yaml
	$(PNPM) install --frozen-lockfile

py-venv: _check-uv ## Create uv-managed .venv with Pillow, NumPy, Ruff & Blender stubs (IDE support)
	$(UV) venv --python $(PYTHON_VERSION) .venv
	$(UV) pip install --python .venv pillow numpy ruff fake-bpy-module-latest

setup: install py-venv ## Run full local setup (Node.js deps + Python .venv)

##@ Frontend (Next.js / pnpm)

dev: ## Start Next.js development server
	$(PNPM) dev

build: ## Build static export to ./out (includes scripts/postbuild.js)
	$(PNPM) build

preview: ## Preview static export locally via serve
	$(PNPM) preview

deploy: ## Legacy manual publish of ./out to gh-pages branch
	$(PNPM) deploy

##@ Frontend Quality & CI

lint: ## Run ESLint across the frontend codebase
	$(PNPM) lint

lint-fix: ## Auto-fix ESLint issues
	$(PNPM) lint:fix

typecheck: ## Run TypeScript type checking (tsc --noEmit)
	$(PNPM) typecheck

format: ## Format TS/JS/JSON/MD files with Prettier
	$(PNPM) format

format-check: ## Check Prettier formatting
	$(PNPM) format:check

test: ## Run Node native unit tests
	$(PNPM) test

verify-glossaries: ## Validate all vault glossary.json files
	$(PNPM) run verify:glossaries

check: lint typecheck format-check test verify-glossaries build ## Run full frontend CI pipeline

##@ Python Tooling (uv)

py-syntax: _check-uv ## Parse-check all Python scripts via uv without writing __pycache__
	$(UV) run --no-project --python $(PYTHON_VERSION) python -c \
		"import ast, pathlib; files = sorted(pathlib.Path('$(PY_SCRIPTS_DIR)').rglob('*.py')); [ast.parse(p.read_text(encoding='utf-8'), filename=str(p)) for p in files]; print(f'Python syntax OK ({len(files)} files)')"

py-lint: _check-uv ## Lint Python scripts with Ruff via uvx
	$(UVX) ruff check $(PY_SCRIPTS_DIR)

py-lint-fix: _check-uv ## Auto-fix Python lint issues with Ruff via uvx
	$(UVX) ruff check --fix $(PY_SCRIPTS_DIR)

py-format: _check-uv ## Format Python scripts with Ruff via uvx
	$(UVX) ruff format $(PY_SCRIPTS_DIR)

py-format-check: _check-uv ## Check Python formatting with Ruff via uvx
	$(UVX) ruff format --check $(PY_SCRIPTS_DIR)

py-check: py-syntax py-lint py-format-check ## Run Python syntax, lint, and format checks

check-all: check py-check ## Run both frontend CI and Python checks

##@ 3D Studio (Blender)

blender-build: _check-blender ## Build & export cyber-studio.glb with Cycles AO bake (Draco + WebP)
	"$(BLENDER)" --background --factory-startup --python $(BLENDER_SCRIPT) -- \
		--out $(GLB_OUT) \
		--ao-res $(AO_RES) \
		--ao-samples $(AO_SAMPLES)

blender-fast: _check-blender ## Fast rebuild of cyber-studio.glb without Cycles AO baking
	"$(BLENDER)" --background --factory-startup --python $(BLENDER_SCRIPT) -- \
		--out $(GLB_OUT) \
		--no-ao

blender-blend: _check-blender ## Build cyber-studio.glb and save inspectable .blend file (BLEND_OUT)
	"$(BLENDER)" --background --factory-startup --python $(BLENDER_SCRIPT) -- \
		--out $(GLB_OUT) \
		--save-blend $(BLEND_OUT) \
		--ao-res $(AO_RES) \
		--ao-samples $(AO_SAMPLES)

blender-open: blender-blend ## Build .blend snapshot and open it in Blender GUI
	"$(BLENDER)" "$(BLEND_OUT)"

blender-info: _check-blender ## Print Blender version and current GLB asset size
	@echo "Blender: $(BLENDER)"
	@"$(BLENDER)" --version | head -n 1
	@if [ -f "$(GLB_OUT)" ]; then \
		ls -lh "$(GLB_OUT)"; \
	else \
		echo "GLB not found: $(GLB_OUT)"; \
	fi

##@ Assets

og-image: _check-uv ## Regenerate public/og-image.png via uv + Pillow
	$(UV) run --no-project --python $(PYTHON_VERSION) --with pillow $(OG_SCRIPT)

fonts: ## Download self-hosted web & PDF fonts to public/fonts/
	./download-fonts.sh

##@ Docker

docker-build: ## Build multi-stage Nginx Docker image
	$(DOCKER) build -t $(DOCKER_IMAGE) .

docker-run: ## Run Docker container on localhost (default port 8080 via DOCKER_PORT)
	$(DOCKER) run --rm -p $(DOCKER_PORT):80 $(DOCKER_IMAGE)

##@ Cleanup

clean: ## Remove Next.js build outputs and Python bytecode caches
	rm -rf .next out tsconfig.tsbuildinfo
	find $(PY_SCRIPTS_DIR) -type d -name "__pycache__" -prune -exec rm -rf {} +
	find $(PY_SCRIPTS_DIR) -type f -name "*.py[cod]" -delete

clean-all: clean ## Remove build outputs, Python caches, .venv, and temporary .blend
	rm -rf .venv "$(BLEND_OUT)"
