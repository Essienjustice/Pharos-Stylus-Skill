---
name: pharos/stylus
version: 1.0.0
description: >
  Write, compile, and deploy Rust smart contracts to Pharos Network using
  pharos-cargo-stylus and the Dora VM. Covers contract authoring with
  stylus-sdk, cargo stylus check/deploy, cross-VM calls (Rust calling
  Solidity), and testnet verification on Atlantic Testnet (chain 688689).
authors:
  - Pharos Network
license: Apache-2.0
tags:
  - pharos
  - rust
  - wasm
  - stylus
  - smart-contracts
  - dora-vm
  - evm-wasm-interop
  - claude-code
  - codex
activation:
  triggers:
    - write a rust contract on pharos
    - deploy wasm to pharos
    - pharos stylus
    - cargo stylus pharos
    - pharos rust contract
    - dora vm
    - call solidity from rust pharos
    - rust smart contract pharos
    - pharos wasm contract
    - evm wasm interop pharos
---

## Overview

The Dora VM is a virtual machine for Pharos built in C++ by the Pharos team and Ant Group. It is open-sourced at https://github.com/dp-labs/dora. It combines EVM and WASM execution under a single deterministic runtime with native interoperability. A Rust (WASM) contract and a Solidity (EVM) contract share the same address space; calling between them uses the standard EVM CALL opcode. No bridges, no wrappers, no overhead.

This skill writes, compiles, tests, deploys, and verifies Rust/WASM smart contracts on Pharos. The Rust toolchain (`pharos-cargo-stylus` + `pharos-stylus-sdk-rs`) is forked from Arbitrum Stylus. Pharos made two key changes: (1) Arbitrum's ink billing meter is removed, so gas on Pharos follows standard EVM gas only; (2) the activation process on Pharos is simplified. Both deploy and activation still submit as separate transactions, two in total, but the flow is gated through the Pharos fork of the CLI. The skill targets Atlantic Testnet (chain 688689) throughout; the same commands apply to Pacific Mainnet (chain 1672) by swapping the `--endpoint` flag.

## Prerequisites

1. Rust (stable, 1.81 or later recommended):
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   ```

   > Windows users: Install via `winget install Rustlang.Rustup` then open a new terminal session before proceeding. Do not use `winget install Rustlang.Rust.MSVC`; that installs the compiler without rustup, which is required for `rustup target add`.

2. WASM build target:
   ```bash
   rustup target add wasm32-unknown-unknown
   ```

3. `pharos-cargo-stylus`; install only from the Pharos GitHub fork:
   ```bash
   cargo install --git https://github.com/PharosNetwork/pharos-cargo-stylus
   ```

   Verify the install is correct:
   ```bash
   cargo stylus --help
   ```
   The first line of output must read: "Cargo command for developing Pharos Stylus projects". If it reads "Arbitrum" anywhere, the wrong version is installed.

4. To switch from Arbitrum `cargo-stylus` to Pharos:
   ```bash
   cargo uninstall cargo-stylus
   ```
   Then re-run step 3.

5. Testnet PHRS for gas fees: https://testnet.pharosnetwork.xyz

   Use a dedicated burner wallet. Never use a main wallet.

> Warning: The Pharos fork installs under the same `cargo stylus` binary name as Arbitrum's version. They are not interchangeable. Deploying with the Arbitrum binary targets Arbitrum RPCs and will fail or silently deploy to the wrong chain.

## Network reference

| Property | Atlantic Testnet | Pacific Mainnet |
|---|---|---|
| Chain ID | 688689 | 1672 |
| Native token | PHRS | PROS |
| RPC (public) | https://atlantic.dplabs-internal.com | https://rpc.pharos.xyz |
| Explorer | https://atlantic.pharosscan.xyz | https://pharosscan.xyz |
| Faucet | https://testnet.pharosnetwork.xyz | - |
| Docs | https://docs.pharos.xyz | https://docs.pharos.xyz |

## Role 1: Scaffold a new contract

Step 1: Ask the user what the contract should do. Classify it into one of:

- **counter**: increment/decrement/get a uint256
- **token**: ERC-20 fungible token
- **interop**: call an existing Solidity contract from Rust
- **custom**: write storage layout and methods from scratch

State which pattern was selected before writing any code.

Step 2: Create the project using the official scaffolding tool:

```bash
cargo stylus new <YOUR_PROJECT_NAME>
```

This clones the `stylus-hello-world` template, a Counter contract, locally. The project comes with a working `Cargo.toml`, `src/lib.rs`, and correct toolchain config.

For a minimal barebones scaffold:

```bash
cargo stylus new --minimal <YOUR_PROJECT_NAME>
```

Step 3: For the counter pattern, the scaffolded `src/lib.rs` already implements the contract. Show the user the generated code and confirm it matches their intent. Key patterns confirmed from the official SDK README:

```rust
use stylus_sdk::{alloy_primitives::U256, prelude::*};

sol_storage! {
  #[entrypoint]
  pub struct Counter {
    uint256 number;
  }
}

#[public]
impl Counter {
  pub fn number(&self) -> Result<U256, Vec<u8>> {
    Ok(self.number.get())
  }

  pub fn set_number(&mut self, new_number: U256) -> Result<(), Vec<u8>> {
    self.number.set(new_number);
    Ok(())
  }
}
```

For the token pattern: instruct the agent to clone the official Pharos token example:

```bash
git clone https://github.com/PharosNetwork/examples
cd examples/token
```

Then adapt `src/lib.rs` to the user's token name, symbol, and supply. Do not write ERC-20 from scratch; the official Pharos example contains the battle-tested ERC-20 implementation with the correct SDK imports.

For the interop pattern: go to Role 3.

For custom: write the `sol_storage!` layout block first, present it to the user for confirmation, then implement `#[public]` methods.

Step 4: Validate the contract:

```bash
cargo stylus check --endpoint=https://atlantic.dplabs-internal.com
```

Expected success output:

```text
Contract succeeded Stylus onchain activation checks with Stylus version: 1
```

If `check` fails with `binary exports reserved symbol stylus_ink_left`, the wrong SDK version is installed; see Troubleshooting.

Step 5: Export and verify the ABI:

```bash
cargo stylus export-abi
```

Show the Solidity interface output to the user and confirm it matches their intent before deploying.

## Role 2: Deploy a contract

Do not proceed until Role 1 Step 4 has passed.

Step 1: Store the private key safely. Never pass it as a CLI argument because it is visible in shell history and process lists:

```bash
echo "0xYOUR_PRIVATE_KEY" > .private_key
chmod 600 .private_key
```

Step 2: Estimate gas first; no transaction is sent:

```bash
cargo stylus deploy \
  --private-key-path=.private_key \
  --endpoint=https://atlantic.dplabs-internal.com \
  --estimate-gas
```

Output shows compressed WASM size and estimated gas. If the WASM size exceeds 24KB compressed, stop and apply binary size optimizations from Troubleshooting before attempting deployment.

Step 3: Deploy. This submits two transactions:

```bash
cargo stylus deploy \
  --private-key-path=.private_key \
  --endpoint=https://atlantic.dplabs-internal.com
```

What to expect in output:

```text
Compressed WASM size: 3 KB
Deploying contract to address 0x457b...
Estimated gas: 12756792
Submitting tx...
Confirmed tx 0x42db...7311, gas used 11657164        Transaction 1: deploys WASM bytecode
Activating contract at address 0x457b...
Estimated gas: 14251759
Submitting tx...
Confirmed tx 0x0bdb...3307, gas used 14204908        Transaction 2: activates (compiles to native)
```

Record the contract address from the `Deploying contract to address` line.

Step 4: Verify on explorer:

```text
https://atlantic.pharosscan.xyz/address/<CONTRACT_ADDRESS>
```

Step 5: Interact using Foundry `cast`:

```bash
# Read; no gas cost
cast call <CONTRACT_ADDRESS> \
  "number()(uint256)" \
  --rpc-url https://atlantic.dplabs-internal.com

# Write; requires gas
cast send <CONTRACT_ADDRESS> \
  "setNumber(uint256)" 42 \
  --private-key 0xYOUR_PRIVATE_KEY \
  --rpc-url https://atlantic.dplabs-internal.com
```

For Pacific Mainnet: replace `--endpoint` / `--rpc-url` with `https://rpc.pharos.xyz`. All other commands are identical.

## Role 3: Cross-VM interop (Rust calling Solidity)

This is Pharos's most powerful primitive: a Rust WASM contract calling a Solidity EVM contract using standard ABI encoding. This is confirmed working from the official Pharos examples repo at `examples/interoperability/call-evm-from-wasm`.

Step 1: Clone the official reference implementation:

```bash
git clone https://github.com/PharosNetwork/examples
cd examples/interoperability/call-evm-from-wasm
```

Step 2: The interop contract pattern. This is the exact code from the official Pharos documentation; use it verbatim, do not invent alternatives:

```rust
#![cfg_attr(not(feature = "export-abi"), no_main)]
extern crate alloc;

use stylus_sdk::{
    abi::Bytes,
    alloy_primitives::{Address, U256},
    prelude::*,
    stylus_core::calls::context::Call,
};
use alloy_sol_types::{sol, SolCall};

sol! {
    interface IErc20 {
        function mint(uint256 value) external;
    }
}

#[storage]
#[entrypoint]
pub struct Interoperability;

#[public]
impl Interoperability {
    /// Generic cross-VM call: pass raw ABI-encoded calldata
    pub fn execute(&self, target: Address, data: Bytes) -> Bytes {
        let result = self.vm().call(&Call::default(), target, &data);
        result.unwrap().into()
    }

    /// ETH transfer to any address
    pub fn transfer_eth(&self, to: Address, amount: U256) -> Result<(), Vec<u8>> {
        self.vm().transfer_eth(to, amount)
    }

    /// Typed call: mint on a Solidity ERC-20 contract
    pub fn mint_erc20(&self, erc20: Address, value: U256) -> Bytes {
        self.execute(
            erc20,
            Bytes(IErc20::mintCall { value }.abi_encode()),
        )
    }
}
```

Step 3: Validate and deploy using Role 2 steps, with `--endpoint=https://atlantic.dplabs-internal.com`.

Step 4: Test the cross-VM call:

```bash
cast send <INTEROP_CONTRACT_ADDRESS> \
  "mintErc20(address,uint256)" \
  <SOLIDITY_ERC20_ADDRESS> \
  1000000000000000000 \
  --private-key 0xYOUR_KEY \
  --rpc-url https://atlantic.dplabs-internal.com
```

Note: Solidity contracts call WASM contracts identically to calling any other EVM contract; no special syntax is needed on the Solidity side. Both contract types share the same address space in the Dora VM.

## What changed from Arbitrum Stylus

This table is not optional. An agent working on Pharos who has prior Arbitrum Stylus experience will have incorrect assumptions. Correct every one of them:

| Property | Arbitrum Stylus | Pharos Stylus |
|---|---|---|
| Gas billing model | Ink metering (separate from EVM gas) | Standard EVM gas only; ink removed |
| Deploy transactions | Two: deploy WASM + activate (same on Pharos) | Two: deploy WASM + activate (unchanged) |
| CLI install source | `cargo install cargo-stylus` (crates.io) | `cargo install --git PharosNetwork/pharos-cargo-stylus` |
| SDK source | `OffchainLabs/stylus-sdk-rs` | `PharosNetwork/pharos-stylus-sdk-rs` (fork) |
| VM name | Stylus VM | Dora VM (open-sourced at dp-labs/dora) |
| Target chain | Arbitrum One / Nova / Sepolia | Pharos (chain 1672 mainnet, 688689 testnet) |
| `cargo stylus --help` | "Cargo subcommand for..." | "Cargo command for developing Pharos Stylus projects" |
| `sol_storage!` macro | Same | Same |
| `#[public]` / `#[entrypoint]` | Same | Same |
| `stylus_core::calls` imports | Same | Same |
| `alloy_primitives`, `alloy_sol_types` | Same | Same |

## Troubleshooting

| Error | Root cause | Fix |
|---|---|---|
| `binary exports reserved symbol stylus_ink_left` | Arbitrum SDK installed instead of Pharos fork | `cargo uninstall cargo-stylus` then reinstall from `PharosNetwork/pharos-cargo-stylus` |
| `contract predeployment check failed` | WASM invalid or wrong endpoint | Run `cargo stylus check --endpoint=https://atlantic.dplabs-internal.com` and read the full error |
| WASM compressed size > 24KB | Binary too large | Add to `[profile.release]`: `opt-level = "z"`, `strip = true`, `lto = true`, `codegen-units = 1`, `panic = "abort"` |
| `out-of-gas` on activation tx | Gas limit set too tight | Set gas limit 20% above estimate: `--max-fee-per-gas-gwei <value>` or let the CLI estimate |
| `wasm32-unknown-unknown` not found | Missing Rust target | `rustup target add wasm32-unknown-unknown` |
| First tx confirmed, second tx fails | Activation fee insufficient | Re-run `cargo stylus deploy`; it is idempotent, the already-deployed WASM will be reused |
| Cross-VM call reverts | ABI mismatch | Run `cargo stylus export-abi` on both contracts; verify the Solidity selector in the `sol!` block matches the deployed contract |
| `cargo stylus --help` shows Arbitrum text | Wrong binary in PATH | `which cargo-stylus` to confirm path; uninstall and reinstall Pharos version |

## Live documentation query

Agents must query Pharos docs dynamically for any value not confirmed in this skill:

```text
GET https://docs.pharos.xyz/developer-guide/rust.md?ask=<question>
GET https://docs.pharos.xyz/developer-guide/interoperability/call-evm-from-wasm.md?ask=<question>
```
