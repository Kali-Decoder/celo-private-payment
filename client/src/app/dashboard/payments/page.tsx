import type {Metadata} from "next";
import {MyPaymentsPage} from "@/components/dashboard/MyPaymentsPage";

export const metadata: Metadata = {
  title: "My Payments — Envelope",
  description: "Browse and manage your private payment certificates.",
};

export default function PaymentsPage() {
  return <MyPaymentsPage />;
}
