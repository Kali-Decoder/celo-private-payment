"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {createPortal} from "react-dom";
import type {Connector} from "wagmi";
import {useAccount, useConnect, useDisconnect, useSwitchChain} from "wagmi";
import {WALLET_DISCONNECTED_EVENT} from "@/components/AuthProvider";
import {baseSepolia} from "@/lib/wagmi";
import {WALLETCONNECT_PROJECT_ID} from "@/lib/config";
import {CeloIcon} from "@/components/TokenIcon";

type ConnectWalletProps = {
  variant?: "default" | "compact";
  className?: string;
  label?: string;
  /** Open the modal on mount (first-screen gate). */
  autoOpen?: boolean;
  /** Keep modal open; block dismiss until connected. */
  required?: boolean;
};

type ModalStep = "select" | "connecting" | "wrong-network";

type WalletOptionId = "metamask" | "rabby" | "walletConnect";

type WalletOption = {
  id: WalletOptionId;
  name: string;
  subtitle: string;
  popular?: boolean;
  available: boolean;
  connector?: Connector;
  icon: ReactNode;
};

const CHAIN_NAMES: Record<number, string> = {
  1: "Ethereum Mainnet",
  11155111: "Ethereum Sepolia",
  11142220: "Celo Sepolia",
  8453: "Base",
  84532: "Base Sepolia",
  137: "Polygon",
  80002: "Polygon Amoy",
  42161: "Arbitrum One",
  10: "Optimism",
};

function chainLabel(chainId?: number): string {
  if (!chainId) return "Unknown";
  return CHAIN_NAMES[chainId] ?? `Chain ${chainId}`;
}

function IconClose() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
      <path
        d="M4 4l8 8M12 4l-8 8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconKey() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <circle cx="8" cy="14" r="3.5" />
      <path d="M11 12.5 20 3.5M17 4.5l2.5 2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconLock() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" strokeLinecap="round" />
    </svg>
  );
}

function IconShield() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M12 3 5 6v5c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
      <path d="m9.5 12 1.8 1.8 3.4-3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconWarn() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M12 4 3.5 19h17L12 4Z" strokeLinejoin="round" />
      <path d="M12 10v4.5M12 17.5h.01" strokeLinecap="round" />
    </svg>
  );
}

function IconMetaMask() {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <path fill="#E2761B" d="M32.5 4.5 20.2 13.6l2.3-5.4z" />
      <path fill="#E4761B" d="m3.6 4.5 12.1 9.2-2.1-5.5zm25.8 22.4-3.3 5 7 1.9 2-6.8zm-28.7.1 2 6.8 7-1.9-3.3-5z" />
      <path
        fill="#E4761B"
        d="m10.1 16.2-1.9 2.8 6.7.3-.2-7.2zm15.8 0-4.7-4.2-.1 7.3 6.7-.3zM10.3 31.9l4-2-3.4-2.6zm11.4-2 4 2-0.6-4.6z"
      />
      <path fill="#D7C1B3" d="m25.7 31.9-4-2 .3 2.6.1 1.1zm-15.4 0 3.6 1.7.1-1.1.3-2.6z" />
      <path fill="#233447" d="m14.6 24.5-3.3-.9 2.3-1.1zm6.8 0 1 1.1 2.3-1.1z" />
      <path fill="#CD6116" d="m10.3 27.3.6 4.6 3.4-2.6-.2-2.3zm11.4-2.3-.2 2.3 3.4 2.6.6-4.6zm3.6-6-.3 5.2 4-.1-1.1-2.8zm-19.5 2.3-1.1 2.8 4 .1-.3-5.2z" />
      <path fill="#E4751F" d="m9.3 19 2.2 4.4-.1-2.2zm14.3 2.2-.1 2.2 2.2-4.4zm-8.5 6.1.2 2.4 2.8-.1-.1-1.4zm4.6 0 .9.9-.1 1.4 2.8.1z" />
      <path fill="#F6851B" d="m21.7 27.3.6-4.6 1.6 3.7zM13.7 22.7l.6 4.6-2.2-.9zm8.1 5.9-2.8-.1.2 1.5-.1.9zm-8.5.5-.1-1 .2-1.4-2.8.1z" />
      <path fill="#C0AD9E" d="m14.2 32.5-.1-1.1-3.4.4 2.4 1.7zm7.6-1.1-.1 1.1.9 1 2.6-1.7z" />
      <path fill="#161616" d="m21.3 27.2 1 3.9-2.4-2.1zm-7.6 1.8-2.4 2.1 1-3.9z" />
      <path fill="#763D16" d="m32.2 12.8 1.1 5.3-2.4-.1 1.1-2.5zm-28.4 2.7 1.1 2.5-2.4.1 1.1-5.3zm20.5 3.8.5 8.4-1.1-.5-1.1-5.2zm-14.2 2.7-1.1 5.2-1.1.5.5-8.4z" />
      <path fill="#F6851B" d="M31.1 12.8 20.2 20.8l1.5-4.1zm-26.2 0 8.6 3.9 1.5 4.1zM21.7 27.3l1.3-.1 2.6-5.3.6 4.6zm-9.8-5.4 2.6 5.3 1.3.1-2.2-.9z" />
    </svg>
  );
}

function IconRabby() {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="8" fill="#708CFF" />
      <path
        fill="#fff"
        d="M18 8c-3.2 0-5.5 2.1-6.2 5.1-.4 1.6-.2 3.2.4 4.5-.8.7-1.3 1.8-1.3 3 0 2.1 1.7 3.8 3.8 3.8h.4c.6 1.6 2.1 2.8 3.9 2.8s3.3-1.2 3.9-2.8h.4c2.1 0 3.8-1.7 3.8-3.8 0-1.2-.5-2.3-1.3-3 .6-1.3.8-2.9.4-4.5C23.5 10.1 21.2 8 18 8Zm-3.2 12.2c-.6 0-1.1-.5-1.1-1.1s.5-1.1 1.1-1.1 1.1.5 1.1 1.1-.5 1.1-1.1 1.1Zm6.4 0c-.6 0-1.1-.5-1.1-1.1s.5-1.1 1.1-1.1 1.1.5 1.1 1.1-.5 1.1-1.1 1.1Z"
      />
    </svg>
  );
}

function IconWalletConnect() {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="8" fill="#3396FF" />
      <path
        fill="#fff"
        d="M11.2 14.6c3.8-3.7 9.8-3.7 13.6 0l.5.4c.2.2.2.5 0 .7l-1.5 1.5a.5.5 0 0 1-.7 0l-.6-.6c-2.6-2.5-6.8-2.5-9.4 0l-.6.6a.5.5 0 0 1-.7 0l-1.5-1.5a.5.5 0 0 1 0-.7l.9-.4Zm16.8 3.1 1.4 1.3c.2.2.2.5 0 .7l-6.1 6a1 1 0 0 1-1.4 0l-4.3-4.3a.2.2 0 0 0-.3 0l-4.3 4.3a1 1 0 0 1-1.4 0l-6.1-6a.5.5 0 0 1 0-.7l1.4-1.3a.5.5 0 0 1 .7 0l4.3 4.3c.1.1.2.1.3 0l4.3-4.3a1 1 0 0 1 1.4 0l4.3 4.3c.1.1.2.1.3 0l4.3-4.3a.5.5 0 0 1 .7 0Z"
      />
    </svg>
  );
}

function matchConnector(
  connectors: readonly Connector[],
  kind: WalletOptionId
): Connector | undefined {
  const lower = (s: string) => s.toLowerCase();
  if (kind === "walletConnect") {
    return connectors.find((c) => c.id === "walletConnect" || lower(c.name).includes("walletconnect"));
  }
  if (kind === "metamask") {
    return connectors.find((c) => {
      const id = lower(c.id);
      const name = lower(c.name);
      return id.includes("metamask") || name.includes("metamask") || id === "io.metamask";
    });
  }
  return connectors.find((c) => {
    const id = lower(c.id);
    const name = lower(c.name);
    return id.includes("rabby") || name.includes("rabby");
  });
}

function detectInjectedFlags() {
  if (typeof window === "undefined") {
    return {metamask: false, rabby: false};
  }
  const eth = window.ethereum as
    | {isMetaMask?: boolean; isRabby?: boolean; providers?: Array<{isMetaMask?: boolean; isRabby?: boolean}>}
    | undefined;
  const providers = eth?.providers?.length ? eth.providers : eth ? [eth] : [];
  return {
    metamask: providers.some((p) => p.isMetaMask && !p.isRabby),
    rabby: providers.some((p) => p.isRabby),
  };
}

export function ConnectWallet({
  variant = "default",
  className = "",
  label = "Connect Wallet",
  autoOpen = false,
  required = false,
}: ConnectWalletProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(autoOpen);
  /** Keeps portal mounted through exit animation */
  const [presented, setPresented] = useState(autoOpen);
  const [exiting, setExiting] = useState(false);
  const [step, setStep] = useState<ModalStep>("select");
  const [pendingWallet, setPendingWallet] = useState<WalletOption | null>(null);
  const [stepEnterKey, setStepEnterKey] = useState(0);

  const {address, isConnected, chainId} = useAccount();
  const {connect, connectors, isPending, error, reset} = useConnect();
  const {disconnect} = useDisconnect();
  const {switchChain, isPending: switching, error: switchError} = useSwitchChain();

  const injectedFlags = useMemo(() => detectInjectedFlags(), [mounted, open]);
  const wrongChain = isConnected && chainId !== baseSepolia.id;

  const finishClose = useCallback(() => {
    setPresented(false);
    setExiting(false);
    setOpen(false);
    setStep("select");
    setPendingWallet(null);
    reset();
  }, [reset]);

  const closeModal = useCallback(() => {
    if (required && !isConnected) return;
    if (!presented || exiting) return;
    setExiting(true);
    setOpen(false);
  }, [required, isConnected, presented, exiting]);

  const goStep = useCallback((next: ModalStep) => {
    setStep(next);
    setStepEnterKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (!exiting) return;
    const t = window.setTimeout(finishClose, 360);
    return () => window.clearTimeout(t);
  }, [exiting, finishClose]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !autoOpen || isConnected) return;
    setPresented(true);
    setExiting(false);
    setOpen(true);
    goStep("select");
  }, [mounted, autoOpen, isConnected, goStep]);

  useEffect(() => {
    if (!open || exiting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, exiting, closeModal]);

  useEffect(() => {
    const onDisconnected = () => {
      reset();
      if (required || autoOpen) {
        setPresented(true);
        setExiting(false);
        setOpen(true);
        goStep("select");
        setPendingWallet(null);
        return;
      }
      closeModal();
    };
    window.addEventListener(WALLET_DISCONNECTED_EVENT, onDisconnected);
    return () => window.removeEventListener(WALLET_DISCONNECTED_EVENT, onDisconnected);
  }, [closeModal, reset, required, autoOpen, goStep]);

  useEffect(() => {
    if (!presented || exiting) return;
    if (isConnected && wrongChain) {
      goStep("wrong-network");
      if (!open) {
        setOpen(true);
      }
      return;
    }
    if (isConnected && !wrongChain && open) {
      setExiting(true);
      setOpen(false);
    }
  }, [isConnected, wrongChain, open, presented, exiting, goStep]);

  const walletOptions = useMemo<WalletOption[]>(() => {
    const injected = connectors.find((c) => c.id === "injected");
    const mm = matchConnector(connectors, "metamask") ?? (injectedFlags.metamask ? injected : undefined);
    const rabby = matchConnector(connectors, "rabby") ?? (injectedFlags.rabby ? injected : undefined);
    const wc = matchConnector(connectors, "walletConnect");

    return [
      {
        id: "metamask",
        name: "MetaMask",
        subtitle: "Browser extension",
        popular: true,
        available: Boolean(mm),
        connector: mm,
        icon: <IconMetaMask />,
      },
      {
        id: "rabby",
        name: "Rabby",
        subtitle: "Browser extension",
        available: Boolean(rabby),
        connector: rabby,
        icon: <IconRabby />,
      },
      {
        id: "walletConnect",
        name: "WalletConnect",
        subtitle: "Scan QR code",
        available: Boolean(wc && WALLETCONNECT_PROJECT_ID),
        connector: wc,
        icon: <IconWalletConnect />,
      },
    ];
  }, [connectors, injectedFlags]);

  const openModal = useCallback(() => {
    reset();
    if (isConnected && wrongChain) {
      goStep("wrong-network");
    } else if (isConnected) {
      return;
    } else {
      goStep("select");
    }
    setPresented(true);
    setExiting(false);
    // Next frame so enter CSS transitions run from the closed state
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setOpen(true));
    });
  }, [isConnected, wrongChain, reset, goStep]);

  const connectWallet = async (option: WalletOption) => {
    if (!option.connector || !option.available) return;
    setPendingWallet(option);
    goStep("connecting");
    reset();
    try {
      connect(
        {connector: option.connector, chainId: baseSepolia.id},
        {
          onError: () => {
            goStep("select");
          },
        }
      );
    } catch {
      goStep("select");
    }
  };

  const onSwitchNetwork = () => {
    switchChain(
      {chainId: baseSepolia.id},
      {
        onSuccess: () => closeModal(),
      }
    );
  };

  if (!mounted) {
    return (
      <div className={`connect ${className}`.trim()}>
        <button type="button" className="btn btn-primary" disabled>
          {label}
        </button>
      </div>
    );
  }

  const modal =
    presented &&
    createPortal(
      <div
        className={`cw-overlay${open && !exiting ? " is-open" : ""}${exiting ? " is-leaving" : ""}`}
        role="presentation"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) closeModal();
        }}
        onAnimationEnd={(e) => {
          if (e.target !== e.currentTarget) return;
          if (exiting) finishClose();
        }}
      >
        <div
          className={`cw-modal${open && !exiting ? " is-open" : ""}${exiting ? " is-leaving" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <div key={`${step}-${stepEnterKey}`} className="cw-modal__step">
            {step === "select" && (
              <>
                <div className="cw-modal__head">
                  <h2 id={titleId} className="cw-modal__title">
                    Connect Wallet
                  </h2>
                  {!required && (
                    <button
                      type="button"
                      className="cw-modal__close"
                      onClick={closeModal}
                      aria-label="Close"
                    >
                      <IconClose />
                    </button>
                  )}
                </div>
                <p className="cw-modal__lead">
                  Connect your wallet to create private payment NFTs, transfer ownership, and redeem
                  locked funds — all without intermediaries.
                </p>
                <div className="cw-wallet-list">
                  {walletOptions.map((option, index) => (
                    <button
                      key={option.id}
                      type="button"
                      className="cw-wallet"
                      style={{"--cw-i": index} as CSSProperties}
                      disabled={!option.available || isPending}
                      onClick={() => void connectWallet(option)}
                    >
                      <span
                        className={`cw-wallet__icon cw-wallet__icon--${
                          option.id === "metamask" ? "mm" : option.id === "rabby" ? "rabby" : "wc"
                        }`}
                      >
                        {option.icon}
                      </span>
                      <span className="cw-wallet__meta">
                        <span className="cw-wallet__name-row">
                          <span className="cw-wallet__name">{option.name}</span>
                          {option.popular && <span className="cw-wallet__badge">Popular</span>}
                        </span>
                        <span className="cw-wallet__sub">{option.subtitle}</span>
                      </span>
                      <span className="cw-wallet__arrow" aria-hidden="true">
                        →
                      </span>
                    </button>
                  ))}
                </div>
                <div className="cw-modal__footer">
                  <p className="cw-trust" style={{"--cw-i": 0} as CSSProperties}>
                    <IconKey /> Self-custodial — you keep your keys
                  </p>
                  <p className="cw-trust" style={{"--cw-i": 1} as CSSProperties}>
                    <IconLock /> Secure, read-only wallet connection
                  </p>
                  <p className="cw-trust" style={{"--cw-i": 2} as CSSProperties}>
                    <IconShield /> Envelope never controls your assets
                  </p>
                </div>
                {!WALLETCONNECT_PROJECT_ID && (
                  <p className="cw-modal__error">
                    WalletConnect needs NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID
                  </p>
                )}
                {error && <p className="cw-modal__error">{error.message}</p>}
              </>
            )}

            {step === "connecting" && pendingWallet && (
              <>
                <div className="cw-modal__head">
                  <h2 id={titleId} className="cw-modal__title">
                    Connecting to {pendingWallet.name}…
                  </h2>
                  {!required && (
                    <button
                      type="button"
                      className="cw-modal__close"
                      onClick={closeModal}
                      aria-label="Close"
                    >
                      <IconClose />
                    </button>
                  )}
                </div>
                <div className="cw-connecting">
                  <span className="cw-connecting__ring" aria-hidden="true" />
                  <span className="cw-connecting__icon">{pendingWallet.icon}</span>
                  <p className="cw-connecting__name">{pendingWallet.name}</p>
                  <div className="cw-spinner" aria-hidden="true" />
                  <p className="cw-connecting__status">Waiting for wallet approval…</p>
                  <p className="cw-connecting__hint">
                    Open the {pendingWallet.name} extension and confirm the connection request.
                  </p>
                </div>
                {error && <p className="cw-modal__error">{error.message}</p>}
              </>
            )}

            {step === "wrong-network" && (
              <>
                <div className="cw-modal__head">
                  <h2 id={titleId} className="cw-modal__title">
                    Wrong Network
                  </h2>
                  {!required && (
                    <button
                      type="button"
                      className="cw-modal__close"
                      onClick={closeModal}
                      aria-label="Close"
                    >
                      <IconClose />
                    </button>
                  )}
                </div>
                <div className="cw-wrong">
                  <span className="cw-wrong__icon">
                    <IconWarn />
                  </span>
                  <p className="cw-wrong__title">Switch to Celo Sepolia</p>
                  <p className="cw-wrong__desc">
                    Envelope currently operates on the Celo Sepolia network. Switch networks to
                    continue.
                  </p>
                  <div className="cw-networks">
                    <div className="cw-network cw-network--current">
                      <span className="cw-network__label">Current network</span>
                      <span className="cw-network__value">{chainLabel(chainId)}</span>
                    </div>
                    <div className="cw-network cw-network--required">
                      <span className="cw-network__label">Required network</span>
                      <span className="cw-network__value cw-network__value--celo">
                        <CeloIcon size={16} />
                        Celo Sepolia
                      </span>
                    </div>
                  </div>
                  <div className="cw-wrong__actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-lg"
                      disabled={switching}
                      onClick={onSwitchNetwork}
                    >
                      {switching ? "Switching…" : "Switch Network"}
                    </button>
                    {!required && (
                      <button type="button" className="cw-cancel" onClick={closeModal}>
                        Cancel
                      </button>
                    )}
                  </div>
                  {switchError && <p className="cw-modal__error">{switchError.message}</p>}
                </div>
              </>
            )}
          </div>
        </div>
      </div>,
      document.body
    );

  if (!isConnected) {
    const btnClass =
      variant === "compact" ? "btn btn-primary btn-glow" : "btn btn-primary";
    return (
      <div className={`connect ${variant === "compact" ? "header-connect" : ""} ${className}`.trim()}>
        {variant === "default" ? (
          <div className="row">
            <button type="button" className={btnClass} onClick={openModal}>
              {label}
            </button>
          </div>
        ) : (
          <button type="button" className={btnClass} onClick={openModal}>
            {label}
          </button>
        )}
        {modal}
      </div>
    );
  }

  const shortAddress = address
    ? `${address.slice(0, 6)}…${address.slice(-4)}`
    : "";

  return (
    <div className={`connect cw-connected ${className}`.trim()}>
      {wrongChain ? (
        <button type="button" className="btn btn-primary" onClick={openModal}>
          Switch network
        </button>
      ) : (
        <a href="/dashboard" className="btn btn-primary mono">
          {shortAddress}
        </a>
      )}
      {variant !== "compact" && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => disconnect()}>
          Disconnect
        </button>
      )}
      {modal}
    </div>
  );
}
