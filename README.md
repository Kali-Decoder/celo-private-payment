# Envelope

**Payments you can hand over like a sealed envelope, on Celo.**

Envelope locks stablecoins in a vault and gives you a **Payment NFT** that represents the claim. Keep it, send it to someone else, or redeem it for the tokens. Whoever holds the NFT controls the claim.

The protocol is built to add zero-knowledge proofs to redemption, so that a payout also requires knowing a secret that never goes on-chain. The circuit, SDK and verifier contract are in this repo, but the current deployment uses a mock verifier.

> **Status: testnet prototype on Celo Sepolia.** Not audited. Do not use it with real funds. See [What works today](#what-works-today) and [Privacy](#privacy).

## Contents

- [How it works](#how-it-works)
- [What works today](#what-works-today)
- [Privacy](#privacy)
- [Architecture](#architecture)
- [Deployed contracts](#deployed-contracts)
- [Run it locally](#run-it-locally)
- [Configuration](#configuration)
- [Contract deployment](#contract-deployment)
- [Zero-knowledge proofs](#zero-knowledge-proofs)
- [Celo attribution tags](#celo-attribution-tags)
- [Commands](#commands)
- [Security](#security)
- [Roadmap](#roadmap)

## How it works

1. **Create.** Choose USDC, USDT or DAI and an amount. Your browser generates a secret note, and the Vault locks the tokens and mints a Payment NFT to you or to a recipient.
2. **Transfer (optional).** Send the Payment NFT to another wallet. It is a standard ERC-721 transfer.
3. **Confirm.** The indexer adds the deposit to a Merkle tree and posts the new root on-chain.
4. **Redeem.** The NFT holder stages a proof and redeems. The Vault burns the NFT and pays out the tokens minus the protocol fee (0.3% by default).

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant Client
  participant Vault
  participant NFT as PaymentNFT
  participant Indexer
  participant Roots as MerkleRootManager

  User->>Client: Create payment
  Client->>Client: Generate note, keep secret in localStorage
  Client->>Vault: approve + depositTo(commitment, token, amount, recipient, noteURI)
  Vault->>NFT: Mint Payment NFT
  Indexer->>Vault: Read Deposit event
  Indexer->>Roots: postRoot(root)
  opt Transfer
    User->>NFT: safeTransferFrom
  end
  Client->>NFT: setRedemptionProof
  Client->>Vault: redeem(depositId)
  Vault->>NFT: Burn
  Vault->>User: Tokens minus fee
```

## What works today

| Feature | Status |
|---|---|
| Deposit USDC, USDT or DAI (test tokens) and mint a Payment NFT | Working |
| Transfer a Payment NFT | Working |
| Redeem from the browser that created the payment | Working, with a mock proof |
| Dashboard, activity feed, notifications, settings | Working |
| Merkle tree, root posting and witness API | Working |
| Circom circuit, SDK prover and `WithdrawVerifier` contract | Written, not connected to the app |
| Redeem in the app after receiving an NFT from someone else | **Not supported yet.** The note data stays in the creator's browser |
| Real proof verification on the deployed Vault | **Not enabled.** It uses `DepositVerifier`, which accepts any proof |

## Privacy

This describes what the code does now, not the final goal.

| Data | Visibility |
|---|---|
| Note secret | Stays in the creator's browser (`localStorage`) |
| Token, amount, depositor and NFT recipient | **Public on-chain** |
| NFT transfers between wallets | **Public on-chain** |
| Link between a deposit and its redemption | **Public on-chain**, because `redeem` takes the deposit ID |
| Optional note text added when creating a payment | **Public on-chain**, and sent to the backend unencrypted |

Don't put anything sensitive in the note field. Unlinkable deposits and redemptions would need protocol changes, not only a real verifier.

## Architecture

```mermaid
flowchart TB
  W["Wallet<br/>injected or WalletConnect"]

  subgraph App["client · Next.js :3000"]
    UI["Dashboard<br/>create · transfer · redeem"]
    LS["localStorage<br/>note secrets"]
    SDK["sdk<br/>Poseidon notes"]
    UI --- LS
    UI --- SDK
  end

  subgraph Services["Off-chain services"]
    BE["backend :4020<br/>wallet auth · payments · activity"]
    IDX["indexer :4010<br/>Merkle tree · roots · witnesses"]
    PG[("PostgreSQL")]
    BE --- PG
    IDX --- PG
  end

  subgraph Celo["Celo Sepolia"]
    V["Vault"]
    NFT["PaymentNFT"]
    ROOTS["MerkleRootManager"]
    FEE["FeeManager"]
    TR["Treasury"]
    VER["DepositVerifier (mock)"]
    ADM["AdminController"]
  end

  W <--> UI
  UI --> BE
  UI --> IDX
  W -->|deposit · redeem| V
  W -->|transfer · stage proof| NFT
  IDX -->|read deposits| V
  IDX -->|postRoot| ROOTS
  V -->|mint · burn| NFT
  V -->|check root| ROOTS
  V -->|verify proof| VER
  V -->|compute fee| FEE
  V -->|send fee| TR
  ADM -->|owns| V
```

| Package | What it does |
|---|---|
| [`client/`](client/README.md) | Next.js app: landing page, docs, dashboard, and a `/console` test page |
| [`backend/`](backend/README.md) | Fastify and Prisma API for wallet sign-in, payment records, activity and notifications. It never touches the chain |
| [`indexer/`](indexer/README.md) | Reads deposits, maintains the Poseidon Merkle tree, posts roots and serves witnesses. It never sees note secrets |
| [`hardhat-contracts/`](hardhat-contracts/README.md) | Solidity contracts, deploy and admin scripts |
| `sdk/` | TypeScript library for notes, Merkle proofs and Groth16 proving |
| [`zk/`](zk/PROTOCOL.md) | Circom withdraw circuit and verifier export |

> **About the name:** the project was previously called Redsand. Package names (`@redsand/*`), the `redsand` database schema, `redsand.payments.v1` storage keys and some package docs still use it.

## Deployed contracts

Network: **Celo Sepolia**, chain ID `11142220`. Source: [`celoSepolia.json`](hardhat-contracts/deployments/celoSepolia.json).

| Contract | Address |
|---|---|
| Vault | [`0x71d91e48b88DaEb94A6E14c34e791150a994BA5F`](https://celo-sepolia.blockscout.com/address/0x71d91e48b88DaEb94A6E14c34e791150a994BA5F) |
| PaymentNFT | [`0x82CF8d42205f0bdC6A5d3Efcd2b9ca84B3E548AB`](https://celo-sepolia.blockscout.com/address/0x82CF8d42205f0bdC6A5d3Efcd2b9ca84B3E548AB) |
| MerkleRootManager | [`0x90Dfd581393104EAe03Fd349b4867A7E8F51313b`](https://celo-sepolia.blockscout.com/address/0x90Dfd581393104EAe03Fd349b4867A7E8F51313b) |
| FeeManager | [`0xd58e18EBdae2C207A41FDF63abDcdeb928beAa98`](https://celo-sepolia.blockscout.com/address/0xd58e18EBdae2C207A41FDF63abDcdeb928beAa98) |
| Treasury | [`0x27603a61d2eCD51940558EC4eD3bd182C13485E7`](https://celo-sepolia.blockscout.com/address/0x27603a61d2eCD51940558EC4eD3bd182C13485E7) |
| AdminController | [`0x027358685B192d707cbD87c9bb3a08bc7dC04Ac9`](https://celo-sepolia.blockscout.com/address/0x027358685B192d707cbD87c9bb3a08bc7dC04Ac9) |
| DepositVerifier (mock) | [`0x5E6658ac6cBC9b0109C28BED00bC4Af0F0A3f1CD`](https://celo-sepolia.blockscout.com/address/0x5E6658ac6cBC9b0109C28BED00bC4Af0F0A3f1CD) |

| Test token | Decimals | Address |
|---|---|---|
| USDC | 6 | [`0xddf223827D0c769CA06Bc2837dBa86d5677A50e5`](https://celo-sepolia.blockscout.com/address/0xddf223827D0c769CA06Bc2837dBa86d5677A50e5) |
| USDT | 6 | [`0x0c885d338123149493E16cFAd53969bC06B49722`](https://celo-sepolia.blockscout.com/address/0x0c885d338123149493E16cFAd53969bC06B49722) |
| DAI | 18 | [`0xcaF280fd3Aa61152B0455aA43f0B43149881eb93`](https://celo-sepolia.blockscout.com/address/0xcaF280fd3Aa61152B0455aA43f0B43149881eb93) |

These are mock tokens with no value. Only the token owner can mint them.

## Run it locally

You need Node.js 20+, pnpm, PostgreSQL, and a wallet with [Celo Sepolia test CELO](https://faucet.celo.org/celo-sepolia). To create payments you also need test tokens, either from the token owner or from [your own deployment](#contract-deployment).

Each package is installed separately. Start from the repo root and use a new terminal for each service.

### 1. SDK

The client and indexer both depend on it.

```bash
cd sdk
pnpm install --ignore-workspace
pnpm build
```

### 2. Indexer

```bash
cd indexer
pnpm install --ignore-workspace
cp .env.example .env
createdb redsand_indexer
```

In `.env`, set `DATABASE_URL`, then choose one:

- Set `RELAYER_PRIVATE_KEY` to the key that owns `MerkleRootManager`. Use this with your own deployment.
- Set `SKIP_POST_ROOT=1` to run without posting roots.

```bash
pnpm db:migrate
pnpm dev          # http://127.0.0.1:4010
```

### 3. Backend

```bash
cd backend
pnpm install --ignore-workspace
cp .env.example .env
createdb redsand
```

In `.env`, set `DATABASE_URL` to that database, `JWT_SECRET` to a long random value, and `CORS_ORIGIN=http://localhost:3000`.

```bash
pnpm db:generate
pnpm db:push
pnpm dev          # http://127.0.0.1:4020
```

### 4. Client

```bash
cd client
pnpm install --ignore-workspace
cp .env.example .env
```

The example file contains hosted URLs. Replace them for local use:

```env
NEXT_PUBLIC_FRONTEND_URL=http://localhost:3000
NEXT_PUBLIC_INDEXER_URL=http://127.0.0.1:4010
NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:4020
# Optional, enables WalletConnect. Get an ID from https://cloud.reown.com
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=
```

```bash
pnpm dev          # http://localhost:3000
```

### Wallet network

| Setting | Value |
|---|---|
| Network | Celo Sepolia |
| Chain ID | `11142220` |
| RPC | `https://forno.celo-sepolia.celo-testnet.org/` |
| Currency | CELO |
| Explorer | `https://celo-sepolia.blockscout.com` |

## Configuration

Each service has an `.env.example`. These are the main settings.

| Package | Variable | Purpose |
|---|---|---|
| indexer | `DATABASE_URL` | PostgreSQL connection (required) |
| indexer | `RPC_URL`, `CHAIN_ID` | Network. Defaults point to a local chain, so set both |
| indexer | `VAULT_ADDRESS`, `MERKLE_ROOT_MANAGER_ADDRESS` | Contract addresses |
| indexer | `RELAYER_PRIVATE_KEY` | Posts roots. Must own `MerkleRootManager` |
| indexer | `SKIP_POST_ROOT` | `1` disables root posting |
| indexer | `EVENT_SOURCE` | `rpc` or `goldsky`. Defaults to `goldsky` if unset; the example file uses `rpc` |
| indexer | `CONFIRMATIONS` | Blocks to wait before adding a deposit (default `8`) |
| backend | `DATABASE_URL` | PostgreSQL connection. Tables use the `redsand` schema |
| backend | `JWT_SECRET` | Signs sessions |
| backend | `CORS_ORIGIN` | Allowed frontend origins, comma-separated |
| backend | `PRIVY_APP_ID`, `PRIVY_APP_SECRET` | Only for the X (Twitter) linking endpoint |
| client | `NEXT_PUBLIC_*` | Service URLs and WalletConnect, shown above |
| contracts | `CELO_SEPOLIA_PRIVATE_KEY` | Deployer key |
| contracts | `RELAYER_ADDRESS` | Initial `MerkleRootManager` owner (default: deployer) |
| contracts | `FEE_RECIPIENT` | Receives fees (default: Treasury) |

The client's contract addresses are in [`contracts.ts`](client/src/lib/contracts.ts), not in environment variables.

## Contract deployment

```bash
cd hardhat-contracts
pnpm install --ignore-workspace
cp .env.example .env              # set CELO_SEPOLIA_PRIVATE_KEY
pnpm compile
npx hardhat test test/Vault.ts
pnpm deploy:celo
pnpm status
```

This deploys every contract, mints mock USDC, USDT and DAI to the deployer, and writes `deployments/celoSepolia.json`. Afterwards, copy the new addresses into `client/src/lib/contracts.ts` and `indexer/.env`.

```bash
# Send test USDC to a wallet (token owner only)
MINT_TO=0x... MINT_AMOUNT=1000 pnpm mint:token

# Enable another ERC-20
TOKEN_ADDRESS=0x... TOKEN_SYMBOL=FOO pnpm deploy:token
```

Vault, PaymentNFT, FeeManager, Treasury and AdminController are UUPS-upgradeable. MerkleRootManager and the verifier are replaced by deploying a new one and updating the Vault.

## Zero-knowledge proofs

The withdraw circuit proves that you know the secret behind a deposit in the Merkle tree, without revealing the secret.

| Item | Definition |
|---|---|
| Commitment | `Poseidon(secret, recipientDigest, amount, tokenHash)` |
| Nullifier | `Poseidon(secret)`, recorded on redemption to prevent reuse |
| Merkle tree | Poseidon, depth 20, built off-chain |
| Known roots | The latest 64 |
| Public inputs | `[root, nullifier, recipientDigest, amount, tokenHash]` |
| Proof system | Groth16 on BN254 |

To build it you need [Circom](https://docs.circom.io/getting-started/installation/):

```bash
cd zk
pnpm install --ignore-workspace
pnpm build        # compiles, creates keys and a test proof, exports the verifier
```

This creates new keys and overwrites the verifier contracts in `hardhat-contracts/contracts/verifiers/`. Proofs only work with a verifier from the same build. Turning on real proofs also needs a `WithdrawVerifier` deployment, `setVerifier` on the Vault through AdminController, and proof generation in the client.

The full specification is in [`zk/PROTOCOL.md`](zk/PROTOCOL.md).

## Celo attribution tags

Contract transactions sent by the client and the indexer's root poster end with an [ERC-8021 attribution tag](https://github.com/celo-org/attribution-tags) using the code **`envelope`**. This identifies activity that came from this app and does not change how transactions execute.

- **Client:** pass `dataSuffix: ATTRIBUTION_SUFFIX` from [`attribution.ts`](client/src/lib/attribution.ts) in every new `writeContractAsync` call. A missing tag gives no error.
- **Indexer:** [`RootPoster.ts`](indexer/src/blockchain/RootPoster.ts) tags everything its wallet sends.
- **Hardhat scripts:** not tagged.

To check a transaction, use `verifyTx` from `@celo/attribution-tags`.

## Commands

Run these inside the package folder.

| Package | Command | Purpose |
|---|---|---|
| client | `pnpm dev` / `pnpm build` / `pnpm typecheck` | Develop, build, check types |
| backend | `pnpm dev` / `pnpm typecheck` | Develop, check types |
| indexer | `pnpm dev` / `pnpm test` / `pnpm typecheck` | Develop, test, check types |
| sdk | `pnpm build` / `pnpm test` | Build, test |
| zk | `pnpm build` / `pnpm export:verifier` | Build the circuit, export the verifier |
| contracts | `npx hardhat test test/Vault.ts` | Unit tests |
| contracts | `pnpm deploy:celo` / `pnpm verify:all` | Deploy, verify on Blockscout |
| contracts | `pnpm status` | Show on-chain state |
| contracts | `pnpm vault:pause` / `pnpm vault:unpause` | Pause or resume the Vault |

## Security

- **The mock verifier accepts any proof.** On the current deployment, owning the NFT is effectively the only protection on a payment.
- **Admins are trusted.** They can pause the Vault, upgrade contracts, and withdraw funds while it is paused. Production would need a multisig and limits.
- **Losing browser data blocks redemption in the app.** Clearing `localStorage` removes the note data, and there is no backup feature yet.
- **Keep keys separate.** Use a dedicated relayer key for the indexer and never commit `.env` files.
- **The proving keys need a proper ceremony.** The build script uses a single contributor, which is not safe for production.
- **No audit has been done.**

## Roadmap

- [ ] Generate real Groth16 proofs in the client
- [ ] Deploy `WithdrawVerifier` and connect it to the Vault
- [ ] Deliver encrypted notes to recipients so they can redeem
- [ ] Encrypt note text before it leaves the browser
- [ ] Add note backup and recovery
- [ ] Run a multi-party trusted setup and an external audit
- [ ] Launch on Celo mainnet

## License

No license has been chosen for this repository. Individual files may state their own, such as the GPL-3.0 header on the snarkjs-generated `Groth16Verifier.sol`.
