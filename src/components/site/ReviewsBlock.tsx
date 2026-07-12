import { Facebook, ShieldCheck, Users, ExternalLink, Star } from "lucide-react";

type Platform = {
  source: string;
  icon: typeof Facebook;
  iconBg: string;
  rating: string;
  meta: string;
  href: string;
};

const platforms: Platform[] = [
  {
    source: "Facebook Reviews",
    icon: Facebook,
    iconBg: "bg-[#1877F2] text-white",
    rating: "4.9",
    meta: "Based on Facebook ratings",
    href: "https://www.facebook.com/dreckshop1/reviews",
  },
  {
    source: "Trustpilot Reviews",
    icon: ShieldCheck,
    iconBg: "bg-[#00B67A] text-white",
    rating: "4.9",
    meta: "Based on 1200+ reviews",
    href: "https://www.trustpilot.com/review/dreckshop.com",
  },
  {
    source: "Community Reviews",
    icon: Users,
    iconBg: "bg-primary text-primary-foreground",
    rating: "4.9",
    meta: "Based on 800+ community ratings",
    href: "https://www.facebook.com/groups/dreck.community",
  },
];

export function ReviewsBlock() {
  return (
    <section>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight sm:text-xl">Customer Reviews</h2>
        <div className="flex items-center gap-1.5 text-sm">
          <span className="font-bold">4.9</span>
          <Stars value={5} />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {platforms.map((p) => {
          const Icon = p.icon;
          return (
            <article
              key={p.source}
              className="flex flex-col rounded-xl border border-border bg-card p-5"
            >
              <header className="flex items-center gap-3">
                <div className={`grid h-10 w-10 place-items-center rounded-lg ${p.iconBg}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wider">{p.source}</p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="text-sm font-bold text-primary">{p.rating}</span>
                    <Stars value={5} small />
                  </div>
                </div>
              </header>
              <p className="mt-4 flex-1 text-sm text-muted-foreground">{p.meta}</p>
              <a
                href={p.href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Click here to see reviews
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Stars({ value, small = false }: { value: number; small?: boolean }) {
  const size = small ? "h-3.5 w-3.5" : "h-4 w-4";
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`${size} ${i <= Math.round(value) ? "fill-primary text-primary" : "text-muted-foreground"}`}
        />
      ))}
    </div>
  );
}
