"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Share2,
  Check,
  AlertCircle,
  Download,
  ShieldAlert,
  FileUp,
} from "lucide-react";
import { RichTextEditor } from "@/components/RichTextEditor";
import { ShareModal } from "@/components/ShareModal";
import { useUser } from "@/components/UserContext";
import { DocumentDetail } from "@/lib/types";

type SaveState = "saved" | "dirty" | "saving" | "error";

export default function DocumentEditorPage() {
  const params = useParams<{ id: string }>();
  const docId = params.id;
  const { currentUser, apiFetch } = useUser();

  const [doc, setDoc] = useState<DocumentDetail | null>(null);
  const [title, setTitle] = useState("");
  const [contentHtml, setContentHtml] = useState("<p></p>");
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<{ status: number; message: string } | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);

  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestDraftRef = useRef<{ title: string; contentHtml: string }>({
    title: "",
    contentHtml: "<p></p>",
  });

  const loadDocument = useCallback(async () => {
    setLoading(true);
    setAccessError(null);
    setSaveError(null);

    try {
      const res = await apiFetch(`/api/documents/${docId}`);
      const data = await res.json();
      if (!res.ok) {
        setDoc(null);
        setAccessError({
          status: res.status,
          message: data?.error?.message || "Could not open this document.",
        });
      } else {
        const loaded = data.document as DocumentDetail;
        setDoc(loaded);
        setTitle(loaded.title);
        setContentHtml(loaded.contentHtml);
        latestDraftRef.current = { title: loaded.title, contentHtml: loaded.contentHtml };
        setSaveState("saved");
      }
    } catch {
      setAccessError({ status: 500, message: "Network error while loading document." });
    } finally {
      setLoading(false);
    }
  }, [apiFetch, docId]);

  useEffect(() => {
    loadDocument();
    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
  }, [loadDocument, currentUser.id]);

  const persistChanges = useCallback(
    async (nextTitle: string, nextHtml: string) => {
      if (!doc || !doc.canEdit) return;
      const trimmedTitle = nextTitle.trim();
      if (!trimmedTitle) {
        setSaveState("error");
        setSaveError("Title cannot be empty.");
        return;
      }

      setSaveState("saving");
      setSaveError(null);

      try {
        const res = await apiFetch(`/api/documents/${doc.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: trimmedTitle, contentHtml: nextHtml }),
        });
        const data = await res.json();
        if (!res.ok) {
          setSaveState("error");
          setSaveError(data?.error?.message || "Failed to save changes.");
        } else {
          setDoc(data.document as DocumentDetail);
          setSaveState("saved");
        }
      } catch {
        setSaveState("error");
        setSaveError("Network error while saving.");
      }
    },
    [apiFetch, doc]
  );

  const scheduleAutosave = useCallback(
    (nextTitle: string, nextHtml: string) => {
      latestDraftRef.current = { title: nextTitle, contentHtml: nextHtml };
      setSaveState("dirty");
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
      autosaveTimer.current = setTimeout(() => {
        persistChanges(latestDraftRef.current.title, latestDraftRef.current.contentHtml);
      }, 1200);
    },
    [persistChanges]
  );

  function handleTitleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    setTitle(val);
    scheduleAutosave(val, latestDraftRef.current.contentHtml);
  }

  function handleContentChange(html: string) {
    if (html === latestDraftRef.current.contentHtml) return;
    setContentHtml(html);
    scheduleAutosave(latestDraftRef.current.title, html);
  }

  function handleManualSave() {
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    persistChanges(title, contentHtml);
  }

  function handleExportHtml() {
    if (!doc) return;
    const htmlDocument = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${title.replace(/</g, "&lt;")}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; max-width: 740px; margin: 2.5rem auto; padding: 0 1.25rem; line-height: 1.7; color: #0f172a; }
    h1, h2, h3 { line-height: 1.3; }
    blockquote { border-left: 3px solid #cbd5e1; margin: 1rem 0; padding-left: 1rem; color: #475569; }
  </style>
</head>
<body>
  ${contentHtml}
</body>
</html>`;
    const blob = new Blob([htmlDocument], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.trim().replace(/[^a-z0-9-_]+/gi, "_") || "document"}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="h-12 w-72 animate-pulse rounded-lg bg-slate-200" />
        <div className="mt-6 h-[500px] animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (accessError || !doc) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-slate-900">
          {accessError?.status === 403 ? "Access Denied" : "Document Unavailable"}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {accessError?.message || "This document could not be found."}
        </p>
        <p className="mt-2 text-xs text-slate-400">
          Currently acting as <strong>{currentUser.name}</strong> ({currentUser.email}).
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Workspace
        </Link>
      </div>
    );
  }

  return (
    <div className="pb-12">
      {/* Document sub-header */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Link
              href="/"
              title="Back to workspace"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>

            <div className="min-w-0 flex-1">
              <input
                type="text"
                aria-label="Document title"
                value={title}
                readOnly={!doc.canEdit}
                onChange={handleTitleChange}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.currentTarget.blur();
                    handleManualSave();
                  }
                }}
                placeholder="Untitled Document"
                className={`w-full truncate rounded-md px-2 py-1 text-base font-semibold text-slate-900 transition focus:outline-none ${
                  doc.canEdit
                    ? "hover:bg-slate-50 focus:bg-slate-50 focus:ring-2 focus:ring-blue-500/30"
                    : "cursor-default bg-transparent"
                }`}
              />
              <div className="mt-0.5 flex flex-wrap items-center gap-2 px-2 text-[11px] text-slate-500">
                <span
                  className={`rounded-full px-2 py-0.5 font-medium capitalize ${
                    doc.accessRole === "owner"
                      ? "bg-blue-50 text-blue-700"
                      : doc.accessRole === "editor"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {doc.accessRole === "viewer" ? "View only" : doc.accessRole}
                </span>
                <span>Owner: {doc.owner.name}</span>
                {doc.sourceFilename && (
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <FileUp className="h-3 w-3" />
                    Imported from {doc.sourceFilename}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {doc.canEdit && (
              <>
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  {saveState === "saving" && "Saving…"}
                  {saveState === "saved" && (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Saved
                    </>
                  )}
                  {saveState === "dirty" && "Unsaved changes"}
                  {saveState === "error" && (
                    <span className="inline-flex items-center gap-1 text-red-600">
                      <AlertCircle className="h-3.5 w-3.5" />
                      {saveError || "Save failed"}
                    </span>
                  )}
                </span>

                <button
                  type="button"
                  onClick={handleManualSave}
                  disabled={saveState === "saving"}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleExportHtml}
              title="Export document as HTML"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>

            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-medium text-white shadow-xs hover:bg-blue-700"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share {doc.shares.length > 0 ? `(${doc.shares.length})` : ""}
            </button>
          </div>
        </div>
      </div>

      {/* Editor surface */}
      <RichTextEditor
        documentId={doc.id}
        initialHtml={doc.contentHtml}
        canEdit={doc.canEdit}
        onContentChange={handleContentChange}
      />

      {showShareModal && (
        <ShareModal
          doc={doc}
          onClose={() => setShowShareModal(false)}
          onUpdated={(updated) => setDoc(updated)}
        />
      )}
    </div>
  );
}
