"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {TransferPaymentModal} from "@/components/dashboard/TransferPaymentModal";
import type {Payment} from "@/components/dashboard/data";

type TransferPaymentContextValue = {
  openTransferPayment: (payment: Payment) => void;
  closeTransferPayment: () => void;
};

const TransferPaymentContext = createContext<TransferPaymentContextValue | null>(null);

export function TransferPaymentProvider({children}: {children: ReactNode}) {
  const [payment, setPayment] = useState<Payment | null>(null);

  const openTransferPayment = useCallback((next: Payment) => setPayment(next), []);
  const closeTransferPayment = useCallback(() => setPayment(null), []);

  const value = useMemo(
    () => ({openTransferPayment, closeTransferPayment}),
    [openTransferPayment, closeTransferPayment]
  );

  return (
    <TransferPaymentContext.Provider value={value}>
      {children}
      <TransferPaymentModal
        open={Boolean(payment)}
        payment={payment}
        onClose={closeTransferPayment}
      />
    </TransferPaymentContext.Provider>
  );
}

export function useTransferPayment() {
  const ctx = useContext(TransferPaymentContext);
  if (!ctx) {
    throw new Error("useTransferPayment must be used within TransferPaymentProvider");
  }
  return ctx;
}
