---
title: Rust Contract Patterns for Pharos - SDK Reference
sources:
  - https://github.com/PharosNetwork/pharos-stylus-sdk-rs
  - https://docs.pharos.xyz/developer-guide/rust
  - https://docs.pharos.xyz/developer-guide/interoperability/call-evm-from-wasm
---

# Rust Contract Patterns for Pharos - SDK Reference

## 1. SDK identity

`pharos-stylus-sdk-rs` is a fork of `OffchainLabs/stylus-sdk-rs`.

The README still references Arbitrum. This is expected. The actual code targets Pharos through the modified toolchain.

The SDK was audited by OpenZeppelin at commit `#62bd831` in August 2024. The Pharos fork inherits that audit baseline.

## 2. Confirmed import patterns

Use this import pattern for standard contracts such as token and counter contracts:

```rust
use stylus_sdk::{alloy_primitives::U256, prelude::*};
```

Use this import pattern for cross-VM interop:

```rust
use stylus_sdk::{
    abi::Bytes,
    alloy_primitives::{Address, U256},
    prelude::*,
    stylus_core::calls::context::Call,
};
use alloy_sol_types::{sol, SolCall};
```

These import patterns are confirmed from official Pharos docs and examples.

## 3. `sol_storage!` macro

The `sol_storage!` macro generates Rust structs backed by Solidity-equivalent storage slots. Fields use Solidity types directly, including `uint256`, `address`, `bool`, and `bytes32`. Storage caching is automatic.

```rust
sol_storage! {
    #[entrypoint]
    pub struct MyContract {
        uint256 value;
        address owner;
    }
}
```

## 4. `#[public]` macro

The `#[public]` macro marks an `impl` block as ABI-exported. Methods become callable from external contracts and from tools such as `cast`, ethers, and viem.

Return types must be `Result<T, Vec<u8>>` or a plain type. Both are valid in the Pharos SDK fork.

## 5. `#[entrypoint]`

The `#[entrypoint]` macro marks the top-level contract struct. Use only one `#[entrypoint]` per compiled artifact.

## 6. `#[storage]`

Use `#[storage]` for contracts that do not use `sol_storage!`. The official interop example uses it on:

```rust
#[storage]
#[entrypoint]
pub struct Interoperability;
```

## 7. Cross-VM call pattern

The cross-VM call pattern is confirmed from `examples/interoperability/call-evm-from-wasm`:

- Define the target Solidity interface with `sol! { interface ITarget { ... } }`.
- Encode calldata with `ITarget::methodCall { args }.abi_encode()`.
- Execute with `self.vm().call(&Call::default(), target_address, &encoded_data)`.
- For ETH transfer, use `self.vm().transfer_eth(to, amount)`.

Example structure:

```rust
sol! {
    interface IErc20 {
        function mint(uint256 value) external;
    }
}

#[public]
impl Interoperability {
    pub fn mint_erc20(&self, erc20: Address, value: U256) -> Bytes {
        self.execute(
            erc20,
            Bytes(IErc20::mintCall { value }.abi_encode()),
        )
    }
}
```

## 8. `no_std` support

The entire SDK is available from `#[no_std]` for contracts that want to minimize binary size. No special feature flag is needed.

## 9. What is not in the Pharos SDK vs Arbitrum SDK

The Pharos SDK does not include `stylus_ink_left`, `stylus_ink_status`, or ink billing configuration.

Any contract importing or referencing these will fail at `cargo stylus check`.
