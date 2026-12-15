/**
 * Client runtime config.
 * Contract addresses live in ./contracts.ts (not env).
 * Service URLs / WalletConnect still use NEXT_PUBLIC_* for deploy targets.
 */

import {
  CHAIN_ID as CONTRACTS_CHAIN_ID,
  CONTRACTS,
  EXPLORER_URL as CONTRACTS_EXPLORER_URL,
  NETWORK_NAME as CONTRACTS_NETWORK_NAME,
  RPC_URL as CONTRACTS_RPC_URL,
  TOKEN_CONTRACTS,
} from "@/lib/contracts";

export type TokenSymbol = "USDC" | "USDT" | "DAI";

export type TokenMeta = {
  /** Cleartext ERC-20 (Vault supportedToken + note tokenHash) */
  address: `0x${string}`;
  decimals: number;
  name: string;
};

export const TOKENS: Record<TokenSymbol, TokenMeta> = {
  USDC: {...TOKEN_CONTRACTS.USDC},
  USDT: {...TOKEN_CONTRACTS.USDT},
  DAI: {...TOKEN_CONTRACTS.DAI},
};

export const ADDRESSES = {
  vault: CONTRACTS.vault,
  paymentNft: CONTRACTS.paymentNft,
  merkleRootManager: CONTRACTS.merkleRootManager,
  /** @deprecated use TOKENS.USDC.address */
  usdc: TOKENS.USDC.address,
} as const;

export const CHAIN_ID = CONTRACTS_CHAIN_ID;

export const NETWORK_NAME = CONTRACTS_NETWORK_NAME;

export const RPC_URL = CONTRACTS_RPC_URL;

export const EXPLORER_URL = CONTRACTS_EXPLORER_URL;

export const FRONTEND_URL =
  process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000";

export const INDEXER_URL =
  process.env.NEXT_PUBLIC_INDEXER_URL || "http://127.0.0.1:4010";

export const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:4020";

export const WALLETCONNECT_PROJECT_ID =
  process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "";

export const USDC_DECIMALS = TOKENS.USDC.decimals;

/** Mock verifier accepts any non-empty proof bytes. */
export const MOCK_PROOF = "0x01" as const;

export function txUrl(hash: string): string {
  return `${EXPLORER_URL}/tx/${hash}`;
}

export function addressUrl(address: string): string {
  return `${EXPLORER_URL}/address/${address}`;
}

/** Explorer NFT token page for PaymentNFT. */
export function nftTokenUrl(tokenId: string | number): string {
  const id = String(tokenId).replace(/^#/, "").trim();
  return `${EXPLORER_URL}/nft/${ADDRESSES.paymentNft}/${id}`;
}

declare global {
  interface Window {
    ethereum?: {
      isMetaMask?: boolean;
      isRabby?: boolean;
      providers?: Array<{
        isMetaMask?: boolean;
        isRabby?: boolean;
      }>;
      request?: (...args: unknown[]) => Promise<unknown>;
    };
  }
}
