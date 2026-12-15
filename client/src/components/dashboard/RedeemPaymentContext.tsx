"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {RedeemPaymentModal} from "@/components/dashboard/RedeemPaymentModal";
import type {Payment} from "@/components/dashboard/data";

type RedeemPaymentContextValue = {
  openRedeemPayment: (payment: Payment) => void;
  closeRedeemPayment: () => void;
};

const RedeemPaymentContext = createContext<RedeemPaymentContextValue | null>(null);

export function RedeemPaymentProvider({children}: {children: ReactNode}) {
  const [payment, setPayment] = useState<Payment | null>(null);

  const openRedeemPayment = useCallback((next: Payment) => setPayment(next), []);
  const closeRedeemPayment = useCallback(() => setPayment(null), []);

  const value = useMemo(
    () => ({openRedeemPayment, closeRedeemPayment}),
    [openRedeemPayment, closeRedeemPayment]
  );

  return (
    <RedeemPaymentContext.Provider value={value}>
      {children}
      <RedeemPaymentModal
        open={Boolean(payment)}
        payment={payment}
        onClose={closeRedeemPayment}
      />
    </RedeemPaymentContext.Provider>
  );
}

export function useRedeemPayment() {
  const ctx = useContext(RedeemPaymentContext);
  if (!ctx) {
    throw new Error("useRedeemPayment must be used within RedeemPaymentProvider");
  }
  return ctx;
}
