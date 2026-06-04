# Counter

This Rust/WASM contract stores a `uint256`, returns it with `number()`, updates it with `setNumber(uint256)`, and increments it with `increment()`.

## Check

```bash
cargo stylus check --endpoint=https://atlantic.dplabs-internal.com
```

Expected success output:

```text
Contract succeeded Stylus onchain activation checks with Stylus version: 1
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

Record the address from the `Deploying contract to address` line.

## Interact

```bash
cast call <CONTRACT_ADDRESS> \
  "number()(uint256)" \
  --rpc-url https://atlantic.dplabs-internal.com

cast send <CONTRACT_ADDRESS> \
  "setNumber(uint256)" 42 \
  --private-key 0xYOUR_PRIVATE_KEY \
  --rpc-url https://atlantic.dplabs-internal.com

cast send <CONTRACT_ADDRESS> \
  "increment()" \
  --private-key 0xYOUR_PRIVATE_KEY \
  --rpc-url https://atlantic.dplabs-internal.com
```
