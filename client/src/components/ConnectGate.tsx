"use client";

import {useEffect} from "react";
import {useRouter} from "next/navigation";
import {useAccount} from "wagmi";
import {ConnectWallet} from "@/components/ConnectWallet";
import {EnvelopeLogo} from "@/components/EnvelopeLogo";

/**
 * First screen when landing is disabled: branded shell + connect modal.
 * Connected wallets are sent to /dashboard; disconnect returns here.
 */
export function ConnectGate() {
  const router = useRouter();
  const {isConnected, status} = useAccount();
  const settling = status === "connecting" || status === "reconnecting";

  useEffect(() => {
    if (settling) return;
    if (isConnected) {
      router.replace("/dashboard");
    }
  }, [isConnected, settling, router]);

  if (settling || isConnected) {
    return (
      <div className="connect-gate">
        <div className="connect-gate__inner">
          <span className="dash-loader__spinner" aria-hidden="true" />
        </div>
      </div>
    );
  }

  return (
    <div className="connect-gate">
      <div className="connect-gate__bg" aria-hidden="true" />
      <div className="connect-gate__inner">
        <div className="connect-gate__brand">
          <span className="brand__mark">
            <EnvelopeLogo size="lg" animate="float" />
          </span>
          <span>envelope</span>
        </div>
        <h1 className="connect-gate__title">Connect your wallet</h1>
        <p className="connect-gate__lead">
          Private payments on Celo Sepolia. Connect to open your dashboard.
        </p>
        <ConnectWallet autoOpen required variant="compact" label="Connect Wallet" />
      </div>
    </div>
  );
}
