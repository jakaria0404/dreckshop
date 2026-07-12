import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import { useEffect } from "react";
import {
  Bold, Italic, Underline as UI, Strikethrough, List, ListOrdered,
  Heading1, Heading2, Heading3, Quote, Code, Link as LinkIcon,
  AlignLeft, AlignCenter, AlignRight, Undo, Redo, Pilcrow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function Tool({ active, onClick, title, children }: { active?: boolean; onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cn(
        "grid h-8 w-8 place-items-center rounded text-slate-300 hover:bg-white/10",
        active && "bg-yellow-400/20 text-yellow-300",
      )}
    >
      {children}
    </button>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const setLink = () => {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("URL", prev ?? "https://");
    if (url === null) return;
    if (url === "") return editor.chain().focus().extendMarkRange("link").unsetLink().run();
    editor.chain().focus().extendMarkRange("link").setLink({ href: url, target: "_blank" }).run();
  };
  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-white/10 bg-slate-900/60 p-2">
      <Tool title="H1" active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}><Heading1 className="h-4 w-4" /></Tool>
      <Tool title="H2" active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 className="h-4 w-4" /></Tool>
      <Tool title="H3" active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 className="h-4 w-4" /></Tool>
      <Tool title="Paragraph" active={editor.isActive("paragraph")} onClick={() => editor.chain().focus().setParagraph().run()}><Pilcrow className="h-4 w-4" /></Tool>
      <div className="mx-1 h-6 w-px bg-white/10" />
      <Tool title="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="h-4 w-4" /></Tool>
      <Tool title="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="h-4 w-4" /></Tool>
      <Tool title="Underline" active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}><UI className="h-4 w-4" /></Tool>
      <Tool title="Strike" active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough className="h-4 w-4" /></Tool>
      <div className="mx-1 h-6 w-px bg-white/10" />
      <Tool title="Bullet list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><List className="h-4 w-4" /></Tool>
      <Tool title="Ordered list" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered className="h-4 w-4" /></Tool>
      <Tool title="Quote" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote className="h-4 w-4" /></Tool>
      <Tool title="Code" active={editor.isActive("code")} onClick={() => editor.chain().focus().toggleCode().run()}><Code className="h-4 w-4" /></Tool>
      <Tool title="Link" active={editor.isActive("link")} onClick={setLink}><LinkIcon className="h-4 w-4" /></Tool>
      <div className="mx-1 h-6 w-px bg-white/10" />
      <Tool title="Align left" active={editor.isActive({ textAlign: "left" })} onClick={() => editor.chain().focus().setTextAlign("left").run()}><AlignLeft className="h-4 w-4" /></Tool>
      <Tool title="Align center" active={editor.isActive({ textAlign: "center" })} onClick={() => editor.chain().focus().setTextAlign("center").run()}><AlignCenter className="h-4 w-4" /></Tool>
      <Tool title="Align right" active={editor.isActive({ textAlign: "right" })} onClick={() => editor.chain().focus().setTextAlign("right").run()}><AlignRight className="h-4 w-4" /></Tool>
      <div className="ml-auto flex items-center gap-1">
        <Tool title="Undo" onClick={() => editor.chain().focus().undo().run()}><Undo className="h-4 w-4" /></Tool>
        <Tool title="Redo" onClick={() => editor.chain().focus().redo().run()}><Redo className="h-4 w-4" /></Tool>
      </div>
    </div>
  );
}

export function RichEditor({
  value,
  onChange,
  placeholder = "Start writing…",
  minHeight = 320,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
      Link.configure({ openOnClick: false, HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" } }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: value || "",
    editorProps: {
      attributes: {
        class:
          "prose prose-invert max-w-none focus:outline-none px-4 py-3 text-slate-100 " +
          "prose-headings:text-white prose-strong:text-white prose-a:text-yellow-400 " +
          "prose-h1:text-3xl prose-h2:text-2xl prose-h3:text-xl",
        "data-placeholder": placeholder,
        style: `min-height: ${minHeight}px;`,
      },
    },
    onUpdate({ editor }) {
      onChange(editor.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value !== editor.getHTML()) editor.commands.setContent(value || "", { emitUpdate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, editor]);

  if (!editor) return null;
  return (
    <div className="overflow-hidden rounded-lg border border-white/10 bg-slate-950">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}

export function RenderHtml({ html, className }: { html: string; className?: string }) {
  return (
    <div
      className={cn("prose prose-invert max-w-none prose-a:text-yellow-400 prose-headings:text-foreground prose-strong:text-foreground", className)}
      dangerouslySetInnerHTML={{ __html: html || "" }}
    />
  );
}

// Re-export Button to silence unused warning (kept for future use)
void Button;
