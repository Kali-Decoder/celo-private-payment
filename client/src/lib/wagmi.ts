import {http, createConfig, injected} from "wagmi";
// Avoid `wagmi/connectors` barrel (baseAccount → cdp-sdk → broken @x402).
import {walletConnect} from "@/lib/walletConnect";
import {defineChain} from "viem";
import {
  CHAIN_ID,
  EXPLORER_URL,
  FRONTEND_URL,
  NETWORK_NAME,
  RPC_URL,
  WALLETCONNECT_PROJECT_ID,
} from "@/lib/config";

/** App chain — Celo Sepolia (chainId 11142220). */
export const appChain = defineChain({
  id: CHAIN_ID,
  name: NETWORK_NAME,
  nativeCurrency: {name: "CELO", symbol: "CELO", decimals: 18},
  rpcUrls: {
    default: {http: [RPC_URL]},
  },
  blockExplorers: {
    default: {name: "Blockscout", url: EXPLORER_URL},
  },
  testnet: true,
});

/** @deprecated use appChain — kept for existing imports */
export const baseSepolia = appChain;

const connectors = [
  injected({shimDisconnect: true}),
  ...(WALLETCONNECT_PROJECT_ID
    ? [
        walletConnect({
          projectId: WALLETCONNECT_PROJECT_ID,
          showQrModal: true,
          metadata: {
            name: "Envelope",
            description: `Envelope private payments — ${NETWORK_NAME}`,
            url: FRONTEND_URL,
            icons: [`${FRONTEND_URL.replace(/\/$/, "")}/envelope-logo.svg`],
          },
        }),
      ]
    : []),
];

export const wagmiConfig = createConfig({
  chains: [appChain],
  connectors,
  transports: {
    [appChain.id]: http(RPC_URL),
  },
  ssr: true,
  multiInjectedProviderDiscovery: true,
});
