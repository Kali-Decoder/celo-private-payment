import type {Metadata} from "next";
import {NotificationsPage} from "@/components/dashboard/NotificationsPage";

export const metadata: Metadata = {
  title: "Notifications — Envelope",
  description: "Minting, transfers, redemptions, and system alerts.",
};

export default function NotificationsRoute() {
  return <NotificationsPage />;
}
