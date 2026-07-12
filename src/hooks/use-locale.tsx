import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type LanguageCode = "bn" | "en" | "es" | "hi" | "ur";
export type CurrencyCode = "BDT" | "USD" | "INR" | "PKR" | "EUR";

export const LANGUAGES: { code: LanguageCode; label: string; native: string }[] = [
  { code: "bn", label: "Bangla", native: "বাংলা" },
  { code: "en", label: "English", native: "English" },
  { code: "es", label: "Spanish", native: "Español" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "ur", label: "Urdu", native: "اردو" },
];

export const CURRENCIES: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: "BDT", label: "Bangladeshi Taka", symbol: "৳" },
  { code: "USD", label: "US Dollar", symbol: "$" },
  { code: "INR", label: "Indian Rupee", symbol: "₹" },
  { code: "PKR", label: "Pakistani Rupee", symbol: "₨" },
  { code: "EUR", label: "Euro", symbol: "€" },
];

type LocaleContextValue = {
  language: LanguageCode;
  currency: CurrencyCode;
  setLanguage: (l: LanguageCode) => void;
  setCurrency: (c: CurrencyCode) => void;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

const STORAGE_KEY = "dreck.locale";

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [currency, setCurrency] = useState<CurrencyCode>("BDT");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const v = JSON.parse(raw) as { language?: LanguageCode; currency?: CurrencyCode };
        if (v.language) setLanguage(v.language);
        if (v.currency) setCurrency(v.currency);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ language, currency }));
    } catch {}
  }, [language, currency]);

  const value = useMemo(
    () => ({ language, currency, setLanguage, setCurrency }),
    [language, currency],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used within LocaleProvider");
  return ctx;
}
