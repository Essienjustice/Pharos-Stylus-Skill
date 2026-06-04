---
title: Pharos Dora VM - Technical Reference
sources:
  - https://docs.pharos.xyz/core-technologies/pharos-execution/pharos-vm
  - https://docs.pharos.xyz/developer-guide/rust
  - https://github.com/dp-labs/dora
query: "GET https://docs.pharos.xyz/core-technologies/pharos-execution/pharos-vm.md?ask=<question>"
---

# Pharos Dora VM - Technical Reference

## 1. What it is

Pharos built the chain execution client from scratch in C++. The Dora VM, open-sourced at https://github.com/dp-labs/dora, combines EVM and WASM in a deeply compiled VM architecture with native interoperability.

Both EVM contracts written in Solidity or Vyper and WASM contracts written in Rust, C, or C++ share the same address space. Cross-contract calls between EVM and WASM contracts use standard EVM CALL semantics.

## 2. Dual VM specs confirmed from docs

Pharos VM supports both EVM and WASM smart contracts under a single runtime environment, eliminating the need for separate virtual machines.

The VM uses a Unified Intermediate Representation (IR). Pharos VM also includes advanced parallel execution: multi-core CPUs are used fully, with speculative execution and DAG-based and Block-STM V1 hybrid models.

## 3. Gas model

WASM contracts on Pharos use standard EVM gas. The Arbitrum ink billing meter is removed from the Pharos fork.

There is no separate ink token. There are no `stylus_ink_left` or `stylus_ink_status` exports. Any contract containing these symbols will fail activation with:

```text
binary exports reserved symbol stylus_ink_left
```

## 4. WASM size limit

Pharos enforces a 24KB compressed WASM size limit using brotli compression. This limit is confirmed from the `pharos-cargo-stylus` README.

The `pharos-cargo-stylus` repo points to `OPTIMIZING_BINARIES.md` for binary size optimization. Use this release profile when a contract needs to fit under the compressed limit:

```toml
[profile.release]
opt-level = "z"
strip = true
lto = true
codegen-units = 1
panic = "abort"
```

Smaller binaries are cheaper to deploy and persist on-chain forever. The trade-off is that `opt-level = "z"` may hurt performance of compute-heavy loops.

## 5. Activation

Deployment and activation are separate phases. The deploy step stores WASM bytecode on-chain. The activation step compiles that WASM to the node's native machine code, analogous to JIT compilation cached per address.

Both phases are required. Both are submitted as separate transactions by `cargo stylus deploy`: first the WASM bytecode deployment transaction, then the activation transaction.

Redeploying to the same address is not possible. Activation is permanent per address.

## 6. Performance

Pharos VM benchmarks show up to 30x improvement for compute-heavy operations such as cryptography and complex math compared with EVM.

Storage-bound contracts, such as simple ERC-20 transfers, show smaller gains because the bottleneck is storage I/O, not execution.
