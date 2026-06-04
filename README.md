# pharos/stylus - Pharos Rust Contract Skill

> The first agent skill for writing and deploying Rust smart contracts to Pharos Network using the Dora VM (EVM + WASM unified runtime).

![License](https://img.shields.io/badge/license-Apache--2.0-blue)
![Claude Code](https://img.shields.io/badge/compatible-Claude%20Code-black)
![Codex](https://img.shields.io/badge/compatible-Codex-black)
![Gemini CLI](https://img.shields.io/badge/compatible-Gemini%20CLI-black)
![Cursor](https://img.shields.io/badge/compatible-Cursor-black)

---

## What this skill does

Pharos runs both EVM contracts written in Solidity and WASM contracts written in Rust under a single VM called the Dora VM. They share an address space, and cross-contract calls work at the ABI level without bridges. The Rust toolchain is `pharos-cargo-stylus` plus `pharos-stylus-sdk-rs`, both forked from Arbitrum Stylus with ink billing removed and gas simplified to standard EVM gas.

The closest alternative is Arbitrum's `arbitrum-dapp-skill`, but it will not work on Pharos because Pharos uses a different RPC, a different CLI install source, a different Cargo dependency source, and different target chains. This skill exists so agents use the Pharos fork of `cargo stylus`, the Pharos SDK fork, and the Atlantic Testnet or Pacific Mainnet network values instead of Arbitrum defaults.

---

## Quick install

```bash
# Claude Code (via gh CLI, v2.90.0+)
gh skill install pharosnetwork/pharos-stylus-skill

# Manual (all agents)
git clone https://github.com/pharosnetwork/pharos-stylus-skill ~/.claude/skills/pharos-stylus-skill

# Or run the installer
bash <(curl -fsSL https://raw.githubusercontent.com/pharosnetwork/pharos-stylus-skill/main/install.sh)
```

> Note for Windows users: After installing Rust, open a new terminal session before running scaffold.js so PATH updates take effect. Use `winget install Rustlang.Rustup` to install rustup correctly.

---

## Demo

Running `node scripts/scaffold.js` on a clean machine:

- Detects missing pharos-cargo-stylus -> prints exact install command
- Detects missing wasm32-unknown-unknown target -> prints exact install command
- On full run: clones stylus-hello-world template, initializes project, prints all next steps including check, deploy, and interact commands

![Demo screenshot showing successful scaffold of pharos-counter-demo]

Confirmed working on Windows (PowerShell) with Node.js v24.15.0

---

## What the skill covers

| Role | Trigger phrases | Output |
|---|---|---|
| Write | "write a rust contract", "pharos rust contract", "cargo stylus pharos" | Scaffolded Rust contract with correct Cargo.toml and src/lib.rs |
| Deploy | "deploy wasm to pharos", "cargo stylus deploy" | Two-transaction deploy + activation to Atlantic Testnet or Pacific Mainnet |
| Interop | "call solidity from rust", "evm wasm interop pharos", "cross-vm call" | Rust contract that calls any Solidity contract by ABI |

---

## Network

| | Atlantic Testnet | Pacific Mainnet |
|---|---|---|
| Chain ID | 688689 | 1672 |
| Native token | PHRS | PROS |
| RPC | https://atlantic.dplabs-internal.com | https://rpc.pharos.xyz |
| Explorer | https://atlantic.pharosscan.xyz | https://pharosscan.xyz |

Testnet faucet: https://testnet.pharosnetwork.xyz

---

## Prerequisites

- Rust 1.81 or later:

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

- `wasm32-unknown-unknown` target:

```bash
rustup target add wasm32-unknown-unknown
```

- `pharos-cargo-stylus`, installed from the Pharos GitHub fork, not crates.io:

```bash
cargo install --git https://github.com/PharosNetwork/pharos-cargo-stylus
```

- Testnet PHRS for Atlantic Testnet gas fees:

```text
https://testnet.pharosnetwork.xyz
```

Verify the installed CLI:

```bash
cargo stylus --help
```

The first line must say:

```text
Cargo command for developing Pharos Stylus projects
```

If the help output mentions Arbitrum, the wrong binary is active.

---

## Running the examples

### 1. Counter

```bash
git clone https://github.com/pharosnetwork/pharos-stylus-skill
cd pharos-stylus-skill/examples/counter

cargo stylus check --endpoint=https://atlantic.dplabs-internal.com

cargo stylus deploy \
  --private-key-path=.private_key \
  --endpoint=https://atlantic.dplabs-internal.com

cast call <CONTRACT_ADDRESS> \
  "number()(uint256)" \
  --rpc-url https://atlantic.dplabs-internal.com
```

### 2. Token

```bash
git clone https://github.com/pharosnetwork/pharos-stylus-skill
cd pharos-stylus-skill/examples/token

cargo stylus check --endpoint=https://atlantic.dplabs-internal.com

cargo stylus deploy \
  --private-key-path=.private_key \
  --endpoint=https://atlantic.dplabs-internal.com

cast send <CONTRACT_ADDRESS> \
  "mint(uint256)" 1000000000000000000 \
  --private-key 0xYOUR_PRIVATE_KEY \
  --rpc-url https://atlantic.dplabs-internal.com
```

### 3. Interop

```bash
git clone https://github.com/pharosnetwork/pharos-stylus-skill
cd pharos-stylus-skill/examples/interop

cargo stylus check --endpoint=https://atlantic.dplabs-internal.com

cargo stylus deploy \
  --private-key-path=.private_key \
  --endpoint=https://atlantic.dplabs-internal.com

cast send <INTEROP_CONTRACT_ADDRESS> \
  "mintErc20(address,uint256)" \
  <SOLIDITY_ERC20_ADDRESS> \
  1000000000000000000 \
  --private-key 0xYOUR_PRIVATE_KEY \
  --rpc-url https://atlantic.dplabs-internal.com
```

---

## Key difference from Arbitrum Stylus

Most Rust contract developers will come from Arbitrum and need to unlearn two things: ink billing is gone, and the CLI source is different.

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

---

## Registry submission

This skill is submitted to:

- VoltAgent/awesome-agent-skills
- agentskills/agentskills
- anthropics/skills

---

## Pharos Agent Center

This skill was built for the Pharos Agent Center Skill Builder Campaign.
https://www.pharos.xyz/agent-center

---

## License

Apache-2.0 (c) Pharos Network Contributors

Docs: https://docs.pharos.xyz | GitHub: https://github.com/PharosNetwork
