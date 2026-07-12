import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  Search,
  Heart,
  ShoppingCart,
  ChevronDown,
  User as UserIcon,
  LogOut,
  Wallet,
  Package,
  Settings,
  KeyRound,
  Star,
  MapPin,
  Menu,
  Trash2,
  X,
} from "lucide-react";
import { Logo } from "./Logo";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { useAuth } from "@/hooks/use-auth";
import { useWishlist } from "@/hooks/use-wishlist";
import { useStoreCategories, type StoreCategory } from "@/hooks/use-store-categories";
import { useCart, cartSubtotal } from "@/lib/cart";
import { useLocale } from "@/hooks/use-locale";
import { formatMoney } from "@/lib/price";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetClose,
} from "@/components/ui/sheet";

import { supabase } from "@/integrations/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function SiteHeader() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { wishlistCount } = useWishlist();
  const { topCategories, childrenByParentId } = useStoreCategories();
  const [query, setQuery] = useState("");
  const [searchCat, setSearchCat] = useState("all");
  const [showCategories, setShowCategories] = useState(false);

  const descendantsOf = (categoryId: string) => {
    const items: Array<StoreCategory & { depth: number }> = [];
    const walk = (parentId: string, depth: number) => {
      for (const child of childrenByParentId[parentId] ?? []) {
        items.push({ ...child, depth });
        walk(child.id, depth + 1);
      }
    };
    walk(categoryId, 0);
    return items;
  };

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      // Wired in Phase 3 (search page). For now no-op navigate.
      navigate({ to: "/" });
    }
  };

  const onSignOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-[color:var(--header)] text-header-foreground shadow-[0_1px_0_0_var(--color-border)]">
      {/* Top utility row */}
      <div className="border-b border-border/60">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-2 px-3 sm:h-16 sm:gap-4 sm:px-4">
          <div className="shrink-0">
            <Logo />
          </div>

          {/* Search (desktop) */}
          <form
            onSubmit={onSearch}
            className="ml-4 hidden min-w-0 flex-1 items-stretch overflow-hidden rounded-full border border-border bg-background/40 md:flex"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="What are you looking for?"
              className="min-w-0 flex-1 bg-transparent px-5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <Select value={searchCat} onValueChange={setSearchCat}>
              <SelectTrigger className="h-auto w-[150px] rounded-none border-0 border-l border-border bg-transparent text-sm focus:ring-0">
                <SelectValue placeholder="All Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Category</SelectItem>
                {topCategories.map((category) => (
                  <SelectItem key={category.id} value={category.slug}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <button
              type="submit"
              className="grid w-14 place-items-center bg-primary text-primary-foreground transition hover:brightness-110"
              aria-label="Search"
            >
              <Search className="h-5 w-5" />
            </button>
          </form>

          {/* Spacer to push controls right on mobile */}
          <div className="ml-auto md:hidden" />

          {/* Language & Currency */}
          <LocaleSwitcher />


          {/* Account */}
          {user ? (
            <AccountMenu user={user} onSignOut={onSignOut} />
          ) : (
            <Link
              to="/auth"
              className="inline-flex shrink-0 items-center gap-2 rounded-md px-2 py-1.5 text-sm text-foreground hover:bg-muted/40"
            >
              <UserIcon className="h-5 w-5" />
              <span className="hidden sm:inline">My Account</span>
            </Link>
          )}

          {/* Wishlist */}
          <Link
            to="/account/wishlist"
            className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full text-foreground hover:bg-muted/40"
            aria-label="Wishlist"
          >
            <Heart className="h-5 w-5" />
            {wishlistCount > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                {wishlistCount}
              </span>
            )}
          </Link>

          {/* Cart */}
          <CartButton />
        </div>

        {/* Mobile search */}
        <form
          onSubmit={onSearch}
          className="mx-3 mb-3 flex items-stretch overflow-hidden rounded-full border border-border bg-background/40 md:hidden"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products…"
            className="min-w-0 flex-1 bg-transparent px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <button
            type="submit"
            className="grid w-11 place-items-center bg-primary text-primary-foreground"
            aria-label="Search"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Bottom category nav */}
      <div className="relative bg-[color:var(--nav)]">
        <div className="mx-auto flex h-11 max-w-[1280px] items-center gap-1 overflow-x-auto px-3 text-nav-foreground sm:px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => setShowCategories((v) => !v)}
            aria-expanded={showCategories}
            className="mr-1 inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-foreground/80 transition hover:bg-muted/40 hover:text-foreground"
          >
            <Menu className="h-4 w-4" /> <span className="hidden xs:inline sm:inline">All Category</span>
          </button>
          <div className={`${showCategories ? "contents" : "hidden"} lg:contents`}>
          {topCategories.map((category) => {
              const subCategories = descendantsOf(category.id);
              const isBbix = category.slug === "bbix-bypass";
              const isSmm = category.slug === "smm";
              const directTo = isBbix ? "/bbix-bypass" : isSmm ? "/smm" : null;


              return (
              <div key={category.id} className="group relative shrink-0">
                {directTo ? (
                  <Link
                    to={directTo}
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-3 py-1.5 text-sm text-foreground/80 hover:bg-muted/40 hover:text-foreground"
                  >
                    {category.name}
                    <ChevronDown className="h-3.5 w-3.5 opacity-70 transition group-hover:rotate-180" />
                  </Link>
                ) : (
                  <Link
                    to="/category/$slug"
                    params={{ slug: category.slug }}
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-3 py-1.5 text-sm text-foreground/80 hover:bg-muted/40 hover:text-foreground"
                  >
                    {category.name}
                    <ChevronDown className="h-3.5 w-3.5 opacity-70 transition group-hover:rotate-180" />
                  </Link>
                )}

                {subCategories.length > 0 && (
                  <div className="invisible absolute left-0 top-full z-50 min-w-[220px] translate-y-1 rounded-lg border border-border bg-card p-2 opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                    <ul className="flex flex-col">
                      {subCategories.map((subCategory) => (
                        <li key={subCategory.id}>
                          <Link
                            to="/category/$slug"
                            params={{ slug: subCategory.slug }}
                            className="block rounded-md px-3 py-2 text-sm text-foreground/80 hover:bg-muted/40 hover:text-foreground"
                            style={{ paddingLeft: `${12 + subCategory.depth * 14}px` }}
                          >
                            {subCategory.depth > 0 && "↳ "}{subCategory.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
            })}
          </div>
        </div>
      </div>
    </header>
  );
}

function AccountMenu({
  user,
  onSignOut,
}: {
  user: { email?: string | null; user_metadata?: Record<string, unknown> };
  onSignOut: () => void;
}) {
  const displayName =
    (user.user_metadata?.full_name as string) ||
    (user.user_metadata?.name as string) ||
    (user.email ? user.email.split("@")[0] : "User");
  const initial = (displayName[0] || "U").toUpperCase();

  const [view, setView] = useState<"main" | "wallet">("main");
  const [balance] = useState(0); // TODO: wire to backend wallet balance
  const [amount, setAmount] = useState<number>(0);

  const fmt = (n: number) =>
    n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const onTopUp = () => {
    if (!amount || amount <= 0) return;
    // TODO: redirect to payment provider once link is provided
    // window.location.href = `<PAYMENT_URL>?amount=${amount}`;
  };

  return (
    <DropdownMenu onOpenChange={(o) => { if (!o) setView("main"); }}>
      <DropdownMenuTrigger asChild>
        <button className="inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-foreground hover:bg-muted/40">
          <UserIcon className="h-5 w-5" />
          <span className="hidden sm:inline">My Account</span>
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10} className="w-[340px] p-3">
        {view === "main" ? (
          <>
            {/* Profile header */}
            <div className="flex items-center gap-3 rounded-lg border border-border bg-background/40 p-3">
              <div className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-primary/40 to-destructive/40 text-base font-bold text-foreground ring-2 ring-primary/40">
                {initial}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>
                <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>

            {/* Tiles */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link
                to="/account/orders"
                className="group flex flex-col items-center justify-center gap-2 rounded-lg border border-border bg-background/40 px-3 py-4 text-center transition hover:border-primary/50 hover:bg-muted/40"
              >
                <Package className="h-6 w-6 text-foreground/80 group-hover:text-primary" />
                <span className="text-sm font-semibold">My orders</span>
              </Link>
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); setView("wallet"); }}
                className="relative flex flex-col items-center justify-center gap-2 rounded-lg border border-border bg-background/40 px-3 py-4 text-center transition hover:border-primary/50 hover:bg-muted/40"
              >
                <span className="absolute -right-1 -top-1 rounded-full bg-gradient-to-r from-primary to-destructive px-2 py-0.5 text-[10px] font-bold text-white">
                  {balance}৳
                </span>
                <Wallet className="h-6 w-6 text-foreground/80" />
                <span className="text-sm font-semibold">My wallet</span>
              </button>
            </div>

            {/* List */}
            <div className="mt-3 overflow-hidden rounded-lg border border-border bg-background/40">
              <DropdownMenuItem asChild className="cursor-pointer rounded-none px-3 py-2.5">
                <Link to="/account/profile" className="flex items-center gap-3">
                  <UserIcon className="h-4 w-4" /> My profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-0" />
              <DropdownMenuItem asChild className="cursor-pointer rounded-none px-3 py-2.5">
                <Link to="/account/change-password" className="flex items-center gap-3">
                  <KeyRound className="h-4 w-4" /> Change password
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-0" />
              <DropdownMenuItem
                onSelect={onSignOut}
                className="cursor-pointer rounded-none px-3 py-2.5 text-destructive focus:text-destructive"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </DropdownMenuItem>
            </div>
          </>
        ) : (
          <div className="rounded-lg border border-border bg-background/40 p-4">
            {/* Wallet header */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setView("main")}
                className="inline-flex items-center gap-1 text-sm font-semibold text-foreground hover:text-primary"
              >
                <ChevronDown className="h-4 w-4 rotate-90" /> My wallet
              </button>
              <span className="rounded-full bg-gradient-to-r from-primary to-destructive px-2.5 py-0.5 text-[11px] font-bold text-white">
                {balance}৳
              </span>
            </div>

            {/* Balance */}
            <div className="mt-5 grid place-items-center">
              <div className="w-full rounded-xl bg-muted/40 px-6 py-5 text-center">
                <span className="text-4xl font-light tracking-tight text-foreground">
                  {fmt(amount)}
                </span>
                <span className="ml-1 text-3xl font-semibold text-emerald-400">৳</span>
              </div>
            </div>

            {/* Quick amounts */}
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[50, 100, 500].map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={amount === v}
                  onClick={() => setAmount(v)}
                  className={`rounded-md border px-3 py-2 text-sm font-semibold transition ${
                    amount === v
                      ? "border-emerald-400 bg-emerald-400/10 text-emerald-300"
                      : "border-border bg-muted/40 text-foreground hover:border-primary/50"
                  }`}
                >
                  {v}<span className="text-emerald-400">৳</span>
                </button>
              ))}
            </div>

            {/* Top-up */}
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={onTopUp}
                disabled={!amount}
                className="rounded-md bg-emerald-500 px-6 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                top-up now
              </button>
            </div>
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function CartButton() {
  const items = useCart((s) => s.items);
  const remove = useCart((s) => s.remove);
  const count = items.reduce((n, i) => n + i.qty, 0);
  const { currency } = useLocale();
  const total = cartSubtotal(items);

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          type="button"
          className="relative grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground hover:brightness-110"
          aria-label="Cart"
        >
          <ShoppingCart className="h-5 w-5" />
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
            {count}
          </span>
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-sm">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle className="flex items-center gap-2 text-left text-base">
            <ShoppingCart className="h-5 w-5 text-primary" /> My Cart ({count})
          </SheetTitle>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-3 overflow-y-auto py-4">
          {items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
              <ShoppingCart className="h-10 w-10 opacity-40" />
              <p className="text-sm">Your cart is empty</p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                className="flex items-start gap-3 rounded-lg border border-border bg-muted/20 p-3"
              >
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {item.name}
                  </p>
                  <p className="mt-0.5 text-xs text-primary font-medium">
                    {formatMoney(item.price * item.qty, currency)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => remove(item.key)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-1.5 text-xs font-medium text-destructive transition hover:bg-destructive/20"
                >
                  <Trash2 className="h-3 w-3" />
                  Remove Product
                </button>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <SheetFooter className="flex-col gap-3 border-t border-border pt-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-semibold text-foreground">{formatMoney(total, currency)}</span>
            </div>
            <SheetClose asChild>
              <Link
                to="/checkout"
                className="inline-flex w-full items-center justify-center rounded-md bg-primary py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110"
              >
                Checkout
              </Link>
            </SheetClose>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
