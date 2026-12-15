/**
 * WalletConnect-only connector.
 * Avoid `wagmi/connectors` / `@wagmi/connectors` barrel — they pull baseAccount → cdp-sdk → @x402.
 * Resolved via next.config webpack alias `@@redsand/walletConnect`.
 */
export {walletConnect} from "@@redsand/walletConnect";
