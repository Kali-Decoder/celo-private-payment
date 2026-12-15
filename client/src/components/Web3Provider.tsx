"use client";

import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import {type ReactNode, useMemo, useState} from "react";
import {WagmiProvider} from "wagmi";
import {AuthProvider} from "@/components/AuthProvider";
import {migrateLegacyStorage} from "@/lib/legacyStorage";
import {wagmiConfig} from "@/lib/wagmi";

// Runs on load, before any component reads saved notes or the session.
migrateLegacyStorage();

function shouldReconnectOnMount() {
  if (typeof window === "undefined") return true;
  if (sessionStorage.getItem("envelope.manual-disconnect") === "1") {
    sessionStorage.removeItem("envelope.manual-disconnect");
    return false;
  }
  return true;
}

export function Web3Provider({children}: {children: ReactNode}) {
  const [queryClient] = useState(() => new QueryClient());
  const reconnectOnMount = useMemo(() => shouldReconnectOnMount(), []);
  return (
    <WagmiProvider config={wagmiConfig} reconnectOnMount={reconnectOnMount}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
