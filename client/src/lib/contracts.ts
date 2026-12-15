/**
 * Celo Sepolia contract addresses.
 * Source: hardhat-contracts/deployments/celoSepolia.json
 * Update this file after redeploying — do not use NEXT_PUBLIC_* address env vars.
 */

export const CHAIN_ID = 11142220 as const;

export const NETWORK_NAME = "Celo Sepolia" as const;

export const RPC_URL = "https://forno.celo-sepolia.celo-testnet.org/" as const;

export const EXPLORER_URL = "https://celo-sepolia.blockscout.com" as const;

export const CONTRACTS = {
  vault: "0x71d91e48b88DaEb94A6E14c34e791150a994BA5F",
  paymentNft: "0x82CF8d42205f0bdC6A5d3Efcd2b9ca84B3E548AB",
  merkleRootManager: "0x90Dfd581393104EAe03Fd349b4867A7E8F51313b",
  depositVerifier: "0x5E6658ac6cBC9b0109C28BED00bC4Af0F0A3f1CD",
  feeManager: "0xd58e18EBdae2C207A41FDF63abDcdeb928beAa98",
  treasury: "0x27603a61d2eCD51940558EC4eD3bd182C13485E7",
  adminController: "0x027358685B192d707cbD87c9bb3a08bc7dC04Ac9",
} as const satisfies Record<string, `0x${string}`>;

/** Cleartext ERC-20s enabled via Vault.supportedTokens (not confidential wrappers). */
export const TOKEN_CONTRACTS = {
  USDC: {
    address: "0xddf223827D0c769CA06Bc2837dBa86d5677A50e5",
    decimals: 6,
    name: "USD Coin",
  },
  USDT: {
    address: "0x0c885d338123149493E16cFAd53969bC06B49722",
    decimals: 6,
    name: "Tether USD",
  },
  DAI: {
    address: "0xcaF280fd3Aa61152B0455aA43f0B43149881eb93",
    decimals: 18,
    name: "Dai Stablecoin",
  },
} as const satisfies Record<
  string,
  {
    address: `0x${string}`;
    decimals: number;
    name: string;
  }
>;
