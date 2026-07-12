import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type StoreCategory = {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  sort_order: number;
  image_url?: string | null;
  isFallback?: boolean;
};

const DEFAULT_TOP_CATEGORIES: StoreCategory[] = [
  { id: "fallback-games", name: "Games", slug: "games", parent_id: null, sort_order: 10, isFallback: true },
  { id: "fallback-subscription", name: "Subscription", slug: "subscription", parent_id: null, sort_order: 1.5, isFallback: true },
  { id: "fallback-top-up", name: "Top Up", slug: "top-up", parent_id: null, sort_order: 3, isFallback: true },
  { id: "fallback-gift-card", name: "Gift Card", slug: "gift-card", parent_id: null, sort_order: 4, isFallback: true },
  { id: "fallback-software", name: "Software", slug: "software", parent_id: null, sort_order: 4.5, isFallback: true },
  { id: "fallback-gadgets", name: "Gadgets", slug: "gadgets", parent_id: null, sort_order: 5, isFallback: true },
  { id: "fallback-bbix-bypass", name: "Bbix Bypass", slug: "bbix-bypass", parent_id: null, sort_order: 70, isFallback: true },
  { id: "fallback-smm", name: "SMM", slug: "smm", parent_id: null, sort_order: 80, isFallback: true },
];

function byOrderThenName(a: StoreCategory, b: StoreCategory) {
  return (a.sort_order || 0) - (b.sort_order || 0) || a.name.localeCompare(b.name);
}

function mergeWithDefaults(rows: StoreCategory[]) {
  const slugs = new Set(rows.map((row) => row.slug));
  return [...rows, ...DEFAULT_TOP_CATEGORIES.filter((row) => !slugs.has(row.slug))];
}

export function useStoreCategories() {
  const [dbRows, setDbRows] = useState<StoreCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const { data, error } = await supabase
      .from("categories")
      .select("id,name,slug,parent_id,sort_order,image_url")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (!error) setDbRows((data ?? []) as StoreCategory[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const categories = useMemo(() => mergeWithDefaults(dbRows), [dbRows]);

  const childrenByParentId = useMemo(() => {
    const map: Record<string, StoreCategory[]> = { root: [] };
    for (const category of categories) {
      const key = category.parent_id ?? "root";
      (map[key] ||= []).push(category);
    }
    for (const key of Object.keys(map)) map[key].sort(byOrderThenName);
    return map;
  }, [categories]);

  const topCategories = childrenByParentId.root ?? [];

  return {
    categories,
    topCategories,
    childrenByParentId,
    loading,
    refresh,
  };
}