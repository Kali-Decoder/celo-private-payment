import path from "node:path";
import type {NextConfig} from "next";

const isDev = process.env.NODE_ENV !== "production";

/** Absolute file path — bypasses @wagmi/connectors package exports. */
const walletConnectEntry = path.join(
  process.cwd(),
  "node_modules/@wagmi/connectors/dist/esm/walletConnect.js"
);

function originOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

const connectSrc = [
  "'self'",
  originOf(process.env.NEXT_PUBLIC_RPC_URL),
  originOf(process.env.NEXT_PUBLIC_INDEXER_URL),
  originOf(process.env.NEXT_PUBLIC_BACKEND_URL),
  ...(isDev
    ? [
        "http://127.0.0.1:4010",
        "http://localhost:4010",
        "http://127.0.0.1:4020",
        "http://localhost:4020",
      ]
    : []),
  "https://*.walletconnect.com",
  "https://*.walletconnect.org",
  "wss://*.walletconnect.com",
  "wss://*.walletconnect.org",
  "https://api.web3modal.org",
  "https://*.web3modal.org",
  "https://pulse.walletconnect.org",
  "https://rpc.walletconnect.org",
  "https://explorer-api.walletconnect.com",
  "https://forno.celo-sepolia.celo-testnet.org",
  "https://celo-sepolia.blockscout.com",
  "https://*.infura.io",
  isDev ? "ws:" : null,
  isDev ? "wss:" : null,
].filter(Boolean);

const csp = [
  `default-src 'self'`,
  // 'wasm-unsafe-eval': Poseidon hashing (note creation) runs in WebAssembly.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""}`,
  `font-src 'self' data: https://fonts.gstatic.com`,
  `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
  `connect-src ${connectSrc.join(" ")}`,
  `worker-src 'self' blob:`,
  `child-src 'self' blob:`,
  `frame-src 'self' https://verify.walletconnect.com https://verify.walletconnect.org https://secure.walletconnect.com https://secure.walletconnect.org`,
  `frame-ancestors 'none'`,
  `base-uri 'self'`,
  `form-action 'self'`,
  `object-src 'none'`,
].join("; ");

const nextConfig: NextConfig = {
  transpilePackages: ["@envelope/sdk"],
  // CDP optional peers — never used (WalletConnect-only), but webpack may still probe them.
  serverExternalPackages: ["@coinbase/cdp-sdk", "@base-org/account"],
  webpack: (config, {isServer, webpack}) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      path: false,
      stream: false,
      os: false,
      util: false,
    };
    config.resolve.alias = {
      ...config.resolve.alias,
      "@@envelope/walletConnect": walletConnectEntry,
      "@x402/core/client": false,
      "@x402/evm/exact/client": false,
      "@x402/evm/upto/client": false,
      "@x402/svm/exact/client": false,
      "pino-pretty": false,
    };
    if (!isServer) {
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(
          /^node:/,
          (resource: {request: string}) => {
            resource.request = resource.request.replace(/^node:/, "");
          }
        )
      );
    }
    return config;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {key: "Content-Security-Policy", value: csp},
          {key: "X-Frame-Options", value: "DENY"},
          {key: "X-Content-Type-Options", value: "nosniff"},
        ],
      },
    ];
  },
};

export default nextConfig;
