---
title: pharos-cargo-stylus CLI - Complete Reference
source: https://github.com/PharosNetwork/pharos-cargo-stylus
---

# pharos-cargo-stylus CLI - Complete Reference

## 1. Installation

The only valid installation method for Pharos is installing from the Pharos GitHub fork:

```bash
cargo install --git https://github.com/PharosNetwork/pharos-cargo-stylus
```

Do not install from crates.io. The crates.io package is the Arbitrum version.

## 2. Verification

Verify the active binary:

```bash
cargo stylus --help
```

The first line must output:

```text
Cargo command for developing Pharos Stylus projects
```

Any mention of Arbitrum means the wrong binary is active.

## 3. All confirmed commands with flags

### `cargo stylus new <NAME>`

Clones `stylus-hello-world`, the Counter template, locally.

```bash
cargo stylus new <NAME>
```

### `cargo stylus new --minimal <NAME>`

Creates a minimal barebones entrypoint.

```bash
cargo stylus new --minimal <NAME>
```

### `cargo stylus check [OPTIONS]`

Runs WASM through Stylus instrumentation checks via `eth_call`.

```bash
cargo stylus check --endpoint=<RPC_URL>
```

Confirmed flags and behavior:

- `--endpoint=<RPC_URL>`: target RPC. If this is not specified, the default is an Arbitrum testnet. Always specify a Pharos RPC for Pharos.
- No transaction is sent.
- No gas is consumed.
- Successful output includes:

```text
Contract succeeded Stylus onchain activation checks with Stylus version: 1
```

### `cargo stylus deploy [OPTIONS]`

Deploys and activates the contract.

```bash
cargo stylus deploy \
  --private-key-path=<PATH> \
  --endpoint=<RPC_URL>
```

Confirmed flags and behavior:

- `--private-key-path=<PATH>`: path to a file containing a `0x`-prefixed private key. This is recommended over `--private-key`.
- `--private-key=<KEY>`: inline key. Avoid this because it is visible in shell history.
- `--endpoint=<RPC_URL>`: target RPC. For Atlantic Testnet, specify `https://atlantic.dplabs-internal.com`.
- `--estimate-gas`: dry run. No transactions are sent.
- Deploy submits two transactions: (1) deploys WASM bytecode, (2) activates the contract.
- The command records and logs both transaction hashes and gas used.

### `cargo stylus export-abi`

Outputs the Solidity interface for the contract.

```bash
cargo stylus export-abi
```

Use this before deployment to verify method signatures. The output can be pasted directly into Solidity as an interface.

## 4. Binary size optimization

The README references `OPTIMIZING_BINARIES.md` for binary size optimization flags. The 24KB brotli-compressed limit is hard. Contracts over this size are rejected at check time, not at deploy time.

Use the release profile from the optimization reference when the compiled contract exceeds the compressed limit:

```toml
[profile.release]
opt-level = "z"
strip = true
lto = true
codegen-units = 1
panic = "abort"
```

## 5. Non-Rust WASM deployment

The `--wasm-file=<PATH>` flag accepts raw `.wasm` or `.wat` files. Any language compiling to WASM can be deployed this way.
