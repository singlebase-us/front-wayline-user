.PHONY: help install check build preview cloudflare-whoami deploy-dry-run deploy

PNPM ?= pnpm
PACKAGE ?= front-wayline-user
RUN = $(PNPM) --filter $(PACKAGE)
WRANGLER = $(RUN) exec wrangler
CLOUDFLARE_ENV_FILE ?= ../back-wayline-ts/.env.dev
WAYLINE_CLOUDFLARE_ACCOUNT_ID := cc4506e7d5c59bb8eb28efc7c0cac654

help:
	@printf '%s\n' \
		'make install              Install dependencies with the pnpm package filter' \
		'make check                Run typecheck, lint, tests, and production build' \
		'make build                Build the production site into dist/' \
		'make preview              Preview the Cloudflare Worker locally' \
		'make cloudflare-whoami    Verify the Wayline Cloudflare credentials' \
		'make deploy-dry-run       Build and validate the Cloudflare bundle without deploying' \
		'make deploy               Build and deploy with the Wayline Cloudflare account'

install:
	$(PNPM) --filter $(PACKAGE) install

check:
	$(RUN) check

build:
	$(RUN) build

preview: build
	$(WRANGLER) dev

cloudflare-whoami:
	@$(call run_with_wayline_cloudflare,$(WRANGLER) whoami)

deploy-dry-run: build
	@$(call run_with_wayline_cloudflare,$(WRANGLER) deploy --dry-run)

deploy: build
	@$(call run_with_wayline_cloudflare,$(WRANGLER) deploy)

define run_with_wayline_cloudflare
	if [ ! -f "$(CLOUDFLARE_ENV_FILE)" ]; then \
		echo "Wayline Cloudflare credentials not found: $(CLOUDFLARE_ENV_FILE)" >&2; \
		exit 1; \
	fi; \
	. "$(CLOUDFLARE_ENV_FILE)"; \
	if [ "$${CLOUDFLARE_ACCOUNT_ID:-}" != "$(WAYLINE_CLOUDFLARE_ACCOUNT_ID)" ]; then \
		echo "Refusing to deploy: CLOUDFLARE_ACCOUNT_ID is not the Wayline account." >&2; \
		exit 1; \
	fi; \
	if [ -z "$${CLOUDFLARE_API_TOKEN:-}" ]; then \
		echo "Refusing to deploy: CLOUDFLARE_API_TOKEN is missing." >&2; \
		exit 1; \
	fi; \
	CLOUDFLARE_ACCOUNT_ID="$$CLOUDFLARE_ACCOUNT_ID" \
	CLOUDFLARE_API_TOKEN="$$CLOUDFLARE_API_TOKEN" \
	$(1)
endef
