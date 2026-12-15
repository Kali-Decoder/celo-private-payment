"use client";

import {useEffect, useState, type ReactNode} from "react";
import {ConnectWallet} from "@/components/ConnectWallet";
import {EnvelopeLogo} from "@/components/EnvelopeLogo";
import {
  IconCheck,
  IconDiscord,
  IconGithub,
  IconLock,
  IconRedeem,
  IconShield,
  IconTransfer,
  IconWallet,
  IconX,
} from "@/components/landing/icons";

const NAV = [
  {
    title: "Getting Started",
    href: "#getting-started",
    links: [
      {label: "Connect Your Wallet", href: "#connect-wallet"},
      {label: "Create Your First Payment", href: "#first-payment"},
    ],
  },
  {
    title: "Understanding Private Payments",
    href: "#understanding",
    links: [
      {label: "What is a Private Payment?", href: "#what-is"},
      {label: "How Payment NFTs Work", href: "#how-nfts"},
    ],
  },
  {
    title: "Managing Payments",
    href: "#managing",
    links: [
      {label: "Viewing a Payment", href: "#viewing"},
      {label: "Transferring a Payment", href: "#transferring"},
      {label: "Redeeming a Payment", href: "#redeeming"},
    ],
  },
  {
    title: "Privacy & Security",
    href: "#privacy",
    links: [{label: "What Envelope keeps private", href: "#keeps-private"}],
  },
  {
    title: "Troubleshooting",
    href: "#troubleshooting",
    links: [
      {label: "Wallet Issues", href: "#wallet-issues"},
      {label: "Payment Issues", href: "#payment-issues"},
    ],
  },
] as const;

const WALLETS = [
  {name: "MetaMask", detail: "Browser extension & mobile"},
  {name: "Rabby", detail: "Browser extension"},
  {name: "WalletConnect", detail: "Any WC-compatible wallet"},
  {name: "Coinbase Wallet", detail: "Browser extension & mobile"},
] as const;

const WALLET_ISSUES = [
  {
    q: "My wallet won't connect",
    a: "Refresh the page, unlock your wallet extension, and try again. If the popup was blocked, allow popups for this site. On mobile, open the app via WalletConnect and approve the session.",
  },
  {
    q: "I'm on the wrong network",
    a: "Envelope currently requires Celo Sepolia. Open the connect modal and switch when prompted, or change the network in your wallet to Celo Sepolia, then reconnect.",
  },
  {
    q: "My wallet rejected the transaction request",
    a: "Rejection cancels the action — nothing is submitted on-chain. Start the flow again and approve when your wallet prompts. Check you have enough CELO on Celo Sepolia for gas.",
  },
] as const;

const PAYMENT_ISSUES = [
  {
    q: "My Payment NFT is stuck in Pending",
    a: "Pending means the mint request is waiting for confirmation. Wait a few blocks on Celo Sepolia, then refresh the dashboard. If it stays pending for several minutes, check the deposit transaction hash in a block explorer.",
  },
  {
    q: "My deposit transaction failed",
    a: "Failed deposits do not mint an NFT. Confirm token allowance, balance, and gas, then create the payment again. Partial approvals can be reset in your wallet's token settings.",
  },
  {
    q: "My dashboard isn't showing a recent payment",
    a: "Confirm you're connected with the same wallet that owns the NFT, on Celo Sepolia. Hard-refresh the page. Indexing can lag a few seconds after confirmation.",
  },
  {
    q: "I transferred a payment but the recipient can't see it",
    a: "The recipient must connect the exact receiving address on Celo Sepolia. Transfers are standard NFT moves — verify the tx hash shows the NFT at their address in a block explorer.",
  },
] as const;

function CalloutIcon({tone}: {tone: "tip" | "note" | "important" | "bottom"}) {
  if (tone === "tip") return <IconCheck />;
  if (tone === "important") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v5" strokeLinecap="round" />
        <path d="M12 16h.01" strokeLinecap="round" />
      </svg>
    );
  }
  if (tone === "bottom") return <IconShield />;
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M8 4h8l2 3v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7l2-3Z" strokeLinejoin="round" />
      <path d="M8 4v3h8" strokeLinecap="round" />
      <path d="M9 12h6M9 16h4" strokeLinecap="round" />
    </svg>
  );
}

function Callout({
  tone,
  label,
  children,
}: {
  tone: "tip" | "note" | "important" | "bottom";
  label: string;
  children: ReactNode;
}) {
  return (
    <aside className={`docs-callout docs-callout--${tone}`}>
      <span className="docs-callout__icon">
        <CalloutIcon tone={tone} />
      </span>
      <div>
        <p className="docs-callout__label">{label}</p>
        <p className="docs-callout__body">{children}</p>
      </div>
    </aside>
  );
}

function AccordionList({
  items,
  openKey,
  setOpenKey,
  prefix,
}: {
  items: readonly {q: string; a: string}[];
  openKey: string | null;
  setOpenKey: (key: string | null) => void;
  prefix: string;
}) {
  return (
    <div className="docs-accordion">
      {items.map((item) => {
        const key = `${prefix}:${item.q}`;
        const open = openKey === key;
        return (
          <div key={item.q} className={`docs-accordion__item${open ? " is-open" : ""}`}>
            <button
              type="button"
              className="docs-accordion__trigger"
              aria-expanded={open}
              onClick={() => setOpenKey(open ? null : key)}
            >
              {item.q}
              <span className="docs-accordion__plus" aria-hidden />
            </button>
            <div className="docs-accordion__panel">
              <div className="docs-accordion__panel-inner">
                <p>{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DocsPage() {
  const [scrolled, setScrolled] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [activeHash, setActiveHash] = useState("#getting-started");
  const [openTrouble, setOpenTrouble] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, {passive: true});
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const ids = [
      "getting-started",
      "connect-wallet",
      "first-payment",
      "understanding",
      "what-is",
      "how-nfts",
      "managing",
      "viewing",
      "transferring",
      "redeeming",
      "privacy",
      "keeps-private",
      "troubleshooting",
      "wallet-issues",
      "payment-issues",
    ];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveHash(`#${visible[0].target.id}`);
        }
      },
      {rootMargin: "-20% 0px -55% 0px", threshold: [0.1, 0.35, 0.6]},
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="docs landing">
      <header className={`site-header${scrolled ? " is-scrolled" : ""}`}>
        <div className="container site-header__inner">
          <a href="/" className="brand" aria-label="envelope home">
            <span className="brand__mark">
              <EnvelopeLogo size="md" />
            </span>
            envelope
          </a>

          <nav className={`nav-links${navOpen ? " is-open" : ""}`} aria-label="Primary">
            <a href="/#how-it-works" onClick={() => setNavOpen(false)}>
              How It Works
            </a>
            <a href="/#faq" onClick={() => setNavOpen(false)}>
              FAQ
            </a>
            <a href="/docs" className="is-active" onClick={() => setNavOpen(false)}>
              Docs
            </a>
          </nav>

          <div className="header-actions">
            <ConnectWallet variant="compact" />
            <button
              type="button"
              className="nav-toggle"
              aria-label="Toggle navigation"
              aria-expanded={navOpen}
              onClick={() => setNavOpen((v) => !v)}
            >
              <span />
            </button>
          </div>
        </div>
      </header>

      <div className="docs-layout">
        <aside className="docs-sidebar" aria-label="User guide">
          <p className="docs-sidebar__label">User guide</p>
          <nav className="docs-nav">
            {NAV.map((group) => (
              <div key={group.title}>
                <a href={group.href} className="docs-nav__group-title">
                  {group.title}
                </a>
                <ul className="docs-nav__links">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        className={activeHash === link.href ? "is-active" : undefined}
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        <main className="docs-content">
          {/* Section 01 */}
          <section className="docs-section" id="getting-started">
            <p className="docs-kicker">— Section 01</p>
            <h1 className="docs-h1">Getting Started</h1>
            <p className="docs-lead">
              Connect a wallet and create your first private payment. Envelope is non-custodial —
              no account, no seed phrase stored by us.
            </p>

            <h2 className="docs-h2" id="connect-wallet">
              Connect Your Wallet
            </h2>
            <p className="docs-p">
              Envelope is fully non-custodial. You do not create an account — your wallet is your
              identity. Connect once, and you can create, transfer, and redeem Payment NFTs from the
              dashboard.
            </p>

            <Callout tone="tip" label="Tip">
              You need a small amount of CELO on Celo Sepolia to pay gas fees for deposits, transfers,
              and redemptions.
            </Callout>

            <p className="docs-sublabel">Supported wallets</p>
            <div className="docs-wallet-grid">
              {WALLETS.map((w) => (
                <div key={w.name} className="docs-wallet-card">
                  <span className="docs-wallet-card__icon">
                    <IconWallet />
                  </span>
                  <div>
                    <strong>{w.name}</strong>
                    <span>{w.detail}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="docs-steps">
              <article className="docs-step">
                <span className="docs-step__num">1</span>
                <div>
                  <h3>Click &apos;Connect Wallet&apos;</h3>
                  <p>
                    Use the button in the header. A modal opens with available wallet options for
                    your browser or mobile device.
                  </p>
                </div>
              </article>
              <article className="docs-step">
                <span className="docs-step__num">2</span>
                <div>
                  <h3>Choose your wallet</h3>
                  <p>
                    Select MetaMask, Rabby, WalletConnect, or another supported option. Approve the
                    connection request in your wallet app.
                  </p>
                </div>
              </article>
              <article className="docs-step">
                <span className="docs-step__num">3</span>
                <div>
                  <h3>Approve the connection</h3>
                  <p>
                    Confirm the site connection. Envelope never asks for your seed phrase or private
                    keys — only a standard wallet session.
                  </p>
                </div>
              </article>
              <article className="docs-step">
                <span className="docs-step__num">4</span>
                <div>
                  <h3>Confirm your network</h3>
                  <p>
                    Switch to Celo Sepolia when prompted. Transactions on other networks will not
                    work with the current deployment.
                  </p>
                </div>
              </article>
            </div>

            <Callout tone="note" label="Note">
              Envelope never has access to your private keys or seed phrase. All signing happens
              locally in your wallet.
            </Callout>

            <h2 className="docs-h2" id="first-payment">
              Create Your First Private Payment
            </h2>
            <p className="docs-p">
              Creating a payment locks stablecoins in a vault and mints a Payment NFT as an ownership
              certificate. That NFT is what you hold, transfer, or redeem — not a public payment
              record.
            </p>

            <div className="docs-steps">
              <article className="docs-step">
                <span className="docs-step__num">1</span>
                <div>
                  <span className="docs-step__tag">Details</span>
                  <h3>Enter payment information</h3>
                  <p>
                    From the dashboard, click Create Payment. Enter the amount, select the
                    stablecoin, and optionally add an encrypted private note visible only to future
                    holders.
                  </p>
                </div>
              </article>
              <article className="docs-step">
                <span className="docs-step__num">2</span>
                <div>
                  <span className="docs-step__tag">Deposit</span>
                  <h3>Deposit funds</h3>
                  <p>
                    Review the summary and confirm the transaction in your wallet. Funds move into
                    the Envelope vault contract — they are not sent directly to a recipient.
                  </p>
                </div>
              </article>
              <article className="docs-step">
                <span className="docs-step__num">3</span>
                <div>
                  <span className="docs-step__tag">Mint</span>
                  <h3>Submit mint request</h3>
                  <p>
                    After the deposit confirms, Envelope submits an on-chain mint request for your
                    Payment NFT tied to that vault entry.
                  </p>
                </div>
              </article>
              <article className="docs-step">
                <span className="docs-step__num">4</span>
                <div>
                  <span className="docs-step__tag">Complete</span>
                  <h3>Receive your Payment NFT</h3>
                  <p>
                    The NFT appears in your dashboard with an Active status. You can hold it,
                    transfer ownership, or redeem the underlying funds when ready.
                  </p>
                </div>
              </article>
            </div>

            <Callout tone="important" label="Important">
              Do not close the browser or disconnect your wallet while the deposit and mint are
              confirming. The dashboard updates in real time as each step completes.
            </Callout>

            <div className="docs-timeline">
              <p className="docs-timeline__label">Typical timeline</p>
              <div className="docs-timeline__grid">
                <div className="docs-timeline__item">
                  <strong>Deposit confirms</strong>
                  <span>~15s on Celo Sepolia</span>
                </div>
                <div className="docs-timeline__item">
                  <strong>NFT minted</strong>
                  <span>~1 block after</span>
                </div>
                <div className="docs-timeline__item">
                  <strong>Dashboard updates</strong>
                  <span>Immediate</span>
                </div>
              </div>
            </div>
          </section>

          {/* Section 02 */}
          <section className="docs-section" id="understanding">
            <div className="docs-section__marker">
              <span>— Section 02 —</span>
            </div>
            <h1 className="docs-h1">Understanding Private Payments</h1>
            <p className="docs-lead">
              Envelope separates the movement of funds from the record of who paid whom — so value can
              move without publishing a payment trail.
            </p>

            <h2 className="docs-h2" id="what-is">
              What is a Private Payment?
            </h2>
            <p className="docs-p">
              On a public blockchain, a normal transfer shows sender, recipient, and amount to
              everyone. Envelope keeps funds in a vault and moves a certificate of ownership instead.
              Observers see NFT activity, not a payment between two parties.
            </p>
            <p className="docs-p">
              The recipient never appears in a transaction with the sender as payment counterparties.
              From the outside, transfers look like ordinary NFT ownership changes.
            </p>

            <aside className="docs-callout docs-callout--key">
              <p className="docs-callout__label">The key idea</p>
              <p className="docs-callout__quote">
                Funds stay in the vault. Ownership of the right to claim those funds moves —
                privately.
              </p>
            </aside>

            <ul className="docs-checklist">
              <li>
                <span className="docs-checklist__mark">
                  <IconCheck />
                </span>
                No public record linking sender and recipient as payment parties
              </li>
              <li>
                <span className="docs-checklist__mark">
                  <IconCheck />
                </span>
                No on-chain visibility of the payment amount
              </li>
              <li>
                <span className="docs-checklist__mark">
                  <IconCheck />
                </span>
                The vault holds funds securely until the current NFT owner chooses to redeem
              </li>
              <li>
                <span className="docs-checklist__mark">
                  <IconCheck />
                </span>
                The payment can change hands multiple times before redemption
              </li>
            </ul>

            <h2 className="docs-h2" id="how-nfts">
              How Payment NFTs Work
            </h2>
            <p className="docs-p">
              A Payment NFT is an ERC-721 that represents the right to redeem locked vault funds.
              Its lifecycle is deposit → mint → transfer → redeem.
            </p>

            <div className="docs-lifecycle">
              <p className="docs-lifecycle__label">Payment NFT lifecycle</p>
              <div className="docs-lifecycle__flow">
                <div className="docs-lifecycle__item">
                  <div className="docs-lifecycle__dot docs-lifecycle__dot--deposit">↓</div>
                  <strong>Deposit</strong>
                  <span>Stablecoins locked in vault</span>
                </div>
                <div className="docs-lifecycle__item">
                  <div className="docs-lifecycle__dot docs-lifecycle__dot--mint">◆</div>
                  <strong>Mint</strong>
                  <span>Payment NFT minted to sender</span>
                </div>
                <div className="docs-lifecycle__item">
                  <div className="docs-lifecycle__dot docs-lifecycle__dot--transfer">→</div>
                  <strong>Transfer</strong>
                  <span>Ownership moved to recipient</span>
                </div>
                <div className="docs-lifecycle__item">
                  <div className="docs-lifecycle__dot docs-lifecycle__dot--redeem">✓</div>
                  <strong>Redeem</strong>
                  <span>NFT burned, funds released</span>
                </div>
              </div>
            </div>

            <div className="docs-accent-cards">
              <article className="docs-accent-card docs-accent-card--deposit">
                <p className="docs-accent-card__label">1 · Deposit</p>
                <h3>Funds are locked into a vault</h3>
                <p>
                  You approve and deposit stablecoins into the Envelope vault contract. The lock is
                  recorded as a private commitment rather than a readable payment to a recipient.
                </p>
              </article>
              <article className="docs-accent-card docs-accent-card--mint">
                <p className="docs-accent-card__label">2 · Mint</p>
                <h3>A Payment NFT is created</h3>
                <p>
                  Once the deposit confirms, an ERC-721 Payment NFT is minted to your wallet. That
                  token is your portable proof of claim over the vaulted funds.
                </p>
              </article>
              <article className="docs-accent-card docs-accent-card--transfer">
                <p className="docs-accent-card__label">3 · Transfer</p>
                <h3>Ownership moves without moving funds</h3>
                <p>
                  Transferring the NFT reassigns who can redeem. Funds stay in the vault; only
                  ownership of the claim changes hands on-chain.
                </p>
              </article>
              <article className="docs-accent-card docs-accent-card--redeem">
                <p className="docs-accent-card__label">4 · Redeem</p>
                <h3>Burn the NFT, release the funds</h3>
                <p>
                  The current holder submits a zero-knowledge ownership proof. The contract burns
                  the NFT and releases stablecoins in one atomic transaction.
                </p>
              </article>
            </div>
          </section>

          {/* Section 03 */}
          <section className="docs-section" id="managing">
            <p className="docs-kicker">— Section 03</p>
            <h1 className="docs-h1">Managing Payments</h1>
            <p className="docs-lead">
              Your dashboard lists every Payment NFT you hold — with status, history, and actions to
              transfer or redeem.
            </p>

            <h2 className="docs-h2" id="viewing">
              Viewing a Payment
            </h2>
            <p className="docs-p">
              Open any certificate from My Payments to see amount (when available to you), status,
              network, and available actions. Status tells you what you can do next:
            </p>

            <ul className="docs-statuses">
              <li className="docs-status">
                <span className="docs-status__pill">
                  <span className="docs-status__dot docs-status__dot--pending" />
                  Pending
                </span>
                Minting in progress
              </li>
              <li className="docs-status">
                <span className="docs-status__pill">
                  <span className="docs-status__dot docs-status__dot--active" />
                  Active
                </span>
                NFT minted — transfer and redeem available
              </li>
              <li className="docs-status">
                <span className="docs-status__pill">
                  <span className="docs-status__dot docs-status__dot--transferred" />
                  Transferred
                </span>
                Ownership moved to another address
              </li>
              <li className="docs-status">
                <span className="docs-status__pill">
                  <span className="docs-status__dot docs-status__dot--redeemed" />
                  Redeemed
                </span>
                NFT burned, funds released
              </li>
            </ul>

            <p className="docs-sublabel">Available actions (while Active)</p>
            <div className="docs-action-grid">
              <article className="docs-action-card">
                <span className="docs-action-card__icon">
                  <IconTransfer />
                </span>
                <h3>Transfer</h3>
                <p>Send ownership to another wallet.</p>
                <a href="#transferring">Transfer certificate →</a>
              </article>
              <article className="docs-action-card">
                <span className="docs-action-card__icon">
                  <IconRedeem />
                </span>
                <h3>Redeem</h3>
                <p>Claim funds and close the vault entry.</p>
                <a href="#redeeming">Redeem payment →</a>
              </article>
            </div>

            <h2 className="docs-h2" id="transferring">
              Transferring a Payment
            </h2>
            <p className="docs-p">
              Transferring reassigns ownership and redemption rights to another wallet. The
              underlying funds stay in the vault until someone redeems.
            </p>

            <Callout tone="important" label="Important">
              Ownership transfer is irreversible. Double-check the recipient address before you
              confirm in your wallet.
            </Callout>

            <div className="docs-steps">
              <article className="docs-step">
                <span className="docs-step__num">1</span>
                <div>
                  <h3>Start transfer</h3>
                  <p>
                    Open the certificate in your dashboard and click Transfer Certificate (or
                    Transfer).
                  </p>
                </div>
              </article>
              <article className="docs-step">
                <span className="docs-step__num">2</span>
                <div>
                  <h3>Enter recipient address</h3>
                  <p>
                    Paste the full wallet address. Envelope shows a shortened version for
                    verification. You can add an optional encrypted note only the new owner will see.
                  </p>
                </div>
              </article>
              <article className="docs-step">
                <span className="docs-step__num">3</span>
                <div>
                  <h3>Confirm ownership transfer</h3>
                  <p>
                    Review the summary, acknowledge irreversibility, and approve the wallet
                    transaction. The NFT transfer is a standard on-chain transfer.
                  </p>
                </div>
              </article>
              <article className="docs-step">
                <span className="docs-step__num">4</span>
                <div>
                  <h3>Transfer complete</h3>
                  <p>
                    Once confirmed, the certificate moves to the recipient&apos;s wallet and your
                    dashboard shows Transferred. A receipt with the transaction hash is shown for
                    your records.
                  </p>
                </div>
              </article>
            </div>

            <Callout tone="note" label="Note">
              The recipient does not need to take any action to receive the NFT — it arrives in their
              wallet automatically. They can log into Envelope and see it ready to transfer further or
              redeem.
            </Callout>

            <h2 className="docs-h2" id="redeeming">
              Redeeming a Payment
            </h2>
            <p className="docs-p">
              Redemption is the final step — you burn the Payment NFT and receive the locked
              stablecoins in your wallet. This action is permanent and cannot be undone.
            </p>

            <div className="docs-steps">
              <article className="docs-step">
                <span className="docs-step__num">1</span>
                <div>
                  <h3>Verify ownership</h3>
                  <p>
                    Only the current NFT holder can redeem. Open the payment and click Redeem Funds.
                    Envelope confirms your wallet holds the certificate before proceeding.
                  </p>
                </div>
              </article>
              <article className="docs-step">
                <span className="docs-step__num">2</span>
                <div>
                  <h3>Review and acknowledge</h3>
                  <p>
                    A confirmation screen shows certificate details. Acknowledge that redemption is
                    irreversible and the NFT will be permanently burned, then continue.
                  </p>
                </div>
              </article>
              <article className="docs-step">
                <span className="docs-step__num">3</span>
                <div>
                  <h3>Zero-knowledge verification</h3>
                  <p>
                    Envelope generates a local ownership proof in your browser. The proof is submitted
                    to the vault contract without revealing your wallet&apos;s full history.
                  </p>
                </div>
              </article>
              <article className="docs-step">
                <span className="docs-step__num">4</span>
                <div>
                  <h3>Payment completion</h3>
                  <p>
                    The contract verifies the proof, burns the NFT, and releases stablecoins in a
                    single atomic transaction. Status becomes Redeemed once confirmed.
                  </p>
                </div>
              </article>
            </div>

            <Callout tone="tip" label="Tip">
              Redemption sends stablecoins directly to your connected wallet. Ensure you&apos;re
              connected with the wallet that currently holds the Payment NFT — redeeming from a
              different address will fail.
            </Callout>
          </section>

          {/* Section 04 */}
          <section className="docs-section" id="privacy">
            <p className="docs-kicker">— Section 04</p>
            <h1 className="docs-h1">Privacy &amp; Security</h1>
            <p className="docs-lead">
              Privacy and security aren&apos;t optional features in Envelope — they&apos;re built into
              how the protocol works at a fundamental level.
            </p>

            <h2 className="docs-h2" id="keeps-private">
              What Envelope keeps private
            </h2>

            <div className="docs-compare">
              <p className="docs-compare__label">What the blockchain sees vs what it hides</p>
              <div className="docs-compare__cols">
                <div className="docs-compare__col">
                  <p className="docs-compare__heading docs-compare__heading--visible">
                    <span className="docs-status__dot docs-status__dot--active" />
                    Visible on-chain
                  </p>
                  <ul>
                    <li>A vault was created</li>
                    <li>An NFT was minted</li>
                    <li>An NFT was transferred</li>
                    <li>An NFT was burned</li>
                    <li>Transaction timestamps</li>
                  </ul>
                </div>
                <div className="docs-compare__col">
                  <p className="docs-compare__heading docs-compare__heading--private">
                    <IconLock width={14} height={14} />
                    Sealed &amp; private
                  </p>
                  <ul>
                    <li>Payment amount</li>
                    <li>Who sent the payment</li>
                    <li>Who received it</li>
                    <li>Any attached message</li>
                    <li>Financial history</li>
                  </ul>
                </div>
              </div>
            </div>

            <p className="docs-p">
              Sensitive payment details never appear as readable fields on the public ledger.
              Observers can see protocol activity without reconstructing who paid whom or how much.
            </p>

            <p className="docs-sublabel">How private payments work</p>
            <div className="docs-letter-steps">
              <article className="docs-letter-step">
                <span className="docs-letter-step__mark">A</span>
                <div>
                  <h3>You lock funds, not send them</h3>
                  <p>
                    Funds are deposited into a vault rather than sent directly, which prevents a
                    public payment record. The vault does not expose depositor identity or amount in
                    a readable field.
                  </p>
                </div>
              </article>
              <article className="docs-letter-step">
                <span className="docs-letter-step__mark">B</span>
                <div>
                  <h3>An NFT carries the value privately</h3>
                  <p>
                    A Payment NFT stands in for the locked funds. Moving money looks like a standard
                    NFT transfer without financial context attached on-chain.
                  </p>
                </div>
              </article>
              <article className="docs-letter-step">
                <span className="docs-letter-step__mark">C</span>
                <div>
                  <h3>Redemption is verified without exposure</h3>
                  <p>
                    Zero-knowledge proofs generated in the browser prove ownership during redemption
                    without revealing your full transaction history.
                  </p>
                </div>
              </article>
            </div>

            <h2 className="docs-h2">How ownership verification keeps payments secure</h2>
            <p className="docs-p">
              Because funds are bearer instruments tied to an NFT, security means only the rightful
              owner can redeem. Envelope enforces that with on-chain rules:
            </p>

            <ul className="docs-checklist">
              <li>
                <span className="docs-checklist__mark">
                  <IconCheck />
                </span>
                The vault contract only releases funds when the caller can prove they hold the
                Payment NFT
              </li>
              <li>
                <span className="docs-checklist__mark">
                  <IconCheck />
                </span>
                The NFT is burned in the same transaction — it cannot be reused or double-spent
              </li>
              <li>
                <span className="docs-checklist__mark">
                  <IconCheck />
                </span>
                Envelope has no admin keys and cannot override, freeze, or redirect any vault entry
              </li>
              <li>
                <span className="docs-checklist__mark">
                  <IconCheck />
                </span>
                Vault contracts are immutable — once deployed, the rules cannot change
              </li>
              <li>
                <span className="docs-checklist__mark">
                  <IconCheck />
                </span>
                Every redemption is independently verifiable on-chain using the transaction hash
              </li>
            </ul>

            <Callout tone="note" label="Note">
              Envelope targets audited deployments before mainnet. Critical and high-severity
              findings are resolved prior to production release. Check the Security section for
              reports when published.
            </Callout>

            <Callout tone="bottom" label="Bottom line">
              Envelope cannot see your funds, cannot stop a redemption, and cannot identify who made a
              payment to whom. Guarantees are enforced by mathematics and code — not by trust in any
              company or server.
            </Callout>
          </section>

          {/* Section 05 */}
          <section className="docs-section" id="troubleshooting">
            <p className="docs-kicker">— Section 05</p>
            <h1 className="docs-h1">Troubleshooting</h1>
            <p className="docs-lead">
              Most issues with Envelope are wallet or network related and resolve quickly. Find your
              issue below.
            </p>

            <div className="docs-trouble-group" id="wallet-issues">
              <div className="docs-trouble-group__head">
                <IconWallet />
                <h3>Wallet Issues</h3>
              </div>
              <AccordionList
                items={WALLET_ISSUES}
                openKey={openTrouble}
                setOpenKey={setOpenTrouble}
                prefix="wallet"
              />
            </div>

            <div className="docs-trouble-group" id="payment-issues">
              <div className="docs-trouble-group__head">
                <IconShield />
                <h3>Payment Issues</h3>
              </div>
              <AccordionList
                items={PAYMENT_ISSUES}
                openKey={openTrouble}
                setOpenKey={setOpenTrouble}
                prefix="payment"
              />
            </div>

            <Callout tone="tip" label="Tip">
              For issues not covered here, visit the FAQ on the home page, or reach support with your
              wallet address (never your seed phrase) and a short description of the problem.
            </Callout>
          </section>
        </main>
      </div>

      <footer className="site-footer">
        <div className="container">
          <div className="site-footer__top">
            <div className="site-footer__brand">
              <a href="/" className="brand">
                <span className="brand__mark">
                  <EnvelopeLogo size="sm" />
                </span>
                envelope
              </a>
              <p className="site-footer__tagline">
                Private payment infrastructure for the decentralized web.
              </p>
            </div>

            <nav className="site-footer__nav" aria-label="Footer">
              <a href="/">Home</a>
              <a href="/#faq">FAQs</a>
              <a href="/docs">Documentation</a>
              <a href="/console">Test Console</a>
            </nav>

            <div className="site-footer__social">
              <a href="https://x.com" target="_blank" rel="noreferrer" aria-label="X">
                <IconX width={16} height={16} />
              </a>
              <a href="https://discord.com" target="_blank" rel="noreferrer" aria-label="Discord">
                <IconDiscord width={16} height={16} />
              </a>
              <a href="https://github.com" target="_blank" rel="noreferrer" aria-label="GitHub">
                <IconGithub width={16} height={16} />
              </a>
            </div>
          </div>

          <p className="site-footer__bottom">
            © {new Date().getFullYear()} Envelope Protocol — All rights reserved
          </p>
        </div>
      </footer>
    </div>
  );
}
