import type {Metadata} from "next";
import {DocsPage} from "@/components/docs/DocsPage";

export const metadata: Metadata = {
  title: "Docs — Envelope",
  description:
    "User guide for Envelope private payments: connect a wallet, create Payment NFTs, transfer, redeem, and troubleshoot.",
};

export default function DocsRoute() {
  return <DocsPage />;
}
