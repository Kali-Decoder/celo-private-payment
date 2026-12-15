import type {Metadata} from "next";
import {ActivityPage} from "@/components/dashboard/ActivityPage";

export const metadata: Metadata = {
  title: "Activity — Envelope",
  description: "Deposits, mints, transfers, and redemptions.",
};

export default function ActivityRoute() {
  return <ActivityPage />;
}
