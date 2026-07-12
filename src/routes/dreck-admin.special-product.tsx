import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Sparkles, Save, RotateCcw } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  GRADIENT_PRESETS,
  defaultSpecialProduct,
  loadSpecialProduct,
  saveSpecialProduct,
  toProduct,
  type SpecialProductConfig,
} from "@/lib/special-product";
import { ProductArt } from "@/components/site/ProductCard";

export const Route = createFileRoute("/dreck-admin/special-product")({
  component: SpecialProductPage,
});

function SpecialProductPage() {
  const [cfg, setCfg] = useState<SpecialProductConfig>(defaultSpecialProduct);

  useEffect(() => {
    setCfg(loadSpecialProduct());
  }, []);

  const update = <K extends keyof SpecialProductConfig>(k: K, v: SpecialProductConfig[K]) =>
    setCfg((p) => ({ ...p, [k]: v }));

  const onSave = () => {
    saveSpecialProduct(cfg);
    toast.success("Special product updated — visible on homepage now");
  };
  const onReset = () => {
    setCfg(defaultSpecialProduct);
    saveSpecialProduct(defaultSpecialProduct);
    toast.success("Reset to default");
  };

  return (
    <div>
      <PageHeader
        title="Special Product"
        description="Manage the featured product card shown on the homepage Special Offer section."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5 rounded-xl border border-white/10 bg-slate-900 p-6">
          <div className="grid gap-2">
            <Label>Title</Label>
            <Input value={cfg.title} onChange={(e) => update("title", e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>Badge (large text shown on the card art)</Label>
            <Input
              value={cfg.badge ?? ""}
              onChange={(e) => update("badge", e.target.value)}
              placeholder="e.g. GAME PASS"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-2">
              <Label>Price (৳)</Label>
              <Input
                type="number"
                value={cfg.price}
                onChange={(e) => update("price", Number(e.target.value) || 0)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Original Price</Label>
              <Input
                type="number"
                value={cfg.original ?? 0}
                onChange={(e) => update("original", Number(e.target.value) || undefined)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Discount %</Label>
              <Input
                type="number"
                value={cfg.discount ?? 0}
                onChange={(e) => update("discount", Number(e.target.value) || undefined)}
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label>Card Color</Label>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {GRADIENT_PRESETS.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => update("gradient", g.value)}
                  className={`h-12 rounded-md ${g.value} ring-2 transition ${
                    cfg.gradient === g.value ? "ring-yellow-400" : "ring-transparent"
                  }`}
                  title={g.label}
                />
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button onClick={onSave} className="bg-yellow-400 text-black hover:bg-yellow-300">
              <Save className="mr-2 h-4 w-4" /> Save Changes
            </Button>
            <Button variant="outline" onClick={onReset}>
              <RotateCcw className="mr-2 h-4 w-4" /> Reset
            </Button>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-white/10 bg-slate-900 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Sparkles className="h-4 w-4 text-yellow-400" /> Live Preview
          </div>
          <div className="rounded-lg border border-white/10 bg-card p-3">
            <ProductArt p={toProduct(cfg)} className="aspect-[3/4] w-full" />
            <h3 className="mt-3 line-clamp-1 text-sm font-medium text-white">{cfg.title}</h3>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-sm font-bold text-emerald-400">{cfg.price}৳</span>
              {cfg.discount ? (
                <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-400">
                  -{cfg.discount}%
                </span>
              ) : null}
            </div>
            {cfg.original ? (
              <div className="text-xs text-slate-400 line-through">{cfg.original}৳</div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
