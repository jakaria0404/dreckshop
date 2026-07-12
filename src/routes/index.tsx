import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { HomeBanners } from "@/components/site/HomeBanners";
import { CategoryStrip } from "@/components/site/CategoryStrip";
import { SectionHeader } from "@/components/site/SectionHeader";
import { FeaturedSplit } from "@/components/site/FeaturedSplit";
import { DbProductSection, DbProductRow } from "@/components/site/DbProductRow";
import { CountdownBanner } from "@/components/site/CountdownBanner";
import { BundleDeal } from "@/components/site/BundleDeal";
import { ReviewsBlock } from "@/components/site/ReviewsBlock";
import { specialOffers } from "@/data/home";
import { ShieldCheck, Truck, Headphones } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSpecialProduct } from "@/lib/special-product";
import { filterByTab, type ProductTab } from "@/lib/product-tabs";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dreck Shop — Buy Digital Products in Bangladesh" },
      {
        name: "description",
        content:
          "Shop PC games, subscriptions, top-ups, gift cards and software licenses with instant digital delivery from Bangladesh's trusted Dreck Shop.",
      },
      { property: "og:title", content: "Dreck Shop — Digital Products Store" },
      {
        property: "og:description",
        content: "PC Games, Subscriptions, Top-Up, Gift Cards & Software — instant digital delivery.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <SiteLayout>
      <div className="mx-auto max-w-[1280px] space-y-8 px-3 py-5 sm:space-y-12 sm:px-4 sm:py-6">
        <HomeBanners />

        <CategoryStrip />

        <SpecialOfferSection />

        <DbProductSection title="Games" categorySlug="games" />
        <DbProductSection title="Game Top Up" categorySlug="top-up" />
        <DbProductSection title="Subscriptions" categorySlug="subscription" />

        <CountdownBanner />

        <DbProductSection title="Softwares" categorySlug="software" />

        <BundleDeal />

        <DbProductSection title="Gift Card" categorySlug="gift-card" />
        <DbProductSection title="SMM" categorySlug="smm" />

        <ReviewsBlock />

        {/* Trust strip */}
        <div className="grid gap-4 md:grid-cols-3">
          <Trust icon={<Truck className="h-6 w-6" />} title="Fast Delivery" desc="We start processing as soon as you complete the purchase." />
          <Trust icon={<ShieldCheck className="h-6 w-6" />} title="Secure Payment" desc="100% secure. Your data is protected." />
          <Trust icon={<Headphones className="h-6 w-6" />} title="24/7 Live Support" desc="Friendly customer service and support." />
        </div>
      </div>
    </SiteLayout>
  );
}

function Trust({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="flex items-start gap-4 rounded-xl border border-border bg-card p-5">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
        {icon}
      </div>
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}

function SpecialOfferSection() {
  const tabs: ProductTab[] = ["Featured", "On sale", "Top Rated"];
  const [tab, setTab] = useState<ProductTab>("Featured");
  const special = useSpecialProduct();
  // Show curated special offers (still mock placeholders for the featured tile) only if there are
  // real DB products to back it. Otherwise show a plain row of DB products.
  const [hasAny, setHasAny] = useState<boolean | null>(null);
  useEffect(() => {
    (async () => {
      const { count } = await supabase.from("products").select("id", { count: "exact", head: true }).eq("status", "published");
      setHasAny((count ?? 0) > 0);
    })();
  }, []);
  const items = useMemo(() => filterByTab(specialOffers, tab), [tab]);

  if (hasAny === null) return null;
  if (!hasAny) {
    return (
      <section>
        <SectionHeader title="Special Offer" />
        <FeaturedSplit featured={special} items={items} rows={2} cols={4} />
      </section>
    );
  }
  return (
    <section>
      <SectionHeader
        title="Special Offer"
        tabs={tabs}
        activeTab={tab}
        onTabChange={(t) => setTab(t as ProductTab)}
      />
      <DbProductRow limit={10} />
    </section>
  );
}


