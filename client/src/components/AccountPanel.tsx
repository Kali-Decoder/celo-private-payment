"use client";

import {useEffect, useState} from "react";
import {
  useAccount,
  useBalance,
  useReadContract,
  useSwitchChain,
} from "wagmi";
import {formatEther, formatUnits} from "viem";
import {ADDRESSES, NETWORK_NAME, TOKENS, addressUrl, EXPLORER_URL} from "@/lib/config";
import {erc20Abi, paymentNftAbi} from "@/abi/contracts";
import {baseSepolia} from "@/lib/wagmi";
import {CeloIcon, TokenIcon} from "@/components/TokenIcon";

type LocalNft = {
  tokenId: string;
  depositId: string;
  owned?: boolean;
};

type Props = {
  localNfts?: LocalNft[];
  refreshKey?: number;
};

function fmtNum(raw: string, max = 6): string {
  const n = Number(raw);
  if (!Number.isFinite(n)) return raw;
  return n.toLocaleString(undefined, {maximumFractionDigits: max});
}

export function AccountPanel({localNfts = [], refreshKey = 0}: Props) {
  const {address, isConnected, chainId, connector, status} = useAccount();
  const {switchChain, isPending: switching} = useSwitchChain();
  const [copied, setCopied] = useState(false);

  const {data: ethBal, refetch: refetchEth} = useBalance({
    address,
    query: {enabled: Boolean(address)},
  });

  const {data: usdcBal, refetch: refetchUsdc} = useReadContract({
    address: TOKENS.USDC.address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {enabled: Boolean(address)},
  });

  const {data: usdtBal, refetch: refetchUsdt} = useReadContract({
    address: TOKENS.USDT.address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {enabled: Boolean(address)},
  });

  const {data: daiBal, refetch: refetchDai} = useReadContract({
    address: TOKENS.DAI.address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {enabled: Boolean(address)},
  });

  const {data: nftBal, refetch: refetchNft} = useReadContract({
    address: ADDRESSES.paymentNft,
    abi: paymentNftAbi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {enabled: Boolean(address)},
  });

  const {data: nftSymbol} = useReadContract({
    address: ADDRESSES.paymentNft,
    abi: paymentNftAbi,
    functionName: "symbol",
  });

  const {data: nftName} = useReadContract({
    address: ADDRESSES.paymentNft,
    abi: paymentNftAbi,
    functionName: "name",
  });

  useEffect(() => {
    if (!address) return;
    void refetchEth();
    void refetchUsdc();
    void refetchUsdt();
    void refetchDai();
    void refetchNft();
  }, [
    refreshKey,
    address,
    refetchEth,
    refetchUsdc,
    refetchUsdt,
    refetchDai,
    refetchNft,
  ]);

  if (!isConnected || !address) {
    return (
      <section className="panel">
        <h2>Account</h2>
        <div className="blocks">
          <div className="block block-empty">
            <span className="block-label">Wallet</span>
            <span className="block-value">Not connected</span>
            <span className="block-sub">
              Connect to show CELO, USDC, USDT, DAI, and PaymentNFT balances
            </span>
          </div>
        </div>
      </section>
    );
  }

  const wrongChain = chainId !== baseSepolia.id;
  const ownedCount = localNfts.filter((n) => n.owned === true).length;
  const ethStr = ethBal != null ? fmtNum(formatEther(ethBal.value), 5) : "…";
  const usdcStr =
    usdcBal != null
      ? fmtNum(formatUnits(usdcBal as bigint, TOKENS.USDC.decimals), 2)
      : "…";
  const usdtStr =
    usdtBal != null
      ? fmtNum(formatUnits(usdtBal as bigint, TOKENS.USDT.decimals), 2)
      : "…";
  const daiStr =
    daiBal != null
      ? fmtNum(formatUnits(daiBal as bigint, TOKENS.DAI.decimals), 4)
      : "…";

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(address!);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  }

  function refreshAll() {
    void refetchEth();
    void refetchUsdc();
    void refetchUsdt();
    void refetchDai();
    void refetchNft();
  }

  return (
    <section className="panel">
      <div className="acct-head">
        <h2>Account</h2>
        <button type="button" className="btn ghost" onClick={refreshAll}>
          Refresh
        </button>
      </div>

      <div className="identity-block">
        <div className="identity-main">
          <span className="block-label">Connected address</span>
          <a
            className="identity-addr mono"
            href={addressUrl(address)}
            target="_blank"
            rel="noreferrer"
          >
            {address}
          </a>
          <div className="identity-meta">
            <span className="chip">{connector?.name ?? "Wallet"}</span>
            <span className="chip muted">{status}</span>
            {wrongChain ? (
              <span className="chip bad">Wrong network · {chainId}</span>
            ) : (
              <span className="chip good">
                {NETWORK_NAME} · {baseSepolia.id}
              </span>
            )}
          </div>
        </div>
        <div className="identity-actions">
          <button type="button" className="btn ghost" onClick={() => void copyAddress()}>
            {copied ? "Copied" : "Copy"}
          </button>
          <a
            className="btn ghost"
            href={`${EXPLORER_URL}/address/${address}`}
            target="_blank"
            rel="noreferrer"
          >
            Explorer
          </a>
          {wrongChain && (
            <button
              type="button"
              className="btn warn"
              disabled={switching}
              onClick={() => switchChain({chainId: baseSepolia.id})}
            >
              Switch
            </button>
          )}
        </div>
      </div>

      <div className="blocks blocks-4">
        <div className="block accent-celo">
          <span className="block-label">
            <CeloIcon size={16} /> CELO
          </span>
          <span className="block-value mono">{ethStr}</span>
          <span className="block-sub">Native · {NETWORK_NAME}</span>
        </div>
        <div className="block accent-usdc">
          <span className="block-label">
            <TokenIcon symbol="USDC" size={16} /> USDC
          </span>
          <span className="block-value mono">{usdcStr}</span>
          <span className="block-sub">{TOKENS.USDC.name}</span>
        </div>
        <div className="block">
          <span className="block-label">
            <TokenIcon symbol="USDT" size={16} /> USDT
          </span>
          <span className="block-value mono">{usdtStr}</span>
          <span className="block-sub">{TOKENS.USDT.name}</span>
        </div>
        <div className="block">
          <span className="block-label">
            <TokenIcon symbol="DAI" size={16} /> DAI
          </span>
          <span className="block-value mono">{daiStr}</span>
          <span className="block-sub">{TOKENS.DAI.name}</span>
        </div>
      </div>

      <div className="blocks blocks-3" style={{marginTop: "0.75rem"}}>
        <div className="block accent-nft">
          <span className="block-label">PaymentNFTs</span>
          <span className="block-value mono">
            {nftBal != null ? nftBal.toString() : "…"}
          </span>
          <span className="block-sub">
            {nftName || "Claim NFT"}
            {nftSymbol ? ` · ${nftSymbol}` : ""}
          </span>
        </div>
        <div className="block">
          <span className="block-label">Local notes</span>
          <span className="block-value mono">{localNfts.length}</span>
          <span className="block-sub">Saved in this browser</span>
        </div>
        <div className="block">
          <span className="block-label">Still owned</span>
          <span className="block-value mono">{ownedCount}</span>
          <span className="block-sub">Local notes still held on-chain</span>
        </div>
      </div>

      {localNfts.length > 0 && (
        <div className="nft-list">
          <div className="section-kicker">Claim NFTs (local)</div>
          <div className="blocks blocks-nft">
            {localNfts.map((n) => (
              <div
                key={n.tokenId}
                className={`block nft-block ${
                  n.owned === false
                    ? "nft-burned"
                    : n.owned === true
                      ? "nft-owned"
                      : ""
                }`}
              >
                <span className="block-label">Token #{n.tokenId}</span>
                <span className="block-value mono">#{n.tokenId}</span>
                <span className="block-sub">Deposit #{n.depositId}</span>
                <span
                  className={`nft-badge ${
                    n.owned === false
                      ? "bad"
                      : n.owned === true
                        ? "good"
                        : "muted"
                  }`}
                >
                  {n.owned === false
                    ? "Burned / not owned"
                    : n.owned === true
                      ? "Owned"
                      : "Checking…"}
                </span>
                <a
                  className="btn ghost nft-link"
                  href={`${EXPLORER_URL}/nft/${ADDRESSES.paymentNft}/${n.tokenId}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  View
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
