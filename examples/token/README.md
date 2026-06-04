# Token

This Rust/WASM contract is the Pharos ERC-20 token example. It exposes inherited ERC-20 methods plus `mint(uint256)`, `mintTo(address,uint256)`, and `burn(uint256)`.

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
cast call <CONTRACT_ADDRESS> \
  "balanceOf(address)(uint256)" <OWNER_ADDRESS> \
  --rpc-url https://atlantic.dplabs-internal.com

cast send <CONTRACT_ADDRESS> \
  "mint(uint256)" 1000000000000000000 \
  --private-key 0xYOUR_PRIVATE_KEY \
  --rpc-url https://atlantic.dplabs-internal.com

cast send <CONTRACT_ADDRESS> \
  "transfer(address,uint256)" <TO_ADDRESS> 1000000000000000000 \
  --private-key 0xYOUR_PRIVATE_KEY \
  --rpc-url https://atlantic.dplabs-internal.com

cast send <CONTRACT_ADDRESS> \
  "burn(uint256)" 1000000000000000000 \
  --private-key 0xYOUR_PRIVATE_KEY \
  --rpc-url https://atlantic.dplabs-internal.com
```
