"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {NewPaymentModal} from "@/components/dashboard/NewPaymentModal";

type NewPaymentContextValue = {
  open: boolean;
  openNewPayment: () => void;
  closeNewPayment: () => void;
};

const NewPaymentContext = createContext<NewPaymentContextValue | null>(null);

export function NewPaymentProvider({children}: {children: ReactNode}) {
  const [open, setOpen] = useState(false);

  const openNewPayment = useCallback(() => setOpen(true), []);
  const closeNewPayment = useCallback(() => setOpen(false), []);

  const value = useMemo(
    () => ({open, openNewPayment, closeNewPayment}),
    [open, openNewPayment, closeNewPayment]
  );

  return (
    <NewPaymentContext.Provider value={value}>
      {children}
      <NewPaymentModal open={open} onClose={closeNewPayment} />
    </NewPaymentContext.Provider>
  );
}

export function useNewPayment() {
  const ctx = useContext(NewPaymentContext);
  if (!ctx) {
    throw new Error("useNewPayment must be used within NewPaymentProvider");
  }
  return ctx;
}
