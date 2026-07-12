import { createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteLayout } from "@/components/site/SiteLayout";
import { RenderHtml } from "@/components/admin/rich-editor";

const ALLOWED = new Set(["about", "refund", "privacy", "terms"]);

export const Route = createFileRoute("/$pageSlug")({
  beforeLoad: ({ params }) => {
    if (!ALLOWED.has(params.pageSlug)) throw notFound();
  },
  head: ({ params }) => ({
    meta: [
      { title: `${params.pageSlug.charAt(0).toUpperCase() + params.pageSlug.slice(1)} · Dreck Shop` },
    ],
  }),
  component: PageView,
});

type Page = { slug: string; title: string; content_html: string };

function PageView() {
  const { pageSlug } = Route.useParams();
  const [page, setPage] = useState<Page | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    supabase.from("site_pages").select("slug,title,content_html").eq("slug", pageSlug).maybeSingle()
      .then(({ data }) => { setPage(data as Page | null); setLoading(false); });
  }, [pageSlug]);

  return (
    <SiteLayout>
      <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
        {loading ? (
          <div className="flex h-40 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : page ? (
          <article>
            <h1 className="mb-6 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{page.title}</h1>
            <RenderHtml html={page.content_html} className="text-base leading-relaxed" />
          </article>
        ) : (
          <p className="text-muted-foreground">Page not found.</p>
        )}
      </div>
    </SiteLayout>
  );
}
