import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  arrayMove,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  GripVertical,
  ChevronDown,
  ChevronRight,
  Save,
  X,
  CornerDownRight,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/dreck-admin/categories")({ component: Page });

type Cat = {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  parent_id: string | null;
  sort_order: number;
};

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function Page() {
  const [rows, setRows] = useState<Cat[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editImage, setEditImage] = useState("");
  const [adding, setAdding] = useState<string | "root" | null>(null);
  const [newName, setNewName] = useState("");

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("categories")
      .select("id,name,slug,image_url,parent_id,sort_order")
      .order("sort_order");
    if (error) toast.error(error.message);
    setRows((data ?? []) as Cat[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const childrenOf = useMemo(() => {
    const m: Record<string, Cat[]> = { root: [] };
    for (const r of rows) {
      const key = r.parent_id ?? "root";
      (m[key] ||= []).push(r);
    }
    for (const k of Object.keys(m)) m[k].sort((a, b) => a.sort_order - b.sort_order);
    return m;
  }, [rows]);

  function toggle(id: string) {
    setExpanded((e) => ({ ...e, [id]: !e[id] }));
  }

  async function addCategory(parentId: string | null) {
    const name = newName.trim();
    if (!name) return;
    const siblings = childrenOf[parentId ?? "root"] ?? [];
    const sort_order = (siblings.at(-1)?.sort_order ?? 0) + 10;
    const { error } = await supabase
      .from("categories")
      .insert({ name, slug: slugify(name), parent_id: parentId, sort_order });
    if (error) return toast.error(error.message);
    toast.success("Category added");
    setNewName("");
    setAdding(null);
    if (parentId) setExpanded((e) => ({ ...e, [parentId]: true }));
    load();
  }

  function startEdit(c: Cat) {
    setEditingId(c.id);
    setEditName(c.name);
    setEditSlug(c.slug);
    setEditImage(c.image_url ?? "");
  }

  async function saveEdit() {
    if (!editingId) return;
    const { error } = await supabase
      .from("categories")
      .update({
        name: editName.trim(),
        slug: slugify(editSlug || editName),
        image_url: editImage.trim() || null,
      })
      .eq("id", editingId);
    if (error) return toast.error(error.message);
    toast.success("Saved");
    setEditingId(null);
    load();
  }

  async function del(c: Cat) {
    const kids = childrenOf[c.id] ?? [];
    if (kids.length > 0) {
      toast.error("Delete sub-categories first.");
      return;
    }
    if (!confirm(`Delete "${c.name}"?`)) return;
    const { error } = await supabase.from("categories").delete().eq("id", c.id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    load();
  }

  async function changeParent(c: Cat, newParentId: string | null) {
    if (newParentId === c.id) return;
    // prevent moving into own descendant
    if (newParentId) {
      const desc = collectDescendants(c.id, childrenOf);
      if (desc.has(newParentId)) {
        toast.error("Cannot move a category into its own sub-category.");
        return;
      }
    }
    const siblings = childrenOf[newParentId ?? "root"] ?? [];
    const sort_order = (siblings.at(-1)?.sort_order ?? 0) + 10;
    const { error } = await supabase
      .from("categories")
      .update({ parent_id: newParentId, sort_order })
      .eq("id", c.id);
    if (error) return toast.error(error.message);
    toast.success(newParentId ? "Moved as sub-category" : "Moved to top level");
    if (newParentId) setExpanded((e) => ({ ...e, [newParentId]: true }));
    load();
  }

  async function reorderSiblings(parentId: string | null, orderedIds: string[]) {
    const updates = orderedIds.map((id, i) => ({ id, sort_order: (i + 1) * 10 }));
    // bulk update via individual calls (small N)
    for (const u of updates) {
      await supabase.from("categories").update({ sort_order: u.sort_order }).eq("id", u.id);
    }
    load();
  }

  return (
    <div>
      <PageHeader
        title="Categories"
        description="Drag to reorder. Use the parent picker to nest a category under another."
        actions={
          <Button
            onClick={() => {
              setAdding("root");
              setNewName("");
            }}
            className="bg-yellow-400 text-slate-900 hover:bg-yellow-300"
          >
            <Plus className="mr-1 h-4 w-4" /> Add main category
          </Button>
        }
      />

      {adding === "root" && (
        <AddRow
          value={newName}
          onChange={setNewName}
          onCancel={() => setAdding(null)}
          onSave={() => addCategory(null)}
          placeholder="New main category name…"
        />
      )}

      <div className="overflow-hidden rounded-xl border border-white/10 bg-slate-900">
        {loading ? (
          <div className="flex justify-center p-10">
            <Loader2 className="h-5 w-5 animate-spin text-yellow-400" />
          </div>
        ) : (childrenOf.root ?? []).length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No categories yet — add your first main category.
          </div>
        ) : (
          <Tree
            parentId={null}
            rows={rows}
            childrenOf={childrenOf}
            expanded={expanded}
            toggle={toggle}
            startEdit={startEdit}
            del={del}
            changeParent={changeParent}
            reorderSiblings={reorderSiblings}
            adding={adding}
            setAdding={setAdding}
            newName={newName}
            setNewName={setNewName}
            addCategory={addCategory}
            editingId={editingId}
            editName={editName}
            setEditName={setEditName}
            editSlug={editSlug}
            setEditSlug={setEditSlug}
            editImage={editImage}
            setEditImage={setEditImage}
            saveEdit={saveEdit}
            cancelEdit={() => setEditingId(null)}
            depth={0}
          />
        )}
      </div>

      <p className="mt-3 text-xs text-slate-500">
        Tip: grab the <GripVertical className="inline h-3 w-3" /> handle to reorder. To make a
        category a sub-category, pick its new parent from the "Parent" picker on the row.
      </p>
    </div>
  );
}

function collectDescendants(id: string, childrenOf: Record<string, Cat[]>) {
  const out = new Set<string>();
  const walk = (i: string) => {
    for (const c of childrenOf[i] ?? []) {
      out.add(c.id);
      walk(c.id);
    }
  };
  walk(id);
  return out;
}

type TreeProps = {
  parentId: string | null;
  rows: Cat[];
  childrenOf: Record<string, Cat[]>;
  expanded: Record<string, boolean>;
  toggle: (id: string) => void;
  startEdit: (c: Cat) => void;
  del: (c: Cat) => void;
  changeParent: (c: Cat, newParentId: string | null) => void;
  reorderSiblings: (parentId: string | null, ids: string[]) => void;
  adding: string | "root" | null;
  setAdding: (v: string | "root" | null) => void;
  newName: string;
  setNewName: (v: string) => void;
  addCategory: (parentId: string | null) => void;
  editingId: string | null;
  editName: string;
  setEditName: (v: string) => void;
  editSlug: string;
  setEditSlug: (v: string) => void;
  editImage: string;
  setEditImage: (v: string) => void;
  saveEdit: () => void;
  cancelEdit: () => void;
  depth: number;
};

function Tree(props: TreeProps) {
  const { parentId, childrenOf, reorderSiblings } = props;
  const items = childrenOf[parentId ?? "root"] ?? [];
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const ids = items.map((i) => i.id);
    const oldIdx = ids.indexOf(String(active.id));
    const newIdx = ids.indexOf(String(over.id));
    if (oldIdx < 0 || newIdx < 0) return;
    const next = arrayMove(ids, oldIdx, newIdx);
    reorderSiblings(parentId, next);
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <ul className={props.depth === 0 ? "divide-y divide-white/5" : "border-l border-white/10"}>
          {items.map((c) => (
            <Row key={c.id} cat={c} {...props} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function Row({ cat, ...p }: TreeProps & { cat: Cat }) {
  const kids = p.childrenOf[cat.id] ?? [];
  const isOpen = p.expanded[cat.id] ?? true;
  const isEditing = p.editingId === cat.id;
  const allRows = p.rows;
  const descendants = collectDescendants(cat.id, p.childrenOf);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: cat.id,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <li ref={setNodeRef} style={style} className="bg-slate-900">
      <div
        className="flex items-center gap-2 px-3 py-2 hover:bg-white/[0.02]"
        style={{ paddingLeft: `${12 + p.depth * 24}px` }}
      >
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab touch-none text-slate-500 hover:text-slate-300"
          title="Drag to reorder"
        >
          <GripVertical className="h-4 w-4" />
        </button>

        {kids.length > 0 ? (
          <button onClick={() => p.toggle(cat.id)} className="text-slate-400 hover:text-white">
            {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
        ) : (
          <span className="inline-block w-4" />
        )}

        <div className="h-8 w-8 shrink-0 overflow-hidden rounded bg-slate-800">
          {cat.image_url && <img src={cat.image_url} alt="" className="h-full w-full object-cover" />}
        </div>

        {isEditing ? (
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <Input
              value={p.editName}
              onChange={(e) => p.setEditName(e.target.value)}
              placeholder="Name"
              className="h-8 max-w-[200px] border-white/10 bg-slate-950 text-white"
            />
            <Input
              value={p.editSlug}
              onChange={(e) => p.setEditSlug(e.target.value)}
              placeholder="slug"
              className="h-8 max-w-[180px] border-white/10 bg-slate-950 text-slate-300"
            />
            <Input
              value={p.editImage}
              onChange={(e) => p.setEditImage(e.target.value)}
              placeholder="Image URL (optional)"
              className="h-8 max-w-[260px] border-white/10 bg-slate-950 text-slate-300"
            />
            <Button size="sm" onClick={p.saveEdit} className="bg-emerald-500 hover:bg-emerald-400">
              <Save className="mr-1 h-3 w-3" /> Save
            </Button>
            <Button size="sm" variant="ghost" onClick={p.cancelEdit}>
              <X className="h-3 w-3" />
            </Button>
          </div>
        ) : (
          <>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium text-white">{cat.name}</div>
              <div className="truncate text-xs text-slate-500">/{cat.slug}</div>
            </div>

            <div className="hidden items-center gap-2 md:flex">
              <span className="text-xs text-slate-500">Parent:</span>
              <Select
                value={cat.parent_id ?? "__root__"}
                onValueChange={(v) => p.changeParent(cat, v === "__root__" ? null : v)}
              >
                <SelectTrigger className="h-8 w-[180px] border-white/10 bg-slate-950 text-xs text-slate-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-white/10 bg-slate-900 text-slate-200">
                  <SelectItem value="__root__">— Top level —</SelectItem>
                  {allRows
                    .filter((r) => r.id !== cat.id && !descendants.has(r.id))
                    .map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              size="sm"
              variant="ghost"
              title="Add sub-category"
              onClick={() => {
                p.setAdding(cat.id);
                p.setNewName("");
                p.toggle(cat.id);
              }}
              className="text-slate-300 hover:text-white"
            >
              <CornerDownRight className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="ghost" onClick={() => p.startEdit(cat)} className="text-slate-300 hover:text-white">
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => p.del(cat)}
              className="text-red-400 hover:bg-red-500/10"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>

      {p.adding === cat.id && (
        <div style={{ paddingLeft: `${36 + p.depth * 24}px` }} className="pr-3 pb-2">
          <AddRow
            value={p.newName}
            onChange={p.setNewName}
            onCancel={() => p.setAdding(null)}
            onSave={() => p.addCategory(cat.id)}
            placeholder={`New sub-category under "${cat.name}"…`}
          />
        </div>
      )}

      {kids.length > 0 && isOpen && (
        <Tree {...p} parentId={cat.id} depth={p.depth + 1} />
      )}
    </li>
  );
}

function AddRow({
  value,
  onChange,
  onSave,
  onCancel,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  onSave: () => void;
  onCancel: () => void;
  placeholder: string;
}) {
  return (
    <div className="mb-3 flex items-center gap-2 rounded-lg border border-yellow-400/30 bg-yellow-400/5 p-2">
      <Input
        autoFocus
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSave();
          if (e.key === "Escape") onCancel();
        }}
        placeholder={placeholder}
        className="h-9 border-white/10 bg-slate-950 text-white"
      />
      <Button size="sm" onClick={onSave} className="bg-yellow-400 text-slate-900 hover:bg-yellow-300">
        <Save className="mr-1 h-3 w-3" /> Save
      </Button>
      <Button size="sm" variant="ghost" onClick={onCancel}>
        <X className="h-3 w-3" />
      </Button>
    </div>
  );
}
