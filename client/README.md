# Envelope client

Next.js app for **Celo Sepolia**: WalletConnect → approve → `depositTo` → indexer root → redeem.

```bash
# 1. Indexer (required for Merkle roots)
cd ../indexer && pnpm db:migrate && pnpm dev   # :4010

# 2. Backend (auth / payment history)
cd ../backend && pnpm db:push && pnpm dev      # :4020

# 3. Client
cp .env.example .env
# set NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID from https://cloud.reown.com
pnpm install
pnpm sdk:build
pnpm dev                                      # :3000
```

## Flow

1. Connect WalletConnect → Celo Sepolia  
2. Fund wallet with testnet CELO + USDC/USDT/DAI  
3. **Create payment** — `approve` → `vault.depositTo` → PaymentNFT  
4. Transfer NFT (optional)  
5. **Root** — indexer posts Poseidon root to MerkleRootManager  
6. **Redeem** — stage proof on NFT → `vault.redeem` → ERC-20 payout

Notes (secrets) stay in `localStorage` under `envelope.payments.v1`.

## Config

Contract addresses are hardcoded in `src/lib/contracts.ts` (from
`hardhat-contracts/deployments/celoSepolia.json`). Update that file after
redeploy — do not use address env vars.

Service URLs / WalletConnect: see `.env.example`
(`NEXT_PUBLIC_FRONTEND_URL`, `NEXT_PUBLIC_INDEXER_URL`,
`NEXT_PUBLIC_BACKEND_URL`, `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`).
