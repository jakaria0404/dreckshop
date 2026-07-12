import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Loader2, Plus, Trash2, ChevronDown, ChevronRight, Save, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/admin/page-header";
import { RichEditor } from "@/components/admin/rich-editor";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/dreck-admin/faqs")({ component: FaqsAdmin });

type Category = { id: string; name: string; slug: string; sort_order: number };
type Item = { id: string; category_id: string; question: string; answer_html: string; sort_order: number };

function slugify(s: string) { return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

function FaqsAdmin() {
  const [cats, setCats] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [newCat, setNewCat] = useState("");

  const load = async () => {
    const [c, i] = await Promise.all([
      supabase.from("faq_categories").select("*").order("sort_order"),
      supabase.from("faq_items").select("*").order("sort_order"),
    ]);
    if (c.error) toast.error(c.error.message); else setCats((c.data || []) as Category[]);
    if (i.error) toast.error(i.error.message); else setItems((i.data || []) as Item[]);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const addCategory = async () => {
    const name = newCat.trim();
    if (!name) return;
    const slug = slugify(name);
    const { data, error } = await supabase
      .from("faq_categories")
      .insert({ name, slug, sort_order: cats.length })
      .select().single();
    if (error) return toast.error(error.message);
    setCats((p) => [...p, data as Category]);
    setNewCat("");
    toast.success("Category created");
  };

  const removeCategory = async (id: string) => {
    if (!confirm("Delete this category and all its questions?")) return;
    const { error } = await supabase.from("faq_categories").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setCats((p) => p.filter((c) => c.id !== id));
    setItems((p) => p.filter((i) => i.category_id !== id));
  };

  const addItem = async (categoryId: string) => {
    const max = Math.max(-1, ...items.filter((i) => i.category_id === categoryId).map((i) => i.sort_order));
    const { data, error } = await supabase
      .from("faq_items")
      .insert({ category_id: categoryId, question: "New question", answer_html: "", sort_order: max + 1 })
      .select().single();
    if (error) return toast.error(error.message);
    setItems((p) => [...p, data as Item]);
  };

  const updateItem = (item: Item) => setItems((p) => p.map((i) => (i.id === item.id ? item : i)));
  const removeItem = async (id: string) => {
    const { error } = await supabase.from("faq_items").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setItems((p) => p.filter((i) => i.id !== id));
  };

  return (
    <div>
      <PageHeader
        title="FAQ Manager"
        description="Create categories (e.g. Subscription, Games) and add Q&A inside each. Public page: /faq"
      />
      {loading ? (
        <div className="flex h-48 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-yellow-400" /></div>
      ) : (
        <>
          <div className="mb-6 flex gap-2 rounded-xl border border-white/10 bg-slate-900/40 p-3">
            <Input
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              placeholder="New category name (e.g. Subscription, Games, Top Up)"
              className="bg-slate-800 border-white/10 text-white"
              onKeyDown={(e) => e.key === "Enter" && addCategory()}
            />
            <Button onClick={addCategory} className="bg-yellow-400 text-slate-900 hover:bg-yellow-300">
              <Plus className="mr-1 h-4 w-4" /> Add category
            </Button>
          </div>

          <div className="space-y-4">
            {cats.length === 0 && (
              <p className="rounded-lg border border-white/10 bg-slate-900/40 p-6 text-center text-sm text-slate-400">
                No categories yet. Create your first category above.
              </p>
            )}
            {cats.map((cat) => (
              <CategoryBlock
                key={cat.id}
                category={cat}
                items={items.filter((i) => i.category_id === cat.id)}
                onAddItem={() => addItem(cat.id)}
                onRemoveCategory={() => removeCategory(cat.id)}
                onUpdateItem={updateItem}
                onRemoveItem={removeItem}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function CategoryBlock({
  category, items, onAddItem, onRemoveCategory, onUpdateItem, onRemoveItem,
}: {
  category: Category;
  items: Item[];
  onAddItem: () => void;
  onRemoveCategory: () => void;
  onUpdateItem: (i: Item) => void;
  onRemoveItem: (id: string) => void;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="rounded-xl border border-white/10 bg-slate-900/40">
      <div className="flex items-center gap-2 border-b border-white/10 p-3">
        <button onClick={() => setOpen(!open)} className="text-slate-300 hover:text-white">
          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
        <div className="flex-1">
          <h3 className="text-base font-semibold text-white">{category.name}</h3>
          <p className="text-xs text-slate-400">{items.length} question{items.length === 1 ? "" : "s"}</p>
        </div>
        <Button size="sm" variant="outline" onClick={onAddItem}><Plus className="mr-1 h-3.5 w-3.5" /> Question</Button>
        <Button size="sm" variant="ghost" className="text-red-400 hover:bg-red-500/10" onClick={onRemoveCategory}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      {open && (
        <div className="space-y-3 p-3">
          {items.length === 0 && <p className="text-sm text-slate-500">No questions yet.</p>}
          {items.map((it) => (
            <FaqItemEditor key={it.id} item={it} onChange={onUpdateItem} onRemove={() => onRemoveItem(it.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

function FaqItemEditor({ item, onChange, onRemove }: { item: Item; onChange: (i: Item) => void; onRemove: () => void }) {
  const [question, setQuestion] = useState(item.question);
  const [answer, setAnswer] = useState(item.answer_html);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const timer = useRef<number | null>(null);

  const save = (q: string, a: string) => {
    if (timer.current) window.clearTimeout(timer.current);
    setStatus("saving");
    timer.current = window.setTimeout(async () => {
      const { data, error } = await supabase
        .from("faq_items")
        .update({ question: q, answer_html: a })
        .eq("id", item.id).select().single();
      if (error) { toast.error(error.message); setStatus("idle"); return; }
      onChange(data as Item);
      setStatus("saved");
      window.setTimeout(() => setStatus("idle"), 1200);
    }, 800);
  };

  return (
    <div className="rounded-lg border border-white/10 bg-slate-950 p-3">
      <div className="mb-2 flex items-center gap-2">
        <Input
          value={question}
          onChange={(e) => { setQuestion(e.target.value); save(e.target.value, answer); }}
          placeholder="Question"
          className="bg-slate-900 border-white/10 text-white font-medium"
        />
        <div className="flex items-center gap-1 text-xs text-slate-400">
          {status === "saving" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {status === "saved" && <Check className="h-3.5 w-3.5 text-emerald-400" />}
        </div>
        <Button size="sm" variant="ghost" className="text-red-400 hover:bg-red-500/10" onClick={onRemove}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      <RichEditor
        value={answer}
        onChange={(v) => { setAnswer(v); save(question, v); }}
        minHeight={140}
        placeholder="Answer (supports formatting)"
      />
    </div>
  );
}

void Save;
