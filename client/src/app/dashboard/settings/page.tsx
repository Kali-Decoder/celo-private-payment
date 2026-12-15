import type {Metadata} from "next";
import {SettingsPage} from "@/components/dashboard/SettingsPage";

export const metadata: Metadata = {
  title: "Settings — Envelope",
  description: "Account identity and notification preferences.",
};

export default function SettingsRoute() {
  return <SettingsPage />;
}
