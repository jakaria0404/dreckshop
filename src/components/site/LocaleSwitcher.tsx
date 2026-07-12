import { ChevronDown, Globe, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  CURRENCIES,
  LANGUAGES,
  useLocale,
  type CurrencyCode,
  type LanguageCode,
} from "@/hooks/use-locale";

export function LocaleSwitcher() {
  const { language, currency, setLanguage, setCurrency } = useLocale();
  const langLabel = language.toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="hidden items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-foreground/80 hover:bg-muted/40 lg:inline-flex"
        >
          <Globe className="h-4 w-4" />
          {langLabel} / {currency}
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 p-2">
        <DropdownMenuLabel className="px-2 text-xs uppercase tracking-wide text-muted-foreground">
          Language
        </DropdownMenuLabel>
        <div className="mb-1 grid grid-cols-1">
          {LANGUAGES.map((l) => (
            <Row
              key={l.code}
              active={language === l.code}
              onClick={() => setLanguage(l.code as LanguageCode)}
              left={l.native}
              right={l.label}
            />
          ))}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="px-2 text-xs uppercase tracking-wide text-muted-foreground">
          Currency
        </DropdownMenuLabel>
        <div className="grid grid-cols-1">
          {CURRENCIES.map((c) => (
            <Row
              key={c.code}
              active={currency === c.code}
              onClick={() => setCurrency(c.code as CurrencyCode)}
              left={`${c.symbol}  ${c.code}`}
              right={c.label}
            />
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Row({
  active,
  onClick,
  left,
  right,
}: {
  active: boolean;
  onClick: () => void;
  left: string;
  right: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-between gap-3 rounded-md px-2 py-2 text-sm transition ${
        active ? "bg-primary/15 text-primary" : "text-foreground/90 hover:bg-muted/40"
      }`}
    >
      <span className="font-medium">{left}</span>
      <span className="flex items-center gap-2 text-xs text-muted-foreground">
        {right}
        {active && <Check className="h-3.5 w-3.5 text-primary" />}
      </span>
    </button>
  );
}
