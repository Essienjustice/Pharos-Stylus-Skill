#!/usr/bin/env node

const readline = require('readline');
const fs = require('fs');
const path = require('path');
const childProcess = require('child_process');

const ATLANTIC_RPC = 'https://atlantic.dplabs-internal.com';
const PROJECT_NAME_RE = /^[a-z0-9-]{3,50}$/;

const INTEROP_TEMPLATE = `#![cfg_attr(not(feature = "export-abi"), no_main)]
extern crate alloc;

use stylus_sdk::{
    abi::Bytes,
    alloy_primitives::{Address, U256},
    prelude::*,
    stylus_core::calls::context::Call,
};
use alloy_sol_types::{sol, SolCall};

sol! {
    interface IErc20  {
        function mint(uint256 value) external;
    }
}

#[storage]
#[entrypoint]
pub struct Interoperability;

#[public]
impl Interoperability {
    /// Here we can call an EVM contract with the given target address and calldata.
    pub fn execute(&self, target: Address, data: Bytes) -> Bytes {
        let result = self.vm().call(&Call::default(), target, &data);
        result.unwrap().into()
    }

    /// Here we can transfer ETH to the given target address.
    pub fn transfer_eth(&self, to: Address, amount: U256) -> Result<(), Vec<u8>> {
        self.vm().transfer_eth(to, amount)
    }

    /// Here we call an ERC20 token contract written in Solidity.
    pub fn mint_erc20(&self, erc20: Address, value: U256) -> Bytes {
        self.execute(erc20, Bytes(IErc20::mintCall {
            value,
        }.abi_encode()))
    }
}
`;

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => resolve(answer.trim()));
  });
}

function execOutput(command) {
  return childProcess.execSync(command, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function verifyCargoStylus() {
  let output = '';

  try {
    output = execOutput('cargo stylus --help');
  } catch (error) {
    output = `${error.stdout || ''}${error.stderr || ''}`;
  }

  if (!output.includes('Pharos Stylus projects')) {
    throw new Error(`pharos-cargo-stylus is not installed or wrong version is active.
Install it with:
cargo install --git https://github.com/PharosNetwork/pharos-cargo-stylus
If you have Arbitrum's cargo-stylus installed:
cargo uninstall cargo-stylus
cargo install --git https://github.com/PharosNetwork/pharos-cargo-stylus`);
  }
}

function verifyWasmTarget() {
  let output = '';

  try {
    output = execOutput('rustup target list --installed');
  } catch (error) {
    output = `${error.stdout || ''}${error.stderr || ''}`;
  }

  if (!output.includes('wasm32-unknown-unknown')) {
    throw new Error(`wasm32-unknown-unknown target is not installed.
Install it with:
rustup target add wasm32-unknown-unknown`);
  }
}

async function promptProjectName() {
  for (;;) {
    const name = await ask('Project name (lowercase letters, digits, hyphens; 3-50 chars): ');

    if (PROJECT_NAME_RE.test(name)) {
      return name;
    }

    console.log('Invalid project name. Use lowercase letters, digits, and hyphens only; min 3 chars; max 50 chars.');
  }
}

async function promptPattern() {
  const answer = await ask(`Contract pattern:

counter    - uint256 increment/decrement/get
interop    - call an existing Solidity contract from Rust
custom     - I'll write my own logic
Select [1/2/3] (default: 1): `);

  if (answer === '' || answer === '1') {
    return 'counter';
  }

  if (answer === '2') {
    return 'interop';
  }

  if (answer === '3') {
    return 'custom';
  }

  console.log('Invalid selection. Using default pattern: counter.');
  return 'counter';
}

function runCargoStylusNew(projectName) {
  try {
    childProcess.execSync(`cargo stylus new ${projectName}`, {
      stdio: 'inherit',
    });
  } catch (error) {
    const details = `${error.stdout || ''}${error.stderr || ''}`.trim();
    throw new Error(`cargo stylus new failed.${details ? `\n${details}` : ''}`);
  }
}

function writeProjectFiles(projectDir) {
  const cargoDir = path.join(projectDir, '.cargo');
  fs.mkdirSync(cargoDir, { recursive: true });

  fs.writeFileSync(
    path.join(cargoDir, 'config.toml'),
    '[build]\ntarget = "wasm32-unknown-unknown"\n',
  );

  fs.writeFileSync(
    path.join(projectDir, '.private_key.example'),
    '# Put your 0x-prefixed private key here\n# chmod 600 .private_key after creating\n',
  );

  const gitignorePath = path.join(projectDir, '.gitignore');
  if (fs.existsSync(gitignorePath)) {
    const current = fs.readFileSync(gitignorePath, 'utf8');
    if (!current.split(/\r?\n/).includes('.private_key')) {
      const prefix = current.endsWith('\n') || current.length === 0 ? '' : '\n';
      fs.appendFileSync(gitignorePath, `${prefix}.private_key\n`);
    }
  }
}

function applyInteropTemplate(projectDir) {
  const libPath = path.join(projectDir, 'src', 'lib.rs');
  fs.writeFileSync(libPath, INTEROP_TEMPLATE);
  console.log('Added the Pharos cross-VM interop contract template to src/lib.rs.');
}

function printSuccess(projectName) {
  console.log(`
✅ Pharos Stylus project created: ./${projectName}/
Next steps:
cd ${projectName}
Validate your contract (no gas, no tx):
cargo stylus check --endpoint=${ATLANTIC_RPC}
Export ABI to verify method signatures:
cargo stylus export-abi
Deploy (requires PHRS for gas - get free testnet tokens at https://testnet.pharosnetwork.xyz):
echo "0xYOUR_PRIVATE_KEY" > .private_key && chmod 600 .private_key
cargo stylus deploy --private-key-path=.private_key --endpoint=${ATLANTIC_RPC}
Interact after deployment:
cast call <CONTRACT_ADDRESS> "number()(uint256)" --rpc-url ${ATLANTIC_RPC}
Docs: https://docs.pharos.xyz/developer-guide/rust
`);
}

async function main() {
  try {
    verifyCargoStylus();
    verifyWasmTarget();

    const projectName = await promptProjectName();
    const pattern = await promptPattern();

    runCargoStylusNew(projectName);

    const projectDir = path.resolve(process.cwd(), projectName);
    writeProjectFiles(projectDir);

    if (pattern === 'interop') {
      applyInteropTemplate(projectDir);
    }

    printSuccess(projectName);
  } catch (error) {
    console.error(`❌ ${error.message}`);
    process.exitCode = 1;
  } finally {
    rl.close();
  }
}

main();
