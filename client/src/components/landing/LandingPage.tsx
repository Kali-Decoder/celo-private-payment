"use client";

import {useEffect, useState} from "react";
import {ConnectWallet} from "@/components/ConnectWallet";
import {EnvelopeLogo} from "@/components/EnvelopeLogo";
import {HeroBackdrop} from "@/components/landing/HeroBackdrop";
import {
  IconBadge,
  IconBolt,
  IconCheck,
  IconControls,
  IconLock,
  IconNft,
  IconRedeem,
  IconShield,
  IconTransfer,
  IconVault,
  IconWallet,
  IconX,
} from "@/components/landing/icons";

const HOW_STEPS = [
  {
    label: "Step 01",
    title: "Deposit Funds",
    desc: "Lock any supported stablecoin into the Envelope secure vault. Your deposit is immutably recorded on-chain with a cryptographic receipt.",
    icon: IconWallet,
  },
  {
    label: "Step 02",
    title: "Receive Payment NFT",
    desc: "An NFT is minted to your wallet. This token represents full ownership of the locked funds — transferable, private, verifiable.",
    icon: IconNft,
  },
  {
    label: "Step 03",
    title: "Transfer Ownership",
    desc: "Send the NFT to any wallet address. The locked funds stay in the vault — only the ownership of the redemption right moves.",
    icon: IconTransfer,
  },
  {
    label: "Step 04",
    title: "Redeem Funds",
    desc: "The current NFT holder burns the token to unlock and withdraw the stablecoin balance — atomically and without counterparty.",
    icon: IconRedeem,
  },
] as const;

const PRIVACY_CARDS = [
  {
    title: "Encrypted Payment Data",
    tag: "AES-256-GCM",
    desc: "Sensitive payment metadata is encrypted at the contract layer so observers cannot reconstruct who paid whom.",
    icon: IconLock,
  },
  {
    title: "Private by Default",
    tag: "PRIVATE BY DEFAULT",
    desc: "Every vault deposit starts private. No opt-in step — unlinkability is the baseline, not an add-on.",
    icon: IconShield,
  },
  {
    title: "Zero-Knowledge Withdrawals",
    tag: "ZK-PROOFS",
    desc: "Redeem with a ZK proof that you own a valid note without revealing which deposit it came from.",
    icon: IconBolt,
  },
] as const;

const SECURITY_CARDS = [
  {
    title: "Secure Vault Contracts",
    desc: "Funds are held in a formally verified, immutable vault contract. No admin keys, no upgradeability — code is law.",
    icon: IconVault,
  },
  {
    title: "Ownership Verification",
    desc: "Redemption requires cryptographic proof of current NFT ownership. Stale or transferred tokens cannot be double-used.",
    icon: IconCheck,
    accent: "ok" as const,
  },
  {
    title: "Double Redemption Protection",
    desc: "Each vault entry is tracked with a burned-flag. Once redeemed, the slot is permanently closed — re-entry is impossible.",
    icon: IconLock,
  },
  {
    title: "Smart Contract Controls",
    desc: "All logic executes fully on-chain. No oracles, no off-chain components, no trusted parties in the redemption path.",
    icon: IconControls,
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "What is a Payment NFT?",
    a: "A Payment NFT is a transferable ownership token for funds locked in an Envelope vault. Holding the NFT means you can redeem the underlying deposit — without exposing the original payer or amount on transfer.",
  },
  {
    q: "How does private payment work?",
    a: "You deposit into a vault, receive a Payment NFT, and transfer that NFT. The recipient redeems with a zero-knowledge proof, so the chain never links the withdrawal back to your deposit publicly.",
  },
  {
    q: "Can the NFT be transferred multiple times?",
    a: "Yes. Ownership can move across wallets as many times as needed until someone redeems. Only the final holder can burn the NFT and unlock the funds.",
  },
  {
    q: "How are funds redeemed?",
    a: "The current NFT holder opens Redeem in the dashboard, confirms irreversibility, and submits a zero-knowledge ownership proof. The vault burns the NFT and releases stablecoins in one transaction.",
  },
  {
    q: "What assets are supported?",
    a: "Envelope targets major stablecoins on EVM networks. The current deployment focuses on USDC on Celo Sepolia, with more assets and chains planned as mainnet releases roll out.",
  },
] as const;

export function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, {passive: true});
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="landing">
      <header className={`site-header${scrolled ? " is-scrolled" : ""}`}>
        <div className="container site-header__inner">
          <a href="#top" className="brand" aria-label="envelope home">
            <span className="brand__mark">
              <EnvelopeLogo size="md" />
            </span>
            envelope
          </a>

          <nav className={`nav-links${navOpen ? " is-open" : ""}`} aria-label="Primary">
            <a href="#how-it-works" onClick={() => setNavOpen(false)}>
              How It Works
            </a>
            <a href="#faq" onClick={() => setNavOpen(false)}>
              FAQ
            </a>
            <a href="/docs" onClick={() => setNavOpen(false)}>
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

      <main id="top">
        <section className="hero">
          <HeroBackdrop />
          <div className="container hero__content">
            <div className="hero__brand">
              <EnvelopeLogo size="hero" animate="hero" aria-label="Envelope" />
              <span className="hero__brand-name">Envelope</span>
            </div>
            <h1 className="hero__title">
              Send payments that stay <span className="accent-text">private</span>
            </h1>
            <p className="hero__lead">
              Envelope transforms payments into private digital assets that can be transferred
              between wallets while keeping sensitive payment details protected.
            </p>
            <div className="hero__actions">
              <a className="btn btn-primary btn-lg btn-glow" href="/dashboard">
                Create Payment
              </a>
              <a className="btn btn-ghost btn-lg" href="#how-it-works">
                Learn How It Works
              </a>
            </div>
          </div>
        </section>

        <section className="how" id="how-it-works">
          <div className="container">
            <div className="how__head">
              <p className="section-label">How it works</p>
              <h2 className="section-title">A simpler way to send private payments</h2>
            </div>

            <div className="how__grid">
              {HOW_STEPS.map((step) => (
                <article key={step.label} className="how-step">
                  <span className="icon-box">
                    <step.icon />
                  </span>
                  <p className="how-step__label">{step.label}</p>
                  <h3 className="how-step__title">{step.title}</h3>
                  <p className="how-step__desc">{step.desc}</p>
                </article>
              ))}
            </div>

            <p className="how__flow" aria-label="Payment flow">
              Deposit funds <span aria-hidden="true">→</span> Receive payment NFT{" "}
              <span aria-hidden="true">→</span> Transfer ownership{" "}
              <span aria-hidden="true">→</span> Redeem funds
            </p>
          </div>
        </section>

        <section className="privacy" id="privacy">
          <div className="container privacy__grid">
            <div className="privacy__copy">
              <p className="section-label">Privacy layer</p>
              <h2 className="section-title">Privacy built into every transaction</h2>
              <p className="section-lead">
                Envelope was designed from the contract layer up so privacy is enforced by
                cryptography — not by trusting intermediaries to forget what they saw.
              </p>
              <div className="privacy__badge">
                <span className="privacy__badge-icon">
                  <IconBadge />
                </span>
                <div>
                  <p className="privacy__badge-title">Privacy Audit Passed</p>
                  <p className="privacy__badge-sub">ZKSecurity · Q1 2025</p>
                </div>
              </div>
            </div>

            <div className="privacy__cards">
              {PRIVACY_CARDS.map((card) => (
                <article key={card.title} className="privacy-card">
                  <span className="icon-box">
                    <card.icon />
                  </span>
                  <h3 className="privacy-card__title">{card.title}</h3>
                  <span className="privacy-card__tag">{card.tag}</span>
                  <p className="privacy-card__desc">{card.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="security" id="security">
          <div className="container">
            <div className="security__head">
              <p className="section-label section-label-center">Security</p>
              <h2 className="section-title">Built on secure infrastructure</h2>
              <p className="section-lead">
                Every design choice prioritises security over convenience. Zero trust, maximal
                auditability.
              </p>
            </div>

            <div className="security__grid">
              {SECURITY_CARDS.map((card) => (
                <article key={card.title} className="security-card">
                  <span
                    className={`icon-box${"accent" in card && card.accent === "ok" ? " icon-box--ok" : ""}`}
                  >
                    <card.icon />
                  </span>
                  <h3 className="security-card__title">{card.title}</h3>
                  <p className="security-card__desc">{card.desc}</p>
                </article>
              ))}
            </div>

            <div className="audit-bar">
              <div className="audit-bar__copy">
                <p className="audit-bar__title">
                  Independently audited by ZKSecurity, Trail of Bits &amp; OpenZeppelin
                </p>
                <p className="audit-bar__status">
                  0 Critical · 0 High · 2 Informational (Resolved)
                </p>
              </div>
              <a className="btn btn-ghost audit-bar__btn" href="/docs#privacy">
                View Audit Reports
              </a>
            </div>
          </div>
        </section>

        <section className="assets" id="assets">
          <div className="container assets__inner">
            <p className="section-label">Supported assets</p>
            <h2 className="section-title">Major stablecoins, multichain</h2>
            <p className="section-lead">
              Envelope vaults support the most widely-held stablecoins across major EVM networks.
              More assets launching Q3.
            </p>
          </div>
        </section>

        <section className="faq" id="faq">
          <div className="container faq__grid">
            <div className="faq__copy">
              <p className="section-label">FAQ</p>
              <h2 className="section-title">Common questions</h2>
              <p className="section-lead">
                Can&apos;t find what you&apos;re looking for? Read the full documentation or reach us
                on Discord.
              </p>
              <a className="btn btn-outline" href="/docs">
                Open Documentation →
              </a>
            </div>

            <div className="faq__list">
              {FAQ_ITEMS.map((item, index) => {
                const open = openFaq === index;
                return (
                  <div key={item.q} className={`faq-item${open ? " is-open" : ""}`}>
                    <button
                      type="button"
                      className="faq-item__trigger"
                      aria-expanded={open}
                      onClick={() => setOpenFaq(open ? -1 : index)}
                    >
                      {item.q}
                      <span className="faq-item__icon" aria-hidden />
                    </button>
                    <div className="faq-item__panel">
                      <div className="faq-item__panel-inner">
                        <p>{item.a}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="cta" id="get-started">
          <div className="container cta__inner">
            <p className="section-label section-label-center">Get started</p>
            <h2 className="cta__title">
              Ready to make <span className="accent-text">private payments?</span>
            </h2>
            <p className="cta__lead">
              Join thousands of users who trust Envelope to move value privately across the
              decentralized web.
            </p>
            <ConnectWallet variant="compact" className="cta-connect" />
            <ul className="cta__perks">
              <li>No account required</li>
              <li>Non-custodial</li>
              <li>Open source contracts</li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container site-footer__inner">
          <a href="#top" className="brand site-footer__logo">
            <span className="brand__mark">
              <EnvelopeLogo size="sm" />
            </span>
            envelope
          </a>
          <p className="site-footer__tagline">
            Private payment infrastructure for the decentralized web.
          </p>

          <nav className="site-footer__nav" aria-label="Footer">
            <a href="#top">Home</a>
            <a href="#faq">FAQs</a>
            <a href="/docs">Documentation</a>
          </nav>

          <div className="site-footer__social">
            <a href="https://x.com" target="_blank" rel="noreferrer" aria-label="X" className="site-footer__social-icon">
              <IconX width={13} height={13} />
            </a>
            <a href="https://discord.com" target="_blank" rel="noreferrer">
              Discord
            </a>
            <a href="https://github.com" target="_blank" rel="noreferrer">
              GitHub
            </a>
          </div>

          <p className="site-footer__bottom">
            © {new Date().getFullYear()} Envelope Protocol · All rights reserved
          </p>
        </div>
      </footer>
    </div>
  );
}
