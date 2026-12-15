import type {Metadata} from "next";
import {Web3Provider} from "@/components/Web3Provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Envelope — Private payments",
  description:
    "Send payments that stay private. Non-custodial vaults, Payment NFTs, and zero-knowledge redemption.",
  icons: {
    icon: [{url: "/envelope-logo.svg", type: "image/svg+xml"}],
    apple: [{url: "/envelope-logo.svg"}],
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Sora:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Web3Provider>{children}</Web3Provider>
      </body>
    </html>
  );
}
