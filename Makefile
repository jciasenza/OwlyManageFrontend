# Makefile for building and deploying the CRA app to S3 (+ optional CloudFront invalidation)
# Usage examples:
#   make build
#   make deploy                    # deploy to root (main)
#   make deploy PREFIX=dev/        # deploy to dev/ prefix
#   make deploy PREFIX=dev DIST_ID=E123ABC456789  # deploy to dev/ and invalidate CloudFront
#   make deploy INVALIDATE=0       # skip invalidation even if DIST_ID is set

SHELL := /bin/bash
.SHELLFLAGS := -eo pipefail -c

# Config
AWS_REGION ?= us-east-1
BUCKET ?= owly-frontend
BUILD_DIR ?= build
PREFIX ?=
# CloudFront distribution ID (optional)
DIST_ID ?=
# Set to 0 to skip invalidation even if DIST_ID is provided
INVALIDATE ?= 1

# Internal helpers
_normalize_prefix = 'PREF="$(PREFIX)"; if [[ -n "$$PREF" && "$$PREF" != */ ]]; then PREF="$$PREF/"; fi; echo -n "$$PREF"'

.PHONY: help
help:
	@echo "Targets:"
	@echo "  install             - npm ci"
	@echo "  build               - npm run build"
	@echo "  sync                - Upload $(BUILD_DIR) => s3://$(BUCKET)/$$( $( _normalize_prefix ) )"
	@echo "  invalidate          - CloudFront invalidation if DIST_ID is set"
	@echo "  deploy              - build + sync + invalidate"
	@echo "Variables:"
	@echo "  AWS_REGION=$(AWS_REGION)"
	@echo "  BUCKET=$(BUCKET)"
	@echo "  BUILD_DIR=$(BUILD_DIR)"
	@echo "  PREFIX='$(PREFIX)' (normalized to ensure trailing / when non-empty)"
	@echo "  DIST_ID=$(DIST_ID) (CloudFront distribution; optional)"
	@echo "  INVALIDATE=$(INVALIDATE) (1=do, 0=skip)"

.PHONY: install
install:
	@command -v npm >/dev/null || { echo "npm not found"; exit 127; }
	npm ci

.PHONY: build
build: install
	npm run build

.PHONY: sync
sync:
	@command -v aws >/dev/null || { echo "aws CLI not found"; exit 127; }
	PREF=$$($( _normalize_prefix )); \
	echo "Syncing to s3://$(BUCKET)/$$PREF"; \
	aws s3 sync "$(BUILD_DIR)" "s3://$(BUCKET)/$$PREF" \
		--region "$(AWS_REGION)" \
		--delete \
		--acl public-read \
		--cache-control "public, max-age=31536000" \
		--exclude index.html; \
	echo "Uploading index.html with no-cache"; \
	aws s3 cp "$(BUILD_DIR)/index.html" "s3://$(BUCKET)/$${PREF}index.html" \
		--region "$(AWS_REGION)" \
		--acl public-read \
		--cache-control "no-cache, no-store, must-revalidate"

.PHONY: invalidate
invalidate:
	@if [[ -z "$(DIST_ID)" || "$(INVALIDATE)" != "1" ]]; then \
		echo "Skipping CloudFront invalidation (DIST_ID empty or INVALIDATE=$(INVALIDATE))"; \
		exit 0; \
	fi
	@command -v aws >/dev/null || { echo "aws CLI not found"; exit 127; }
	PREF=$$($( _normalize_prefix )); \
	if [[ -n "$$PREF" ]]; then PATHS="/$$PREF*"; else PATHS="/*"; fi; \
	echo "Invalidating distribution $(DIST_ID) paths: $$PATHS"; \
	aws cloudfront create-invalidation \
		--region "$(AWS_REGION)" \
		--distribution-id "$(DIST_ID)" \
		--paths "$$PATHS"

.PHONY: deploy
deploy: build sync invalidate
