# Interop

This Rust/WASM contract demonstrates calling a Solidity ERC-20 contract from Rust using standard ABI encoding.

Prerequisite: a Solidity ERC-20 contract is already deployed on Atlantic Testnet.

## Check

```bash
cargo stylus check --endpoint=https://atlantic.dplabs-internal.com
```

## Deploy

Store the private key in a local file:

```bash
echo "0xYOUR_PRIVATE_KEY" > .private_key
chmod 600 .private_key
```

Estimate gas:

```bash
cargo stylus deploy \
  --private-key-path=.private_key \
  --endpoint=https://atlantic.dplabs-internal.com \
  --estimate-gas
```

Deploy:

```bash
cargo stylus deploy \
  --private-key-path=.private_key \
  --endpoint=https://atlantic.dplabs-internal.com
```

## Interact

```bash
cast send <INTEROP_CONTRACT_ADDRESS> \
  "mintErc20(address,uint256)" \
  <SOLIDITY_ERC20_ADDRESS> \
  1000000000000000000 \
  --private-key 0xYOUR_PRIVATE_KEY \
  --rpc-url https://atlantic.dplabs-internal.com
```
