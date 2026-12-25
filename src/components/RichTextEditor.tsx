"use client";

import React, { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Undo2,
  Redo2,
  Pilcrow,
  Lock,
} from "lucide-react";

interface RichTextEditorProps {
  documentId: string;
  initialHtml: string;
  canEdit: boolean;
  onContentChange: (html: string) => void;
}

interface ToolbarButtonProps {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
}

function ToolbarButton({ onClick, active, disabled, title, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      className={`flex h-8 w-8 items-center justify-center rounded-md text-sm transition ${
        active
          ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      } ${disabled ? "cursor-not-allowed opacity-35 hover:bg-transparent" : "cursor-pointer"}`}
    >
      {children}
    </button>
  );
}

export function RichTextEditor({
  documentId,
  initialHtml,
  canEdit,
  onContentChange,
}: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      Placeholder.configure({
        placeholder: "Start writing your document here…",
      }),
    ],
    content: initialHtml,
    editable: canEdit,
    immediatelyRender: false,
    onUpdate: ({ editor: current }) => {
      onContentChange(current.getHTML());
    },
  });

  // Sync content when switching documents or user reload
  useEffect(() => {
    if (!editor) return;
    if (editor.getHTML() !== initialHtml) {
      editor.commands.setContent(initialHtml, false);
    }
  }, [editor, documentId, initialHtml]);

  // Sync editability if active user switches between Owner/Editor and Viewer
  useEffect(() => {
    if (!editor) return;
    editor.setEditable(canEdit);
  }, [editor, canEdit]);

  const plainText = editor ? editor.getText().trim() : "";
  const wordCount = plainText ? plainText.split(/\s+/).length : 0;

  return (
    <div className="flex flex-col">
      {canEdit ? (
        <div className="sticky top-14 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-1 px-4 py-2">
            <ToolbarButton
              title="Undo"
              onClick={() => editor?.chain().focus().undo().run()}
              disabled={!editor?.can().undo()}
            >
              <Undo2 className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Redo"
              onClick={() => editor?.chain().focus().redo().run()}
              disabled={!editor?.can().redo()}
            >
              <Redo2 className="h-4 w-4" />
            </ToolbarButton>

            <span className="mx-1.5 h-5 w-px bg-slate-200" />

            <ToolbarButton
              title="Paragraph"
              active={editor?.isActive("paragraph")}
              onClick={() => editor?.chain().focus().setParagraph().run()}
            >
              <Pilcrow className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Heading 1"
              active={editor?.isActive("heading", { level: 1 })}
              onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
            >
              <Heading1 className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Heading 2"
              active={editor?.isActive("heading", { level: 2 })}
              onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
            >
              <Heading2 className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Heading 3"
              active={editor?.isActive("heading", { level: 3 })}
              onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
            >
              <Heading3 className="h-4 w-4" />
            </ToolbarButton>

            <span className="mx-1.5 h-5 w-px bg-slate-200" />

            <ToolbarButton
              title="Bold (Ctrl+B)"
              active={editor?.isActive("bold")}
              onClick={() => editor?.chain().focus().toggleBold().run()}
            >
              <Bold className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Italic (Ctrl+I)"
              active={editor?.isActive("italic")}
              onClick={() => editor?.chain().focus().toggleItalic().run()}
            >
              <Italic className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Underline (Ctrl+U)"
              active={editor?.isActive("underline")}
              onClick={() => editor?.chain().focus().toggleUnderline().run()}
            >
              <UnderlineIcon className="h-4 w-4" />
            </ToolbarButton>

            <span className="mx-1.5 h-5 w-px bg-slate-200" />

            <ToolbarButton
              title="Bulleted list"
              active={editor?.isActive("bulletList")}
              onClick={() => editor?.chain().focus().toggleBulletList().run()}
            >
              <List className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Numbered list"
              active={editor?.isActive("orderedList")}
              onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            >
              <ListOrdered className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Quote"
              active={editor?.isActive("blockquote")}
              onClick={() => editor?.chain().focus().toggleBlockquote().run()}
            >
              <Quote className="h-4 w-4" />
            </ToolbarButton>
          </div>
        </div>
      ) : (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5">
          <div className="mx-auto flex max-w-4xl items-center gap-2 text-xs font-medium text-amber-800">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>
              You have <strong>View only</strong> access to this document. Switch to the owner or an
              editor account in the top-right switcher to make edits.
            </span>
          </div>
        </div>
      )}

      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="tiptap-editor rounded-xl border border-slate-200 bg-white px-6 py-8 shadow-xs sm:px-12 sm:py-12">
          <EditorContent editor={editor} />
        </div>

        <div className="mt-3 flex items-center justify-between px-1 text-xs text-slate-400">
          <span>
            {wordCount} {wordCount === 1 ? "word" : "words"}
          </span>
          <span>Formatting: Headings · Bold · Italic · Underline · Lists · Quotes</span>
        </div>
      </div>
    </div>
  );
}
