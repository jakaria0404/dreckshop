import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Loader2, HelpCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { RenderHtml } from "@/components/admin/rich-editor";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ · Dreck Shop" },
      { name: "description", content: "Frequently asked questions about Dreck Shop products and services." },
    ],
  }),
  component: FaqPage,
});

type Category = { id: string; name: string; slug: string; sort_order: number };
type Item = { id: string; category_id: string; question: string; answer_html: string; sort_order: number };

function FaqPage() {
  const [cats, setCats] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      supabase.from("faq_categories").select("*").order("sort_order"),
      supabase.from("faq_items").select("*").order("sort_order"),
    ]).then(([c, i]) => {
      const cs = (c.data || []) as Category[];
      setCats(cs);
      setItems((i.data || []) as Item[]);
      if (cs.length) setActive(cs[0].id);
      setLoading(false);
    });
  }, []);

  const visible = useMemo(() => items.filter((i) => i.category_id === active), [items, active]);

  return (
    <SiteLayout>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-primary/10">
            <HelpCircle className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Frequently Asked Questions</h1>
          <p className="mt-2 text-sm text-muted-foreground">Browse by category to find answers quickly.</p>
        </div>

        {loading ? (
          <div className="flex h-40 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : cats.length === 0 ? (
          <p className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            No FAQs published yet.
          </p>
        ) : (
          <div className="grid gap-6 md:grid-cols-[220px_1fr]">
            <aside className="space-y-1">
              {cats.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setActive(c.id)}
                  className={cn(
                    "w-full rounded-lg border px-3 py-2 text-left text-sm transition",
                    active === c.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-card text-foreground hover:border-primary/40",
                  )}
                >
                  {c.name}
                  <span className="ml-2 text-xs text-muted-foreground">
                    {items.filter((i) => i.category_id === c.id).length}
                  </span>
                </button>
              ))}
            </aside>

            <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
              {visible.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No questions in this category.</p>
              ) : (
                <Accordion type="single" collapsible className="w-full">
                  {visible.map((it) => (
                    <AccordionItem key={it.id} value={it.id} className="border-border">
                      <AccordionTrigger className="text-left text-base font-medium text-foreground">
                        {it.question}
                      </AccordionTrigger>
                      <AccordionContent>
                        <RenderHtml html={it.answer_html} className="text-sm leading-relaxed" />
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              )}
            </div>
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
