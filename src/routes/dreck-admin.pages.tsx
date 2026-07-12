import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Loader2, Save, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/admin/page-header";
import { RichEditor } from "@/components/admin/rich-editor";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";

export const Route = createFileRoute("/dreck-admin/pages")({ component: PagesAdmin });

type SitePage = { slug: string; title: string; content_html: string; updated_at: string };

const SLUGS = [
  { slug: "about", label: "About Us" },
  { slug: "refund", label: "Refund Policy" },
  { slug: "privacy", label: "Privacy Policy" },
  { slug: "terms", label: "Terms & Conditions" },
];

function PagesAdmin() {
  const [pages, setPages] = useState<Record<string, SitePage>>({});
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState("about");

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from("site_pages").select("*");
      if (error) toast.error(error.message);
      else {
        const map: Record<string, SitePage> = {};
        (data || []).forEach((p) => (map[p.slug] = p as SitePage));
        // Ensure all default slugs exist locally
        for (const s of SLUGS) {
          if (!map[s.slug]) map[s.slug] = { slug: s.slug, title: s.label, content_html: "", updated_at: "" };
        }
        setPages(map);
      }
      setLoading(false);
    })();
  }, []);

  return (
    <div>
      <PageHeader
        title="Site Pages"
        description="Edit About, Refund, Privacy and Terms. Saves automatically as you type."
      />
      {loading ? (
        <div className="flex h-48 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-yellow-400" /></div>
      ) : (
        <Tabs value={active} onValueChange={setActive}>
          <TabsList className="bg-slate-900 border border-white/10">
            {SLUGS.map((s) => (
              <TabsTrigger key={s.slug} value={s.slug}>{s.label}</TabsTrigger>
            ))}
          </TabsList>
          {SLUGS.map((s) => (
            <TabsContent key={s.slug} value={s.slug} className="mt-4">
              <PageEditor
                page={pages[s.slug]}
                onSaved={(p) => setPages((prev) => ({ ...prev, [p.slug]: p }))}
              />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
}

function PageEditor({ page, onSaved }: { page: SitePage; onSaved: (p: SitePage) => void }) {
  const [title, setTitle] = useState(page.title);
  const [html, setHtml] = useState(page.content_html);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const timer = useRef<number | null>(null);

  useEffect(() => {
    setTitle(page.title);
    setHtml(page.content_html);
  }, [page.slug]);

  const triggerSave = (nextTitle: string, nextHtml: string) => {
    if (timer.current) window.clearTimeout(timer.current);
    setStatus("saving");
    timer.current = window.setTimeout(async () => {
      const { data, error } = await supabase
        .from("site_pages")
        .upsert({ slug: page.slug, title: nextTitle, content_html: nextHtml, updated_at: new Date().toISOString() })
        .select()
        .single();
      if (error) {
        setStatus("idle");
        toast.error(error.message);
      } else {
        setStatus("saved");
        onSaved(data as SitePage);
        window.setTimeout(() => setStatus("idle"), 1500);
      }
    }, 800);
  };

  const saveNow = async () => {
    if (timer.current) window.clearTimeout(timer.current);
    setStatus("saving");
    const { data, error } = await supabase
      .from("site_pages")
      .upsert({ slug: page.slug, title, content_html: html, updated_at: new Date().toISOString() })
      .select()
      .single();
    if (error) { toast.error(error.message); setStatus("idle"); return; }
    onSaved(data as SitePage);
    setStatus("saved");
    toast.success("Saved");
    window.setTimeout(() => setStatus("idle"), 1500);
  };

  return (
    <div className="space-y-4 rounded-xl border border-white/10 bg-slate-900/40 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input
          value={title}
          onChange={(e) => { setTitle(e.target.value); triggerSave(e.target.value, html); }}
          placeholder="Page title"
          className="bg-slate-800 border-white/10 text-white text-base"
        />
        <div className="ml-auto flex items-center gap-2 text-xs text-slate-400">
          {status === "saving" && (<><Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving…</>)}
          {status === "saved" && (<><Check className="h-3.5 w-3.5 text-emerald-400" /> Saved</>)}
          <Button size="sm" onClick={saveNow} className="bg-yellow-400 text-slate-900 hover:bg-yellow-300">
            <Save className="mr-1 h-3.5 w-3.5" /> Save now
          </Button>
        </div>
      </div>
      <RichEditor
        value={html}
        onChange={(v) => { setHtml(v); triggerSave(title, v); }}
        minHeight={480}
        placeholder="Write your content here. Use the toolbar for headings, bold, lists, links…"
      />
      <p className="text-xs text-slate-500">
        Public URL: <code className="text-yellow-400">/{page.slug}</code>
      </p>
    </div>
  );
}
