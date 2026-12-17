# OrbitPay Escrow Contract — Build, Test, Deploy
# Requires: stellar CLI (https://developers.stellar.org/docs/tools/developer-tools/cli/stellar-cli)
# and Rust with wasm32-unknown-unknown target:
#   rustup target add wasm32-unknown-unknown

NETWORK ?= testnet
SOURCE  ?= default          # stellar CLI identity to use for deployment

.PHONY: build test optimize deploy clean

## Build the WASM binary (unoptimized, for development)
build:
	cargo build --target wasm32-unknown-unknown --release

## Run all unit tests (no WASM — uses native Soroban test utilities)
test:
	cargo test -- --nocapture

## Optimize the WASM binary for deployment (requires wasm-opt or stellar contract optimize)
optimize: build
	stellar contract optimize \
		--wasm target/wasm32-unknown-unknown/release/orbitpay_escrow.wasm

## Deploy to Stellar Testnet and print the contract ID
deploy: optimize
	stellar contract deploy \
		--wasm target/wasm32-unknown-unknown/release/orbitpay_escrow.optimized.wasm \
		--network $(NETWORK) \
		--source $(SOURCE)

## Read contract state (requires ESCROW_CONTRACT_ID env var)
read:
	stellar contract invoke \
		--id $(ESCROW_CONTRACT_ID) \
		--network $(NETWORK) \
		--source $(SOURCE) \
		-- get_escrow

## Clean build artifacts
clean:
	cargo clean
