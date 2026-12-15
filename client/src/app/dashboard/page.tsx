import type {Metadata} from "next";
import {Suspense} from "react";
import {DashboardApp} from "@/components/dashboard/DashboardApp";

export const metadata: Metadata = {
  title: "Dashboard — Envelope",
  description: "Private payment certificates, activity, and notifications.",
};

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="dash-gate">Loading overview…</div>}>
      <DashboardApp />
    </Suspense>
  );
}
