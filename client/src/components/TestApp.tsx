"use client";

import {ATTRIBUTION_SUFFIX} from "@/lib/attribution";
import {ConnectWallet} from "@/components/ConnectWallet";
import {AccountPanel} from "@/components/AccountPanel";
import {SidePanel, type FlowStep} from "@/components/SidePanel";
import {
  ADDRESSES,
  USDC_DECIMALS,
  addressUrl,
  txUrl,
} from "@/lib/config";
import {
  fetchBackendHealth,
  fetchDepositByCommitment,
  fetchIndexerHealth,
  fetchIndexerRoot,
  type IndexerHealth,
  type ServiceHealth,
} from "@/lib/indexer";
import {
  erc20Abi,
  merkleRootManagerAbi,
  paymentNftAbi,
  vaultAbi,
} from "@/abi/contracts";
import {baseSepolia} from "@/lib/wagmi";
import {
  formatUnits,
  keccak256,
  encodePacked,
  parseEventLogs,
  isHex,
  zeroAddress,
} from "viem";
import {
  useAccount,
  usePublicClient,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import {createNote, noteToJSON, frToBytes32} from "@envelope/sdk";
import {useCallback, useEffect, useMemo, useState} from "react";

type SavedNote = {
  commitment: `0x${string}`;
  nullifier: `0x${string}`;
  recipientDigest: `0x${string}`;
  depositId: string;
  tokenId: string;
  secret: string;
  createdAt: number;
};

const STORAGE_KEY = "envelope.notes.v1";
const MOCK_PROOF = "0x01" as const;

function loadNotes(): SavedNote[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]") as SavedNote[];
  } catch {
    return [];
  }
}

function saveNotes(notes: SavedNote[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

function short(hex: string, n = 10): string {
  if (hex.length <= n * 2 + 2) return hex;
  return `${hex.slice(0, n + 2)}…${hex.slice(-6)}`;
}

export function TestApp() {
  const {address, isConnected, chainId} = useAccount();
  const publicClient = usePublicClient();
  const {writeContractAsync, isPending} = useWriteContract();

  const [notes, setNotes] = useState<SavedNote[]>([]);
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [rootOverride, setRootOverride] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [indexer, setIndexer] = useState<IndexerHealth>({ok: false});
  const [backend, setBackend] = useState<ServiceHealth>({ok: false});
  const [balKey, setBalKey] = useState(0);
  const [nftOwned, setNftOwned] = useState<Record<string, boolean>>({});

  const {isLoading: txLoading, isSuccess: txSuccess} =
    useWaitForTransactionReceipt({hash: txHash});

  const onChain = isConnected && chainId === baseSepolia.id;

  useEffect(() => {
    setNotes(loadNotes());
  }, []);

  const bumpBalances = useCallback(() => {
    setBalKey((k) => k + 1);
  }, []);

  const push = useCallback((msg: string) => {
    setLog((prev) =>
      [`${new Date().toLocaleTimeString()}  ${msg}`, ...prev].slice(0, 50)
    );
  }, []);

  const refreshServices = useCallback(async () => {
    const [i, b] = await Promise.all([
      fetchIndexerHealth(),
      fetchBackendHealth(),
    ]);
    setIndexer(i);
    setBackend(b);
  }, []);

  useEffect(() => {
    void refreshServices();
    const id = setInterval(() => void refreshServices(), 10_000);
    return () => clearInterval(id);
  }, [refreshServices]);

  // Verify local NFT ownership on-chain
  useEffect(() => {
    if (!publicClient || !address || notes.length === 0) {
      setNftOwned({});
      return;
    }
    let cancelled = false;
    void (async () => {
      const next: Record<string, boolean> = {};
      await Promise.all(
        notes.map(async (n) => {
          try {
            const owner = (await publicClient.readContract({
              address: ADDRESSES.paymentNft,
              abi: paymentNftAbi,
              functionName: "ownerOf",
              args: [BigInt(n.tokenId)],
            })) as string;
            next[n.tokenId] =
              owner.toLowerCase() === address.toLowerCase();
          } catch {
            next[n.tokenId] = false;
          }
        })
      );
      if (!cancelled) setNftOwned(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [publicClient, address, notes, balKey]);

  const {data: denomination} = useReadContract({
    address: ADDRESSES.vault,
    abi: vaultAbi,
    functionName: "denomination",
  });

  const {data: usdcBal, refetch: refetchBal} = useReadContract({
    address: ADDRESSES.usdc,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {enabled: Boolean(address)},
  });

  const {data: latestRoot, refetch: refetchRoot} = useReadContract({
    address: ADDRESSES.merkleRootManager,
    abi: merkleRootManagerAbi,
    functionName: "latestRoot",
  });

  const denomLabel = useMemo(() => {
    if (denomination == null) return "…";
    return `${formatUnits(denomination, USDC_DECIMALS)} USDC`;
  }, [denomination]);

  const localNfts = useMemo(
    () =>
      notes.map((n) => ({
        tokenId: n.tokenId,
        depositId: n.depositId,
        owned: nftOwned[n.tokenId],
      })),
    [notes, nftOwned]
  );

  const hasFunds =
    denomination != null && usdcBal != null && usdcBal >= denomination;
  const hasRoot =
    (rootOverride.length === 66 && isHex(rootOverride)) ||
    (Boolean(latestRoot) && latestRoot !== `0x${"0".repeat(64)}`);
  const hasNotes = notes.length > 0;

  const steps: FlowStep[] = useMemo(() => {
    const s: FlowStep[] = [
      {
        id: "connect",
        label: "Connect wallet",
        hint: onChain ? "Celo Sepolia" : "Browser wallet or WalletConnect",
        status: onChain ? "done" : "active",
      },
      {
        id: "fund",
        label: "Fund USDC",
        hint: hasFunds ? denomLabel : "Mint or transfer MockUSDC",
        status: !onChain ? "todo" : hasFunds ? "done" : "active",
      },
      {
        id: "deposit",
        label: "Deposit",
        hint: hasNotes
          ? `${notes.length} note(s) local`
          : "Mint claim NFT + save note",
        status: !hasFunds ? "todo" : hasNotes ? "done" : "active",
      },
      {
        id: "root",
        label: "Merkle root",
        hint: hasRoot
          ? "Root available"
          : indexer.ok
            ? "Wait for indexer or post mock"
            : "Indexer down — post mock root",
        status: !hasNotes ? "todo" : hasRoot ? "done" : "active",
      },
      {
        id: "redeem",
        label: "Stage + redeem",
        hint: "Burn NFT · payout − fee",
        status: !hasNotes || !hasRoot ? "todo" : "active",
      },
    ];
    return s;
  }, [onChain, hasFunds, hasNotes, hasRoot, denomLabel, notes.length, indexer.ok]);

  useEffect(() => {
    if (txSuccess) {
      void refetchBal();
      void refetchRoot();
      bumpBalances();
    }
  }, [txSuccess, refetchBal, refetchRoot, bumpBalances]);

  async function resolveRoot(): Promise<`0x${string}`> {
    if (rootOverride && isHex(rootOverride) && rootOverride.length === 66) {
      return rootOverride as `0x${string}`;
    }
    const fromIndexer = await fetchIndexerRoot();
    if (fromIndexer?.root) return fromIndexer.root;
    if (latestRoot && latestRoot !== `0x${"0".repeat(64)}`) {
      return latestRoot as `0x${string}`;
    }
    throw new Error("No Merkle root — post mock root or start indexer");
  }

  async function onMint() {
    push(
      "Mock USDC: use hardhat mint:token / mint:all, or a Celo Sepolia faucet for real tokens."
    );
  }

  async function onDeposit() {
    if (!address || !publicClient) return;
    setBusy("deposit");
    try {
      // Default 1 USDC (6 decimals) for console smoke test
      const amountRaw = 1_000_000n;
      const token = ADDRESSES.usdc;

      push("Creating Poseidon note (USDC)…");
      const note = await createNote({
        recipientDigest: 1n,
        amount: amountRaw,
        token,
      });
      const json = noteToJSON(note);
      const commitment = json.commitmentBytes32;
      const nullifier = json.nullifierBytes32;
      const recipientDigest = frToBytes32(note.recipientDigest);

      push(`Commitment ${short(commitment)}`);

      const allowance = (await publicClient.readContract({
        address: token,
        abi: erc20Abi,
        functionName: "allowance",
        args: [address, ADDRESSES.vault],
      })) as bigint;

      if (allowance < amountRaw) {
        push("Approving Vault…");
        const hash = await writeContractAsync({
          dataSuffix: ATTRIBUTION_SUFFIX,
          address: token,
          abi: erc20Abi,
          functionName: "approve",
          args: [ADDRESSES.vault, amountRaw],
        });
        setTxHash(hash);
        await publicClient.waitForTransactionReceipt({hash});
      }

      push("depositTo (lock ERC-20 + mint PaymentNFT)…");
      const hash = await writeContractAsync({
        dataSuffix: ATTRIBUTION_SUFFIX,
        address: ADDRESSES.vault,
        abi: vaultAbi,
        functionName: "depositTo",
        args: [commitment, token, amountRaw, zeroAddress, ""],
      });
      setTxHash(hash);
      const receipt = await publicClient.waitForTransactionReceipt({hash});
      if (receipt.status !== "success") {
        throw new Error(`Deposit reverted: ${hash}`);
      }

      const events = parseEventLogs({
        abi: vaultAbi,
        logs: receipt.logs,
        eventName: "Deposit",
      });
      const ev = events[0];
      if (!ev) throw new Error("Deposit event not found");

      const depositId = ev.args.depositId!.toString();
      const tokenId = ev.args.tokenId!.toString();

      const saved: SavedNote = {
        commitment,
        nullifier,
        recipientDigest,
        depositId,
        tokenId,
        secret: json.secret,
        createdAt: Date.now(),
      };
      const next = [saved, ...loadNotes()];
      saveNotes(next);
      setNotes(next);
      push(
        `Deposited depositId=${depositId} tokenId=${tokenId}. ${txUrl(hash)}`
      );
      void refreshServices();
    } catch (err) {
      push(`Deposit failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(null);
      void refetchBal();
      bumpBalances();
    }
  }

  async function onPostMockRoot(note: SavedNote) {
    if (!address || !publicClient) return;
    setBusy(`root-${note.depositId}`);
    try {
      const root = keccak256(
        encodePacked(
          ["bytes32", "uint256", "address"],
          [note.commitment, BigInt(note.depositId), address]
        )
      );
      push(`Posting mock root ${short(root)}…`);
      const hash = await writeContractAsync({
        dataSuffix: ATTRIBUTION_SUFFIX,
        address: ADDRESSES.merkleRootManager,
        abi: merkleRootManagerAbi,
        functionName: "postRoot",
        args: [root],
      });
      setTxHash(hash);
      await publicClient.waitForTransactionReceipt({hash});
      setRootOverride(root);
      push(`Root posted. ${txUrl(hash)}`);
    } catch (err) {
      push(
        `postRoot failed (need MerkleRootManager owner): ${
          err instanceof Error ? err.message : String(err)
        }`
      );
    } finally {
      setBusy(null);
      void refetchRoot();
    }
  }

  async function onRedeem(note: SavedNote) {
    if (!address || !publicClient) return;
    setBusy(`redeem-${note.depositId}`);
    try {
      const root = await resolveRoot();

      const known = (await publicClient.readContract({
        address: ADDRESSES.merkleRootManager,
        abi: merkleRootManagerAbi,
        functionName: "isKnownRoot",
        args: [root],
      })) as boolean;
      if (!known) {
        throw new Error(
          `Root ${short(root)} not on-chain — postRoot or wait for indexer`
        );
      }

      const spent = (await publicClient.readContract({
        address: ADDRESSES.vault,
        abi: vaultAbi,
        functionName: "nullifierSpent",
        args: [note.nullifier],
      })) as boolean;
      if (spent) throw new Error("Nullifier already spent");

      const dep = await fetchDepositByCommitment(note.commitment);
      if (dep) {
        push(
          `Indexer leafIndex=${dep.leafIndex ?? "?"} finalized=${dep.finalized}`
        );
      }

      push(`Staging proof on NFT #${note.tokenId}…`);
      const stageHash = await writeContractAsync({
        dataSuffix: ATTRIBUTION_SUFFIX,
        address: ADDRESSES.paymentNft,
        abi: paymentNftAbi,
        functionName: "setRedemptionProof",
        args: [
          BigInt(note.tokenId),
          MOCK_PROOF,
          root,
          note.nullifier,
          note.recipientDigest,
        ],
      });
      setTxHash(stageHash);
      await publicClient.waitForTransactionReceipt({hash: stageHash});
      push(`Staged. ${txUrl(stageHash)}`);

      push(`Redeeming depositId=${note.depositId}…`);
      const redeemHash = await writeContractAsync({
        dataSuffix: ATTRIBUTION_SUFFIX,
        address: ADDRESSES.vault,
        abi: vaultAbi,
        functionName: "redeem",
        args: [BigInt(note.depositId)],
      });
      setTxHash(redeemHash);
      await publicClient.waitForTransactionReceipt({hash: redeemHash});

      const next = loadNotes().filter((n) => n.depositId !== note.depositId);
      saveNotes(next);
      setNotes(next);
      push(`Redeemed. ${txUrl(redeemHash)}`);
    } catch (err) {
      push(`Redeem failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(null);
      void refetchBal();
      void refetchRoot();
      bumpBalances();
    }
  }

  return (
    <div className="shell">
      <main className="main">
        <header className="console-hero">
          <p className="brand-label">Envelope</p>
          <h1>Test console</h1>
          <p className="sub">
            Celo Sepolia — deposit mints a claim NFT; redeem burns it and pays
            out (mock verifier).
          </p>
          <ConnectWallet />
        </header>

        <AccountPanel localNfts={localNfts} refreshKey={balKey} />

        <section className="panel">
          <div className="acct-head">
            <h2>Contracts</h2>
            <button
              type="button"
              className="btn ghost"
              disabled={!onChain || busy !== null || denomination == null}
              onClick={() => void onMint()}
            >
              {busy === "mint" ? "Minting…" : "Mint 10× denom"}
            </button>
          </div>
          <div className="blocks blocks-2">
            <div className="block">
              <span className="block-label">Vault</span>
              <a
                className="block-value mono addr-clip"
                href={addressUrl(ADDRESSES.vault)}
                target="_blank"
                rel="noreferrer"
              >
                {short(ADDRESSES.vault, 6)}
              </a>
              <span className="block-sub mono">{ADDRESSES.vault}</span>
            </div>
            <div className="block">
              <span className="block-label">PaymentNFT</span>
              <a
                className="block-value mono addr-clip"
                href={addressUrl(ADDRESSES.paymentNft)}
                target="_blank"
                rel="noreferrer"
              >
                {short(ADDRESSES.paymentNft, 6)}
              </a>
              <span className="block-sub mono">{ADDRESSES.paymentNft}</span>
            </div>
            <div className="block">
              <span className="block-label">MockUSDC</span>
              <a
                className="block-value mono addr-clip"
                href={addressUrl(ADDRESSES.usdc)}
                target="_blank"
                rel="noreferrer"
              >
                {short(ADDRESSES.usdc, 6)}
              </a>
              <span className="block-sub">Denomination {denomLabel}</span>
            </div>
            <div className="block">
              <span className="block-label">Latest Merkle root</span>
              <span className="block-value mono addr-clip">
                {latestRoot ? short(String(latestRoot), 8) : "none"}
              </span>
              <span className="block-sub">On-chain MerkleRootManager</span>
            </div>
          </div>
        </section>

        <section className="panel">
          <h2>1. Deposit</h2>
          <p className="hint">
            Poseidon note → approve → vault.deposit → PaymentNFT. Secret in
            localStorage.
          </p>
          <button
            type="button"
            className="btn primary"
            disabled={!onChain || busy !== null || denomination == null}
            onClick={() => void onDeposit()}
          >
            {busy === "deposit" ? "Depositing…" : `Deposit ${denomLabel}`}
          </button>
        </section>

        <section className="panel">
          <h2>2. Root</h2>
          <p className="hint">
            Indexer posts Poseidon roots, or MerkleRootManager owner posts a
            mock root.
          </p>
          <label className="field">
            Root override
            <input
              className="input"
              value={rootOverride}
              onChange={(e) => setRootOverride(e.target.value.trim())}
              placeholder="0x… or leave empty"
            />
          </label>
          <button
            type="button"
            className="btn ghost"
            disabled={busy !== null}
            onClick={() => {
              void (async () => {
                const r = await fetchIndexerRoot();
                if (r) {
                  setRootOverride(r.root);
                  push(
                    `Indexer root ${short(r.root)} (leaves=${r.leafCount ?? "?"})`
                  );
                } else {
                  push("Indexer /root unavailable");
                }
              })();
            }}
          >
            Load from indexer
          </button>
        </section>

        <section className="panel">
          <h2>3. Notes / redeem</h2>
          {notes.length === 0 ? (
            <p className="hint">No local notes yet. Deposit first.</p>
          ) : (
            <div className="blocks blocks-notes">
              {notes.map((n) => (
                <div key={n.depositId} className="block note-block">
                  <span className="block-label">Deposit #{n.depositId}</span>
                  <span className="block-value mono">NFT #{n.tokenId}</span>
                  <span className="block-sub mono">{short(n.commitment, 10)}</span>
                  <div className="row" style={{marginTop: "0.55rem"}}>
                    <button
                      type="button"
                      className="btn ghost"
                      disabled={busy !== null}
                      onClick={() => void onPostMockRoot(n)}
                    >
                      {busy === `root-${n.depositId}`
                        ? "Posting…"
                        : "Post mock root"}
                    </button>
                    <button
                      type="button"
                      className="btn primary"
                      disabled={busy !== null}
                      onClick={() => void onRedeem(n)}
                    >
                      {busy === `redeem-${n.depositId}`
                        ? "Redeeming…"
                        : "Stage + redeem"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <h2>Activity</h2>
          {(txLoading || isPending) && (
            <p className="hint">Waiting for wallet / tx…</p>
          )}
          <ul className="log">
            {log.map((line, i) => (
              <li key={`${i}-${line}`}>{line}</li>
            ))}
          </ul>
        </section>
      </main>

      <SidePanel
        steps={steps}
        indexer={indexer}
        backend={backend}
        onRefresh={() => void refreshServices()}
      />
    </div>
  );
}
